export const THEME_STORAGE_KEY = "chordslanka:theme";

/**
 * Runs before the page paints, so a dark page never flashes light. The stored
 * choice wins; with none, the device's setting decides.
 */
export const THEME_BOOT_SCRIPT = `(function(){try{var t=localStorage.getItem(${JSON.stringify(
  THEME_STORAGE_KEY,
)});if(t==="dark"||(!t&&matchMedia("(prefers-color-scheme: dark)").matches))document.documentElement.classList.add("dark")}catch(e){}})()`;
