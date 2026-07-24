import { HttpService } from '@nestjs/axios';
import { HttpException, Injectable, Logger } from '@nestjs/common';
import { AxiosError } from 'axios';
import { firstValueFrom } from 'rxjs';
import {
  DEFAULT_RETRY_COUNT,
  DEFAULT_RETRY_DELAY,
} from '../constants/http.constants';
import { ApiRequest } from '../interfaces/api-request.interface';
import { ApiResponse } from '../interfaces/api-response.interface';

@Injectable()
export class HttpClientService {
  private readonly logger = new Logger(HttpClientService.name);
  constructor(private readonly http: HttpService) {}

  async request<T>(config: ApiRequest): Promise<ApiResponse<T>> {
    const retries = config.retries ?? DEFAULT_RETRY_COUNT;
    let attempt = 0;
    while (attempt <= retries) {
      try {
        const response = await firstValueFrom(this.http.request<T>(config));

        return {
          success: true,
          status: response.status,
          data: response.data,
          headers: response.headers,
        };
      } catch (error) {
        attempt++;

        this.logger.warn(
          `HTTP ${config.method} ${config.url} failed (${attempt}/${retries + 1})`,
        );

        if (attempt > retries) {
          throw this.handleError(error);
        }

        const delay =
          (config.retryDelay ?? DEFAULT_RETRY_DELAY) * Math.pow(2, attempt - 1);
        const jitter = Math.random() * 250;
        await this.sleep(delay + jitter);
      }
    }

    throw new Error('Unexpected request failure');
  }

  async get<T>(url: string, config: ApiRequest = {}): Promise<ApiResponse<T>> {
    return this.request<T>({
      ...config,
      method: 'GET',
      url,
    });
  }

  async post<T>(
    url: string,
    body?: unknown,
    config: ApiRequest = {},
  ): Promise<ApiResponse<T>> {
    return this.request<T>({
      ...config,
      method: 'POST',
      url,
      data: body,
    });
  }

  async put<T>(
    url: string,
    body?: unknown,
    config: ApiRequest = {},
  ): Promise<ApiResponse<T>> {
    return this.request<T>({
      ...config,
      method: 'PUT',
      url,
      data: body,
    });
  }

  async patch<T>(
    url: string,
    body?: unknown,
    config: ApiRequest = {},
  ): Promise<ApiResponse<T>> {
    return this.request<T>({
      ...config,
      method: 'PATCH',
      url,
      data: body,
    });
  }

  async delete<T>(
    url: string,
    config: ApiRequest = {},
  ): Promise<ApiResponse<T>> {
    return this.request<T>({
      ...config,
      method: 'DELETE',
      url,
    });
  }

  private handleError(error: unknown): HttpException {
    const axiosError = error as AxiosError;

    this.logger.error(axiosError.message, axiosError.stack);

    return new HttpException(
      axiosError.response?.data ?? 'External API Error',
      axiosError.response?.status ?? 500,
    );
  }

  private sleep(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }
}
