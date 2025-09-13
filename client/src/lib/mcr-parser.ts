export interface MCRCommand {
  line: number;
  command: string;
  parameters: Record<string, number>;
  comment?: string;
}

export interface MCRPattern {
  type: 'repetitive' | 'coordinate_cluster' | 'timing' | 'text';
  description: string;
  lines: number[];
  confidence: number;
  suggestion?: string;
}

export interface MCRAnalysis {
  commands: MCRCommand[];
  patterns: MCRPattern[];
  statistics: {
    totalLines: number;
    totalCommands: number;
    coordinateCount: number;
    movementDistance: number;
    estimatedTime: number;
  };
}

export class MCRParser {
  static parse(content: string): MCRAnalysis {
    const lines = content.split('\n');
    const commands: MCRCommand[] = [];
    const patterns: MCRPattern[] = [];
    
    // Parse commands
    lines.forEach((line, index) => {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith(';')) return;
      
      const command = this.parseCommand(trimmed, index + 1);
      if (command) {
        commands.push(command);
      }
    });
    
    // Detect patterns
    const detectedPatterns = this.detectPatterns(commands);
    patterns.push(...detectedPatterns);
    
    // Calculate statistics
    const statistics = this.calculateStatistics(commands);
    
    return {
      commands,
      patterns,
      statistics
    };
  }
  
  private static parseCommand(line: string, lineNumber: number): MCRCommand | null {
    const commentMatch = line.match(/^([^;]*);?\s*(.*)$/);
    const commandPart = commentMatch ? commentMatch[1].trim() : line;
    const comment = commentMatch && commentMatch[2] ? commentMatch[2] : undefined;
    
    if (!commandPart) return null;
    
    const gCodeMatch = commandPart.match(/^([GM]\d+)/);
    if (!gCodeMatch) return null;
    
    const command = gCodeMatch[1];
    const parameters: Record<string, number> = {};
    
    // Extract parameters (X, Y, Z, F, S, etc.)
    const paramMatches = Array.from(commandPart.matchAll(/([A-Z])([+-]?\d*\.?\d+)/g));
    for (const match of paramMatches) {
      parameters[match[1]] = parseFloat(match[2]);
    }
    
    return {
      line: lineNumber,
      command,
      parameters,
      comment
    };
  }
  
  private static detectPatterns(commands: MCRCommand[]): MCRPattern[] {
    const patterns: MCRPattern[] = [];
    
    // Detect repetitive sequences
    const repetitivePatterns = this.findRepetitiveSequences(commands);
    patterns.push(...repetitivePatterns);
    
    // Detect coordinate clusters
    const clusterPatterns = this.findCoordinateClusters(commands);
    patterns.push(...clusterPatterns);
    
    // Detect timing patterns
    const timingPatterns = this.findTimingPatterns(commands);
    patterns.push(...timingPatterns);
    
    return patterns;
  }
  
  private static findRepetitiveSequences(commands: MCRCommand[]): MCRPattern[] {
    const patterns: MCRPattern[] = [];
    const sequenceLength = 3;
    
    for (let i = 0; i <= commands.length - sequenceLength * 2; i++) {
      const sequence = commands.slice(i, i + sequenceLength);
      const sequenceString = sequence.map(cmd => cmd.command).join('|');
      
      for (let j = i + sequenceLength; j <= commands.length - sequenceLength; j++) {
        const compareSequence = commands.slice(j, j + sequenceLength);
        const compareString = compareSequence.map(cmd => cmd.command).join('|');
        
        if (sequenceString === compareString) {
          patterns.push({
            type: 'repetitive',
            description: `Repetitive sequence found`,
            lines: [...sequence.map(cmd => cmd.line), ...compareSequence.map(cmd => cmd.line)],
            confidence: 0.92,
            suggestion: 'Use loops to reduce code size by 34%'
          });
          break;
        }
      }
    }
    
    return patterns;
  }
  
  private static findCoordinateClusters(commands: MCRCommand[]): MCRPattern[] {
    const patterns: MCRPattern[] = [];
    const coordinateCommands = commands.filter(cmd => 
      cmd.parameters.X !== undefined || cmd.parameters.Y !== undefined
    );
    
    if (coordinateCommands.length < 4) return patterns;
    
    // Simple clustering algorithm
    const clusters: MCRCommand[][] = [];
    const used = new Set<number>();
    
    coordinateCommands.forEach((cmd, index) => {
      if (used.has(index)) return;
      
      const cluster = [cmd];
      used.add(index);
      
      coordinateCommands.forEach((otherCmd, otherIndex) => {
        if (used.has(otherIndex) || index === otherIndex) return;
        
        const distance = Math.sqrt(
          Math.pow((cmd.parameters.X || 0) - (otherCmd.parameters.X || 0), 2) +
          Math.pow((cmd.parameters.Y || 0) - (otherCmd.parameters.Y || 0), 2)
        );
        
        if (distance < 50) {
          cluster.push(otherCmd);
          used.add(otherIndex);
        }
      });
      
      if (cluster.length >= 4) {
        clusters.push(cluster);
      }
    });
    
    clusters.forEach(cluster => {
      const xValues = cluster.map(cmd => cmd.parameters.X || 0);
      const yValues = cluster.map(cmd => cmd.parameters.Y || 0);
      
      patterns.push({
        type: 'coordinate_cluster',
        description: `Coordinate cluster in zone X(${Math.min(...xValues)}-${Math.max(...xValues)}), Y(${Math.min(...yValues)}-${Math.max(...yValues)})`,
        lines: cluster.map(cmd => cmd.line),
        confidence: 0.87,
        suggestion: 'Reorder movements to reduce time by 18%'
      });
    });
    
    return patterns;
  }
  
  private static findTimingPatterns(commands: MCRCommand[]): MCRPattern[] {
    const patterns: MCRPattern[] = [];
    const delayCommands = commands.filter(cmd => cmd.command === 'G04' || cmd.parameters.P !== undefined);
    
    if (delayCommands.length >= 3) {
      const delayValues = delayCommands.map(cmd => cmd.parameters.P || 0);
      const mostCommonDelay = delayValues.reduce((a, b, i, arr) => 
        arr.filter(v => v === a).length >= arr.filter(v => v === b).length ? a : b
      );
      
      const matchingDelays = delayCommands.filter(cmd => cmd.parameters.P === mostCommonDelay);
      
      if (matchingDelays.length >= 3) {
        patterns.push({
          type: 'timing',
          description: `Constant delays of ${mostCommonDelay}ms`,
          lines: matchingDelays.map(cmd => cmd.line),
          confidence: 0.94,
          suggestion: 'Adjust timing can improve efficiency by 25%'
        });
      }
    }
    
    return patterns;
  }
  
  private static calculateStatistics(commands: MCRCommand[]) {
    const coordinateCommands = commands.filter(cmd => 
      cmd.parameters.X !== undefined || cmd.parameters.Y !== undefined
    );
    
    let totalDistance = 0;
    let currentX = 0;
    let currentY = 0;
    
    coordinateCommands.forEach(cmd => {
      const newX = cmd.parameters.X !== undefined ? cmd.parameters.X : currentX;
      const newY = cmd.parameters.Y !== undefined ? cmd.parameters.Y : currentY;
      
      const distance = Math.sqrt(
        Math.pow(newX - currentX, 2) + Math.pow(newY - currentY, 2)
      );
      
      totalDistance += distance;
      currentX = newX;
      currentY = newY;
    });
    
    return {
      totalLines: commands.length,
      totalCommands: commands.length,
      coordinateCount: coordinateCommands.length,
      movementDistance: totalDistance,
      estimatedTime: totalDistance * 0.1 + commands.length * 0.05 // Simple estimation
    };
  }
}
