import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import ThemeToggle from "@/components/layout/ThemeToggle";
import ThemeProvider from "@/features/theme/ThemeProvider";
import { THEME_STORAGE_KEY } from "@/features/theme/theme-store";

function resetTheme() {
  window.localStorage.clear();
  document.documentElement.classList.remove("dark");
  document.documentElement.removeAttribute("data-theme");
  document.documentElement.style.colorScheme = "";
}

beforeEach(resetTheme);
afterEach(resetTheme);

describe("theme switching", () => {
  it("defaults to light mode with the moon icon", () => {
    render(<ThemeToggle />);

    const toggle = screen.getByRole("button", { name: "Switch to dark mode" });
    expect(document.documentElement.classList.contains("dark")).toBe(false);
    expect(toggle.querySelector("svg")?.getAttribute("class")).toContain("moon");
  });

  it("switches instantly between dark and light and persists the choice", () => {
    render(<ThemeToggle />);

    fireEvent.click(screen.getByRole("button", { name: "Switch to dark mode" }));

    expect(document.documentElement.classList.contains("dark")).toBe(true);
    expect(document.documentElement.dataset.theme).toBe("dark");
    expect(window.localStorage.getItem(THEME_STORAGE_KEY)).toBe("dark");
    const lightToggle = screen.getByRole("button", {
      name: "Switch to light mode",
    });
    expect(lightToggle.querySelector("svg")?.getAttribute("class")).toContain(
      "sun",
    );

    fireEvent.click(lightToggle);

    expect(document.documentElement.classList.contains("dark")).toBe(false);
    expect(window.localStorage.getItem(THEME_STORAGE_KEY)).toBe("light");
    expect(
      screen.getByRole("button", { name: "Switch to dark mode" }),
    ).toBeTruthy();
  });

  it("restores a stored dark theme on mount", () => {
    window.localStorage.setItem(THEME_STORAGE_KEY, "dark");

    render(
      <ThemeProvider>
        <ThemeToggle />
      </ThemeProvider>,
    );

    expect(document.documentElement.classList.contains("dark")).toBe(true);
    expect(
      screen.getByRole("button", { name: "Switch to light mode" }),
    ).toBeTruthy();
  });

  it("treats an unsupported stored value as light mode", () => {
    window.localStorage.setItem(THEME_STORAGE_KEY, "system");

    render(<ThemeToggle />);

    expect(document.documentElement.classList.contains("dark")).toBe(false);
    expect(
      screen.getByRole("button", { name: "Switch to dark mode" }),
    ).toBeTruthy();
  });
});
