import { InferSchemaType, Schema } from 'mongoose';

/**
 * A "rethink my day" proposal waiting for the traveler's answer. Stored in
 * MongoDB, not in memory, so accepting it works on any API instance and after
 * a redeploy. MongoDB deletes it once `expiresAt` passes.
 */
const RethinkProposalSchema = new Schema(
  {
    /** The proposal id (a UUID) the client sends back. */
    _id: { type: String, required: true },

    userId: { type: String, required: true },
    tripId: { type: String, required: true },
    dayId: { type: String, required: true },

    /** Minutes since midnight at the destination when it was proposed. */
    now: { type: Number, required: true },

    /** The RethinkProposal shown to the traveler. Written only by the server. */
    proposal: { type: Schema.Types.Mixed, required: true },

    expiresAt: { type: Date, required: true },
  },
  {
    collection: 'rethink_proposals',
    timestamps: true,
    minimize: false,
  },
);

RethinkProposalSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export type RethinkProposalDoc = InferSchemaType<
  typeof RethinkProposalSchema
> & { _id: string };
export { RethinkProposalSchema };
