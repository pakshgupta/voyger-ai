import { SetMetadata } from '@nestjs/common';

export const USES_AI = 'voyager:uses-ai';

/**
 * Marks a route that starts AI work: each call takes one of the account's
 * free AI uses (see AiQuotaInterceptor). Put it on the route a person
 * triggers, not on the model calls underneath, so one plan is one use.
 */
export const UsesAi = () => SetMetadata(USES_AI, true);
