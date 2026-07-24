import { AxiosRequestConfig } from 'axios';

export interface ApiRequest<T = unknown> extends AxiosRequestConfig<T> {
  retries?: number;
  retryDelay?: number;
}
