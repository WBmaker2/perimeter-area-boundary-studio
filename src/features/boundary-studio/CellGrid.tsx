import { useRef, useState } from "react";
import { cellId } from "../../domain/gridShapeMath";
import type { GridCell } from "../../domain/types";
import "./workbench.css";

export interface BoundaryEdge {
  readonly x1: number;
  readonly y1: number;
  readonly x2: number;
  readonly y2: number;
  readonly labelX: number;
  readonly labelY: number;
}

const U = 10; // SVG 단위: 한 칸 = 10, 격자 전체 = 60

const EDGE_DIRECTIONS = [
  {
    dc: 0,
    dr: -1,
    points: (c: number, r: number): [number, number, number, number] => [c * U, r * U, (c + 1) * U, r * U],
    label: (c: number, r: number): [number, number] => [(c + 0.5) * U, r * U - 1.7],
  },
  {
    dc: 1,
    dr: 0,
    points: (c: number, r: number): [number, number, number, number] => [(c + 1) * U, r * U, (c + 1) * U, (r + 1) * U],
    label: (c: number, r: number): [number, number] => [(c + 1) * U + 1.9, (r + 0.5) * U],
  },
  {
    dc: 0,
    dr: 1,
    points: (c: number, r: number): [number, number, number, number] => [c * U, (r + 1) * U, (c + 1) * U, (r + 1) * U],
    label: (c: number, r: number): [number, number] => [(c + 0.5) * U, (r + 1) * U + 2.7],
  },
  {
    dc: -1,
    dr: 0,
    points: (c: number, r: number): [number, number, number, number] => [c * U, r * U, c * U, (r + 1) * U],
    label: (c: number, r: number): [number, number] => [c * U - 1.9, (r + 0.5) * U],
  },
] as const;

/** 바깥에 노출된 변 목록(격자 좌표). 번호는 행 우선 순서다. */
export function boundaryEdgesOf(cells: readonly GridCell[]): BoundaryEdge[] {
  const occupied = new Set(cells.map(cellId));
  const sorted = [...cells].sort((a, b) => a.row - b.row || a.column - b.column);
  const edges: BoundaryEdge[] = [];
  for (const cell of sorted) {
    for (const direction of EDGE_DIRECTIONS) {
      if (occupied.has(`c${cell.column + direction.dc}r${cell.row + direction.dr}`)) continue;
      const [x1, y1, x2, y2] = direction.points(cell.column, cell.row);
      const [labelX, labelY] = direction.label(cell.column, cell.row);
      edges.push({ x1, y1, x2, y2, labelX, labelY });
    }
  }
  return edges;
}

interface CellGridProps {
  /** 접근 가능한 이름: "판넬 A 격자", "도형 1 격자" 등. */
  readonly label: string;
  readonly selected: readonly GridCell[];
  readonly onToggle?: (cell: GridCell) => void;
  /** TRACE처럼 바깥 변 오버레이를 보여 줄 때 참. */
  readonly showBoundary?: boolean;
  readonly revealedEdges?: number;
}

const ALL_CELLS: readonly GridCell[] = (() => {
  const cells: GridCell[] = [];
  for (let row = 0; row < 6; row += 1) {
    for (let column = 0; column < 6; column += 1) {
      cells.push({ column, row } as GridCell);
    }
  }
  return cells;
})();

export function CellGrid({
  label,
  selected,
  onToggle,
  showBoundary = false,
  revealedEdges = 0,
}: CellGridProps) {
  const selectedKeys = new Set(selected.map(cellId));
  const buttonRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const [focusedKey, setFocusedKey] = useState("c0r0");

  const moveFocus = (cell: GridCell, dc: number, dr: number) => {
    const column = Math.min(5, Math.max(0, cell.column + dc));
    const row = Math.min(5, Math.max(0, cell.row + dr));
    const key = `c${column}r${row}`;
    setFocusedKey(key);
    buttonRefs.current[key]?.focus();
  };

  const summary =
    selected.length === 0
      ? "아직 고른 칸이 없어요."
      : `선택한 칸: ${[...selected]
          .sort((a, b) => a.row - b.row || a.column - b.column)
          .map((cell) => `${cell.column + 1}열 ${cell.row + 1}행`)
          .join(", ")}`;

  const edges = showBoundary ? boundaryEdgesOf(selected) : [];

  return (
    <div className="cell-grid-wrap">
      <div className="cell-grid-area">
        <div className="cell-grid" role="group" aria-label={label}>
          {ALL_CELLS.map((cell) => {
            const key = cellId(cell);
            const isSelected = selectedKeys.has(key);
            if (!onToggle) {
              return (
                <span
                  key={key}
                  className={isSelected ? "cell cell--filled" : "cell"}
                  aria-hidden="true"
                />
              );
            }
            return (
              <button
                key={key}
                type="button"
                ref={(element) => {
                  buttonRefs.current[key] = element;
                }}
                className={isSelected ? "cell cell--selected" : "cell"}
                aria-pressed={isSelected}
                aria-label={`${cell.column + 1}열 ${cell.row + 1}행 칸`}
                tabIndex={focusedKey === key ? 0 : -1}
                onFocus={() => setFocusedKey(key)}
                onKeyDown={(event) => {
                  if (event.key === "ArrowRight") {
                    event.preventDefault();
                    moveFocus(cell, 1, 0);
                  } else if (event.key === "ArrowLeft") {
                    event.preventDefault();
                    moveFocus(cell, -1, 0);
                  } else if (event.key === "ArrowDown") {
                    event.preventDefault();
                    moveFocus(cell, 0, 1);
                  } else if (event.key === "ArrowUp") {
                    event.preventDefault();
                    moveFocus(cell, 0, -1);
                  }
                }}
                onClick={() => onToggle(cell)}
              >
                {isSelected ? (
                  <svg viewBox="0 0 24 24" className="cell__check" aria-hidden="true" focusable="false">
                    <path
                      d="M5 13 L10 18 L19 7"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="3.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                ) : null}
              </button>
            );
          })}
        </div>
        {showBoundary ? (
          <svg className="cell-grid__boundary" viewBox="-5 -5 70 70" aria-hidden="true" focusable="false">
            {edges.map((edge, index) => (
              <g key={`${edge.x1}-${edge.y1}-${edge.x2}-${edge.y2}`}>
                <line x1={edge.x1} y1={edge.y1} x2={edge.x2} y2={edge.y2} className="boundary-edge boundary-edge--outer" />
                <line x1={edge.x1} y1={edge.y1} x2={edge.x2} y2={edge.y2} className="boundary-edge boundary-edge--inner" />
                {index < revealedEdges ? (
                  <g className="boundary-label">
                    <circle cx={edge.labelX} cy={edge.labelY} r={2.7} />
                    <text x={edge.labelX} y={edge.labelY + 1.05}>
                      {index + 1}
                    </text>
                  </g>
                ) : null}
              </g>
            ))}
          </svg>
        ) : null}
      </div>
      <p className="cell-grid__summary" role="status">
        {summary}
      </p>
    </div>
  );
}
