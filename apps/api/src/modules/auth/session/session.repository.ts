import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { BaseRepository } from 'src/common/database/base.repository';
import { SessionStatus } from 'src/models/session/session.enums';
import { SessionDocument } from 'src/models/session/session.model';

@Injectable()
export class SessionRepository extends BaseRepository<SessionDocument> {
  constructor(
    @InjectModel('Session')
    private readonly sessionModel: Model<SessionDocument>,
  ) {
    super(sessionModel);
  }

  findActiveById(id: string) {
    return this.sessionModel
      .findOne({
        _id: id,
        status: SessionStatus.ACTIVE,
        expiresAt: { $gt: new Date() },
        isDeleted: false,
      })
      .exec();
  }

  revokeById(id: string) {
    return this.sessionModel
      .updateOne({ _id: id }, { status: SessionStatus.REVOKED })
      .exec();
  }

  revokeAllForUser(userId: string) {
    return this.sessionModel
      .updateMany(
        { userId, status: SessionStatus.ACTIVE },
        { status: SessionStatus.REVOKED },
      )
      .exec();
  }
}
