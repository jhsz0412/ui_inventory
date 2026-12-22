export function getPermissionModuleKey(code: string) {
  const [moduleName] = code.trim().split(".");

  return (moduleName || "general").toLowerCase();
}

export function getPermissionModuleLabel(key: string) {
  const words = key
    .replace(/[._-]+/g, " ")
    .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
    .replace(/\s+/g, " ")
    .trim();

  if (!words) return "General";

  return words.replace(/\b\w/g, (character) => character.toUpperCase());
}
