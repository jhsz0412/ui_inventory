import { createElement, useCallback, useMemo, useState } from "react";
import { ChevronDown, Search } from "lucide-react";

import { cn } from "@/lib/utils";
import {
  componentNameToStoredName,
  getIconComponent,
  lucideIconComponentNames,
  resolveMenuIcon,
} from "@/features/menu/utils/menu-icon";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

type LucideIconPickerProps = {
  id?: string;
  value: string;
  onChange: (value: string) => void;
  label?: string;
  disabled?: boolean;
};

/**
 * Visual Lucide icon picker.
 *
 * Displays the currently selected icon as a preview and, when opened, a
 * searchable grid of every icon exported by the already-installed
 * `lucide-react` package. Clicking an icon populates `onChange` with that
 * icon's stored (kebab-case) name, which round-trips through the sidebar's
 * icon renderer.
 */
export default function LucideIconPicker({
  id,
  value,
  onChange,
  label = "Icon",
  disabled = false,
}: LucideIconPickerProps) {
  const [search, setSearch] = useState("");
  const [open, setOpen] = useState(false);

  const componentNames = lucideIconComponentNames();

  const filteredNames = useMemo(() => {
    const query = search.trim().toLowerCase();

    if (!query) {
      return componentNames;
    }

    return componentNames.filter((componentName) => {
      const storedName = componentNameToStoredName(componentName);
      return (
        storedName.includes(query) || componentName.toLowerCase().includes(query)
      );
    });
  }, [search, componentNames]);

  const selectedIcon = createElement(resolveMenuIcon(value || null), {
    size: 14,
    strokeWidth: 1.8,
    "aria-hidden": true,
  });

  const handleSelect = useCallback(
    (componentName: string) => {
      const storedName = componentNameToStoredName(componentName);
      onChange(storedName);
      setOpen(false);
      setSearch("");
    },
    [onChange],
  );

  const toggle = () => {
    if (disabled) return;
    setOpen((prev) => !prev);
    if (!open) setSearch("");
  };

  return (
    <div className="space-y-2">
      <div className="space-y-1">
        <Label htmlFor={id}>{label}</Label>
        <p className="text-xs text-muted-foreground">
          Optional Lucide icon shown in the sidebar navigation.
        </p>
      </div>

      <button
        type="button"
        id={id}
        onClick={toggle}
        disabled={disabled}
        aria-expanded={open}
        aria-label={value ? `Selected icon: ${value}` : "Select an icon"}
        className={cn(
          "flex w-full items-center gap-3 rounded-lg border border-input bg-transparent px-3 py-2.5 text-sm text-foreground transition-colors",
          "hover:bg-accent hover:text-accent-foreground",
          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
          disabled &&
            "disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50",
        )}
      >
        <span className="shrink-0 rounded-lg border border-border bg-muted/50 p-1.5 text-muted-foreground">
          {selectedIcon}
        </span>
        <span className="flex-1 truncate text-sm">
          {value || "No icon selected"}
        </span>
        <ChevronDown
          size={14}
          className={cn(
            "shrink-0 transition-transform text-muted-foreground",
            open && "rotate-180",
          )}
          aria-hidden="true"
        />
      </button>

      {open && (
        <div
          role="listbox"
          aria-label="Lucide icons"
          className={cn(
            "flex flex-col gap-2 rounded-lg border border-input bg-card p-3 shadow-xl ring-1 ring-ring/50",
            "max-h-[44vh] overflow-auto",
          )}
        >
          <div className="relative mb-1">
            <Search
              className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden="true"
            />
            <Input
              id={`${id}-search`}
              autoFocus
              placeholder="Search icons..."
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              className="h-9 pl-9 text-sm"
            />
          </div>

          {filteredNames.length === 0 ? (
            <p className="text-xs text-muted-foreground text-center py-2">
              No matching icons
            </p>
          ) : (
            <div
              role="grid"
              aria-rowcount={filteredNames.length}
              className="grid grid-cols-8 gap-2"
            >
              {filteredNames.map((componentName) => {
                const Component = getIconComponent(componentName);
                const storedName = componentNameToStoredName(componentName);
                const isSelected = storedName === value;
                const ariaLabel = `${storedName} icon${
                  isSelected ? ", selected" : ""
                }`;

                if (!Component) {
                  return null;
                }

                return (
                  <button
                    key={componentName}
                    type="button"
                    role="option"
                    aria-selected={isSelected}
                    aria-label={ariaLabel}
                    title={storedName}
                    onClick={() => handleSelect(componentName)}
                    className={cn(
                      "flex size-10 aspect-square items-center justify-center gap-1 rounded-md p-1 transition-colors shrink-0",
                      isSelected
                        ? "ring-2 ring-ring ring-offset-1 bg-primary text-primary-foreground border border-primary"
                        : "border-transparent hover:bg-accent hover:text-accent-foreground",
                    )}
                  >
                    <Component
                      size={16}
                      strokeWidth={1.8}
                      className={cn(
                        "shrink-0",
                        isSelected ? "text-primary-foreground" : "text-foreground",
                      )}
                      aria-hidden="true"
                    />
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
