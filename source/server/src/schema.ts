import { integer, sqliteTable, text } from "drizzle-orm/sqlite-core";

export const rebuildRequests = sqliteTable("rebuild_requests", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  siteUrl: text("site_url").notNull(),
  niche: text("niche").notNull(),
  status: text("status", {
    enum: ["brief-pending", "brief-ready", "approved", "rebuilding", "ready", "failed", "rejected"],
  }).notNull().default("brief-pending"),
  captureJson: text("capture_json"),
  referencesJson: text("references_json"),
  briefText: text("brief_text"),
  designEngineJson: text("design_engine_json"),
  finishGateJson: text("finish_gate_json"),
  approvedAt: integer("approved_at", { mode: "timestamp_ms" }),
  approvalNote: text("approval_note"),
  rejectedAt: integer("rejected_at", { mode: "timestamp_ms" }),
  rejectionReason: text("rejection_reason"),
  deliveryUrl: text("delivery_url"),
  verifyScore: integer("verify_score"),
  verifyNotes: text("verify_notes"),
  failureReason: text("failure_reason"),
  createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull().$defaultFn(() => new Date()),
  updatedAt: integer("updated_at", { mode: "timestamp_ms" }).notNull().$defaultFn(() => new Date()),
});

export const jobs = sqliteTable("jobs", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  rebuildId: integer("rebuild_id").notNull(),
  type: text("type", { enum: ["brief", "rebuild"] }).notNull(),
  status: text("status", { enum: ["queued", "claimed", "done", "failed"] }).notNull().default("queued"),
  createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull().$defaultFn(() => new Date()),
  claimedAt: integer("claimed_at", { mode: "timestamp_ms" }),
  completedAt: integer("completed_at", { mode: "timestamp_ms" }),
  failureReason: text("failure_reason"),
});
