import { useState } from "react";
import { Outlet } from "react-router-dom";
import AppHeader from "@/components/layout/AppHeader";
import AppSidebar from "@/components/layout/AppSidebar";
import NotificationProvider from "@/features/notifications/hooks/NotificationProvider";

export default function AppLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

  return (
    <NotificationProvider>
      <div className="min-h-screen bg-background text-foreground">
        <AppSidebar
          open={sidebarOpen}
          collapsed={sidebarCollapsed}
          onClose={() => setSidebarOpen(false)}
          onToggleCollapsed={() =>
            setSidebarCollapsed((collapsed) => !collapsed)
          }
        />

        <div
          className={`min-h-screen transition-[padding-left] duration-200 ${
            sidebarCollapsed ? "lg:pl-20" : "lg:pl-64"
          }`}
        >
          <AppHeader onMenuClick={() => setSidebarOpen(true)} />

          <main className="mx-auto max-w-[1600px] p-4 sm:p-7 lg:p-9">
            <Outlet />
          </main>
        </div>
      </div>
    </NotificationProvider>
  );
}
