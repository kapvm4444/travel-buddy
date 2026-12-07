export type ThemeChoice = "auto" | "light" | "dark";

export function getThemeChoice(): ThemeChoice {
  try {
    return (localStorage.getItem("theme") as ThemeChoice | null) ?? "auto";
  } catch {
    return "auto";
  }
}

export function applyTheme(choice: ThemeChoice = getThemeChoice()) {
  try {
    if (choice === "auto") localStorage.removeItem("theme");
    else localStorage.setItem("theme", choice);
  } catch {}
  const dark = choice === "auto" ? matchMedia("(prefers-color-scheme: dark)").matches : choice === "dark";
  document.documentElement.dataset.theme = dark ? "dark" : "light";
}
