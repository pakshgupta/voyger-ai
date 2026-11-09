import { HydratedDocument, InferSchemaType, Schema } from 'mongoose';
import { applyBaseSchema } from '../../common/database';
import { AuthProvider, UserRole, UserStatus } from './user.enums';

const UserSchema = new Schema(
  {
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },

    passwordHash: {
      type: String,
      default: null,
      select: false,
    },

    provider: {
      type: String,
      enum: Object.values(AuthProvider),
      default: AuthProvider.EMAIL,
      index: true,
    },

    role: {
      type: String,
      enum: Object.values(UserRole),
      default: UserRole.USER,
    },

    status: {
      type: String,
      enum: Object.values(UserStatus),
      default: UserStatus.PENDING,
      index: true,
    },

    emailVerified: {
      type: Boolean,
      default: false,
    },

    emailVerifiedAt: {
      type: Date,
      default: null,
    },

    lastLoginAt: {
      type: Date,
      default: null,
    },

    lastPasswordChangedAt: {
      type: Date,
      default: null,
    },

    /** Free AI uses spent (see common/ai-quota); admins aren't counted. */
    aiUsesConsumed: {
      type: Number,
      default: 0,
      min: 0,
    },
  },
  {
    collection: 'users',
  },
);

applyBaseSchema(UserSchema);

UserSchema.index(
  {
    email: 1,
  },
  {
    unique: true,
  },
);

UserSchema.index({
  provider: 1,
  email: 1,
});

export type User = InferSchemaType<typeof UserSchema>;
export type UserDocument = HydratedDocument<User>;
export { UserSchema };
