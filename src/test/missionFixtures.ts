import { calculatePerimeter, compareRelation, getMetrics } from "../domain/gridShapeMath";
import type { GridCell, SessionStep, StepResponse } from "../domain/types";
import { getMissionByIndex } from "../content/missions";
import {
  createInitialSessionState,
  getStepFlow,
  reducer,
  type SessionState,
} from "../app/sessionReducer";

// 테스트 공용: 올바른 응답 생성기와 단계 이동 헬퍼.
export function correctResponse(missionIndex: number, stepKey: SessionStep): StepResponse {
  const mission = getMissionByIndex(missionIndex);
  switch (stepKey) {
    case "PREDICT": {
      const step = mission.steps.find((s) => s.step === "PREDICT");
      return { kind: "predict", choiceId: step?.choices?.[0].id ?? "none" };
    }
    case "BUILD": {
      const panels: Record<string, readonly GridCell[]> = {};
      for (const panel of mission.panels) {
        panels[panel.panelKey] =
          mission.starterShapes.find((shape) => shape.id === panel.shapeId)?.cells ?? [];
      }
      return { kind: "build", panels };
    }
    case "TRACE": {
      const panels: Record<string, number> = {};
      for (const panel of mission.panels) {
        const starter = mission.starterShapes.find((shape) => shape.id === panel.shapeId);
        panels[panel.panelKey] = calculatePerimeter(starter?.cells ?? []);
      }
      return { kind: "trace", panels };
    }
    case "COMPARE": {
      const [a, b] = mission.starterShapes.map((shape) => getMetrics(shape.cells));
      const relation = compareRelation(a, b);
      const step = mission.steps.find((s) => s.step === "COMPARE");
      const choice = step?.compareChoices?.find((candidate) => candidate.relation === relation);
      return { kind: "compare", choiceId: choice?.id ?? "none" };
    }
    case "DESIGN":
    case "REVISE": {
      const slots: Record<string, readonly GridCell[]> = {};
      mission.designSlots.forEach((slot, index) => {
        slots[slot.slotId] = mission.examples[index]?.cells ?? [];
      });
      return { kind: "design", slots };
    }
    default:
      throw new Error(`응답을 만들 수 없는 단계: ${stepKey}`);
  }
}

export function wrongResponse(missionIndex: number, stepKey: SessionStep): StepResponse {
  const correct = correctResponse(missionIndex, stepKey);
  if (correct.kind === "build") return { kind: "build", panels: { A: [], B: [] } };
  if (correct.kind === "trace") return { kind: "trace", panels: { A: 99, B: 99 } };
  if (correct.kind === "compare") return { kind: "compare", choiceId: "choice-same-same" };
  if (correct.kind === "design") {
    return { kind: "design", slots: { "design-1": [], "design-2": [] } };
  }
  return correct;
}

/** 현재 단계에 올바른 응답과 옳은 근거를 기록하고 다음 단계로 전진한다. */
export function answerAndAdvance(state: SessionState): SessionState {
  const missionIndex = state.missionIndex;
  const mission = getMissionByIndex(missionIndex);
  const stepKey = getStepFlow(missionIndex)[state.stepIndex];
  let next = reducer(state, {
    type: "CHECK",
    missionIndex,
    stepKey,
    response: correctResponse(missionIndex, stepKey),
  });
  const evidence = mission.steps.find((step) => step.step === stepKey)?.evidence;
  if (evidence) {
    next = reducer(next, {
      type: "RECORD_EVIDENCE",
      missionIndex,
      stepKey,
      chosenIds: evidence.soundIds,
    });
  }
  return reducer(next, { type: "NEXT", missionIndex: next.missionIndex });
}

/** 처음부터 (missionIndex, stepIndex) 직전까지 올바르게 진행한 상태를 만든다. */
export function advanceTo(missionIndex: number, stepIndex: number): SessionState {
  let state = reducer(createInitialSessionState(), { type: "START" });
  while (
    state.phase === "MISSION" &&
    (state.missionIndex < missionIndex ||
      (state.missionIndex === missionIndex && state.stepIndex < stepIndex))
  ) {
    state = answerAndAdvance(state);
  }
  return state;
}

/** 여섯 미션을 모두 올바르게 완주한 상태(REPORT 단계). */
export function completedSessionState(): SessionState {
  let state = reducer(createInitialSessionState(), { type: "START" });
  let guard = 0;
  while (state.phase === "MISSION" && guard < 100) {
    state = answerAndAdvance(state);
    guard += 1;
  }
  return state;
}
