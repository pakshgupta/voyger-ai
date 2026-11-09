import { MemorySaver, type BaseCheckpointSaver } from '@langchain/langgraph';
import { MongoDBSaver } from '@langchain/langgraph-checkpoint-mongodb';
import { Logger } from '@nestjs/common';
import type { Connection } from 'mongoose';

/** A run nobody touches for this long is dropped (abandoned in a tab). */
export const PLANNER_RUN_TTL_SECONDS = 2 * 24 * 60 * 60;

type MongoClientOf = ConstructorParameters<typeof MongoDBSaver>[0]['client'];

/**
 * Where planner runs are kept between steps. MongoDB, so a run survives a
 * restart or a redeploy and can be picked up where it stopped; documents
 * expire after two days of inactivity. Uses the app's own Mongoose
 * connection rather than opening a second pool.
 *
 * Falls back to memory only if MongoDB can't be prepared, so planning
 * still works (runs are then lost on restart, as before).
 */
export async function createPlannerCheckpointer(
  connection: Connection,
): Promise<BaseCheckpointSaver> {
  const logger = new Logger('PlannerCheckpointer');

  try {
    const saver = new MongoDBSaver({
      // Mongoose's driver is a newer major than the saver is typed for; the
      // calls it makes (find, upsert, bulk write, indexes) are the same.
      client: connection.getClient() as unknown as MongoClientOf,
      dbName: connection.db?.databaseName,
      checkpointCollectionName: 'planner_checkpoints',
      checkpointWritesCollectionName: 'planner_checkpoint_writes',
      ttl: PLANNER_RUN_TTL_SECONDS,
    });
    const errors = await saver.setup();

    if (errors.length) {
      logger.warn(
        `Planner checkpoint indexes not all created: ${errors.map((e) => String(e)).join('; ')}`,
      );
    }

    return saver;
  } catch (error) {
    logger.error(
      `Planner runs will be kept in memory: ${error instanceof Error ? error.message : String(error)}`,
    );
    return new MemorySaver();
  }
}
