import { getCurrentWindow } from "@tauri-apps/api/window";
import { isTauri } from "./tauri";

export async function toggleFullscreen() {
  if (isTauri()) {
    const win = getCurrentWindow();
    await win.setFullscreen(!(await win.isFullscreen()));
  } else if (document.fullscreenElement) await document.exitFullscreen();
  else await document.documentElement.requestFullscreen();
}

/** F11 switches full screen on every page; Esc leaves it. */
export function onFullscreenKey(e: KeyboardEvent) {
  if (e.key === "F11") {
    e.preventDefault();
    toggleFullscreen();
  } else if (e.key === "Escape" && isTauri()) {
    getCurrentWindow().setFullscreen(false);
  }
}
