import { ENDPOINTS } from '../constants/endpoints';
import { ERROR_CODES } from '../constants/errors';
import { ApiErrorResponse, ApiResponse, NormalizedApiError } from '../types/api';

export interface HttpClientConfig {
  baseUrl: string;
  getAccessToken: () => string | null;
  getRefreshToken: () => string | null;
  onTokensRefreshed: (accessToken: string, refreshToken?: string) => void;
  onAuthExpired: () => void;
  getLanguage: () => string;
  getCurrency: () => string;
  getTimezone: () => string;
}

export interface RequestOptions extends Omit<RequestInit, 'body'> {
  body?: unknown;
  skipAuth?: boolean;
  query?: Record<string, string | number | boolean | undefined | null>;
}

export function createApiClient(config: HttpClientConfig) {
  let refreshPromise: Promise<string | null> | null = null;

  async function refreshAccessToken(): Promise<string | null> {
    if (refreshPromise) return refreshPromise;
    refreshPromise = (async () => {
      const refreshToken = config.getRefreshToken();
      if (!refreshToken) return null;
      try {
        const res = await fetch(`${config.baseUrl}${ENDPOINTS.AUTH.REFRESH_TOKEN}`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ refreshToken }),
        });
        if (!res.ok) return null;
        const json = (await res.json()) as ApiResponse<{
          accessToken: string;
          refreshToken?: string;
        }>;
        config.onTokensRefreshed(json.data.accessToken, json.data.refreshToken);
        return json.data.accessToken;
      } catch {
        return null;
      } finally {
        refreshPromise = null;
      }
    })();
    return refreshPromise;
  }

  function buildUrl(path: string, query?: RequestOptions['query']): string {
    const cleanBase = config.baseUrl.replace(/\/$/, '');
    const url = new URL(`${cleanBase}${path}`);
    if (query) {
      for (const [k, v] of Object.entries(query)) {
        if (v !== undefined && v !== null && v !== '') {
          url.searchParams.set(k, String(v));
        }
      }
    }
    return url.toString();
  }

  async function request<T>(path: string, options: RequestOptions = {}, isRetry = false): Promise<ApiResponse<T>> {
    const headers: Record<string, string> = {
      'Accept-Language': config.getLanguage(),
      'X-Currency': config.getCurrency(),
      'X-Timezone': config.getTimezone(),
      ...(options.headers as Record<string, string> | undefined),
    };

    const hasJsonBody = options.body !== undefined && !(options.body instanceof FormData);
    if (hasJsonBody && !headers['Content-Type']) {
      headers['Content-Type'] = 'application/json';
    }

    if (!options.skipAuth) {
      const token = config.getAccessToken();
      if (token) headers.Authorization = `Bearer ${token}`;
    }

    let response: Response;
    try {
      response = await fetch(buildUrl(path, options.query), {
        ...options,
        headers,
        body:
          options.body === undefined
            ? undefined
            : options.body instanceof FormData
              ? options.body
              : JSON.stringify(options.body),
      });
    } catch {
      throw new NormalizedApiError({
        code: ERROR_CODES.NETWORK_OFFLINE,
        message: 'Network unavailable. Please check your internet connection.',
        status: 0,
      });
    }

    if (response.status === 401 && !isRetry && !options.skipAuth) {
      const nextToken = await refreshAccessToken();
      if (nextToken) {
        return request<T>(path, options, true);
      }
      config.onAuthExpired();
    }

    const contentType = response.headers.get('content-type') ?? '';
    const payload = contentType.includes('application/json') ? await response.json() : null;

    if (!response.ok) {
      const errBody = payload as ApiErrorResponse | null;
      throw new NormalizedApiError({
        code: errBody?.error?.code ?? ERROR_CODES.SERVER_ERROR,
        message: errBody?.error?.message ?? `Request failed (${response.status})`,
        status: response.status,
        fieldErrors: errBody?.error?.fieldErrors,
        requestId: errBody?.requestId,
      });
    }

    return payload as ApiResponse<T>;
  }

  return {
    get: <T>(path: string, options?: RequestOptions) => request<T>(path, { ...options, method: 'GET' }),
    post: <T>(path: string, body?: unknown, options?: RequestOptions) =>
      request<T>(path, { ...options, method: 'POST', body }),
    patch: <T>(path: string, body?: unknown, options?: RequestOptions) =>
      request<T>(path, { ...options, method: 'PATCH', body }),
    put: <T>(path: string, body?: unknown, options?: RequestOptions) =>
      request<T>(path, { ...options, method: 'PUT', body }),
    delete: <T>(path: string, options?: RequestOptions) =>
      request<T>(path, { ...options, method: 'DELETE' }),
  };
}
