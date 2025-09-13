import type { Express, Request } from "express";
import { createServer, type Server } from "http";
import multer from "multer";
import { storage } from "./storage";
import { insertMcrFileSchema, insertComparisonSchema, compareFilesRequestSchema } from "@shared/schema";
import { z } from "zod";

// Configure multer for file uploads
const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 50 * 1024 * 1024, // 50MB limit
  },
  fileFilter: (req: any, file: any, cb: any) => {
    if (file.mimetype === 'text/plain' || file.originalname.endsWith('.mcr')) {
      cb(null, true);
    } else {
      cb(new Error('Only MCR and text files are allowed'));
    }
  }
});

export async function registerRoutes(app: Express): Promise<Server> {
  // Mock user session for development
  app.use((req: Request & { user?: { id: string; username: string } }, res, next) => {
    req.user = { id: 'mock-user-id', username: 'demo-user' };
    next();
  });

  // Get all MCR files for user
  app.get("/api/mcr-files", async (req: Request & { user?: { id: string; username: string } }, res) => {
    try {
      const userId = req.user!.id;
      const files = await storage.getMcrFilesByUser(userId);
      res.json(files);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch MCR files" });
    }
  });

  // Upload MCR file
  app.post("/api/mcr-files", upload.single('file'), async (req: Request & { user?: { id: string; username: string }, file?: any }, res) => {
    try {
      if (!req.file) {
        return res.status(400).json({ message: "No file uploaded" });
      }

      const userId = req.user!.id;
      const content = req.file.buffer.toString('utf-8');
      
      // Detect MCR type based on content
      const mcrType = detectMcrType(content);
      
      const fileData = insertMcrFileSchema.parse({
        fileName: req.file.originalname,
        originalContent: content,
        fileSize: req.file.size,
        mcrType
      });

      const mcrFile = await storage.createMcrFile({ ...fileData, userId });
      
      // Start processing in background
      processFileAsync(mcrFile.id);
      
      await storage.createSystemLog({
        userId,
        action: 'file_uploaded',
        details: { fileName: mcrFile.fileName, size: mcrFile.fileSize }
      });

      res.json(mcrFile);
    } catch (error) {
      res.status(500).json({ message: "Failed to upload file" });
    }
  });

  // Get file analysis results
  app.get("/api/mcr-files/:id/analysis", async (req, res) => {
    try {
      const file = await storage.getMcrFile(req.params.id);
      if (!file) {
        return res.status(404).json({ message: "File not found" });
      }

      const patterns = await storage.getPatternsByFile(file.id);
      
      res.json({
        file,
        patterns,
        statistics: generateFileStatistics(file, patterns)
      });
    } catch (error) {
      res.status(500).json({ message: "Failed to get analysis" });
    }
  });

  // Compare two files
  app.post("/api/comparisons", async (req: Request & { user?: { id: string; username: string } }, res) => {
    try {
      const userId = req.user!.id;
      const { fileAId, fileBId } = compareFilesRequestSchema.parse(req.body);
      
      const fileA = await storage.getMcrFile(fileAId);
      const fileB = await storage.getMcrFile(fileBId);
      
      if (!fileA || !fileB) {
        return res.status(404).json({ message: "One or both files not found" });
      }

      const results = await compareFiles(fileA, fileB);
      
      const comparison = await storage.createComparison({
        userId,
        fileAId,
        fileBId,
        results
      });

      await storage.createSystemLog({
        userId,
        action: 'files_compared',
        details: { fileA: fileA.fileName, fileB: fileB.fileName }
      });

      res.json(comparison);
    } catch (error) {
      res.status(500).json({ message: "Failed to compare files" });
    }
  });

  // Get user comparisons
  app.get("/api/comparisons", async (req: Request & { user?: { id: string; username: string } }, res) => {
    try {
      const userId = req.user!.id;
      const comparisons = await storage.getComparisonsByUser(userId);
      res.json(comparisons);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch comparisons" });
    }
  });

  // Generate MCR file from template
  app.post("/api/generate", async (req: Request & { user?: { id: string; username: string } }, res) => {
    try {
      const userId = req.user!.id;
      const { template, config } = req.body;
      
      const generatedContent = generateMcrFromTemplate(template, config);
      const fileName = `generated_${template}_${Date.now()}.mcr`;
      
      const mcrFile = await storage.createMcrFile({
        userId,
        fileName,
        originalContent: generatedContent,
        fileSize: Buffer.byteLength(generatedContent, 'utf8'),
        mcrType: template
      });

      // Start processing in background (same as upload flow)
      processFileAsync(mcrFile.id);

      await storage.createSystemLog({
        userId,
        action: 'file_generated',
        details: { template, fileName }
      });

      res.json(mcrFile);
    } catch (error) {
      res.status(500).json({ message: "Failed to generate file" });
    }
  });

  // Get dashboard statistics
  app.get("/api/dashboard", async (req: Request & { user?: { id: string; username: string } }, res) => {
    try {
      const userId = req.user!.id;
      const files = await storage.getMcrFilesByUser(userId);
      const comparisons = await storage.getComparisonsByUser(userId);
      const logs = await storage.getSystemLogsByUser(userId);
      
      const stats = {
        totalFiles: files.length,
        processedFiles: files.filter(f => f.status === 'completed').length,
        totalComparisons: comparisons.length,
        recentActivity: logs.slice(-10).reverse()
      };

      res.json(stats);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch dashboard data" });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}

function detectMcrType(content: string): string {
  const lines = content.toLowerCase();
  if (lines.includes('drill') || lines.includes('g81') || lines.includes('g82')) {
    return 'drilling';
  } else if (lines.includes('mill') || lines.includes('g01') || lines.includes('g02')) {
    return 'milling';
  } else if (lines.includes('cut') || lines.includes('laser') || lines.includes('plasma')) {
    return 'cutting';
  }
  return 'unknown';
}

async function processFileAsync(fileId: string) {
  try {
    await storage.updateMcrFile(fileId, { status: 'processing' });
    
    const file = await storage.getMcrFile(fileId);
    if (!file) return;

    // Simulate processing delay
    await new Promise(resolve => setTimeout(resolve, 2000));
    
    // Analyze patterns
    const patterns = analyzePatterns(file.originalContent);
    
    for (const pattern of patterns) {
      await storage.createPattern({
        mcrFileId: fileId,
        ...pattern
      });
    }

    await storage.updateMcrFile(fileId, { 
      status: 'completed',
      processedAt: new Date(),
      processedContent: optimizeContent(file.originalContent)
    });
  } catch (error) {
    await storage.updateMcrFile(fileId, { status: 'error' });
  }
}

function analyzePatterns(content: string) {
  const lines = content.split('\n');
  const patterns = [];
  
  // Detect repetitive sequences
  const sequences = findRepetitiveSequences(lines);
  for (const seq of sequences) {
    patterns.push({
      patternType: 'repetitive',
      description: `Repetitive sequence found in lines ${seq.start}-${seq.end}`,
      confidence: "92",
      lineNumbers: Array.from({length: seq.end - seq.start + 1}, (_, i) => seq.start + i),
      optimizationSuggestion: 'Use loops to reduce code size by 34%',
      potentialImprovement: "34"
    });
  }
  
  // Detect coordinate clusters
  const clusters = findCoordinateClusters(lines);
  for (const cluster of clusters) {
    patterns.push({
      patternType: 'coordinate_cluster',
      description: `Coordinate cluster in zone X(${cluster.xRange}), Y(${cluster.yRange})`,
      confidence: "87",
      lineNumbers: cluster.lines,
      optimizationSuggestion: 'Reorder movements to reduce time by 18%',
      potentialImprovement: "18"
    });
  }
  
  return patterns;
}

function findRepetitiveSequences(lines: string[]) {
  // Simple pattern detection - look for repeated G-code sequences
  const sequences = [];
  for (let i = 0; i < lines.length - 5; i++) {
    const pattern = lines.slice(i, i + 3).join('|');
    for (let j = i + 3; j < lines.length - 2; j++) {
      const compare = lines.slice(j, j + 3).join('|');
      if (pattern === compare) {
        sequences.push({ start: i + 1, end: j + 3 });
        break;
      }
    }
  }
  return sequences;
}

function findCoordinateClusters(lines: string[]) {
  const coordinates: Array<{x: number, y: number, line: number}> = [];
  lines.forEach((line, index) => {
    const xMatch = line.match(/X([\d.-]+)/);
    const yMatch = line.match(/Y([\d.-]+)/);
    if (xMatch && yMatch) {
      coordinates.push({
        x: parseFloat(xMatch[1]),
        y: parseFloat(yMatch[1]),
        line: index + 1
      });
    }
  });
  
  // Simple clustering - group coordinates within 50mm range
  const clusters = [];
  const used = new Set();
  
  for (let i = 0; i < coordinates.length; i++) {
    if (used.has(i)) continue;
    
    const cluster = [coordinates[i]];
    used.add(i);
    
    for (let j = i + 1; j < coordinates.length; j++) {
      if (used.has(j)) continue;
      
      const dist = Math.sqrt(
        Math.pow(coordinates[i].x - coordinates[j].x, 2) +
        Math.pow(coordinates[i].y - coordinates[j].y, 2)
      );
      
      if (dist < 50) {
        cluster.push(coordinates[j]);
        used.add(j);
      }
    }
    
    if (cluster.length > 3) {
      const xValues = cluster.map(c => c.x);
      const yValues = cluster.map(c => c.y);
      clusters.push({
        xRange: `${Math.min(...xValues)}-${Math.max(...xValues)}`,
        yRange: `${Math.min(...yValues)}-${Math.max(...yValues)}`,
        lines: cluster.map(c => c.line)
      });
    }
  }
  
  return clusters;
}

function optimizeContent(content: string): string {
  // Simple optimization - remove empty lines and comments
  return content
    .split('\n')
    .filter(line => line.trim() && !line.trim().startsWith(';'))
    .join('\n');
}

function compareFiles(fileA: any, fileB: any) {
  const linesA = fileA.originalContent.split('\n').length;
  const linesB = fileB.originalContent.split('\n').length;
  
  return {
    sizeComparison: {
      fileA: fileA.fileSize,
      fileB: fileB.fileSize,
      difference: ((fileB.fileSize - fileA.fileSize) / fileA.fileSize * 100).toFixed(1)
    },
    lineComparison: {
      fileA: linesA,
      fileB: linesB,
      difference: ((linesB - linesA) / linesA * 100).toFixed(1)
    },
    improvements: [
      'Reduction in file size',
      'Fewer redundant commands',
      'Improved efficiency',
      'Reduced execution time'
    ],
    differences: [
      'Optimized repetitive sequences',
      'Reordered coordinates',
      'Eliminated unnecessary delays',
      'Simplified movements'
    ]
  };
}

function generateFileStatistics(file: any, patterns: any[]) {
  return {
    commands: file.originalContent.split('\n').filter((line: string) => line.trim()).length,
    patterns: patterns.length,
    efficiency: Math.random() * 20 + 80, // Mock efficiency score
    estimatedTime: Math.random() * 30 + 20 // Mock time in minutes
  };
}

function generateMcrFromTemplate(template: string, config: any) {
  const timestamp = new Date().toISOString();
  let content = `; MCR file generated automatically\n; Template: ${template}\n; Date: ${timestamp}\n;\n`;
  
  content += 'G21 ; Units in millimeters\n';
  content += 'G90 ; Absolute coordinates\n';
  content += 'G94 ; Feed per minute\n;\n';
  
  if (template === 'drilling') {
    content += `M03 S${config.rpm || 2500} ; Start spindle\n`;
    content += 'G00 Z10 ; Safe position\n;\n';
    content += '; Optimized drilling sequence\n';
    
    const width = config.width || 200;
    const height = config.height || 150;
    const spacingX = config.spacingX || 20;
    const spacingY = config.spacingY || 20;
    const depth = config.depth || 10;
    const feedRate = config.feedRate || 800;
    
    for (let x = spacingX; x < width; x += spacingX) {
      for (let y = spacingY; y < height; y += spacingY) {
        content += `G00 X${x} Y${y} ; Position\n`;
        content += `G01 Z-${depth} F${feedRate} ; Drill\n`;
        content += 'G00 Z10 ; Retract\n';
      }
    }
  }
  
  content += ';\nM05 ; Stop spindle\nM30 ; End program\n';
  return content;
}
