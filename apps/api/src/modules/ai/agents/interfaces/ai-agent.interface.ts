export interface AIAgent<TInput, TOutput> {
  execute(input: TInput): Promise<TOutput>;
}
