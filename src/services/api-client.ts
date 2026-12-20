import { ApiError } from "@/services/api-error";
import type { ApiProblemDetails } from "@/types/api";
import {
  clearAuthSessionForToken,
  readAuthSession,
} from "@/features/auth/api/auth-storage";
import {
  notifyUnauthorized,
  renewExpiredAccessToken,
} from "@/features/auth/api/auth-events";

// export const API_BASE_URL = (
//   import.meta.env.VITE_API_BASE_URL || "http://localhost:5067"
// ).replace(/\/+$/, "");

export const API_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL ||
  (import.meta.env.PROD ? window.location.origin : "http://localhost:5067")
).replace(/\/+$/, "");

type ApiRequestOptions = Omit<RequestInit, "body"> & {
  body?: unknown;
  /**
   * Explicit bearer token. `null` disables the stored-token fallback, which is
   * what unauthenticated endpoints such as login need.
   */
  token?: string | null;
  /**
   * Set for requests where a 401 is a normal outcome (for example, invalid
   * login credentials) rather than proof of an expired session.
   */
  suppressUnauthorizedEvent?: boolean;
};

export type ApiDownloadResult = {
  blob: Blob;
  fileName: string | null;
};

type BuiltRequest = {
  url: string;
  init: RequestInit;
  accessToken: string | null;
  suppressUnauthorizedEvent: boolean;
};

function getErrorMessage(payload: unknown, fallback: string): string {
  if (typeof payload === "string" && payload.trim()) {
    return payload;
  }

  if (payload && typeof payload === "object") {
    const error = payload as ApiProblemDetails & {
      message?: unknown;
    };

    if (typeof error.message === "string" && error.message.trim()) {
      return error.message;
    }

    if (typeof error.detail === "string" && error.detail.trim()) {
      return error.detail;
    }

    if (typeof error.title === "string" && error.title.trim()) {
      return error.title;
    }

    if (error.errors && typeof error.errors === "object") {
      const firstError = Object.values(error.errors)
        .flat()
        .find(
          (value): value is string =>
            typeof value === "string" && Boolean(value.trim()),
        );

      if (firstError) {
        return firstError;
      }
    }
  }

  return fallback;
}

function buildRequest(path: string, options: ApiRequestOptions): BuiltRequest {
  const {
    token,
    body,
    headers: customHeaders,
    suppressUnauthorizedEvent,
    ...requestOptions
  } = options;

  const headers = new Headers(customHeaders);
  headers.set("Accept", "application/json");

  const isFormDataBody =
    typeof FormData !== "undefined" && body instanceof FormData;

  if (body !== undefined && !isFormDataBody) {
    headers.set("Content-Type", "application/json");
  }

  const accessToken: string | null =
    token === undefined ? (readAuthSession()?.accessToken ?? null) : token;

  if (accessToken) {
    headers.set("Authorization", `Bearer ${accessToken}`);
  }

  return {
    url: `${API_BASE_URL}${path.startsWith("/") ? path : `/${path}`}`,
    init: {
      ...requestOptions,
      headers,
      body:
        body === undefined
          ? undefined
          : isFormDataBody
            ? (body as FormData)
            : JSON.stringify(body),
    },
    accessToken,
    suppressUnauthorizedEvent: Boolean(suppressUnauthorizedEvent),
  };
}

async function executeFetch(url: string, init: RequestInit): Promise<Response> {
  try {
    return await fetch(url, init);
  } catch (error) {
    if (error instanceof ApiError) throw error;

    throw new ApiError(
      "Unable to connect to the API. Check that the backend is running and accessible.",
      0,
      error,
    );
  }
}

async function sendRequest(path: string, options: ApiRequestOptions) {
  const session =
    options.token === undefined && !options.suppressUnauthorizedEvent
      ? readAuthSession(true)
      : null;
  let request = buildRequest(path, options);
  const expiresAt = Date.parse(session?.expiresAtUtc ?? "");
  const sessionId = session?.sessionId;

  if (!request.accessToken && sessionId && expiresAt <= Date.now()) {
    const token = await renewExpiredAccessToken(sessionId);
    if (!token)
      throw new ApiError("Your session has ended. Please sign in again.", 401);
    request = buildRequest(path, { ...options, token });
  }

  let response = await executeFetch(request.url, request.init);
  if (
    response.status === 401 &&
    sessionId &&
    request.accessToken === session?.accessToken &&
    expiresAt <= Date.now()
  ) {
    // The original bearer token expired while the request was in flight.
    const token = await renewExpiredAccessToken(sessionId);
    if (token && token !== request.accessToken) {
      request = buildRequest(path, { ...options, token });
      response = await executeFetch(request.url, request.init);
    }
  }

  return { request, response };
}

function handleUnauthorized(
  response: Response,
  accessToken: string | null,
  suppressUnauthorizedEvent: boolean,
) {
  if (response.status === 401 && accessToken && !suppressUnauthorizedEvent) {
    // The backend rejected a token we sent, so the session is expired or
    // revoked. 403 is deliberately ignored: the user is authenticated but
    // lacks authorization, which is not a session problem.
    clearAuthSessionForToken(accessToken);
    notifyUnauthorized(accessToken);
  }
}

function parseJsonOrText(responseText: string): unknown {
  if (!responseText) return undefined;

  try {
    return JSON.parse(responseText);
  } catch {
    return responseText;
  }
}

function parseFileName(header: string | null): string | null {
  if (!header) return null;

  const utf8Match = /filename\*=UTF-8''([^;]+)/i.exec(header);

  if (utf8Match?.[1]) {
    const value = utf8Match[1].trim();

    try {
      return decodeURIComponent(value);
    } catch {
      return value;
    }
  }

  const filenameMatch = /filename="?([^";]+)"?/i.exec(header);
  return filenameMatch?.[1]?.trim() ?? null;
}

export async function apiRequest<T>(
  path: string,
  options: ApiRequestOptions = {},
): Promise<T> {
  const { request, response } = await sendRequest(path, options);

  if (response.status === 204) {
    return undefined as T;
  }

  const payload = parseJsonOrText(await response.text());

  if (!response.ok) {
    handleUnauthorized(
      response,
      request.accessToken,
      request.suppressUnauthorizedEvent,
    );

    throw new ApiError(
      getErrorMessage(
        payload,
        `API request failed with status ${response.status}.`,
      ),
      response.status,
      payload,
    );
  }

  return payload as T;
}

/**
 * Downloads a binary response (for example an .xlsx export) while keeping the
 * same bearer-token, 401 and error-message handling as `apiRequest`.
 */
export async function apiDownload(
  path: string,
  options: ApiRequestOptions = {},
): Promise<ApiDownloadResult> {
  const { request, response } = await sendRequest(path, options);

  if (!response.ok) {
    let responseText = "";

    try {
      responseText = await response.text();
    } catch {
      // Ignore unreadable error bodies and fall back to the status message.
    }

    const payload = parseJsonOrText(responseText);

    handleUnauthorized(
      response,
      request.accessToken,
      request.suppressUnauthorizedEvent,
    );

    throw new ApiError(
      getErrorMessage(
        payload,
        `API request failed with status ${response.status}.`,
      ),
      response.status,
      payload,
    );
  }

  return {
    blob: await response.blob(),
    fileName: parseFileName(
      response.headers?.get("Content-Disposition") ?? null,
    ),
  };
}
