import type { GridCell, MissionContent, MissionId, SessionStep, ShapeMetrics } from "../domain/types";
import { canonicalKey, evaluateConstraint, getMetrics } from "../domain/gridShapeMath";

// 잘못된 콘텐츠는 개발·빌드 시 예외로 중단시키기 위한 검수기다.
// 학생 화면에서 임의로 추측해 복구하지 않는다.
const EXPECTED_MISSION_IDS: readonly MissionId[] = [
  "shape-area-01",
  "shape-same-area-02",
  "shape-same-perimeter-03",
  "shape-notch-04",
  "shape-design-05",
  "shape-boundary-06",
];

const ALLOWED_REVIEW_STATUS = ["pending", "approved"];
const COMPARE_RELATIONS = [
  "same-area-same-perimeter",
  "same-area-different-perimeter",
  "different-area-same-perimeter",
  "different-area-different-perimeter",
];
const PLACEHOLDER_PATTERN = /TODO|TBD|FIXME|placeholder/i;

function collectStrings(value: unknown, acc: string[]): string[] {
  if (typeof value === "string") {
    acc.push(value);
  } else if (Array.isArray(value)) {
    for (const item of value) collectStrings(item, acc);
  } else if (value && typeof value === "object") {
    for (const item of Object.values(value)) collectStrings(item, acc);
  }
  return acc;
}

function isInsideGrid(cell: GridCell): boolean {
  return cell.column >= 0 && cell.column <= 5 && cell.row >= 0 && cell.row <= 5;
}

function hasDuplicateCells(cells: readonly GridCell[]): boolean {
  const keys = cells.map((cell) => `${cell.column}:${cell.row}`);
  return new Set(keys).size !== keys.length;
}

function validateShapeCells(label: string, cells: readonly GridCell[]): string[] {
  const errors: string[] = [];
  if (cells.length === 0) {
    errors.push(`${label}: 셀이 하나도 없습니다.`);
    return errors;
  }
  if (cells.some((cell) => !isInsideGrid(cell))) {
    errors.push(`${label}: 셀이 6×6 격자 범위를 벗어났습니다.`);
  }
  if (hasDuplicateCells(cells)) {
    errors.push(`${label}: 중복된 셀이 있습니다.`);
  }
  const metrics = getMetrics(cells);
  if (!metrics.connected) {
    errors.push(`${label}: 도형이 상하좌우로 연결되어 있지 않습니다.`);
  }
  if (!metrics.holeFree) {
    errors.push(`${label}: 도형 안에 내부 구멍이 있습니다.`);
  }
  return errors;
}

function sameMetrics(
  a: { area: number; perimeter: number; connected: boolean; holeFree: boolean },
  b: { area: number; perimeter: number; connected: boolean; holeFree: boolean },
): boolean {
  return (
    a.area === b.area &&
    a.perimeter === b.perimeter &&
    a.connected === b.connected &&
    a.holeFree === b.holeFree
  );
}

function validateMission(mission: MissionContent): string[] {
  const errors: string[] = [];
  const id = mission.id;

  if (!mission.sourceNote.trim()) errors.push(`${id}: sourceNote(출처 메모)가 비어 있습니다.`);
  if (!mission.misconceptionGuard.trim()) {
    errors.push(`${id}: misconceptionGuard(오개념 방지 문구)가 비어 있습니다.`);
  }
  if (!mission.title.trim() || !mission.scene.trim() || !mission.intro.trim()) {
    errors.push(`${id}: title·scene·intro는 비어 있을 수 없습니다.`);
  }
  if (!ALLOWED_REVIEW_STATUS.includes(mission.reviewStatus)) {
    errors.push(`${id}: reviewStatus는 pending 또는 approved여야 합니다.`);
  }

  const allText = collectStrings(mission, []).join(" | ");
  if (PLACEHOLDER_PATTERN.test(allText)) {
    errors.push(`${id}: 임시 문구(TODO, TBD, placeholder)가 콘텐츠에 남아 있습니다.`);
  }

  for (const shape of mission.starterShapes) {
    errors.push(...validateShapeCells(`${id}/${shape.id}`, shape.cells));
  }

  const panelKeys = mission.panels.map((panel) => panel.panelKey);
  if (new Set(panelKeys).size !== panelKeys.length) {
    errors.push(`${id}: 판넬 키가 중복됩니다.`);
  }
  for (const panel of mission.panels) {
    const shape = mission.starterShapes.find((candidate) => candidate.id === panel.shapeId);
    if (!shape) {
      errors.push(`${id}: 판넬 ${panel.panelKey}이(가) 존재하지 않는 시작 도형을 참조합니다: ${panel.shapeId}`);
      continue;
    }
    if (!panel.instruction.trim()) {
      errors.push(`${id}: 판넬 ${panel.panelKey}의 지시문이 비어 있습니다.`);
    }
    const metrics = getMetrics(shape.cells);
    if (!sameMetrics(metrics, panel.expectedMetrics)) {
      errors.push(
        `${id}: 판넬 ${panel.panelKey}의 기대 넓이·둘레가 순수 함수 계산 결과와 다릅니다 ` +
          `(문서 ${panel.expectedMetrics.area}/${panel.expectedMetrics.perimeter}, ` +
          `계산 ${metrics.area}/${metrics.perimeter}).`,
      );
    }
  }

  const judgedSteps: readonly SessionStep[] = ["BUILD", "TRACE", "COMPARE", "DESIGN"];
  for (const step of mission.steps) {
    if (!step.prompt.trim()) errors.push(`${id}/${step.step}: 단계 지시문이 비어 있습니다.`);
    if (step.step === "PREDICT") {
      const choices = step.choices ?? [];
      if (choices.length < 2) {
        errors.push(`${id}: 예측 단계에는 선택지가 2개 이상 필요합니다.`);
      }
      const choiceIds = choices.map((choice) => choice.id);
      if (new Set(choiceIds).size !== choiceIds.length) {
        errors.push(`${id}: 예측 선택지 ID가 중복됩니다.`);
      }
    }
    if (step.step === "COMPARE") {
      const relations = (step.compareChoices ?? []).map((choice) => choice.relation).sort();
      const expected = [...COMPARE_RELATIONS].sort();
      if (relations.length !== expected.length || relations.some((rel, index) => rel !== expected[index])) {
        errors.push(`${id}: 비교 단계의 관계 선택지가 네 가지를 모두 포함해야 합니다.`);
      }
    }
    if (judgedSteps.includes(step.step)) {
      const evidence = step.evidence;
      if (!evidence || evidence.options.length === 0) {
        errors.push(`${id}/${step.step}: 판단 단계에 근거 선택지가 없습니다.`);
      } else {
        const optionIds = evidence.options.map((option) => option.id);
        if (new Set(optionIds).size !== optionIds.length) {
          errors.push(`${id}/${step.step}: 근거 선택지 ID가 중복됩니다.`);
        }
        if (evidence.soundIds.length === 0) {
          errors.push(`${id}/${step.step}: 옳은 근거(soundIds)가 정의되어 있지 않습니다.`);
        }
        for (const soundId of evidence.soundIds) {
          if (!optionIds.includes(soundId)) {
            errors.push(`${id}/${step.step}: 근거 soundIds가 선택지에 없습니다: ${soundId}`);
          }
        }
      }
    }
  }

  if (mission.designSlots.length !== mission.constraints.length) {
    errors.push(`${id}: 설계 슬롯 수와 조건 수가 일치하지 않습니다.`);
  }
  const slotIds = new Set(mission.designSlots.map((slot) => slot.slotId));
  mission.constraints.forEach((constraint, index) => {
    if (!constraint.requireConnected || !constraint.requireHoleFree) {
      errors.push(`${id}: 모든 조건은 연결·구멍 없음을 요구해야 합니다.`);
    }
    if (constraint.distinctFromShapeId && !slotIds.has(constraint.distinctFromShapeId)) {
      errors.push(`${id}: 조건 ${index}의 distinctFromShapeId 참조를 찾을 수 없습니다: ${constraint.distinctFromShapeId}`);
    }
  });

  for (const example of mission.examples) {
    errors.push(...validateShapeCells(`${id}/예시/${example.id}`, example.cells));
  }
  const exampleKeys = mission.examples.map((shape) => canonicalKey(shape.cells));
  // canonical key는 이동을 정규화하므로 중복을 제거한 키 목록과 일치해야 한다.
  const uniqueExampleKeys = [...new Set(exampleKeys)];
  if (mission.acceptedExampleIds.length !== uniqueExampleKeys.length) {
    errors.push(`${id}: acceptedExampleIds 수가 예시 canonical key 수와 다릅니다.`);
  }
  mission.acceptedExampleIds.forEach((acceptedId, index) => {
    if (acceptedId !== uniqueExampleKeys[index]) {
      errors.push(`${id}: acceptedExampleIds가 예시 canonical key와 일치하지 않습니다: ${acceptedId}`);
    }
  });

  // 예시 도형(최소 복수 해법)이 미션 조건을 실제로 만족하는지 순수 함수로 검사한다.
  if (mission.constraints.length > 0) {
    const pairUp = mission.examples.length === mission.designSlots.length;
    const emptyMetrics: ShapeMetrics = { area: 0, perimeter: 0, connected: false, holeFree: false };
    const others = new Map<string, ShapeMetrics>(
      mission.designSlots.map((slot, slotIndex) => [
        slot.slotId,
        pairUp ? getMetrics(mission.examples[slotIndex].cells) : emptyMetrics,
      ]),
    );
    mission.examples.forEach((example, index) => {
      const constraint = mission.constraints[index % mission.constraints.length];
      const evaluation = evaluateConstraint(example.cells, constraint, { others });
      if (!evaluation.accepted) {
        errors.push(`${id}: 예시 도형 ${example.id}이(가) 미션 조건을 만족하지 못합니다.`);
      }
    });
  }

  return errors;
}

export function validateMissions(missions: readonly MissionContent[]): string[] {
  const errors: string[] = [];
  if (missions.length !== 6) {
    errors.push(`미션은 정확히 6개여야 합니다. 현재 ${missions.length}개입니다.`);
  }
  const seen = new Set<string>();
  for (const mission of missions) {
    if (seen.has(mission.id)) errors.push(`미션 ID가 중복되었습니다: ${mission.id}`);
    seen.add(mission.id);
  }
  for (let index = 0; index < missions.length && index < EXPECTED_MISSION_IDS.length; index += 1) {
    if (missions[index].id !== EXPECTED_MISSION_IDS[index]) {
      errors.push(
        `미션 ID 순서가 계획과 다릅니다: ${index}번째는 ${EXPECTED_MISSION_IDS[index]}이어야 합니다(현재 ${missions[index].id}).`,
      );
      break;
    }
  }
  for (const mission of missions) {
    errors.push(...validateMission(mission));
  }
  return errors;
}
