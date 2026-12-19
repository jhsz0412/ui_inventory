import { useEffect, useRef, type ReactNode } from "react";
import { useQuery } from "@tanstack/react-query";

import { apiDownload } from "@/services/api-client";

export type EmployeeImageKind = "profile-picture" | "signature-image";

type EmployeeImageProps = {
  employeeId: string;
  kind: EmployeeImageKind;
  updatedAt?: string | null;
  alt: string;
  className?: string;
  fallback?: ReactNode;
  currentEmployee?: boolean;
};

export default function EmployeeImage({
  employeeId,
  kind,
  updatedAt,
  alt,
  className,
  fallback = null,
  currentEmployee = false,
}: EmployeeImageProps) {
  const imageQuery = useQuery({
    queryKey: [
      "organization",
      "employee-image",
      employeeId,
      kind,
      updatedAt ?? "initial",
      currentEmployee,
    ],
    queryFn: () => apiDownload(`/api/employees/${currentEmployee ? "me" : employeeId}/${kind}`),
    enabled: Boolean(employeeId),
    staleTime: 5 * 60 * 1000,
    retry: false,
  });

  const blob = imageQuery.data?.blob;
  const imageRef = useRef<HTMLImageElement>(null);

  useEffect(() => {
    const image = imageRef.current;
    if (!blob || !image) return;

    // Create and release the URL in the same effect so Strict Mode's
    // setup/cleanup cycle cannot leave the image using a revoked URL.
    const objectUrl = URL.createObjectURL(blob);
    image.src = objectUrl;

    return () => {
      image.removeAttribute("src");
      URL.revokeObjectURL(objectUrl);
    };
  }, [blob]);

  if (!blob) {
    return <>{fallback}</>;
  }

  return <img ref={imageRef} alt={alt} className={className} />;
}
