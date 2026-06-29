import { Pagination } from "./pagination";

export interface ApiResponse<T> {
  success: boolean;

  message: string;

  data: T;
}

export interface PaginatedResponse<T> {
  success: boolean;

  message: string;

  data: T[];

  pagination: Pagination;
}

export interface ApiError {
  success: false;

  message: string;

  errors?: unknown;
}
