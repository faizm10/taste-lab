"use client";
import { useEffect, useState } from "react";
import { Moon, Sun } from "lucide-react";
import {
  chooseTheme,
  currentTheme,
  themeColors,
  type Theme,
} from "../lib/theme";

export function ThemeButton() {
  // The server can’t know the theme, so the icon waits for the browser.
  const [theme, setTheme] = useState<Theme | null>(null);
  useEffect(() => {
    const read = () => {
      const now = currentTheme();
      setTheme(now);
      for (const meta of document.querySelectorAll<HTMLMetaElement>(
        'meta[name="theme-color"]',
      ))
        meta.content = themeColors[now];
    };
    read();
    // Covers the button, other tabs and restored pages, which all set data-theme.
    const chosen = new MutationObserver(read);
    chosen.observe(document.documentElement, {
      attributeFilter: ["data-theme"],
    });
    const device = matchMedia("(prefers-color-scheme: dark)");
    device.addEventListener("change", read);
    return () => {
      chosen.disconnect();
      device.removeEventListener("change", read);
    };
  }, []);
  const next = theme === "dark" ? "light" : "dark";
  return (
    <button
      className="icon theme"
      aria-label={theme ? `Switch to ${next} mode` : "Switch color mode"}
      onClick={() => chooseTheme(currentTheme() === "dark" ? "light" : "dark")}
    >
      {theme && (theme === "dark" ? <Sun aria-hidden /> : <Moon aria-hidden />)}
    </button>
  );
}
