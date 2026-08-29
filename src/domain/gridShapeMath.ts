import type {
  CompareRelation,
  GridCell,
  MissionContent,
  ShapeConstraint,
  ShapeEvaluation,
  ShapeMetrics,
  SessionStep,
  StepJudgment,
  StepResponse,
} from "./types";

// 6×6 격자: column과 row는 0부터 5까지다.
const GRID_MAX = 5;
const NEIGHBOR_OFFSETS: readonly (readonly [number, number])[] = [
  [-1, 0],
  [1, 0],
  [0, -1],
  [0, 1],
];

function toCell(column: number, row: number): GridCell | null {
  if (column < 0 || column > GRID_MAX || row < 0 || row > GRID_MAX) return null;
  return { column, row } as GridCell;
}

/** c{column}r{row} 형태의 셀 ID. 왼쪽 위가 c0r0이다. */
export function cellId(cell: GridCell): string {
  return `c${cell.column}r${cell.row}`;
}

function cellKey(cell: GridCell): string {
  return `${cell.column}:${cell.row}`;
}

/** 중복 셀을 제거한다. 입력을 바꾸지 않는다. */
export function dedupeCells(cells: readonly GridCell[]): GridCell[] {
  const seen = new Set<string>();
  const result: GridCell[] = [];
  for (const cell of cells) {
    const key = cellKey(cell);
    if (!seen.has(key)) {
      seen.add(key);
      result.push(cell);
    }
  }
  return result;
}

/** rect(w,h): c0r0에서 시작하는 w열×h행 셀 집합. */
export function rect(
  width: number,
  height: number,
  originColumn = 0,
  originRow = 0,
): GridCell[] {
  const cells: GridCell[] = [];
  for (let row = originRow; row < originRow + height; row += 1) {
    for (let column = originColumn; column < originColumn + width; column += 1) {
      const cell = toCell(column, row);
      if (!cell) throw new Error(`rect(${width},${height})가 6×6 격자를 벗어났습니다.`);
      cells.push(cell);
    }
  }
  return cells;
}

/** 넓이 = 중복 없이 채운 단위 정사각형 수. 픽셀 면적을 사용하지 않는다. */
export function calculateArea(cells: readonly GridCell[]): number {
  return dedupeCells(cells).length;
}

function neighborsOf(cell: GridCell): GridCell[] {
  const result: GridCell[] = [];
  for (const [dc, dr] of NEIGHBOR_OFFSETS) {
    const neighbor = toCell(cell.column + dc, cell.row + dr);
    if (neighbor) result.push(neighbor);
  }
  return result;
}

/** 둘레 = 인접 선택 셀이 없는 노출 변의 개수. 격자 경계에 닿은 변도 노출 변이다. */
export function calculatePerimeter(cells: readonly GridCell[]): number {
  const unique = dedupeCells(cells);
  const occupied = new Set(unique.map(cellKey));
  let perimeter = 0;
  for (const cell of unique) {
    for (const [dc, dr] of NEIGHBOR_OFFSETS) {
      const neighbor = toCell(cell.column + dc, cell.row + dr);
      if (!neighbor || !occupied.has(cellKey(neighbor))) perimeter += 1;
    }
  }
  return perimeter;
}

/** 상하좌우로 연결되어야 한다. 대각선 접촉만 있는 구성은 연결로 보지 않는다. */
export function isConnected(cells: readonly GridCell[]): boolean {
  const unique = dedupeCells(cells);
  if (unique.length === 0) return false;
  const occupied = new Set(unique.map(cellKey));
  const visited = new Set<string>([cellKey(unique[0])]);
  const queue: GridCell[] = [unique[0]];
  while (queue.length > 0) {
    const current = queue.shift() as GridCell;
    for (const neighbor of neighborsOf(current)) {
      const key = cellKey(neighbor);
      if (occupied.has(key) && !visited.has(key)) {
        visited.add(key);
        queue.push(neighbor);
      }
    }
  }
  return visited.size === unique.length;
}

/** 내부 구멍이 없으면 참. bbox 안의 빈 칸이 외부와 이어지지 않으면 구멍으로 본다. */
export function isHoleFree(cells: readonly GridCell[]): boolean {
  const unique = dedupeCells(cells);
  if (unique.length === 0) return false;
  const occupied = new Set(unique.map(cellKey));
  const minX = Math.min(...unique.map((c) => c.column));
  const maxX = Math.max(...unique.map((c) => c.column));
  const minY = Math.min(...unique.map((c) => c.row));
  const maxY = Math.max(...unique.map((c) => c.row));

  const outside = new Set<string>();
  const queue: Array<{ column: number; row: number }> = [];
  const enqueueEmpty = (column: number, row: number) => {
    const key = `${column}:${row}`;
    if (occupied.has(key) || outside.has(key)) return;
    outside.add(key);
    queue.push({ column, row });
  };
  for (let column = minX; column <= maxX; column += 1) {
    enqueueEmpty(column, minY);
    enqueueEmpty(column, maxY);
  }
  for (let row = minY; row <= maxY; row += 1) {
    enqueueEmpty(minX, row);
    enqueueEmpty(maxX, row);
  }
  while (queue.length > 0) {
    const current = queue.shift() as { column: number; row: number };
    for (const [dc, dr] of NEIGHBOR_OFFSETS) {
      const column = current.column + dc;
      const row = current.row + dr;
      if (column < minX || column > maxX || row < minY || row > maxY) continue;
      enqueueEmpty(column, row);
    }
  }
  for (let column = minX; column <= maxX; column += 1) {
    for (let row = minY; row <= maxY; row += 1) {
      if (!occupied.has(`${column}:${row}`) && !outside.has(`${column}:${row}`)) {
        return false;
      }
    }
  }
  return true;
}

export function getMetrics(cells: readonly GridCell[]): ShapeMetrics {
  const unique = dedupeCells(cells);
  return {
    area: unique.length,
    perimeter: calculatePerimeter(cells),
    connected: isConnected(cells),
    holeFree: isHoleFree(cells),
  };
}

/** 이동을 정규화한 셀 집합 키. 같은 모양은 어디에 놓아도 같은 키를 가진다. */
export function canonicalKey(cells: readonly GridCell[]): string {
  const unique = dedupeCells(cells);
  if (unique.length === 0) return "";
  const minX = Math.min(...unique.map((c) => c.column));
  const minY = Math.min(...unique.map((c) => c.row));
  const normalized = unique
    .map((c) => ({ column: c.column - minX, row: c.row - minY }))
    .sort((a, b) => a.row - b.row || a.column - b.column);
  return normalized.map((c) => `c${c.column}r${c.row}`).join("+");
}

/** 이동만 다른 같은 모양인지 확인한다. */
export function shapesEquivalent(a: readonly GridCell[], b: readonly GridCell[]): boolean {
  const key = canonicalKey(a);
  return key !== "" && key === canonicalKey(b);
}

// --- 단일 판정 경계: 이 파일 아래의 함수만 정오·충족·판단 보류를 계산한다. ---

export interface ConstraintContext {
  /** distinctFromShapeId가 참조하는 다른 슬롯의 계산 결과. */
  readonly others?: ReadonlyMap<string, ShapeMetrics>;
}

/** 하나의 조건에 대한 충족 여부를 계산한다. 실패 조건 키와 증거 키를 함께 돌려준다. */
export function evaluateConstraint(
  cells: readonly GridCell[],
  constraint: ShapeConstraint,
  context: ConstraintContext = {},
): ShapeEvaluation {
  const unique = dedupeCells(cells);
  const metrics = getMetrics(cells);
  const failedConstraintKeys: string[] = [];
  const evidenceKeys: string[] = [];

  if (unique.length !== cells.length) {
    failedConstraintKeys.push("duplicate-cells");
  } else {
    evidenceKeys.push("cells-unique");
  }
  if (constraint.area !== undefined) {
    if (metrics.area === constraint.area) evidenceKeys.push("area-ok");
    else failedConstraintKeys.push("area");
  }
  if (constraint.perimeter !== undefined) {
    if (metrics.perimeter === constraint.perimeter) evidenceKeys.push("perimeter-ok");
    else failedConstraintKeys.push("perimeter");
  }
  if (constraint.requireConnected) {
    if (metrics.connected) evidenceKeys.push("connected-ok");
    else failedConstraintKeys.push("connected");
  }
  if (constraint.requireHoleFree) {
    if (metrics.holeFree) evidenceKeys.push("hole-free-ok");
    else failedConstraintKeys.push("holeFree");
  }
  if (constraint.distinctFromShapeId !== undefined) {
    const reference = context.others?.get(constraint.distinctFromShapeId);
    if (!reference) {
      failedConstraintKeys.push("distinctFrom:missing");
    } else if (reference.perimeter !== metrics.perimeter) {
      evidenceKeys.push("distinct-ok");
    } else {
      failedConstraintKeys.push("distinctFrom");
    }
  }
  if (
    constraint.objective === "maximize-area" &&
    constraint.optimalArea !== undefined &&
    failedConstraintKeys.length === 0
  ) {
    if (metrics.area >= constraint.optimalArea) evidenceKeys.push("optimal-found");
    else failedConstraintKeys.push("optimalArea");
  }

  return {
    accepted: failedConstraintKeys.length === 0,
    metrics,
    failedConstraintKeys,
    evidenceKeys,
  };
}

/** 두 도형의 넓이·둘레 관계를 계산한다. */
export function compareRelation(a: ShapeMetrics, b: ShapeMetrics): CompareRelation {
  if (a.area === b.area && a.perimeter === b.perimeter) return "same-area-same-perimeter";
  if (a.area === b.area) return "same-area-different-perimeter";
  if (a.perimeter === b.perimeter) return "different-area-same-perimeter";
  return "different-area-different-perimeter";
}

/** 학생이 고른 근거 중 옳은 것과 다시 생각할 것을 나눈다. 컴포넌트는 soundIds를 직접 읽지 않는다. */
export function judgeEvidence(
  mission: MissionContent,
  stepKey: SessionStep,
  chosenIds: readonly string[],
): { readonly soundIds: readonly string[]; readonly unsoundIds: readonly string[] } {
  const spec = mission.steps.find((step) => step.step === stepKey)?.evidence;
  const sound = spec?.soundIds ?? [];
  return {
    soundIds: chosenIds.filter((id) => sound.includes(id)),
    unsoundIds: chosenIds.filter((id) => !sound.includes(id)),
  };
}

export interface StepJudgeDeps {
  /** TRACE·COMPARE 판정에 필요한 같은 미션의 BUILD 응답. */
  readonly buildResponse?: StepResponse;
}

function buildPanelsOf(response: StepResponse | undefined): Readonly<Record<string, readonly GridCell[]>> | undefined {
  return response && response.kind === "build" ? response.panels : undefined;
}

/** 미션 단계 응답 하나를 판정한다. 컴포넌트는 이 결과만 렌더링한다. */
export function judgeStep(
  mission: MissionContent,
  stepKey: SessionStep,
  response: StepResponse,
  deps: StepJudgeDeps = {},
): StepJudgment {
  if (stepKey === "PREDICT") {
    return { accepted: true, evidenceKeys: ["prediction-recorded"] };
  }
  if (stepKey === "BUILD") {
    if (response.kind !== "build") return { accepted: false, evidenceKeys: ["response-kind-mismatch"] };
    let accepted = true;
    const evidenceKeys: string[] = [];
    for (const panel of mission.panels) {
      const built = response.panels[panel.panelKey] ?? [];
      const starter = mission.starterShapes.find((shape) => shape.id === panel.shapeId);
      const metrics = getMetrics(built);
      const ok =
        starter !== undefined &&
        shapesEquivalent(built, starter.cells) &&
        metrics.connected &&
        metrics.holeFree;
      evidenceKeys.push(ok ? `panel-${panel.panelKey}-shape-ok` : `panel-${panel.panelKey}-shape-differs`);
      accepted = accepted && ok;
    }
    return { accepted, evidenceKeys };
  }
  if (stepKey === "TRACE") {
    if (response.kind !== "trace") return { accepted: false, evidenceKeys: ["response-kind-mismatch"] };
    const build = buildPanelsOf(deps.buildResponse);
    let accepted = true;
    const evidenceKeys: string[] = [];
    for (const panel of mission.panels) {
      const built = build?.[panel.panelKey] ?? [];
      const expected = calculatePerimeter(built);
      const entered = response.panels[panel.panelKey];
      const ok = built.length > 0 && typeof entered === "number" && Number.isInteger(entered) && entered === expected;
      evidenceKeys.push(
        ok ? `panel-${panel.panelKey}-perimeter-count-ok` : `panel-${panel.panelKey}-perimeter-count-mismatch`,
      );
      accepted = accepted && ok;
    }
    return { accepted, evidenceKeys };
  }
  if (stepKey === "COMPARE") {
    if (response.kind !== "compare") return { accepted: false, evidenceKeys: ["response-kind-mismatch"] };
    const build = buildPanelsOf(deps.buildResponse);
    const relation = compareRelation(getMetrics(build?.A ?? []), getMetrics(build?.B ?? []));
    const compareStep = mission.steps.find((step) => step.step === "COMPARE");
    const choice = compareStep?.compareChoices?.find((candidate) => candidate.id === response.choiceId);
    const ok = choice !== undefined && choice.relation === relation;
    return {
      accepted: ok,
      evidenceKeys: [
        `compare-${relation}`,
        ok ? "relation-ok" : "relation-mismatch",
      ],
    };
  }
  if (stepKey === "DESIGN" || stepKey === "REVISE") {
    if (response.kind !== "design") return { accepted: false, evidenceKeys: ["response-kind-mismatch"] };
    const slotMetrics = new Map(
      mission.designSlots.map((slot) => [slot.slotId, getMetrics(response.slots[slot.slotId] ?? [])] as const),
    );
    let accepted = true;
    const evidenceKeys: string[] = [];
    mission.designSlots.forEach((slot, index) => {
      const constraint = mission.constraints[index];
      if (!constraint) {
        accepted = false;
        evidenceKeys.push(`${slot.slotId}:missing-constraint`);
        return;
      }
      const evaluation = evaluateConstraint(response.slots[slot.slotId] ?? [], constraint, {
        others: slotMetrics,
      });
      for (const key of evaluation.evidenceKeys) evidenceKeys.push(`${slot.slotId}:${key}`);
      for (const key of evaluation.failedConstraintKeys) evidenceKeys.push(`${slot.slotId}:failed-${key}`);
      accepted = accepted && evaluation.accepted;
    });
    return { accepted, evidenceKeys };
  }
  return { accepted: false, evidenceKeys: ["unknown-step"] };
}
