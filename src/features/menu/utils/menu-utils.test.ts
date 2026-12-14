import { describe, expect, it } from "vitest"

import type { MenuItem } from "@/features/menu/types/menu-item"
import { buildMenuTree } from "@/features/menu/utils/menu-utils"

function menuItem(overrides: Partial<MenuItem> & Pick<MenuItem, "id">): MenuItem {
  return {
    id: overrides.id,
    name: overrides.name ?? overrides.id,
    label: overrides.label ?? overrides.id,
    route: overrides.route ?? null,
    icon: overrides.icon ?? null,
    parentMenuItemId: overrides.parentMenuItemId ?? null,
    sortOrder: overrides.sortOrder ?? 0,
    isActive: overrides.isActive ?? true,
    createdAtUtc: "2026-01-01T00:00:00Z",
    updatedAtUtc: null,
  }
}

describe("buildMenuTree", () => {
  it("attaches children to their parents and respects sort order", () => {
    const tree = buildMenuTree([
      menuItem({
        id: "child-b",
        route: "/b",
        parentMenuItemId: "parent",
        sortOrder: 2,
      }),
      menuItem({ id: "parent", sortOrder: 2 }),
      menuItem({ id: "root-a", route: "/a", sortOrder: 1 }),
      menuItem({
        id: "child-a",
        route: "/a-child",
        parentMenuItemId: "parent",
        sortOrder: 1,
      }),
    ])

    expect(tree.map((node) => node.id)).toEqual(["root-a", "parent"])
    expect(tree[1]?.children.map((node) => node.id)).toEqual([
      "child-a",
      "child-b",
    ])
  })

  it("keeps grouping parents that have visible children", () => {
    const tree = buildMenuTree([
      menuItem({ id: "group", sortOrder: 1 }),
      menuItem({ id: "child", parentMenuItemId: "group", route: "/child" }),
    ])

    expect(tree).toHaveLength(1)
    expect(tree[0]?.route).toBeNull()
    expect(tree[0]?.children.map((child) => child.id)).toEqual(["child"])
  })

  it("omits empty grouping parents and inactive menu items", () => {
    const tree = buildMenuTree([
      menuItem({ id: "empty-group", sortOrder: 1 }),
      menuItem({ id: "inactive-child", parentMenuItemId: "group", isActive: false }),
      menuItem({ id: "group", sortOrder: 2 }),
      menuItem({ id: "inactive-route", route: "/inactive", isActive: false }),
    ])

    expect(tree).toEqual([])
  })

  it("promotes a child to the root when its parent is not visible", () => {
    const tree = buildMenuTree([
      menuItem({ id: "orphan", parentMenuItemId: "hidden", route: "/orphan" }),
    ])

    expect(tree.map((node) => node.id)).toEqual(["orphan"])
  })

  it("returns an empty array when no menus are visible", () => {
    expect(buildMenuTree([])).toEqual([])
  })
})
