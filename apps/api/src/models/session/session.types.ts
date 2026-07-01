import { Types } from "mongoose";
import { BaseEntity } from "../../common/database";
import { DeviceType, SessionStatus } from "./session.enums";

export interface Session extends BaseEntity {
  userId: Types.ObjectId;
  refreshTokenHash: string;
  deviceType: DeviceType;
  deviceName?: string | null;
  IpAddress?: string | null;
  userAgent?: string | null;
  status: SessionStatus;
  expiresAt: Date;
  lastActiveAt: Date;
}
