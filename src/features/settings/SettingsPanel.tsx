import { useState, useEffect } from "react";
import { getCurrentWindow } from "@tauri-apps/api/window";
import { enable, disable, isEnabled } from "@tauri-apps/plugin-autostart";
import { getMeta, setMeta } from "../../lib/db";
import type { Theme } from "../../types";
import ds from "../folders/Dialog.module.css";
import s from "./Settings.module.css";

interface Props {
  onClose: () => void;
}

export function SettingsPanel({ onClose }: Props) {
  const [alwaysOnTop, setAlwaysOnTop] = useState(false);
  const [opacity, setOpacity] = useState(1.0);
  const [theme, setTheme] = useState<Theme>("system");
  const [autoStart, setAutoStart] = useState(false);

  // 초기값 로드
  useEffect(() => {
    (async () => {
      const aot = await getMeta("always_on_top");
      setAlwaysOnTop(aot === "true");

      const op = await getMeta("opacity");
      if (op) setOpacity(parseFloat(op));

      const th = await getMeta("theme");
      if (th) setTheme(th as Theme);

      try {
        setAutoStart(await isEnabled());
      } catch {
        /* autostart 미지원 환경 무시 */
      }
    })();
  }, []);

  const handleAlwaysOnTop = async (val: boolean) => {
    setAlwaysOnTop(val);
    try {
      await getCurrentWindow().setAlwaysOnTop(val);
      await setMeta("always_on_top", String(val));
    } catch {
      setAlwaysOnTop(!val);
      console.error("항상 위 설정 저장 실패");
    }
  };

  const handleOpacity = async (val: number) => {
    const prev = opacity;
    setOpacity(val);
    document.documentElement.style.opacity = String(val);
    try {
      await setMeta("opacity", String(val));
    } catch {
      setOpacity(prev);
      document.documentElement.style.opacity = String(prev);
      console.error("불투명도 설정 저장 실패");
    }
  };

  const handleTheme = async (val: Theme) => {
    const prev = theme;
    setTheme(val);
    if (val === "system") {
      document.documentElement.removeAttribute("data-theme");
    } else {
      document.documentElement.setAttribute("data-theme", val);
    }
    try {
      await setMeta("theme", val);
    } catch {
      setTheme(prev);
      if (prev === "system") {
        document.documentElement.removeAttribute("data-theme");
      } else {
        document.documentElement.setAttribute("data-theme", prev);
      }
      console.error("테마 설정 저장 실패");
    }
  };

  const handleAutoStart = async (val: boolean) => {
    setAutoStart(val);
    try {
      if (val) await enable();
      else await disable();
      await setMeta("auto_start", String(val));
    } catch {
      setAutoStart(!val);
      console.error("자동 시작 설정 실패");
    }
  };

  return (
    <div
      className={ds.overlay}
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      onKeyDown={(e) => e.key === "Escape" && onClose()}
      role="dialog"
      aria-modal="true"
      aria-labelledby="settings-title"
    >
      <div className={ds.dialog}>
        <div className={ds.dialogTitle} id="settings-title">설정</div>
        <div className={s.body}>
          {/* 항상 위 */}
          <div className={s.row}>
            <span className={s.rowLabel}>항상 위</span>
            <button
              className={alwaysOnTop ? s.toggleOn : s.toggle}
              onClick={() => handleAlwaysOnTop(!alwaysOnTop)}
              role="switch"
              aria-checked={alwaysOnTop}
            />
          </div>

          {/* 불투명도 */}
          <div className={s.row}>
            <span className={s.rowLabel}>불투명도</span>
            <div className={s.sliderWrap}>
              <input
                type="range"
                className={s.slider}
                min={0.5}
                max={1}
                step={0.05}
                value={opacity}
                onChange={(e) => handleOpacity(parseFloat(e.target.value))}
              />
              <span className={s.sliderValue}>{opacity.toFixed(2)}</span>
            </div>
          </div>

          {/* 테마 */}
          <div className={s.row}>
            <span className={s.rowLabel}>테마</span>
            <div className={s.segment}>
              {(["light", "dark", "system"] as Theme[]).map((t) => (
                <button
                  key={t}
                  className={theme === t ? s.segBtnActive : s.segBtn}
                  onClick={() => handleTheme(t)}
                >
                  {t === "light" ? "라이트" : t === "dark" ? "다크" : "시스템"}
                </button>
              ))}
            </div>
          </div>

          {/* 자동 시작 */}
          <div className={s.row}>
            <span className={s.rowLabel}>OS 부팅 시 자동 실행</span>
            <button
              className={autoStart ? s.toggleOn : s.toggle}
              onClick={() => handleAutoStart(!autoStart)}
              role="switch"
              aria-checked={autoStart}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
