import { NavLink } from "react-router-dom";
import { ListChecks, SquareMenu } from "lucide-react";

import { cn } from "@/lib/utils";

const workspaceTabs = [
  {
    to: "/settings/menu-items",
    label: "Menu Items",
    icon: SquareMenu,
  },
  {
    to: "/settings/menu-groups",
    label: "Group Access",
    icon: ListChecks,
  },
] as const;

export default function MenuWorkspaceNav() {
  return (
    <nav
      aria-label="Menu workspace"
      className="inline-flex w-fit items-center gap-1 rounded-lg border border-border bg-muted/40 p-1"
    >
      {workspaceTabs.map(({ to, label, icon: Icon }) => (
        <NavLink
          key={to}
          to={to}
          className={({ isActive }) =>
            cn(
              "inline-flex h-8 items-center gap-1.5 rounded-md px-3 text-sm font-medium transition-colors",
              isActive
                ? "bg-card text-foreground shadow-sm"
                : "text-muted-foreground hover:bg-card/60 hover:text-foreground",
            )
          }
        >
          <Icon className="size-4" aria-hidden="true" />
          {label}
        </NavLink>
      ))}
    </nav>
  );
}
