import type { GridCell, ShapeMetrics } from "./types";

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
