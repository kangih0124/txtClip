import s from "../folders/Dialog.module.css";

interface Props {
  noteTitle: string;
  onConfirm: () => void;
  onCancel: () => void;
}

export function NoteDeleteDialog({ noteTitle, onConfirm, onCancel }: Props) {
  return (
    <div
      className={s.overlay}
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onCancel();
      }}
      onKeyDown={(e) => e.key === "Escape" && onCancel()}
      role="dialog"
      aria-modal="true"
    >
      <div className={s.dialog}>
        <div className={s.dialogTitle}>삭제 확인</div>
        <div className={s.dialogBody}>
          <div className={s.dangerText}>
            📝 {noteTitle}
            <br />
            이 노트를 삭제할까요?
          </div>
          <div className={s.dangerWarn}>이 작업은 되돌릴 수 없습니다.</div>
        </div>
        <div className={s.dialogFooter}>
          <button className={s.btnSecondary} onClick={onCancel}>취소</button>
          <button className={s.btnDanger} onClick={onConfirm}>삭제</button>
        </div>
      </div>
    </div>
  );
}
