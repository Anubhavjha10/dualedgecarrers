import {
  clearAuthSession,
  getAccessToken,
  getRefreshToken,
  updateStoredTokens,
} from "@/lib/services/auth-storage";

export const API_BASE_URL =
  typeof window !== "undefined" && process.env.NEXT_PUBLIC_DIRECT_API !== "true"
    ? ""
    : (process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8080").replace(
        /\/+$/,
        ""
      );

export interface ApiResponse<T> {
  success: boolean;
  message: string;
  data: T;
  timestamp: string;
}

export interface ApiErrorResponse {
  status: number;
  error: string;
  message: string;
  path: string;
  validationErrors?: Record<string, string>;
  timestamp: string;
}

export interface ApiRequestOptions extends RequestInit {
  skipAuth?: boolean;
  skipRefresh?: boolean;
}

export class ApiClientError extends Error {
  status: number;
  validationErrors?: Record<string, string>;

  constructor(
    message: string,
    status: number,
    validationErrors?: Record<string, string>
  ) {
    super(message);
    this.name = "ApiClientError";
    this.status = status;
    this.validationErrors = validationErrors;
  }
}

interface RefreshTokenApiPayload {
  accessToken: string;
  refreshToken: string;
  user: {
    id: string;
    fullName: string;
    email: string;
    role: "ADMIN" | "STAFF" | "STUDENT";
    status: "ACTIVE" | "INACTIVE";
    phone: string;
    createdAt: string;
  };
}

let refreshInFlight: Promise<string | null> | null = null;

function extractErrorMessage(
  payload: Partial<ApiErrorResponse> | null,
  fallbackStatus: number
): string {
  if (!payload) {
    return `Request failed with status ${fallbackStatus}`;
  }
  const validationValues = payload.validationErrors
    ? Object.values(payload.validationErrors).filter(Boolean)
    : [];
  if (validationValues.length > 0) {
    return `${payload.message || "Validation failed"}: ${validationValues.join(", ")}`;
  }
  return payload.message || payload.error || `Request failed with status ${fallbackStatus}`;
}

async function parseJsonSafe(res: Response): Promise<unknown> {
  const text = await res.text();
  if (!text) return null;
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}

async function performRefresh(): Promise<string | null> {
  const refreshToken = getRefreshToken();

  if (!refreshInFlight) {
    refreshInFlight = (async () => {
      try {
        const res = await fetch(`${API_BASE_URL}/api/v1/auth/refresh`, {
          method: "POST",
          credentials: "include",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(refreshToken ? { refreshToken } : {}),
        });

        if (!res.ok) {
          clearAuthSession();
          return null;
        }

        const json = (await parseJsonSafe(res)) as ApiResponse<RefreshTokenApiPayload> | null;
        const data = json?.data;
        if (!data?.accessToken && !res.ok) {
          clearAuthSession();
          return null;
        }

        if (data?.accessToken && data?.refreshToken) {
          updateStoredTokens({
            accessToken: data.accessToken,
            refreshToken: data.refreshToken,
            user: data.user
              ? {
                  id: data.user.id,
                  fullName: data.user.fullName,
                  email: data.user.email,
                  mobile: data.user.phone,
                  whatsapp: data.user.phone,
                  role: data.user.role === "STUDENT" ? "student" : "admin",
                  interestedStream: "Engineering",
                  isActive: data.user.status === "ACTIVE",
                  createdAt: data.user.createdAt
                    ? data.user.createdAt.split("T")[0]
                    : new Date().toISOString().split("T")[0],
                }
              : undefined,
          });
        }

        return data?.accessToken ?? "__cookie_refreshed__";
      } catch {
        return null;
      } finally {
        refreshInFlight = null;
      }
    })();
  }

  return refreshInFlight;
}

/**
 * Performs a request to endpoints returning raw DTO JSON (e.g. /api/razorpay-key, /api/create-order).
 * Automatically injects JWT Authorization header and retries once on 401 via refresh token rotation.
 */
export async function apiRequest<T>(
  path: string,
  options?: ApiRequestOptions
): Promise<T> {
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  const url = `${API_BASE_URL}${normalizedPath}`;
  const { skipAuth, skipRefresh, headers, ...fetchOptions } = options ?? {};

  const buildHeaders = (tokenOverride?: string | null): HeadersInit => {
    const rawToken =
      tokenOverride !== undefined
        ? tokenOverride === "__cookie_refreshed__"
          ? null
          : tokenOverride
        : skipAuth
          ? null
          : getAccessToken();
    return {
      "Content-Type": "application/json",
      ...(rawToken ? { Authorization: `Bearer ${rawToken}` } : {}),
      ...headers,
    };
  };

  let res = await fetch(url, {
    credentials: "include",
    ...fetchOptions,
    headers: buildHeaders(),
  });

  if (res.status === 401 && !skipAuth && !skipRefresh) {
    const newAccessToken = await performRefresh();
    if (newAccessToken) {
      res = await fetch(url, {
        credentials: "include",
        ...fetchOptions,
        headers: buildHeaders(newAccessToken),
      });
    }
  }

  const body = await parseJsonSafe(res);

  if (!res.ok) {
    const errPayload = (body ?? null) as Partial<ApiErrorResponse> | null;
    throw new ApiClientError(
      extractErrorMessage(errPayload, res.status),
      res.status,
      errPayload?.validationErrors
    );
  }

  return body as T;
}

/**
 * Performs a request to /api/v1/* endpoints wrapped in Spring Boot's ApiResponse<T>.
 */
export async function apiV1Request<T>(
  path: string,
  options?: ApiRequestOptions
): Promise<T> {
  const wrapped = await apiRequest<ApiResponse<T>>(path, options);
  return wrapped.data;
}
