import { Types } from 'mongoose';

export function toObjectId(value?: string | null): Types.ObjectId | null {
  if (!value) {
    return null;
  }

  return new Types.ObjectId(value);
}
