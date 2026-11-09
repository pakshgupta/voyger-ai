import { Types } from 'mongoose';
import { Actor } from './actor.types';

export interface BaseEntity {
  _id: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
  createdByActor: Actor;
  updatedByActor: Actor;
  isDeleted: boolean;
  deletedAt: Date | null;
  version: number;
  metaData: Record<string, unknown>;
}
