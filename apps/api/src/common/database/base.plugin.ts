import { Schema } from "mongoose";

import { BaseSchemaFields } from "./base.schema";

export function applyBaseSchema(schema: Schema) {
  schema.add(BaseSchemaFields);
  schema.set("timestamps", true);
  schema.index({
    isDeleted: 1,
  });
  schema.index({
    createdAt: -1,
  });
  schema.index({
    updatedAt: -1,
  });
}
