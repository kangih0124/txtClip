import { useState, useRef, useEffect } from "react";
import s from "./Dialog.module.css";

interface Props {
  title: string;
  defaultValue?: string;
  onConfirm: (name: string) => void;
  onCancel: () => void;
}

export function FolderNameDialog({
  title,
  defaultValue = "",
  onConfirm,
  onCancel,
}: Props) {
  const [value, setValue] = useState(defaultValue);
  const inputRef = useRef<HTMLInputElement>(null);
  const trimmed = value.trim();

  useEffect(() => {
    inputRef.current?.focus();
    if (defaultValue) inputRef.current?.select();
  }, [defaultValue]);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && trimmed) onConfirm(trimmed);
    if (e.key === "Escape") onCancel();
  };

  return (
    <div
      className={s.overlay}
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onCancel();
      }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="dlg-title"
    >
      <div className={s.dialog}>
        <div className={s.dialogTitle} id="dlg-title">
          {title}
        </div>
        <div className={s.dialogBody}>
          <label className={s.label}>폴더 이름</label>
          <input
            ref={inputRef}
            className={s.input}
            value={value}
            onChange={(e) => setValue(e.target.value)}
            onKeyDown={handleKeyDown}
            maxLength={100}
          />
          <div className={s.charCount}>{value.length}/100</div>
        </div>
        <div className={s.dialogFooter}>
          <button className={s.btnSecondary} onClick={onCancel}>
            취소
          </button>
          <button
            className={s.btnPrimary}
            disabled={!trimmed}
            onClick={() => onConfirm(trimmed)}
          >
            확인
          </button>
        </div>
      </div>
    </div>
  );
}
