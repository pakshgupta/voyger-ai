export interface AIAgent<TInput, TOutput> {
  execute(userId: string, input: TInput): Promise<TOutput>;
}
