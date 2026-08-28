import { describe, expect, it } from "vitest";
import {
  calculateArea,
  calculatePerimeter,
  canonicalKey,
  evaluateConstraint,
  getMetrics,
  isConnected,
  isHoleFree,
  judgeStep,
  rect,
  shapesEquivalent,
} from "./gridShapeMath";
import type { GridCell, ShapeConstraint, StepResponse } from "./types";
import { findMission } from "../content/missions";

const c = (column: number, row: number): GridCell => ({ column, row } as GridCell);

// --- 고정 fixture ---

const RECTANGLES: Array<[number, number, number, number]> = [
  // [w, h, area, perimeter]
  [1, 1, 1, 4],
  [2, 1, 2, 6],
  [3, 1, 3, 8],
  [4, 1, 4, 10],
  [2, 2, 4, 8],
  [3, 2, 6, 10],
  [4, 2, 8, 12],
  [4, 3, 12, 14],
];

const CONCAVE: Array<[readonly GridCell[], number, number]> = [
  [[c(0, 0), c(0, 1), c(1, 1)], 3, 8], // L 트로미노
  [[c(0, 0), c(0, 1), c(0, 2), c(1, 2)], 4, 10], // L 테트로미노
  [[c(0, 0), c(1, 0), c(2, 0), c(1, 1)], 4, 10], // T 테트로미노
  [[c(1, 0), c(2, 0), c(0, 1), c(1, 1)], 4, 10], // S 테트로미노
  [[c(0, 0), c(1, 0), c(2, 0), c(0, 1), c(2, 1)], 5, 12], // U 펜토미노
  [findMission("shape-notch-04").starterShapes[0].cells, 8, 14], // 홈 도형
];

const DIAGONALS: readonly GridCell[][] = [
  [c(0, 0), c(1, 1)],
  [c(0, 0), c(1, 1), c(2, 2)],
  [c(5, 0), c(4, 1)],
  [c(0, 5), c(1, 4)],
];

function ring(width: number, height: number): GridCell[] {
  return rect(width, height).filter(
    (cell) => cell.column === 0 || cell.row === 0 || cell.column === width - 1 || cell.row === height - 1,
  );
}

const HOLES: Array<[readonly GridCell[], number, number]> = [
  [ring(3, 3), 8, 16],
  [ring(4, 4), 12, 24],
  [ring(5, 5), 16, 32],
  [rect(3, 4).filter((cell) => !(cell.column === 1 && (cell.row === 1 || cell.row === 2))), 10, 20],
];

function cutCorners(): GridCell[] {
  // 4×4에서 네 모서리를 떼낸 오목한 넓이 12 도형(둘레 16).
  return rect(4, 4).filter(
    (cell) => !(cell.column % 3 === 0 && cell.row % 3 === 0),
  );
}

const AREA_12_CONSTRAINT: ShapeConstraint = {
  area: 12,
  requireConnected: true,
  requireHoleFree: true,
};

const PERIMETER_16_MAX_CONSTRAINT: ShapeConstraint = {
  perimeter: 16,
  requireConnected: true,
  requireHoleFree: true,
  objective: "maximize-area",
  optimalArea: 16,
};

// --- 테스트 ---

describe("넓이·둘레 계산(직사각형 8건)", () => {
  RECTANGLES.forEach(([w, h, area, perimeter], index) => {
    it(`${index + 1}. rect(${w},${h})의 넓이는 ${area}, 둘레는 ${perimeter}다`, () => {
      expect(calculateArea(rect(w, h))).toBe(area);
      expect(calculatePerimeter(rect(w, h))).toBe(perimeter);
    });
  });

  it("이동한 같은 직사각형도 같은 넓이·둘레를 가진다", () => {
    expect(calculatePerimeter(rect(3, 2, 2, 1))).toBe(10);
    expect(calculateArea(rect(3, 2, 2, 1))).toBe(6);
  });
});

describe("오목 도형 6건", () => {
  CONCAVE.forEach(([cells, area, perimeter], index) => {
    it(`${index + 1}. 오목 도형의 넓이는 ${area}, 둘레는 ${perimeter}이고 구멍은 없다`, () => {
      expect(calculateArea(cells)).toBe(area);
      expect(calculatePerimeter(cells)).toBe(perimeter);
      expect(isConnected(cells)).toBe(true);
      expect(isHoleFree(cells)).toBe(true);
    });
  });
});

describe("대각선 분리 4건", () => {
  DIAGONALS.forEach((cells, index) => {
    it(`${index + 1}. 대각선만 닿은 도형은 연결되지 않았다고 판정한다`, () => {
      expect(isConnected(cells)).toBe(false);
      const evaluation = evaluateConstraint(cells, AREA_12_CONSTRAINT);
      expect(evaluation.accepted).toBe(false);
      expect(evaluation.failedConstraintKeys).toContain("connected");
    });
  });
});

describe("구멍 도형 4건", () => {
  HOLES.forEach(([cells, area, perimeter], index) => {
    it(`${index + 1}. 내부 구멍이 있으면 구멍 있음으로 판정한다`, () => {
      expect(calculateArea(cells)).toBe(area);
      expect(calculatePerimeter(cells)).toBe(perimeter);
      expect(isConnected(cells)).toBe(true);
      expect(isHoleFree(cells)).toBe(false);
      const evaluation = evaluateConstraint(cells, AREA_12_CONSTRAINT);
      expect(evaluation.failedConstraintKeys).toContain("holeFree");
    });
  });
});

describe("복수 조건 해법 8건", () => {
  it("1. rect(4,3)은 넓이 12 조건을 만족한다", () => {
    expect(evaluateConstraint(rect(4, 3), AREA_12_CONSTRAINT).accepted).toBe(true);
  });
  it("2. rect(6,2)은 넓이 12 조건을 만족한다", () => {
    expect(evaluateConstraint(rect(6, 2), AREA_12_CONSTRAINT).accepted).toBe(true);
  });
  it("3. 이동한 rect(4,3)도 같은 조건을 만족한다", () => {
    expect(evaluateConstraint(rect(4, 3, 1, 1), AREA_12_CONSTRAINT).accepted).toBe(true);
  });
  it("4. 모서리를 떼낸 오목 넓이 12 도형도 만족한다", () => {
    expect(evaluateConstraint(cutCorners(), AREA_12_CONSTRAINT).accepted).toBe(true);
  });
  it("5. rect(4,3)과 rect(6,2)는 둘레가 달라 함께 승인된다", () => {
    const others = new Map([["design-1", getMetrics(rect(4, 3))]]);
    const evaluation = evaluateConstraint(rect(6, 2), { ...AREA_12_CONSTRAINT, distinctFromShapeId: "design-1" }, { others });
    expect(evaluation.accepted).toBe(true);
    expect(evaluation.evidenceKeys).toContain("distinct-ok");
  });
  it("6. 둘레가 같은 넓이 12 쌍은 distinct 조건으로 거부된다", () => {
    const others = new Map([["design-1", getMetrics(rect(6, 2))]]);
    const evaluation = evaluateConstraint(cutCorners(), { ...AREA_12_CONSTRAINT, distinctFromShapeId: "design-1" }, { others });
    expect(evaluation.accepted).toBe(false);
    expect(evaluation.failedConstraintKeys).toContain("distinctFrom");
  });
  it("7. 둘레 16에서 4×4(넓이 16)는 최적으로 승인된다", () => {
    const evaluation = evaluateConstraint(rect(4, 4), PERIMETER_16_MAX_CONSTRAINT);
    expect(evaluation.accepted).toBe(true);
    expect(evaluation.evidenceKeys).toContain("optimal-found");
  });
  it("8. 둘레 16에서 rect(5,3)(넓이 15)은 최적이 아니라고 판정한다", () => {
    const evaluation = evaluateConstraint(rect(5, 3), PERIMETER_16_MAX_CONSTRAINT);
    expect(evaluation.accepted).toBe(false);
    expect(evaluation.failedConstraintKeys).toContain("optimalArea");
    expect(evaluation.failedConstraintKeys).not.toContain("perimeter");
  });

  it("같은 조건을 만족하는 서로 다른 셀 집합은 canonical key가 달라도 모두 유효하다", () => {
    const a = evaluateConstraint(rect(4, 3), AREA_12_CONSTRAINT);
    const b = evaluateConstraint(cutCorners(), AREA_12_CONSTRAINT);
    expect(a.accepted).toBe(true);
    expect(b.accepted).toBe(true);
    expect(canonicalKey(rect(4, 3))).not.toBe(canonicalKey(cutCorners()));
  });
});

describe("중복 셀 거부 4건", () => {
  it("1. 중복 셀이 있으면 승인하지 않는다", () => {
    const evaluation = evaluateConstraint([...rect(3, 2), c(0, 0)], AREA_12_CONSTRAINT);
    expect(evaluation.accepted).toBe(false);
    expect(evaluation.failedConstraintKeys).toContain("duplicate-cells");
  });
  it("2. 넓이는 중복 없이 센다", () => {
    expect(calculateArea([...rect(2, 2), ...rect(2, 2)])).toBe(4);
  });
  it("3. 같은 셀을 여러 번 넣어도 넓이는 1이다", () => {
    expect(calculateArea([c(2, 3), c(2, 3), c(2, 3)])).toBe(1);
  });
  it("4. 중복 셀 오류는 넓이 조건 오류로 뭉개지지 않는다", () => {
    const evaluation = evaluateConstraint([...rect(4, 3), c(0, 0)], AREA_12_CONSTRAINT);
    expect(evaluation.accepted).toBe(false);
    expect(evaluation.failedConstraintKeys).toContain("duplicate-cells");
    expect(evaluation.failedConstraintKeys).not.toContain("area");
    expect(evaluation.metrics.area).toBe(12);
  });
});

describe("canonical key", () => {
  it("이동을 정규화해 같은 모양은 같은 키를 가진다", () => {
    expect(canonicalKey(rect(3, 2))).toBe(canonicalKey(rect(3, 2, 3, 4)));
  });

  it("다른 모양은 다른 키를 가진다", () => {
    expect(canonicalKey(rect(3, 2))).not.toBe(canonicalKey(rect(2, 3)));
  });

  it("키는 셀 ID를 행 우선으로 정렬한다", () => {
    expect(canonicalKey(rect(2, 1))).toBe("c0r0+c1r0");
  });

  it("shapesEquivalent는 이동한 같은 모양을 같은 도형으로 본다", () => {
    expect(shapesEquivalent(rect(3, 2, 2, 2), rect(3, 2))).toBe(true);
    expect(shapesEquivalent(rect(2, 3), rect(3, 2))).toBe(false);
    expect(shapesEquivalent([], [])).toBe(false);
  });
});

describe("여섯 미션 재현(순수 함수만 사용)", () => {
  it("shape-area-01: rect(3,2) 채우기와 둘레 10 세기가 승인된다", () => {
    const mission = findMission("shape-area-01");
    const build = judgeStep(mission, "BUILD", {
      kind: "build",
      panels: { A: rect(3, 2, 1, 2) },
    });
    expect(build.accepted).toBe(true);

    const trace = judgeStep(mission, "TRACE", { kind: "trace", panels: { A: 10 } }, { buildResponse: { kind: "build", panels: { A: rect(3, 2, 1, 2) } } });
    expect(trace.accepted).toBe(true);

    const wrongCount = judgeStep(mission, "TRACE", { kind: "trace", panels: { A: 12 } }, { buildResponse: { kind: "build", panels: { A: rect(3, 2, 1, 2) } } });
    expect(wrongCount.accepted).toBe(false);
  });

  it("shape-same-area-02: 1×6과 2×3의 넓이 6·둘레 14와 10 관계가 승인된다", () => {
    const mission = findMission("shape-same-area-02");
    const buildResponse: StepResponse = {
      kind: "build",
      panels: { A: rect(6, 1), B: rect(3, 2) },
    };
    const trace = judgeStep(mission, "TRACE", { kind: "trace", panels: { A: 14, B: 10 } }, { buildResponse });
    expect(trace.accepted).toBe(true);

    const compare = judgeStep(mission, "COMPARE", { kind: "compare", choiceId: "choice-same-different" }, { buildResponse });
    expect(compare.accepted).toBe(true);

    const wrongCompare = judgeStep(mission, "COMPARE", { kind: "compare", choiceId: "choice-same-same" }, { buildResponse });
    expect(wrongCompare.accepted).toBe(false);
  });

  it("shape-same-perimeter-03: 1×5와 2×4의 둘레 12·넓이 5와 8 관계가 승인된다", () => {
    const mission = findMission("shape-same-perimeter-03");
    const buildResponse: StepResponse = {
      kind: "build",
      panels: { A: rect(5, 1), B: rect(4, 2) },
    };
    const trace = judgeStep(mission, "TRACE", { kind: "trace", panels: { A: 12, B: 12 } }, { buildResponse });
    expect(trace.accepted).toBe(true);

    const compare = judgeStep(mission, "COMPARE", { kind: "compare", choiceId: "choice-different-same" }, { buildResponse });
    expect(compare.accepted).toBe(true);
  });

  it("shape-notch-04: 홈 도형의 둘레 14 세기가 승인된다", () => {
    const mission = findMission("shape-notch-04");
    const cells = mission.starterShapes[0].cells;
    const build = judgeStep(mission, "BUILD", { kind: "build", panels: { A: cells } });
    expect(build.accepted).toBe(true);
    const trace = judgeStep(mission, "TRACE", { kind: "trace", panels: { A: 14 } }, { buildResponse: { kind: "build", panels: { A: cells } } });
    expect(trace.accepted).toBe(true);
    // 홈을 건너뛰고 12를 세면 승인되지 않는다.
    const skipped = judgeStep(mission, "TRACE", { kind: "trace", panels: { A: 12 } }, { buildResponse: { kind: "build", panels: { A: cells } } });
    expect(skipped.accepted).toBe(false);
  });

  it("shape-design-05: 승인 예시 쌍과 다른 복수 해법이 모두 승인된다", () => {
    const mission = findMission("shape-design-05");
    const approved = judgeStep(mission, "DESIGN", {
      kind: "design",
      slots: { "design-1": rect(4, 3), "design-2": rect(6, 2) },
    });
    expect(approved.accepted).toBe(true);

    const alternative = judgeStep(mission, "DESIGN", {
      kind: "design",
      slots: { "design-1": rect(4, 3, 0, 2), "design-2": cutCorners() },
    });
    expect(alternative.accepted).toBe(true);

    const samePerimeterPair = judgeStep(mission, "DESIGN", {
      kind: "design",
      slots: { "design-1": rect(6, 2), "design-2": cutCorners() },
    });
    expect(samePerimeterPair.accepted).toBe(false);
  });

  it("shape-boundary-06: 4×4 평행 이동 9개는 모두 최적으로 승인된다", () => {
    const mission = findMission("shape-boundary-06");
    for (let column = 0; column <= 2; column += 1) {
      for (let row = 0; row <= 2; row += 1) {
        const judgment = judgeStep(mission, "DESIGN", {
          kind: "design",
          slots: { "design-1": rect(4, 4, column, row) },
        });
        expect(judgment.accepted, `4×4 at c${column}r${row}`).toBe(true);
      }
    }
    const smaller = judgeStep(mission, "DESIGN", {
      kind: "design",
      slots: { "design-1": rect(5, 3) },
    });
    expect(smaller.accepted).toBe(false);
  });
});

describe("판단 경계와 입력 계약", () => {
  it("readonly 입력을 변경 없이 처리한다", () => {
    const cells: readonly GridCell[] = Object.freeze([c(0, 0), c(1, 0), c(0, 1), c(1, 1)]);
    const before = [...cells].join(",");
    expect(getMetrics(cells).area).toBe(4);
    expect(canonicalKey(cells).length).toBeGreaterThan(0);
    expect([...cells].join(",")).toBe(before);
  });

  it("빈 셀 집합은 연결되지 않은 것으로 판정한다", () => {
    const metrics = getMetrics([]);
    expect(metrics.area).toBe(0);
    expect(metrics.connected).toBe(false);
    expect(metrics.holeFree).toBe(false);
    expect(evaluateConstraint([], AREA_12_CONSTRAINT).accepted).toBe(false);
  });

  it("승인 평가에는 어린이용 증거 키가 포함된다", () => {
    const evaluation = evaluateConstraint(rect(3, 2), {
      area: 6,
      perimeter: 10,
      requireConnected: true,
      requireHoleFree: true,
    });
    expect(evaluation.evidenceKeys).toEqual(
      expect.arrayContaining(["area-ok", "perimeter-ok", "connected-ok", "hole-free-ok", "cells-unique"]),
    );
  });

  it("존재하지 않는 판넬 응답은 승인하지 않는다", () => {
    const mission = findMission("shape-area-01");
    const judgment = judgeStep(mission, "BUILD", { kind: "build", panels: {} });
    expect(judgment.accepted).toBe(false);
  });

  it("존재하지 않는 근거 상대를 참조하면 승인하지 않는다", () => {
    const evaluation = evaluateConstraint(rect(6, 2), { ...AREA_12_CONSTRAINT, distinctFromShapeId: "ghost" });
    expect(evaluation.accepted).toBe(false);
    expect(evaluation.failedConstraintKeys).toContain("distinctFrom:missing");
  });
});
