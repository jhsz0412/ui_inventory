import { describe, expect, it } from "vitest";

import {
  getPermissionModuleKey,
  getPermissionModuleLabel,
} from "@/features/organization/permissions/utils/permission-utils";

describe("permission module helpers", () => {
  it("derives the module key from the permission code prefix", () => {
    expect(getPermissionModuleKey("identity.permissions.manage")).toBe(
      "identity",
    );
    expect(getPermissionModuleKey("  INVENTORY.Items.Read  ")).toBe(
      "inventory",
    );
    expect(getPermissionModuleKey("")).toBe("general");
  });

  it("formats module labels for display", () => {
    expect(getPermissionModuleLabel("identity")).toBe("Identity");
    expect(getPermissionModuleLabel("fiscal-years")).toBe("Fiscal Years");
    expect(getPermissionModuleLabel("")).toBe("General");
  });
});
