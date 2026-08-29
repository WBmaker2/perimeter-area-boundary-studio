import { ModalDialog } from "./ModalDialog";
import { UPDATE_HISTORY } from "../update/updateHistory";

interface UpdateHistoryDialogProps {
  readonly open: boolean;
  readonly onClose: () => void;
}

export function UpdateHistoryDialog({ open, onClose }: UpdateHistoryDialogProps) {
  return (
    <ModalDialog open={open} onClose={onClose} title="업데이트 내역">
      <p>이 활동이 바뀐 기록이에요. 최신 날짜가 맨 앞에 있어요.</p>
      <ul className="update-history">
        {UPDATE_HISTORY.map((entry) => (
          <li key={`${entry.date}-${entry.title}`}>
            <strong>{entry.date}</strong> — {entry.title}
            {entry.detail ? <span className="update-history__detail"> {entry.detail}</span> : null}
          </li>
        ))}
      </ul>
    </ModalDialog>
  );
}
