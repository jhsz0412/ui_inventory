import { apiDownload } from "@/services/api-client";

export async function downloadOrganizationExport(
  path: string,
  resource: string,
  status: "all" | "active" | "inactive" = "all",
) {
  const { blob, fileName } = await apiDownload(path);
  // Cross-origin downloads can hide Content-Disposition from the browser.
  const [year, month, day] = new Date().toISOString().slice(0, 10).split("-");

  return {
    blob,
    fileName: fileName ?? `${resource}-${status}-${month}-${day}-${year}.xlsx`,
  };
}
