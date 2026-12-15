import type { LucideIcon } from "lucide-react";
import * as LucideIcons from "lucide-react";
import { Boxes, Circle } from "lucide-react";

/**
 * Icon naming convention shared between the menu-item form picker and the
 * sidebar renderer.
 *
 * Stored icon names are kebab-case (for example "user-circle"). They round-trip
 * through `storedNameToComponentName` / `componentNameToStoredName` to the
 * PascalCase Lucide component names (for example "UserCircle") used by the
 * sidebar's icon renderer.
 */

const iconRegistry = LucideIcons as unknown as Record<string, LucideIcon>;

export const DEFAULT_ICON: LucideIcon = Boxes;
export const FALLBACK_ICON: LucideIcon = Circle;

/** Every Lucide icon component name (PascalCase) exported by lucide-react. */
export function lucideIconComponentNames(): string[] {
  return Object.keys(iconRegistry).filter((key) => {
    const first = key.charAt(0);
    return first === first.toUpperCase() && first !== first.toLowerCase();
  });
}

/** Resolve a PascalCase component name to its LucideIcon component. */
export function getIconComponent(componentName: string): LucideIcon | undefined {
  return iconRegistry[componentName];
}

/**
 * Convert a PascalCase Lucide component name to the stored kebab-case name.
 * Example: "UserCircle" -> "user-circle", "Users" -> "users".
 */
export function componentNameToStoredName(componentName: string): string {
  return componentName.replace(/([a-z0-9])([A-Z])/g, "$1-$2").toLowerCase();
}

/**
 * Convert a stored icon name to a PascalCase component name.
 * Example: "user-circle" -> "UserCircle", "users" -> "Users".
 */
export function storedNameToComponentName(iconName: string): string {
  return iconName
    .split(/[-_\s]/)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join("");
}

/**
 * Resolve a stored icon name to a LucideIcon component, falling back to a safe
 * default when the name is empty or does not match any installed icon.
 */
export function resolveMenuIcon(iconName: string | null): LucideIcon {
  if (!iconName) {
    return DEFAULT_ICON;
  }

  const componentName = storedNameToComponentName(iconName);
  if (!componentName) {
    return DEFAULT_ICON;
  }

  return getIconComponent(componentName) ?? FALLBACK_ICON;
}
