export interface ApiResponse<T> {
  success: boolean;
  status: number;
  data: T;
  headers: Record<string, unknown>;
}
