import { useState, useEffect } from "react";
import { getDescendantCounts } from "../../lib/folders";
import s from "./Dialog.module.css";

interface Props {
  folderId: string;
  folderName: string;
  onConfirm: () => void;
  onCancel: () => void;
}

export function DeleteDialog({ folderId, folderName, onConfirm, onCancel }: Props) {
  const [counts, setCounts] = useState<{ folders: number; notes: number } | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    getDescendantCounts(folderId)
      .then(setCounts)
      .catch(() => setError("폴더 정보를 불러올 수 없습니다"));
  }, [folderId]);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Escape") onCancel();
  };

  // 안내 문구 조립
  const details: string[] = [];
  if (counts) {
    if (counts.notes > 0) details.push(`노트 ${counts.notes}개`);
    if (counts.folders > 0) details.push(`하위 폴더 ${counts.folders}개`);
  }

  if (error) {
    return (
      <div className={s.overlay} role="dialog" aria-modal="true">
        <div className={s.dialog}>
          <div className={s.dialogTitle}>오류</div>
          <div className={s.dialogBody}>
            <div className={s.dangerText}>{error}</div>
          </div>
          <div className={s.dialogFooter}>
            <button className={s.btnSecondary} onClick={onCancel}>닫기</button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      className={s.overlay}
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onCancel();
      }}
      onKeyDown={handleKeyDown}
      role="dialog"
      aria-modal="true"
      aria-labelledby="del-title"
    >
      <div className={s.dialog}>
        <div className={s.dialogTitle} id="del-title">
          삭제 확인
        </div>
        <div className={s.dialogBody}>
          <div className={s.dangerText}>
            📁 {folderName} 폴더
            {details.length > 0 && <>와 안의 {details.join(", ")}</>}를 모두
            삭제할까요?
          </div>
          <div className={s.dangerWarn}>이 작업은 되돌릴 수 없습니다.</div>
        </div>
        <div className={s.dialogFooter}>
          <button className={s.btnSecondary} onClick={onCancel}>
            취소
          </button>
          <button className={s.btnDanger} onClick={onConfirm}>
            삭제
          </button>
        </div>
      </div>
    </div>
  );
}
