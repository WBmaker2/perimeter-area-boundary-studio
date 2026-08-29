import { useState } from "react";
import { UpdateHistoryDialog } from "./UpdateHistoryDialog";

/** 모든 단계에서 열 수 있는 작은 헤더 버튼이다. 닫으면 이 버튼으로 초점이 돌아온다. */
export function UpdateHistoryButton() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        type="button"
        className="update-history-button"
        aria-haspopup="dialog"
        onClick={() => setOpen(true)}
      >
        업데이트 내역
      </button>
      <UpdateHistoryDialog open={open} onClose={() => setOpen(false)} />
    </>
  );
}
