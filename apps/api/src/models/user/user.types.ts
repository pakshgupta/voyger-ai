import { BaseEntity } from "../../common/database";

import { AuthProvider, UserRole, UserStatus } from "./user.enums";

export interface User extends BaseEntity {
  email: string;
  passwordHash: string;
  provider: AuthProvider;
  role: UserRole;
  status: UserStatus;
  emqilVerified: boolean;
  emailVerifiedAt?: Date | null;
  lastLoginAt?: Date | null;
  lastPasswordChangeAt?: Date | null;
}
