import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
} from "react";
import {
  Building2,
  ClipboardList,
  FileText,
  LayoutGrid,
  Loader2,
  Package,
  Search,
  Truck,
  User,
  X,
} from "lucide-react";
import { useNavigate } from "react-router-dom";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { SEARCH_MIN_QUERY_LENGTH } from "@/features/search/api/search-api";
import { useSearch } from "@/features/search/hooks/use-search";
import type { SearchResultItem } from "@/features/search/types/search";
import { resolveSearchRoute } from "@/features/search/utils/resolve-search-route";

type CommandPaletteProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

function ResultIcon({ type }: { type: string }) {
  const className = "size-4 shrink-0";

  switch (type) {
    case "page":
      return <LayoutGrid className={className} aria-hidden="true" />;
    case "inventory-item":
      return <Package className={className} aria-hidden="true" />;
    case "requisition":
      return <FileText className={className} aria-hidden="true" />;
    case "delivery":
      return <Truck className={className} aria-hidden="true" />;
    case "employee":
      return <User className={className} aria-hidden="true" />;
    case "department":
      return <Building2 className={className} aria-hidden="true" />;
    case "ppmp":
      return <ClipboardList className={className} aria-hidden="true" />;
    default:
      return <Search className={className} aria-hidden="true" />;
  }
}

export default function CommandPalette({
  open,
  onOpenChange,
}: CommandPaletteProps) {
  const navigate = useNavigate();
  const inputRef = useRef<HTMLInputElement>(null);

  const [query, setQuery] = useState("");
  const [selectedIndex, setSelectedIndex] = useState(0);

  const { items, isLoading, error } = useSearch(query, open);

  const trimmedQuery = query.trim();
  const hasEnoughCharacters = trimmedQuery.length >= SEARCH_MIN_QUERY_LENGTH;

  const groups = useMemo(() => {
    const grouped = new Map<string, SearchResultItem[]>();

    for (const item of items) {
      const module = item.module || "Results";
      const bucket = grouped.get(module);

      if (bucket) {
        bucket.push(item);
      } else {
        grouped.set(module, [item]);
      }
    }

    return Array.from(grouped.entries()).map(([module, groupItems]) => ({
      module,
      items: groupItems,
    }));
  }, [items]);

  const flatItems = useMemo(
    () => groups.flatMap((group) => group.items),
    [groups],
  );

  const selectedOptionIndex =
    flatItems.length === 0
      ? 0
      : Math.min(selectedIndex, flatItems.length - 1);

  useEffect(() => {
    if (!open) return;

    const timer = window.setTimeout(() => inputRef.current?.focus(), 0);
    return () => window.clearTimeout(timer);
  }, [open]);

  function handleOpenChange(nextOpen: boolean) {
    if (!nextOpen) {
      setQuery("");
      setSelectedIndex(0);
    }

    onOpenChange(nextOpen);
  }

  function handleSelect(item: SearchResultItem) {
    const route = resolveSearchRoute(item);

    if (!route) return;

    navigate(route);
    handleOpenChange(false);
  }

  function handleKeyDown(event: ReactKeyboardEvent<HTMLInputElement>) {
    if (event.key === "ArrowDown") {
      event.preventDefault();

      if (flatItems.length > 0) {
        setSelectedIndex((selectedOptionIndex + 1) % flatItems.length);
      }
      return;
    }

    if (event.key === "ArrowUp") {
      event.preventDefault();

      if (flatItems.length > 0) {
        setSelectedIndex(
          (selectedOptionIndex - 1 + flatItems.length) % flatItems.length,
        );
      }
      return;
    }

    if (event.key === "Enter") {
      event.preventDefault();

      const selectedItem = flatItems[selectedOptionIndex];
      if (selectedItem) {
        handleSelect(selectedItem);
      }
      return;
    }

    if (event.key === "Escape") {
      event.preventDefault();
      handleOpenChange(false);
    }
  }

  let itemIndex = 0;

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent
        showCloseButton={false}
        scrollable={false}
        className="max-w-xl gap-0 overflow-hidden p-0"
      >
        <DialogHeader className="sr-only">
          <DialogTitle>Search inventory</DialogTitle>
          <DialogDescription>
            Search accessible pages and authorized records.
          </DialogDescription>
        </DialogHeader>

        <div className="flex items-center gap-2 border-b border-border px-4">
          <Search
            size={16}
            className="shrink-0 text-muted-foreground"
            aria-hidden="true"
          />
          <Input
            ref={inputRef}
            type="text"
            role="combobox"
            aria-label="Search pages and records"
            aria-autocomplete="list"
            aria-expanded={open && flatItems.length > 0}
            aria-controls="search-results"
            aria-activedescendant={
              flatItems.length > 0
                ? `search-result-${selectedOptionIndex}`
                : undefined
            }
            placeholder="Search pages and records..."
            autoComplete="off"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            onKeyDown={handleKeyDown}
            className="h-12 border-0 bg-transparent px-0 text-base shadow-none focus-visible:border-0 focus-visible:ring-0"
          />
          {query && (
            <button
              type="button"
              aria-label="Clear search"
              onClick={() => {
                setQuery("");
                inputRef.current?.focus();
              }}
              className="rounded-md p-1 text-muted-foreground hover:bg-muted hover:text-foreground"
            >
              <X size={14} aria-hidden="true" />
            </button>
          )}
          <kbd className="hidden shrink-0 rounded border border-border px-1.5 py-0.5 text-[10px] text-muted-foreground sm:inline-block">
            Esc
          </kbd>
        </div>

        <div
          id="search-results"
          role="listbox"
          aria-label="Search results"
          className="max-h-[60vh] overflow-y-auto p-2"
        >
          {!hasEnoughCharacters && (
            <div className="px-3 py-8 text-center text-sm text-muted-foreground">
              Type at least {SEARCH_MIN_QUERY_LENGTH} characters to search pages
              and records.
            </div>
          )}

          {hasEnoughCharacters && isLoading && (
            <div
              role="status"
              className="flex items-center justify-center gap-2 px-3 py-8 text-sm text-muted-foreground"
            >
              <Loader2 size={16} className="animate-spin" aria-hidden="true" />
              Searching...
            </div>
          )}

          {hasEnoughCharacters && !isLoading && error && (
            <div
              role="alert"
              className="px-3 py-8 text-center text-sm text-destructive"
            >
              {error}
            </div>
          )}

          {hasEnoughCharacters &&
            !isLoading &&
            !error &&
            flatItems.length === 0 && (
              <div className="px-3 py-8 text-center text-sm text-muted-foreground">
                No results found for "{trimmedQuery}".
              </div>
            )}

          {hasEnoughCharacters &&
            !isLoading &&
            !error &&
            groups.map((group) => (
              <div key={group.module} className="mb-2 last:mb-0">
                <p className="px-3 py-1.5 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                  {group.module}
                </p>

                {group.items.map((item) => {
                  const index = itemIndex++;
                  const isSelected = index === selectedOptionIndex;

                  return (
                    <button
                      key={`${item.type}:${item.id}`}
                      id={`search-result-${index}`}
                      type="button"
                      role="option"
                      aria-selected={isSelected}
                      onMouseEnter={() => setSelectedIndex(index)}
                      onClick={() => handleSelect(item)}
                      className={`flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left transition-colors ${
                        isSelected
                          ? "bg-muted text-foreground"
                          : "text-foreground hover:bg-muted"
                      }`}
                    >
                      <span className="flex size-8 shrink-0 items-center justify-center rounded-md border border-border bg-background text-muted-foreground">
                        <ResultIcon type={item.type} />
                      </span>

                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-medium">
                          {item.title}
                        </span>
                        <span className="block truncate text-xs text-muted-foreground">
                          {item.description}
                        </span>
                      </span>

                      <span className="ml-2 shrink-0 text-[10px] uppercase tracking-wide text-muted-foreground">
                        {item.module}
                      </span>
                    </button>
                  );
                })}
              </div>
            ))}
        </div>

        <div className="hidden items-center gap-4 border-t border-border px-4 py-2 text-[11px] text-muted-foreground sm:flex">
          <span>
            <kbd className="rounded border border-border px-1">↑</kbd>{" "}
            <kbd className="rounded border border-border px-1">↓</kbd> to
            navigate
          </span>
          <span>
            <kbd className="rounded border border-border px-1">Enter</kbd> to
            open
          </span>
          <span>
            <kbd className="rounded border border-border px-1">Esc</kbd> to
            close
          </span>
        </div>
      </DialogContent>
    </Dialog>
  );
}
