import { Types } from 'mongoose';

export enum ActorType {
  USER = 'user',
  AI = 'ai',
  SYSTEM = 'system',
  WORKER = 'worker',
  ADMIN = 'admin',
  INTEGRATION = 'integration',
}

export interface Actor {
  type: ActorType;
  id?: Types.ObjectId;
  name?: string;
}
