import { type User, type InsertUser, type McrFile, type InsertMcrFile, type Pattern, type InsertPattern, type Comparison, type InsertComparison, type SystemLog, type InsertSystemLog } from "@shared/schema";
import { randomUUID } from "crypto";

export interface IStorage {
  getUser(id: string): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  
  // MCR Files
  getMcrFile(id: string): Promise<McrFile | undefined>;
  getMcrFilesByUser(userId: string): Promise<McrFile[]>;
  createMcrFile(file: InsertMcrFile & { userId: string }): Promise<McrFile>;
  updateMcrFile(id: string, updates: Partial<McrFile>): Promise<McrFile | undefined>;
  deleteMcrFile(id: string): Promise<boolean>;
  
  // Patterns
  getPatternsByFile(mcrFileId: string): Promise<Pattern[]>;
  createPattern(pattern: InsertPattern): Promise<Pattern>;
  
  // Comparisons
  getComparisonsByUser(userId: string): Promise<Comparison[]>;
  createComparison(comparison: InsertComparison & { userId: string }): Promise<Comparison>;
  
  // System Logs
  createSystemLog(log: InsertSystemLog & { userId?: string }): Promise<SystemLog>;
  getSystemLogsByUser(userId: string): Promise<SystemLog[]>;
}

export class MemStorage implements IStorage {
  private users: Map<string, User>;
  private mcrFiles: Map<string, McrFile>;
  private patterns: Map<string, Pattern>;
  private comparisons: Map<string, Comparison>;
  private systemLogs: Map<string, SystemLog>;

  constructor() {
    this.users = new Map();
    this.mcrFiles = new Map();
    this.patterns = new Map();
    this.comparisons = new Map();
    this.systemLogs = new Map();
  }

  async getUser(id: string): Promise<User | undefined> {
    return this.users.get(id);
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    return Array.from(this.users.values()).find(
      (user) => user.username === username,
    );
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const id = randomUUID();
    const user: User = { ...insertUser, id };
    this.users.set(id, user);
    return user;
  }

  async getMcrFile(id: string): Promise<McrFile | undefined> {
    return this.mcrFiles.get(id);
  }

  async getMcrFilesByUser(userId: string): Promise<McrFile[]> {
    return Array.from(this.mcrFiles.values()).filter(file => file.userId === userId);
  }

  async createMcrFile(file: InsertMcrFile & { userId: string }): Promise<McrFile> {
    const id = randomUUID();
    const mcrFile: McrFile = {
      ...file,
      id,
      processedContent: null,
      uploadedAt: new Date(),
      processedAt: null,
      status: "pending"
    };
    this.mcrFiles.set(id, mcrFile);
    return mcrFile;
  }

  async updateMcrFile(id: string, updates: Partial<McrFile>): Promise<McrFile | undefined> {
    const existing = this.mcrFiles.get(id);
    if (!existing) return undefined;
    
    const updated = { ...existing, ...updates };
    this.mcrFiles.set(id, updated);
    return updated;
  }

  async deleteMcrFile(id: string): Promise<boolean> {
    return this.mcrFiles.delete(id);
  }

  async getPatternsByFile(mcrFileId: string): Promise<Pattern[]> {
    return Array.from(this.patterns.values()).filter(pattern => pattern.mcrFileId === mcrFileId);
  }

  async createPattern(pattern: InsertPattern): Promise<Pattern> {
    const id = randomUUID();
    const newPattern: Pattern = {
      ...pattern,
      id,
      optimizationSuggestion: pattern.optimizationSuggestion || null,
      potentialImprovement: pattern.potentialImprovement || null,
      detectedAt: new Date()
    };
    this.patterns.set(id, newPattern);
    return newPattern;
  }

  async getComparisonsByUser(userId: string): Promise<Comparison[]> {
    return Array.from(this.comparisons.values()).filter(comp => comp.userId === userId);
  }

  async createComparison(comparison: InsertComparison & { userId: string }): Promise<Comparison> {
    const id = randomUUID();
    const newComparison: Comparison = {
      ...comparison,
      id,
      createdAt: new Date()
    };
    this.comparisons.set(id, newComparison);
    return newComparison;
  }

  async createSystemLog(log: InsertSystemLog & { userId?: string }): Promise<SystemLog> {
    const id = randomUUID();
    const systemLog: SystemLog = {
      ...log,
      id,
      details: log.details || null,
      userId: log.userId || null,
      timestamp: new Date()
    };
    this.systemLogs.set(id, systemLog);
    return systemLog;
  }

  async getSystemLogsByUser(userId: string): Promise<SystemLog[]> {
    return Array.from(this.systemLogs.values()).filter(log => log.userId === userId);
  }
}

export const storage = new MemStorage();
