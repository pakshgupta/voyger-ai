export type LangChainMessageRole = 'system' | 'user' | 'assistant';
export type LangChainMessage = {
  role: LangChainMessageRole;
  content: string;
};
