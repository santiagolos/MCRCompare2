import { sql } from "drizzle-orm";
import { pgTable, text, varchar, timestamp, integer, decimal, jsonb, boolean } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  username: text("username").notNull().unique(),
  password: text("password").notNull(),
});

export const mcrFiles = pgTable("mcr_files", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id),
  fileName: text("file_name").notNull(),
  originalContent: text("original_content").notNull(),
  processedContent: text("processed_content"),
  fileSize: integer("file_size").notNull(),
  mcrType: text("mcr_type").notNull(), // drilling, milling, cutting
  uploadedAt: timestamp("uploaded_at").defaultNow(),
  processedAt: timestamp("processed_at"),
  status: text("status").notNull().default("pending"), // pending, processing, completed, error
});

export const patterns = pgTable("patterns", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  mcrFileId: varchar("mcr_file_id").notNull().references(() => mcrFiles.id),
  patternType: text("pattern_type").notNull(), // repetitive, coordinate_cluster, timing, text
  description: text("description").notNull(),
  confidence: decimal("confidence", { precision: 5, scale: 2 }).notNull(),
  lineNumbers: jsonb("line_numbers").notNull(), // array of line numbers
  optimizationSuggestion: text("optimization_suggestion"),
  potentialImprovement: decimal("potential_improvement", { precision: 5, scale: 2 }),
  detectedAt: timestamp("detected_at").defaultNow(),
});

export const comparisons = pgTable("comparisons", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id),
  fileAId: varchar("file_a_id").notNull().references(() => mcrFiles.id),
  fileBId: varchar("file_b_id").notNull().references(() => mcrFiles.id),
  results: jsonb("results").notNull(), // comparison results object
  createdAt: timestamp("created_at").defaultNow(),
});

export const systemLogs = pgTable("system_logs", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").references(() => users.id),
  action: text("action").notNull(),
  details: jsonb("details"),
  timestamp: timestamp("timestamp").defaultNow(),
});

export const insertUserSchema = createInsertSchema(users).pick({
  username: true,
  password: true,
});

export const insertMcrFileSchema = createInsertSchema(mcrFiles).pick({
  fileName: true,
  originalContent: true,
  fileSize: true,
  mcrType: true,
});

export const insertPatternSchema = createInsertSchema(patterns).pick({
  mcrFileId: true,
  patternType: true,
  description: true,
  confidence: true,
  lineNumbers: true,
  optimizationSuggestion: true,
  potentialImprovement: true,
});

export const insertComparisonSchema = createInsertSchema(comparisons).pick({
  fileAId: true,
  fileBId: true,
  results: true,
});

export const compareFilesRequestSchema = createInsertSchema(comparisons).pick({
  fileAId: true,
  fileBId: true,
});

export const insertSystemLogSchema = createInsertSchema(systemLogs).pick({
  action: true,
  details: true,
});

export type User = typeof users.$inferSelect;
export type InsertUser = z.infer<typeof insertUserSchema>;
export type McrFile = typeof mcrFiles.$inferSelect;
export type InsertMcrFile = z.infer<typeof insertMcrFileSchema>;
export type Pattern = typeof patterns.$inferSelect;
export type InsertPattern = z.infer<typeof insertPatternSchema>;
export type Comparison = typeof comparisons.$inferSelect;
export type InsertComparison = z.infer<typeof insertComparisonSchema>;
export type SystemLog = typeof systemLogs.$inferSelect;
export type InsertSystemLog = z.infer<typeof insertSystemLogSchema>;
