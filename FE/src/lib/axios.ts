import axios, {
  AxiosError,
  AxiosInstance,
  AxiosRequestConfig,
  AxiosResponse,
  InternalAxiosRequestConfig,
} from "axios";

// ------------------------
// Types
// ------------------------
export type ApiError = {
  status: number | null;
  code?: string | number;
  message: string;
  details?: unknown;
  url?: string;
  method?: string;
};

export type ApiResponse<T> = T;

// ------------------------
// Runtime options & helpers
// ------------------------
const BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL || "";
const DEFAULT_TIMEOUT_MS = Number(
  process.env.NEXT_PUBLIC_API_TIMEOUT_MS || 30000
);
const WITH_CREDENTIALS =
  String(process.env.NEXT_PUBLIC_API_WITH_CREDENTIALS || "false") === "true";
const MAX_RETRIES = Number(process.env.NEXT_PUBLIC_API_MAX_RETRIES || 2);

let authToken: string | null = null;
let tokenRefresher: (() => Promise<string | null>) | null = null;

export function setAuthToken(token: string | null) {
  authToken = token;
}

export function setTokenRefresher(fn: () => Promise<string | null>) {
  tokenRefresher = fn;
}

function generateRequestId() {
  if (
    typeof crypto !== "undefined" &&
    typeof crypto.randomUUID === "function"
  ) {
    return crypto.randomUUID();
  }
  // Fallback if crypto.randomUUID is unavailable
  return `${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function delay(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function shouldRetry(error: AxiosError, retryCount: number): boolean {
  const status = error.response?.status ?? null;
  if (retryCount >= MAX_RETRIES) return false;
  // Retry on network errors, timeouts, and 5xx responses
  if (error.code === "ECONNABORTED") return true;
  if (status && status >= 500) return true;
  return false;
}

// ------------------------
// Axios instance
// ------------------------
export const apiClient: AxiosInstance = axios.create({
  baseURL: BASE_URL,
  timeout: DEFAULT_TIMEOUT_MS,
  withCredentials: WITH_CREDENTIALS,
  headers: {
    "Content-Type": "application/json",
    Accept: "application/json",
  },
});

// ------------------------
// Interceptors
// ------------------------
apiClient.interceptors.request.use(
  (config: InternalAxiosRequestConfig) => {
    // Attach auth token if present
    if (authToken) {
      config.headers = config.headers ?? {};
      config.headers.Authorization = `Bearer ${authToken}`;
    }
    // Attach an id for tracing
    (config.headers as Record<string, string>)["X-Request-Id"] =
      generateRequestId();

    // Basic dev logging
    if (process.env.NODE_ENV !== "production") {
      // eslint-disable-next-line no-console
      console.debug(
        "[API] →",
        config.method?.toUpperCase(),
        config.baseURL
          ? new URL(config.url ?? "", config.baseURL).toString()
          : config.url,
        config.params || ""
      );
    }

    // Initialize retry counter
    (config as any)._retryCount = (config as any)._retryCount ?? 0;
    (config as any)._hasRetriedAuth = (config as any)._hasRetriedAuth ?? false;
    return config;
  },
  (error) => Promise.reject(error)
);

apiClient.interceptors.response.use(
  (response: AxiosResponse) => {
    if (process.env.NODE_ENV !== "production") {
      // eslint-disable-next-line no-console
      console.debug("[API] ←", response.status, response.config.url);
    }
    return response;
  },
  async (error: AxiosError) => {
    const config = error.config as
      | (InternalAxiosRequestConfig & {
          _retryCount?: number;
          _hasRetriedAuth?: boolean;
        })
      | undefined;

    // Attempt token refresh once on 401 if a refresher is provided
    const status = error.response?.status;
    if (status === 401 && tokenRefresher && config && !config._hasRetriedAuth) {
      try {
        config._hasRetriedAuth = true;
        const newToken = await tokenRefresher();
        if (newToken) {
          setAuthToken(newToken);
          config.headers = config.headers ?? {};
          (
            config.headers as Record<string, string>
          ).Authorization = `Bearer ${newToken}`;
          return apiClient.request(config);
        }
      } catch {
        // fall through to error normalization
      }
    }

    // Retry with exponential backoff for network/5xx
    if (config) {
      const retryCount = config._retryCount ?? 0;
      if (shouldRetry(error, retryCount)) {
        const backoffMs = Math.min(1000 * Math.pow(2, retryCount), 8000);
        config._retryCount = retryCount + 1;
        await delay(backoffMs);
        return apiClient.request(config);
      }
    }

    // Normalize error
    const normalized: ApiError = {
      status: status ?? null,
      code: (error.response?.data as any)?.code ?? error.code,
      message:
        (error.response?.data as any)?.message ||
        error.message ||
        "Unexpected error occurred",
      details: (error.response?.data as any)?.details,
      url: error.config?.url,
      method: error.config?.method?.toUpperCase(),
    };
    return Promise.reject(normalized);
  }
);

// ------------------------
// Typed helpers that unwrap response.data
// ------------------------
export async function apiGet<T = unknown>(
  url: string,
  config?: AxiosRequestConfig
): Promise<ApiResponse<T>> {
  const res = await apiClient.get<T>(url, config);
  return res.data;
}

export async function apiPost<T = unknown, B = unknown>(
  url: string,
  body?: B,
  config?: AxiosRequestConfig
): Promise<ApiResponse<T>> {
  const res = await apiClient.post<T>(url, body, config);
  return res.data;
}

export async function apiPut<T = unknown, B = unknown>(
  url: string,
  body?: B,
  config?: AxiosRequestConfig
): Promise<ApiResponse<T>> {
  const res = await apiClient.put<T>(url, body, config);
  return res.data;
}

export async function apiPatch<T = unknown, B = unknown>(
  url: string,
  body?: B,
  config?: AxiosRequestConfig
): Promise<ApiResponse<T>> {
  const res = await apiClient.patch<T>(url, body, config);
  return res.data;
}

export async function apiDelete<T = unknown>(
  url: string,
  config?: AxiosRequestConfig
): Promise<ApiResponse<T>> {
  const res = await apiClient.delete<T>(url, config);
  return res.data;
}

// File download helper
export async function apiDownload(url: string, config?: AxiosRequestConfig) {
  const res = await apiClient.get<Blob>(url, {
    ...config,
    responseType: "blob",
  });
  return res.data;
}

export default apiClient;
