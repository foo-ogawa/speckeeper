import type {
  AcceptanceCriteriaResult,
  ImpactExplainResult,
  RequirementAuditResult,
  TraceLinkResult,
} from "../generated/dsl/handoffs.js";

// @implements LLM-1211
export type TaskId =
  | "audit-requirement-quality"
  | "propose-trace-links"
  | "explain-impact-result"
  | "propose-acceptance-criteria";

/** The result handoff of an LLM command's task */
// @implements LLM-1211
export type AgentTaskResult = RequirementAuditResult | TraceLinkResult | ImpactExplainResult | AcceptanceCriteriaResult;

// @implements LLM-1211
export interface AuditConfig {
  adapter?: string;
  model?: string;
  temperature?: number;
}

// @implements LLM-1211
export interface AuditOptions {
  /** Minimum severity that causes a non-zero exit: warning, error or critical */
  failOn?: string;
  logFile?: string;
  showPrompt?: boolean;
}

// @implements LLM-1211
export interface AuditRunResult {
  taskId: TaskId;
  /** The task's result, validated against its result handoff */
  data: AgentTaskResult | null;
  raw: string;
  prompt: string;
  status: "success" | "error" | "escalation" | "validation_error";
  errorMessage?: string;
  followUpsUsed: number;
  retriesUsed: number;
}
