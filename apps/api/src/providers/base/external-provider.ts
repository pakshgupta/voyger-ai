import { Logger } from '@nestjs/common';
import { ApiRequest, ApiResponse, HttpClientService } from '../../common/http';

export abstract class ExternalProvider {
  protected readonly logger = new Logger(this.constructor.name);
  constructor(protected readonly http: HttpClientService) {}

  protected async get<T>(
    url: string,
    config?: ApiRequest,
  ): Promise<ApiResponse<T>> {
    return await this.http.get<T>(url, config);
  }

  protected async post<T>(
    url: string,
    body: unknown,
    config?: ApiRequest,
  ): Promise<ApiResponse<T>> {
    return await this.http.post<T>(url, body, config);
  }

  protected async put<T>(
    url: string,
    body: unknown,
    config?: ApiRequest,
  ): Promise<ApiResponse<T>> {
    return await this.http.put<T>(url, body, config);
  }

  protected async delete<T>(
    url: string,
    config?: ApiRequest,
  ): Promise<ApiResponse<T>> {
    return await this.http.delete<T>(url, config);
  }
}
