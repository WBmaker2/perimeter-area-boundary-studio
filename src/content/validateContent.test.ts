import { describe, expect, it } from "vitest";
import { canonicalKey, rect } from "../domain/gridShapeMath";
import type { GridCell, MissionContent } from "../domain/types";
import { MISSIONS } from "./missions";
import { validateMissions } from "./validateContent";

// 테스트에서만 콘텐츠를 변형해 검수기를 자극한다. 런타임 콘텐츠는 불변으로 동결되어 있다.
type DeepMutable<T> =
  T extends readonly (infer U)[]
    ? DeepMutable<U>[]
    : T extends object
      ? { -readonly [K in keyof T]: DeepMutable<T[K]> }
      : T;

function cloneMissions(): DeepMutable<MissionContent>[] {
  return structuredClone(MISSIONS) as unknown as DeepMutable<MissionContent>[];
}

describe("validateMissions", () => {
  it("검수된 원본 미션은 오류가 없다", () => {
    expect(validateMissions(MISSIONS)).toEqual([]);
  });

  it("미션 수가 6개가 아니면 실패한다", () => {
    const broken = cloneMissions().slice(0, 5);
    const errors = validateMissions(broken);
    expect(errors.join("\n")).toMatch(/6개/);
  });

  it("미션 ID가 중복되면 실패한다", () => {
    const broken = cloneMissions();
    broken[1].id = broken[0].id;
    const errors = validateMissions(broken);
    expect(errors.join("\n")).toMatch(/중복/);
  });

  it("계획서의 미션 ID 목록과 순서가 다르면 실패한다", () => {
    const broken = cloneMissions();
    const removed = broken.shift() as NonNullable<(typeof broken)[number]>;
    broken.push(removed);
    const errors = validateMissions(broken);
    expect(errors.join("\n")).toMatch(/순서|ID/);
  });

  it("sourceNote가 비어 있으면 실패한다", () => {
    const broken = cloneMissions();
    broken[0].sourceNote = "  ";
    const errors = validateMissions(broken);
    expect(errors.join("\n")).toMatch(/sourceNote/);
  });

  it("misconceptionGuard가 비어 있으면 실패한다", () => {
    const broken = cloneMissions();
    broken[2].misconceptionGuard = "";
    const errors = validateMissions(broken);
    expect(errors.join("\n")).toMatch(/misconceptionGuard/);
  });

  it("reviewStatus가 허용값이 아니면 실패한다", () => {
    const broken = cloneMissions();
    broken[3].reviewStatus = "draft" as "approved";
    const errors = validateMissions(broken);
    expect(errors.join("\n")).toMatch(/reviewStatus/);
  });

  it("셀이 6×6 범위를 벗어나면 실패한다", () => {
    const broken = cloneMissions();
    const shape = broken[0].starterShapes[0];
    shape.cells = [{ column: 6, row: 0 } as unknown as GridCell, ...shape.cells.slice(1)];
    const errors = validateMissions(broken);
    expect(errors.join("\n")).toMatch(/6×6/);
  });

  it("시작 도형이 연결되어 있지 않으면 실패한다", () => {
    const broken = cloneMissions();
    broken[0].starterShapes[0].cells = [
      { column: 0, row: 0 },
      { column: 5, row: 5 },
    ];
    const errors = validateMissions(broken);
    expect(errors.join("\n")).toMatch(/연결/);
  });

  it("시작 도형 안에 중복 셀이 있으면 실패한다", () => {
    const broken = cloneMissions();
    broken[0].starterShapes[0].cells = [...rect(3, 2), ...rect(1, 1)];
    const errors = validateMissions(broken);
    expect(errors.join("\n")).toMatch(/중복/);
  });

  it("판넬 기대 넓이·둘레가 실제 계산과 다르면 실패한다", () => {
    const broken = cloneMissions();
    broken[0].panels[0].expectedMetrics = {
      ...broken[0].panels[0].expectedMetrics,
      perimeter: 12,
    };
    const errors = validateMissions(broken);
    expect(errors.join("\n")).toMatch(/기대/);
  });

  it("판넬이 존재하지 않는 시작 도형을 참조하면 실패한다", () => {
    const broken = cloneMissions();
    broken[0].panels[0].shapeId = "missing-shape";
    const errors = validateMissions(broken);
    expect(errors.join("\n")).toMatch(/참조/);
  });

  it("승인된 예시 ID가 예시 canonical key와 다르면 실패한다", () => {
    const broken = cloneMissions();
    broken[4].acceptedExampleIds = ["not-a-canonical-key"];
    const errors = validateMissions(broken);
    expect(errors.join("\n")).toMatch(/acceptedExample/);
  });

  it("비교 단계의 관계 선택지가 네 가지가 아니면 실패한다", () => {
    const broken = cloneMissions();
    broken[1].steps = broken[1].steps.map((step) =>
      step.step === "COMPARE"
        ? { ...step, compareChoices: (step.compareChoices ?? []).slice(0, 3) }
        : step,
    );
    const errors = validateMissions(broken);
    expect(errors.join("\n")).toMatch(/비교|관계/);
  });

  it("근거 soundIds가 선택지에 없으면 실패한다", () => {
    const broken = cloneMissions();
    const step = broken[0].steps.find((s) => s.step === "BUILD");
    if (step?.evidence) {
      step.evidence = {
        ...step.evidence,
        soundIds: [...step.evidence.soundIds, "ghost-evidence"],
      };
    }
    const errors = validateMissions(broken);
    expect(errors.join("\n")).toMatch(/근거/);
  });

  it("임시 문구(placeholder·TODO)가 콘텐츠에 있으면 실패한다", () => {
    const broken = cloneMissions();
    broken[0].title = "직사각형 TODO";
    const errors = validateMissions(broken);
    expect(errors.join("\n")).toMatch(/임시|TODO/i);
  });

  it("예시 도형이 미션 조건을 만족하지 못하면 실패한다", () => {
    const broken = cloneMissions();
    const wrongCells = rect(2, 2);
    broken[4].examples = [
      { id: "bad-example", cells: [...wrongCells] },
      ...broken[4].examples.slice(1),
    ];
    broken[4].acceptedExampleIds = [
      canonicalKey(wrongCells),
      ...broken[4].acceptedExampleIds.slice(1),
    ];
    const errors = validateMissions(broken);
    expect(errors.join("\n")).toMatch(/조건/);
  });
});
