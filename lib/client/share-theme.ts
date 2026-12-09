/**
 * The public share board keeps its own light/dark choice, separate from the app's.
 * Default is light. Stored in localStorage so a lobby screen remembers it.
 */
export type ShareTheme = "light" | "dark";

const KEY = "share-theme";
const EVENT = "share-theme-change";

export function readShareTheme(): ShareTheme {
  try {
    return window.localStorage.getItem(KEY) === "dark" ? "dark" : "light";
  } catch {
    return "light";
  }
}

export function writeShareTheme(theme: ShareTheme): void {
  try {
    window.localStorage.setItem(KEY, theme);
  } catch {
    // storage unavailable (private mode); the choice lasts for this page only
  }
  window.dispatchEvent(new Event(EVENT));
}

export function subscribeShareTheme(callback: () => void): () => void {
  window.addEventListener(EVENT, callback);
  window.addEventListener("storage", callback);
  return () => {
    window.removeEventListener(EVENT, callback);
    window.removeEventListener("storage", callback);
  };
}
