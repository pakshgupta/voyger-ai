import { SetMetadata } from '@nestjs/common';
import { ZodSchema } from 'zod';

export const ZOD_SCHEMA = 'ZOD_SCHEMA';

export const UseZodSchema = (schema: ZodSchema) =>
  SetMetadata(ZOD_SCHEMA, schema);
