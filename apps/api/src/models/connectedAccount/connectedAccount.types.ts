import { Types } from "mongoose";
import { BaseEntity } from "../../common/database";
import {
  ConnectedAccountProvider,
  ConnectedAccountStatus,
} from "./connectedAccount.enums";

export interface ConnectedAccount extends BaseEntity {
  userId: Types.ObjectId;
  provider: ConnectedAccountProvider;
  providerAccountId: string;
  email?: string | null;
  status: ConnectedAccountStatus;
  connectedAt: Date;
  lastSyncedAt?: Date | null;
  scopes: string[];
  metadata: Record<string, unknown>;
}
