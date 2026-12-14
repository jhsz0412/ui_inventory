import { ApiError } from "@/services/api-error";
import type { ApiProblemDetails } from "@/types/api";
import {
  clearAuthSessionForToken,
  readAuthSession,
} from "@/features/auth/api/auth-storage";
import { notifyUnauthorized } from "@/features/auth/api/auth-events";

const API_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL || "http://localhost:5067"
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

export async function apiRequest<T>(
  path: string,
  options: ApiRequestOptions = {},
): Promise<T> {
  const {
    token,
    body,
    headers: customHeaders,
    suppressUnauthorizedEvent,
    ...requestOptions
  } = options;

  const headers = new Headers(customHeaders);
  headers.set("Accept", "application/json");

  if (body !== undefined) {
    headers.set("Content-Type", "application/json");
  }

  const accessToken =
    token === undefined ? readAuthSession()?.accessToken : token;

  if (accessToken) {
    headers.set("Authorization", `Bearer ${accessToken}`);
  }

  let response: Response;

  try {
    response = await fetch(
      `${API_BASE_URL}${path.startsWith("/") ? path : `/${path}`}`,
      {
        ...requestOptions,
        headers,
        body: body === undefined ? undefined : JSON.stringify(body),
      },
    );
  } catch (error) {
    if (error instanceof ApiError) throw error;

    throw new ApiError(
      "Unable to connect to the API. Check that the backend is running and accessible.",
      0,
      error,
    );
  }

  if (response.status === 204) {
    return undefined as T;
  }

  const responseText = await response.text();
  let payload: unknown;

  if (responseText) {
    try {
      payload = JSON.parse(responseText);
    } catch {
      payload = responseText;
    }
  }

  if (!response.ok) {
    if (
      response.status === 401 &&
      accessToken &&
      !suppressUnauthorizedEvent
    ) {
      // The backend rejected a token we sent, so the session is expired or
      // revoked. 403 is deliberately ignored: the user is authenticated but
      // lacks authorization, which is not a session problem.
      clearAuthSessionForToken(accessToken);
      notifyUnauthorized(accessToken);
    }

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
