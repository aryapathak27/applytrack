import axios, { type AxiosError } from 'axios';
import type { ApiErrorDetail } from '../types';

export const TOKEN_STORAGE_KEY = 'applytrack_jwt';

export class ApiClientError extends Error {
  public readonly status: number;
  public readonly code: string;
  public readonly details: ApiErrorDetail[];

  constructor(
    message: string,
    status = 500,
    code = 'UNKNOWN_ERROR',
    details: ApiErrorDetail[] = []
  ) {
    super(message);
    this.name = 'ApiClientError';
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

let unauthorizedHandler: (() => void) | null = null;

export function registerUnauthorizedHandler(handler: () => void): void {
  unauthorizedHandler = handler;
}

export const apiClient = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api',
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json'
  }
});

apiClient.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_STORAGE_KEY);
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

interface BackendErrorEnvelope {
  success?: false;
  error?: {
    code?: string;
    message?: string;
    details?: ApiErrorDetail[];
  };
}

export function extractApiError(err: unknown): ApiClientError {
  if (err instanceof ApiClientError) {
    return err;
  }
  if (axios.isAxiosError(err)) {
    const axiosErr = err as AxiosError<BackendErrorEnvelope>;
    const status = axiosErr.response?.status ?? 0;
    const envelope = axiosErr.response?.data?.error;

    if (envelope?.message) {
      return new ApiClientError(
        envelope.message,
        status,
        envelope.code ?? 'API_ERROR',
        envelope.details ?? []
      );
    }

    if (status === 0) {
      return new ApiClientError(
        'Cannot reach the ApplyTrack server. Make sure the API is running.',
        0,
        'NETWORK_ERROR'
      );
    }

    return new ApiClientError(
      axiosErr.message || 'Request failed',
      status,
      'HTTP_ERROR'
    );
  }

  if (err instanceof Error) {
    return new ApiClientError(err.message);
  }

  return new ApiClientError('An unexpected error occurred');
}

apiClient.interceptors.response.use(
  (response) => response,
  (error: AxiosError) => {
    const requestUrl = error.config?.url ?? '';
    const isAuthAttempt =
      requestUrl.includes('/auth/login') || requestUrl.includes('/auth/register');

    if (error.response?.status === 401 && !isAuthAttempt && unauthorizedHandler) {
      unauthorizedHandler();
    }

    return Promise.reject(extractApiError(error));
  }
);
