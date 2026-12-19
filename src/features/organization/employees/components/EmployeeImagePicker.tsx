import { useEffect, useMemo, useRef, useState, type ChangeEvent } from "react";
import { ImagePlus, PenLine, Undo2, UserRound, X } from "lucide-react";

import EmployeeImage, {
  type EmployeeImageKind,
} from "@/features/organization/employees/components/EmployeeImage";
import {
  EMPLOYEE_IMAGE_ACCEPT,
  validateEmployeeImageFile,
} from "@/features/organization/employees/utils/employee-image";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";

type EmployeeImagePickerProps = {
  idPrefix: string;
  label: string;
  description: string;
  kind: EmployeeImageKind;
  employeeId?: string;
  hasExistingImage?: boolean;
  existingImageUpdatedAt?: string | null;
  selectedFile: File | null;
  removeExisting: boolean;
  onSelectFile: (file: File | null) => void;
  onRemoveExistingChange: (remove: boolean) => void;
  variant?: "avatar" | "signature";
};

export default function EmployeeImagePicker({
  idPrefix,
  label,
  description,
  kind,
  employeeId,
  hasExistingImage = false,
  existingImageUpdatedAt,
  selectedFile,
  removeExisting,
  onSelectFile,
  onRemoveExistingChange,
  variant = "avatar",
}: EmployeeImagePickerProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [error, setError] = useState("");

  const previewUrl = useMemo(() => {
    return selectedFile ? URL.createObjectURL(selectedFile) : null;
  }, [selectedFile]);

  useEffect(() => {
    return () => {
      if (previewUrl) {
        URL.revokeObjectURL(previewUrl);
      }
    };
  }, [previewUrl]);

  const showExisting = Boolean(
    employeeId && hasExistingImage && !removeExisting && !selectedFile,
  );
  const hasDisplayedImage = Boolean(selectedFile) || showExisting;
  const inputId = `${idPrefix}-${kind}`;
  const errorId = `${inputId}-error`;
  const descriptionId = `${inputId}-description`;

  function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0] ?? null;

    if (!file) {
      return;
    }

    const validationError = validateEmployeeImageFile(file, label);

    if (validationError) {
      setError(validationError);
      event.target.value = "";
      return;
    }

    setError("");
    onRemoveExistingChange(false);
    onSelectFile(file);
  }

  function handleRemove() {
    setError("");

    if (selectedFile) {
      onSelectFile(null);

      if (inputRef.current) {
        inputRef.current.value = "";
      }

      return;
    }

    if (hasExistingImage && !removeExisting) {
      onRemoveExistingChange(true);
    }
  }

  function handleUndoRemove() {
    setError("");
    onRemoveExistingChange(false);
  }

  const previewContent = selectedFile ? (
    previewUrl ? (
      <img
        src={previewUrl}
        alt={`${label} preview`}
        className={
          variant === "avatar"
            ? "size-full object-cover"
            : "max-h-24 max-w-full object-contain"
        }
      />
    ) : null
  ) : showExisting && employeeId ? (
    <EmployeeImage
      employeeId={employeeId}
      kind={kind}
      updatedAt={existingImageUpdatedAt}
      alt={label}
      className={
        variant === "avatar"
          ? "size-full object-cover"
          : "max-h-24 max-w-full object-contain"
      }
      fallback={
        variant === "avatar" ? (
          <UserRound className="size-6 text-muted-foreground" aria-hidden="true" />
        ) : (
          <PenLine className="size-6 text-muted-foreground" aria-hidden="true" />
        )
      }
    />
  ) : (
    <span className="flex flex-col items-center gap-1 text-muted-foreground">
      <ImagePlus className="size-5" aria-hidden="true" />
      <span className="text-[11px]">No image</span>
    </span>
  );

  return (
    <div className="min-w-0 space-y-2">
      <Label htmlFor={inputId}>
        {label}{" "}
        <span className="text-xs font-normal text-muted-foreground">
          (optional)
        </span>
      </Label>

      <div className="flex min-w-0 flex-col gap-3">
        <div
          className={cn(
            "flex min-w-0 shrink-0 items-center justify-center overflow-hidden border border-border bg-muted/30",
            variant === "avatar"
              ? "size-20 rounded-full"
              : "h-28 w-full rounded-lg bg-background p-2",
          )}
        >
          {previewContent}
        </div>

        <div className="min-w-0 space-y-2">
          <div className="flex flex-wrap gap-2">
            <input
              ref={inputRef}
              id={inputId}
              type="file"
              accept={EMPLOYEE_IMAGE_ACCEPT}
              onChange={handleFileChange}
              className="sr-only"
              aria-describedby={`${descriptionId}${error ? ` ${errorId}` : ""}`}
              aria-invalid={Boolean(error)}
            />
            <Button
              type="button"
              variant="outline"
              onClick={() => inputRef.current?.click()}
              className="h-9 px-3"
            >
              <ImagePlus className="size-4" aria-hidden="true" />
              {hasDisplayedImage ? "Replace image" : "Choose image"}
            </Button>

            {hasDisplayedImage && (
              <Button
                type="button"
                variant="ghost"
                onClick={handleRemove}
                className="h-9 px-3 text-destructive hover:bg-destructive/10 hover:text-destructive"
              >
                <X className="size-4" aria-hidden="true" />
                Remove
              </Button>
            )}

            {removeExisting && !selectedFile && (
              <Button
                type="button"
                variant="outline"
                onClick={handleUndoRemove}
                className="h-9 px-3"
              >
                <Undo2 className="size-4" aria-hidden="true" />
                Undo removal
              </Button>
            )}
          </div>

          <p id={descriptionId} className="text-xs text-muted-foreground">
            {description} JPEG, PNG, or WebP up to 2 MB.
          </p>

          {error && (
            <p id={errorId} role="alert" className="text-sm text-destructive">
              {error}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
