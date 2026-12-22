import type { ReactNode } from "react";
import { useTheme } from "@/features/theme/theme-store";

type ThemeProviderProps = {
  children: ReactNode;
};

export default function ThemeProvider({ children }: ThemeProviderProps) {
  useTheme();

  return <>{children}</>;
}
