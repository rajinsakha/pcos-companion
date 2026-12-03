import type { ThemePreference } from "@/types/domain";

export const THEME_STORAGE_KEY = "pcos-theme";

export function resolveEffectiveTheme(
  preference: ThemePreference
): "light" | "dark" {
  if (preference === "dark") return "dark";
  if (preference === "light") return "light";
  if (typeof window !== "undefined") {
    return window.matchMedia("(prefers-color-scheme: dark)").matches
      ? "dark"
      : "light";
  }
  return "light";
}

export function applyThemeToDocument(preference: ThemePreference): "light" | "dark" {
  const effective = resolveEffectiveTheme(preference);
  if (typeof document !== "undefined") {
    const root = document.documentElement;
    // Suppress color transitions for one frame so theme switches never smear
    root.classList.add("theme-switching");
    root.classList.toggle("dark", effective === "dark");
    root.style.colorScheme = effective;
    void root.offsetHeight;
    requestAnimationFrame(() => {
      root.classList.remove("theme-switching");
    });

    const themeMeta = document.querySelector('meta[name="theme-color"]');
    if (themeMeta) {
      themeMeta.setAttribute(
        "content",
        effective === "dark" ? "#17141b" : "#6E4E83"
      );
    }
  }
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, preference);
    } catch {
      // ignore storage errors
    }
  }
  return effective;
}
