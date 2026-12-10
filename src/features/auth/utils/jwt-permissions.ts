type JwtPayload = {
  permission?: string | string[];
  exp?: number;
};

function decodeBase64Url(value: string): string {
  const normalized = value.replace(/-/g, "+").replace(/_/g, "/");
  const padded = normalized.padEnd(
    normalized.length + ((4 - (normalized.length % 4)) % 4),
    "=",
  );

  return atob(padded);
}

/**
 * Reads permission claims from the access token issued by the backend.
 * The backend adds one `permission` claim per granted permission.
 */
export function getPermissionsFromToken(token: string | null): string[] {
  if (!token) return [];

  const payloadPart = token.split(".")[1];

  if (!payloadPart) return [];

  try {
    const payload = JSON.parse(decodeBase64Url(payloadPart)) as JwtPayload;
    const claim = payload.permission;

    if (typeof claim === "string") {
      return claim ? [claim] : [];
    }

    if (Array.isArray(claim)) {
      return claim.filter(
        (value): value is string =>
          typeof value === "string" && value.trim() !== "",
      );
    }

    return [];
  } catch {
    return [];
  }
}
