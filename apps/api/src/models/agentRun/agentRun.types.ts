import { Types } from "mongoose";
import { BaseEntity } from "../../common/database";
import { AgentRunStatus, AgentType } from "./agentRun.enums";

export interface AgentRun extends BaseEntity {
  userId: Types.ObjectId;
  tripId?: Types.ObjectId | null;
  agent: AgentType;
  status: AgentRunStatus;
  startedAt: Date;
  finishedAt?: Date | null;
  inputTokens?: number;
  outputTokens?: number;
  latencyMs?: number;
  error?: string | null;
}
