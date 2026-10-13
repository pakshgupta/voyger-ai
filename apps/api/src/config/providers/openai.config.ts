import { envValue } from '../env-value';
import { registerAs } from '@nestjs/config';

export default registerAs('openai', () => ({
  apiKey: process.env.OPENAI_API_KEY,
  organization: process.env.OPENAI_ORGANIZATION,
  project: process.env.OPENAI_PROJECT,
  baseUrl: process.env.OPENAI_BASE_URL ?? 'https://api.openai.com/v1',
  model: envValue('OPENAI_MODEL') ?? 'gpt-5',
  embeddingModel:
    process.env.OPENAI_EMBEDDING_MODEL ?? 'text-embedding-3-large',
  timeout: Number(process.env.OPENAI_TIMEOUT ?? 120000),
}));
