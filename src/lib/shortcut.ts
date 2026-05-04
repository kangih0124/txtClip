import { register } from "@tauri-apps/plugin-global-shortcut";
import { getCurrentWindow } from "@tauri-apps/api/window";

/** Ctrl+Shift+V 전역 단축키로 앱 토글 (표시/숨김) */
export async function registerGlobalShortcut(): Promise<void> {
  await register("CommandOrControl+Shift+V", async () => {
    try {
      const win = getCurrentWindow();
      const visible = await win.isVisible();
      if (visible) {
        await win.hide();
      } else {
        await win.show();
        await win.setFocus();
      }
    } catch (err) {
      console.error("윈도우 토글 실패:", err);
    }
  });
}
