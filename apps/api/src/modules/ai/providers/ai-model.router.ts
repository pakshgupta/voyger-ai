import { Injectable } from '@nestjs/common';

import { AI_MODEL_CONFIG, AIModelConfig } from '../constants/ai-models.config';
import { AITask } from '../types/ai-task.types';

@Injectable()
export class AIModelRouter {
  getConfig(task: AITask): AIModelConfig {
    const config = AI_MODEL_CONFIG[task];

    if (!config) {
      throw new Error(`No AI model configuration found for task "${task}".`);
    }

    return config;
  }
}
