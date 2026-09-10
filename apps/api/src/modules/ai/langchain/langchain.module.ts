import { Module } from '@nestjs/common';
import { LangChainLLMService } from './llm/langchain-llm.service';

@Module({
  providers: [LangChainLLMService],
  exports: [LangChainLLMService],
})
export class LangChainModule {}
