import { describe, expect, it } from "vitest"

import { getPermissionsFromToken } from "@/features/auth/utils/jwt-permissions"

function encodeBase64Url(value: string): string {
  return btoa(value)
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "")
}

function makeToken(payload: unknown): string {
  return `header.${encodeBase64Url(JSON.stringify(payload))}.signature`
}

describe("getPermissionsFromToken", () => {
  it("returns no permissions when the token is missing", () => {
    expect(getPermissionsFromToken(null)).toEqual([])
    expect(getPermissionsFromToken("")).toEqual([])
  })

  it("reads a single permission claim", () => {
    const token = makeToken({ permission: "departments.read" })

    expect(getPermissionsFromToken(token)).toEqual(["departments.read"])
  })

  it("reads multiple permission claims", () => {
    const token = makeToken({
      permission: [
        "identity.users.manage",
        "employees.read",
        "groups.manage",
      ],
    })

    expect(getPermissionsFromToken(token)).toEqual([
      "identity.users.manage",
      "employees.read",
      "groups.manage",
    ])
  })

  it("ignores empty and non-string claim values", () => {
    const token = makeToken({
      permission: ["departments.read", "", 42, null, " groups.read "],
    })

    expect(getPermissionsFromToken(token)).toEqual([
      "departments.read",
      " groups.read ",
    ])
  })

  it("returns no permissions when the claim is absent", () => {
    expect(getPermissionsFromToken(makeToken({ sub: "user-1" }))).toEqual([])
    expect(getPermissionsFromToken(makeToken({ permission: null }))).toEqual([])
  })

  it("returns no permissions for malformed tokens", () => {
    expect(getPermissionsFromToken("not-a-jwt")).toEqual([])
    expect(getPermissionsFromToken("header.%%%.signature")).toEqual([])
    expect(getPermissionsFromToken("header.payload.signature")).toEqual([])
  })
})
