export enum AIFailureType {
  TIMEOUT = 'timeout',
  RATE_LIMIT = 'rate_limit',
  NETWORK = 'network',
  AUTHENTICATION = 'authentication',
  INVALID_REQUEST = 'invalid_request',
  INVALID_RESPONSE = 'invalid_response',
  PROVIDER_ERROR = 'provider_error',
  UNKNOWN = 'unknown',
}

export interface AIFailure {
  type: AIFailureType;
  message: string;
  provider?: string;
  retryable: boolean;
  fallbackable: boolean;
}
