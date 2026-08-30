import type { GridCell } from "../../domain/types";
import { calculateArea } from "../../domain/gridShapeMath";
import { CellGrid } from "./CellGrid";
import { CountStepper } from "./CountStepper";
import "./workbench.css";

interface FillAreaProps {
  readonly label: string;
  readonly instruction: string;
  readonly cells: readonly GridCell[];
  readonly onToggleCell: (cell: GridCell) => void;
  readonly locked: boolean;
}

/** 칸 채우기/설계 작업대 한 칸. 채운 칸 수는 실시간으로 보여 주지만 둘레는 숨긴다. */
export function FillArea({ label, instruction, cells, onToggleCell, locked }: FillAreaProps) {
  return (
    <section className="workbench-area" aria-label={label}>
      <div className="workbench-area__header">
        <h4 className="workbench-area__title">{label}</h4>
        <span className="workbench-area__unit">단위 칸</span>
      </div>
      <p className="workbench-area__instruction">{instruction}</p>
      {locked ? (
        <CellGrid label={`${label} 격자`} selected={cells} />
      ) : (
        <CellGrid label={`${label} 격자`} selected={cells} onToggle={onToggleCell} />
      )}
      <p className="workbench-area__count">지금 채운 칸: {calculateArea(cells)}칸</p>
    </section>
  );
}

interface TraceAreaProps {
  readonly label: string;
  readonly instruction: string;
  readonly built: readonly GridCell[];
  readonly count: number;
  readonly onCountChange: (value: number) => void;
  readonly revealedEdges: number;
  readonly onRevealMore: () => void;
  readonly onRevealAll: () => void;
  readonly edgeCount: number;
}

/** 경계 추적 작업대. 만든 도형의 바깥 변을 굵은 선과 번호로 보여 준다. */
export function TraceArea({
  label,
  instruction,
  built,
  count,
  onCountChange,
  revealedEdges,
  onRevealMore,
  onRevealAll,
  edgeCount,
}: TraceAreaProps) {
  return (
    <section className="workbench-area" aria-label={label}>
      <div className="workbench-area__header">
        <h4 className="workbench-area__title">{label}</h4>
        <span className="workbench-area__unit">바깥 변</span>
      </div>
      <p className="workbench-area__instruction">{instruction}</p>
      <CellGrid
        label={`${label} 격자`}
        selected={built}
        showBoundary
        revealedEdges={revealedEdges}
      />
      <div className="trace-controls">
        <p className="trace-controls__reveal" role="status">
          {revealedEdges === 0
            ? "아직 번호를 숨겼어요. 한 변씩 보며 세어 보세요."
            : `${revealedEdges}번 변까지 보이는 중`}
        </p>
        <div className="trace-controls__buttons">
          <button className="tool-button" type="button" onClick={onRevealMore} disabled={revealedEdges >= edgeCount}>
            한 변씩 보기
          </button>
          <button className="tool-button" type="button" onClick={onRevealAll} disabled={revealedEdges >= edgeCount}>
            모두 보기
          </button>
        </div>
        <CountStepper
          id={`trace-count-${label}`}
          label={`${label} 바깥 변 수`}
          value={count}
          onChange={onCountChange}
        />
      </div>
    </section>
  );
}
