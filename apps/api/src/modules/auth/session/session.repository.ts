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

  /**
   * Replaces the refresh hash only if it is still `currentHash`: a
   * compare-and-swap, so of two refreshes with the same token exactly one
   * wins. Returns whether this call won.
   */
  async rotate(
    id: string,
    currentHash: string,
    nextHash: string,
    expiresAt: Date,
    now: Date,
  ) {
    const result = await this.sessionModel
      .updateOne(
        {
          _id: id,
          status: SessionStatus.ACTIVE,
          refreshTokenHash: currentHash,
          isDeleted: false,
        },
        {
          refreshTokenHash: nextHash,
          previousRefreshTokenHash: currentHash,
          rotatedAt: now,
          expiresAt,
          lastActiveAt: now,
        },
      )
      .exec();

    return result.modifiedCount === 1;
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
