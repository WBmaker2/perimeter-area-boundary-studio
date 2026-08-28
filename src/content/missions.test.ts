import { describe, expect, it } from "vitest";
import { canonicalKey, getMetrics } from "../domain/gridShapeMath";
import type { CompareRelation, MissionId, MissionContent } from "../domain/types";
import { findMission, MISSION_IDS, MISSIONS } from "./missions";

const EXPECTED_MISSION_IDS: readonly MissionId[] = [
  "shape-area-01",
  "shape-same-area-02",
  "shape-same-perimeter-03",
  "shape-notch-04",
  "shape-design-05",
  "shape-boundary-06",
];

const EXPECTED_FLOWS: Record<MissionId, readonly string[]> = {
  "shape-area-01": ["PREDICT", "BUILD", "TRACE"],
  "shape-same-area-02": ["PREDICT", "BUILD", "TRACE", "COMPARE"],
  "shape-same-perimeter-03": ["PREDICT", "BUILD", "TRACE", "COMPARE"],
  "shape-notch-04": ["PREDICT", "BUILD", "TRACE"],
  "shape-design-05": ["DESIGN", "REVISE"],
  "shape-boundary-06": ["DESIGN", "REVISE"],
};

const ALL_RELATIONS: readonly CompareRelation[] = [
  "same-area-same-perimeter",
  "same-area-different-perimeter",
  "different-area-same-perimeter",
  "different-area-different-perimeter",
];

describe("검수된 고정 미션", () => {
  it("정확히 6개 미션을 계획서와 같은 순서로 제공한다", () => {
    expect(MISSIONS).toHaveLength(6);
    expect(MISSION_IDS).toEqual(EXPECTED_MISSION_IDS);
  });

  it("미션 ID가 유일하다", () => {
    const ids = MISSIONS.map((mission) => mission.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("모든 시작 도형이 6×6 안에 있고 중복 없이 연결·구멍 없음이다", () => {
    for (const mission of MISSIONS) {
      if (mission.starterShapes.length === 0) continue; // 설계 미션은 시작 도형이 없다.
      expect(mission.starterShapes.length, mission.id).toBeGreaterThan(0);
      for (const shape of mission.starterShapes) {
        expect(shape.cells.length, shape.id).toBeGreaterThan(0);
        for (const cell of shape.cells) {
          expect(cell.column, shape.id).toBeGreaterThanOrEqual(0);
          expect(cell.column, shape.id).toBeLessThanOrEqual(5);
          expect(cell.row, shape.id).toBeGreaterThanOrEqual(0);
          expect(cell.row, shape.id).toBeLessThanOrEqual(5);
        }
        const metrics = getMetrics(shape.cells);
        expect(metrics.connected, `${mission.id}/${shape.id}`).toBe(true);
        expect(metrics.holeFree, `${mission.id}/${shape.id}`).toBe(true);
        expect(getMetrics([...shape.cells, ...shape.cells]).area, shape.id).toBe(
          shape.cells.length,
        );
      }
    }
  });

  it("판넬 기대 넓이·둘레가 순수 함수 결과와 일치한다", () => {
    const expectedTable: Record<MissionId, Array<[string, number, number]>> = {
      "shape-area-01": [["A", 6, 10]],
      "shape-same-area-02": [
        ["A", 6, 14],
        ["B", 6, 10],
      ],
      "shape-same-perimeter-03": [
        ["A", 5, 12],
        ["B", 8, 12],
      ],
      "shape-notch-04": [["A", 8, 14]],
      "shape-design-05": [],
      "shape-boundary-06": [],
    };
    for (const mission of MISSIONS) {
      const expected = expectedTable[mission.id];
      expect(mission.panels.map((p) => p.panelKey), mission.id).toEqual(
        expected.map(([key]) => key),
      );
      for (const panel of mission.panels) {
        const shape = mission.starterShapes.find((s) => s.id === panel.shapeId);
        expect(shape, `${mission.id} 판넬 ${panel.panelKey}`).toBeDefined();
        const metrics = getMetrics(shape?.cells ?? []);
        expect(metrics.area, `${mission.id}/${panel.panelKey} 넓이`).toBe(
          expected.find(([key]) => key === panel.panelKey)?.[1],
        );
        expect(metrics.perimeter, `${mission.id}/${panel.panelKey} 둘레`).toBe(
          expected.find(([key]) => key === panel.panelKey)?.[2],
        );
        expect(panel.expectedMetrics, `${mission.id}/${panel.panelKey} 문서 기대값`).toEqual({
          area: metrics.area,
          perimeter: metrics.perimeter,
          connected: metrics.connected,
          holeFree: metrics.holeFree,
        });
      }
    }
  });

  it("미션별 단계 흐름이 계획과 같다", () => {
    for (const mission of MISSIONS) {
      const flow = mission.steps.map((step) => step.step);
      expect(flow, mission.id).toEqual(EXPECTED_FLOWS[mission.id]);
    }
  });

  it("모든 미션이 출처·검수 상태·오개념 방지 문구를 가진다", () => {
    for (const mission of MISSIONS) {
      expect(mission.sourceNote.trim(), mission.id).not.toBe("");
      expect(mission.reviewStatus, mission.id).toBe("approved");
      expect(mission.misconceptionGuard.trim(), mission.id).not.toBe("");
      expect(mission.title.trim(), mission.id).not.toBe("");
      expect(mission.scene.trim(), mission.id).not.toBe("");
      expect(mission.intro.trim(), mission.id).not.toBe("");
    }
  });

  it("예측 단계 선택지를 가진 미션은 4개 이상의 선택지를 제공한다", () => {
    for (const mission of MISSIONS) {
      const predict = mission.steps.find((step) => step.step === "PREDICT");
      if (!predict) continue;
      expect(predict.choices?.length ?? 0, mission.id).toBeGreaterThanOrEqual(4);
      const ids = predict.choices?.map((choice) => choice.id) ?? [];
      expect(new Set(ids).size, mission.id).toBe(ids.length);
      for (const choice of predict.choices ?? []) {
        expect(choice.label.trim().length, choice.id).toBeGreaterThan(0);
      }
    }
  });

  it("비교 단계는 네 가지 관계 선택지를 모두 제공한다", () => {
    for (const mission of MISSIONS) {
      const compare = mission.steps.find((step) => step.step === "COMPARE");
      if (!compare) continue;
      const relations = (compare.compareChoices ?? []).map((choice) => choice.relation);
      expect([...relations].sort(), mission.id).toEqual([...ALL_RELATIONS].sort());
      expect(mission.panels, mission.id).toHaveLength(2);
    }
  });

  it("판단이 필요한 단계에는 근거 선택지와 옳은 근거가 정의되어 있다", () => {
    for (const mission of MISSIONS) {
      for (const step of mission.steps) {
        const judged = step.step !== "PREDICT" && step.step !== "REVISE";
        if (!judged) continue;
        const evidence = step.evidence;
        expect(evidence, `${mission.id}/${step.step} 근거`).toBeDefined();
        const optionIds = (evidence?.options ?? []).map((option) => option.id);
        expect(optionIds.length, `${mission.id}/${step.step}`).toBeGreaterThanOrEqual(3);
        expect(new Set(optionIds).size).toBe(optionIds.length);
        expect((evidence?.soundIds ?? []).length, `${mission.id}/${step.step}`).toBeGreaterThan(0);
        for (const soundId of evidence?.soundIds ?? []) {
          expect(optionIds, `${mission.id}/${step.step}/${soundId}`).toContain(soundId);
        }
      }
    }
  });

  it("승인된 예시 ID가 canonical key와 정확히 대응한다", () => {
    for (const mission of MISSIONS) {
      const exampleKeys = mission.examples.map((shape) => canonicalKey(shape.cells));
      // canonical key는 이동을 정규화하므로 중복 제거된 키와 정확히 대응해야 한다.
      expect(new Set(mission.acceptedExampleIds), mission.id).toEqual(new Set(exampleKeys));
      expect(new Set(mission.acceptedExampleIds).size, mission.id).toBe(
        mission.acceptedExampleIds.length,
      );
      for (const shape of mission.examples) {
        const metrics = getMetrics(shape.cells);
        expect(metrics.connected, `${mission.id} 예시`).toBe(true);
        expect(metrics.holeFree, `${mission.id} 예시`).toBe(true);
      }
    }
  });

  it("설계 미션은 슬롯 수와 조건 수가 같고 복수 해법 예시를 가진다", () => {
    const design05 = findMission("shape-design-05");
    expect(design05.designSlots).toHaveLength(2);
    expect(design05.constraints).toHaveLength(2);
    expect(design05.examples.length).toBeGreaterThanOrEqual(2);

    const design06 = findMission("shape-boundary-06");
    expect(design06.designSlots).toHaveLength(1);
    expect(design06.constraints).toHaveLength(1);
    expect(design06.constraints[0].objective).toBe("maximize-area");
    expect(design06.constraints[0].optimalArea).toBe(16);
    expect(design06.constraints[0].perimeter).toBe(16);
    // 6×6 안 4×4 정사각형의 9개 평행 이동
    expect(design06.examples).toHaveLength(9);
  });

  it("설계 미션이 아닌 곳에는 설계 슬롯과 조건이 없다", () => {
    for (const mission of MISSIONS) {
      const isDesign = mission.steps.some(
        (step) => step.step === "DESIGN" || step.step === "REVISE",
      );
      if (!isDesign) {
        expect(mission.designSlots, mission.id).toHaveLength(0);
        expect(mission.constraints, mission.id).toHaveLength(0);
      } else {
        expect(mission.panels, mission.id).toHaveLength(0);
        expect(mission.starterShapes, mission.id).toHaveLength(0);
      }
    }
  });
});

describe("미션 조회", () => {
  it("ID와 인덱스로 미션을 찾는다", () => {
    expect(findMission("shape-area-01").id).toBe("shape-area-01");
    expect((MISSIONS[5] as MissionContent).id).toBe("shape-boundary-06");
  });

  it("범위 밖 인덱스와 없는 ID는 찾지 못한다", () => {
    expect(() => findMission("nope" as MissionId)).toThrow();
  });
});
