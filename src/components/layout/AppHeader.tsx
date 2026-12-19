import { useEffect, useMemo, useState } from "react";
import { Bell, ChevronDown, Lock, LogOut, Menu, Search } from "lucide-react";
import { useLocation, useNavigate } from "react-router-dom";
import CommandPalette from "@/features/search/components/CommandPalette";
import { useMenuItems } from "@/features/menu/hooks/use-menu-items";
import {
  buildMenuTree,
  getMenuPageTitle,
} from "@/features/menu/utils/menu-utils";
import { useAuth } from "@/features/auth/hooks/use-auth";
import EmployeeImage from "@/features/organization/employees/components/EmployeeImage";
import { useCurrentEmployee } from "@/features/organization/employees/hooks/use-employees";
import ChangePasswordForm from "@/features/organization/users/components/ChangePasswordForm";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

type AppHeaderProps = {
  onMenuClick: () => void;
};

export default function AppHeader({ onMenuClick }: AppHeaderProps) {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const employeeQuery = useCurrentEmployee(user?.employeeId ?? null);
  const employee = employeeQuery.data;

  const { data: menuItems = [] } = useMenuItems();

  const menuTree = useMemo(() => buildMenuTree(menuItems), [menuItems]);
  const pageTitle = getMenuPageTitle(menuTree, pathname);

  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [isChangePasswordOpen, setIsChangePasswordOpen] = useState(false);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  useEffect(() => {
    function handleShortcut(event: KeyboardEvent) {
      if (!(event.ctrlKey || event.metaKey) || event.altKey || event.shiftKey) {
        return;
      }

      if (event.key.toLowerCase() !== "k") return;

      const target = event.target as HTMLElement | null;

      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.isContentEditable)
      ) {
        return;
      }

      event.preventDefault();
      setIsSearchOpen(true);
    }

    window.addEventListener("keydown", handleShortcut);
    return () => window.removeEventListener("keydown", handleShortcut);
  }, []);

  async function handleLogout() {
    if (isLoggingOut) return;

    setIsLoggingOut(true);

    try {
      await logout();
    } catch {
      // Continue to the login screen even if the logout request fails.
    } finally {
      setIsLoggingOut(false);
      setIsProfileOpen(false);
      navigate("/login", { replace: true });
    }
  }

  async function handlePasswordChanged() {
    setIsChangePasswordOpen(false);

    // The backend rotates the security stamp when the password changes, which
    // invalidates every existing token (including this one). End the local
    // session deliberately instead of waiting for the next request to 401.
    try {
      await logout();
    } catch {
      // The local session is cleared even if the logout request fails.
    }

    navigate("/login", {
      replace: true,
      state: {
        message:
          "Your password has been changed. Please sign in again with your new password.",
      },
    });
  }

  const displayName = user?.userName || "Guest User";
  const initials =
    displayName
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part.charAt(0).toUpperCase())
      .join("") || "AD";

  const avatarFallback = (
    <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-muted text-xs font-semibold">
      {initials}
    </span>
  );
  const profileAvatar =
    employee?.hasProfilePicture ? (
      <EmployeeImage
        employeeId={employee.id}
        kind="profile-picture"
        currentEmployee
        updatedAt={employee.profilePictureUpdatedAtUtc}
        alt={`${displayName} profile picture`}
        className="size-9 shrink-0 rounded-full object-cover"
        fallback={avatarFallback}
      />
    ) : (
      avatarFallback
    );

  return (
    <header className="sticky top-0 z-30 flex h-19 items-center justify-between gap-4 border-b border-border bg-card/95 px-4 backdrop-blur sm:px-7 lg:px-9">
      <div className="flex min-w-0 items-center gap-3">
        <button
          type="button"
          aria-label="Open navigation"
          onClick={onMenuClick}
          className="rounded-lg p-2 hover:bg-muted lg:hidden"
        >
          <Menu size={20} />
        </button>

        <div className="min-w-0">
          <p className="text-xs text-muted-foreground">
            Inventory / {pageTitle}
          </p>
          <h1 className="truncate text-lg font-semibold tracking-tight">
            {pageTitle}
          </h1>
        </div>
      </div>

      <div className="flex items-center gap-2 sm:gap-4">
        <button
          type="button"
          onClick={() => setIsSearchOpen(true)}
          aria-label="Open search"
          className="hidden items-center gap-2 rounded-lg border border-border bg-background px-3 py-2 text-sm text-muted-foreground hover:bg-muted md:flex"
        >
          <Search size={16} aria-hidden="true" />
          <span>Search inventory</span>
          <span className="ml-4 rounded border border-border px-1.5 py-0.5 text-[10px]">
            Ctrl K
          </span>
        </button>

        <button
          type="button"
          aria-label="Notifications"
          className="relative rounded-lg border border-border p-2.5 text-muted-foreground hover:bg-muted"
        >
          <Bell size={18} />
        </button>

        <div className="hidden h-8 w-px bg-border sm:block" />

        <div className="relative">
          <button
            type="button"
            aria-haspopup="menu"
            aria-expanded={isProfileOpen}
            onClick={() => setIsProfileOpen((open) => !open)}
            className="flex items-center gap-2 rounded-lg p-1.5 text-left hover:bg-muted"
          >
            {profileAvatar}

            <div className="hidden sm:block">
              <p className="text-sm font-medium">{displayName}</p>
              <p className="text-xs text-muted-foreground">
                {user?.email || "Workspace"}
              </p>
            </div>

            <ChevronDown
              size={15}
              className={`hidden text-muted-foreground transition-transform sm:block ${
                isProfileOpen ? "rotate-180" : ""
              }`}
            />
          </button>

          {isProfileOpen && (
            <>
              <button
                type="button"
                aria-label="Close profile menu"
                className="fixed inset-0 z-40 cursor-default"
                onClick={() => setIsProfileOpen(false)}
              />

              <div
                role="menu"
                className="absolute right-0 top-full z-50 mt-2 w-56 rounded-lg border border-border bg-card p-2 shadow-lg"
              >
                <div className="flex items-center gap-3 border-b border-border px-3 py-2">
                  {profileAvatar}
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium">{displayName}</p>
                    <p className="truncate text-xs text-muted-foreground">
                      {user?.email || "Workspace"}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setIsProfileOpen(false);
                    setIsChangePasswordOpen(true);
                  }}
                  className="mt-2 flex w-full items-center gap-2 rounded-md px-3 py-2 text-sm text-foreground hover:bg-muted"
                >
                  <Lock size={16} />
                  Change password
                </button>
                <button
                  type="button"
                  role="menuitem"
                  disabled={isLoggingOut}
                  onClick={handleLogout}
                  className="mt-2 flex w-full items-center gap-2 rounded-md px-3 py-2 text-sm text-destructive hover:bg-destructive/10 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  <LogOut size={16} />
                  {isLoggingOut ? "Logging out..." : "Sign Out"}
                </button>
              </div>
            </>
          )}
        </div>
      </div>

      <CommandPalette open={isSearchOpen} onOpenChange={setIsSearchOpen} />

      {isChangePasswordOpen && (
        <Dialog
          open
          onOpenChange={(open) => {
            if (!open) setIsChangePasswordOpen(false);
          }}
        >
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Change password</DialogTitle>
              <DialogDescription>
                Update your account password. Your current password is required.
              </DialogDescription>
            </DialogHeader>
            <ChangePasswordForm
              onClose={() => setIsChangePasswordOpen(false)}
              onSuccess={() => {
                void handlePasswordChanged();
              }}
            />
          </DialogContent>
        </Dialog>
      )}
    </header>
  );
}
