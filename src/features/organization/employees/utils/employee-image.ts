export const EMPLOYEE_IMAGE_MAX_BYTES = 2 * 1024 * 1024;

export const EMPLOYEE_IMAGE_ACCEPT = "image/jpeg,image/png,image/webp";

const ALLOWED_IMAGE_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
]);

export function validateEmployeeImageFile(
  file: File,
  label: string,
): string | null {
  if (!ALLOWED_IMAGE_TYPES.has(file.type.toLowerCase())) {
    return `${label} must be a JPEG, PNG, or WebP image.`;
  }

  if (file.size === 0) {
    return `${label} file is empty.`;
  }

  if (file.size > EMPLOYEE_IMAGE_MAX_BYTES) {
    return `${label} must not exceed 2 MB.`;
  }

  return null;
}
