import { describe, expect, it } from "vitest";
import { calculatePerimeter, compareRelation, getMetrics } from "../domain/gridShapeMath";
import type { GridCell, SessionStep, StepResponse } from "../domain/types";
import { getMissionByIndex } from "../content/missions";
import {
  createInitialSessionState,
  getStepFlow,
  reducer,
  type SessionAction,
  type SessionState,
} from "./sessionReducer";

// 테스트용 응답 생성기: 올바른 응답과 틀린 응답을 만든다.
function correctResponse(missionIndex: number, stepKey: SessionStep): StepResponse {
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

function wrongResponse(missionIndex: number, stepKey: SessionStep): StepResponse {
  const correct = correctResponse(missionIndex, stepKey);
  if (correct.kind === "build") return { kind: "build", panels: { A: [], B: [] } };
  if (correct.kind === "trace") return { kind: "trace", panels: { A: 99, B: 99 } };
  if (correct.kind === "compare") return { kind: "compare", choiceId: "choice-same-same" };
  if (correct.kind === "design") {
    return { kind: "design", slots: { "design-1": [], "design-2": [] } };
  }
  return correct;
}

function dispatch(state: SessionState, action: SessionAction): SessionState {
  return reducer(state, action);
}

/** 현재 단계에 응답을 제출하고 다음 단계로 전진한다. */
function answerAndAdvance(state: SessionState, response?: StepResponse): SessionState {
  const stepKey = getStepFlow(state.missionIndex)[state.stepIndex];
  const next = dispatch(state, {
    type: "CHECK",
    missionIndex: state.missionIndex,
    stepKey,
    response: response ?? correctResponse(state.missionIndex, stepKey),
  });
  return dispatch(next, { type: "NEXT", missionIndex: next.missionIndex });
}

describe("초기 상태와 시작", () => {
  it("초기 상태는 입구이고 6개 미션 진행 칸을 가진다", () => {
    const state = createInitialSessionState();
    expect(state.phase).toBe("INTRO");
    expect(state.missionIndex).toBe(0);
    expect(state.stepIndex).toBe(0);
    expect(state.missions).toHaveLength(6);
    expect(state.completed).toBe(false);
    expect(state.restartPending).toBe(false);
  });

  it("START는 첫 미션의 첫 단계(예측)로 전진한다", () => {
    const state = dispatch(createInitialSessionState(), { type: "START" });
    expect(state.phase).toBe("MISSION");
    expect(getStepFlow(0)[0]).toBe("PREDICT");
  });

  it("미션 흐름은 계획서의 단계와 같다", () => {
    expect(getStepFlow(0)).toEqual(["PREDICT", "BUILD", "TRACE"]);
    expect(getStepFlow(1)).toEqual(["PREDICT", "BUILD", "TRACE", "COMPARE"]);
    expect(getStepFlow(2)).toEqual(["PREDICT", "BUILD", "TRACE", "COMPARE"]);
    expect(getStepFlow(3)).toEqual(["PREDICT", "BUILD", "TRACE"]);
    expect(getStepFlow(4)).toEqual(["DESIGN", "REVISE"]);
    expect(getStepFlow(5)).toEqual(["DESIGN", "REVISE"]);
  });
});

describe("단계 잠금과 응답", () => {
  it("응답 없이는 다음 단계로 갈 수 없다", () => {
    const started = dispatch(createInitialSessionState(), { type: "START" });
    const next = dispatch(started, { type: "NEXT", missionIndex: 0 });
    expect(next).toBe(started); // 상태가 바뀌지 않는다(같은 객체).
  });

  it("PREDICT 응답을 기록하면 다음 단계로 진행할 수 있다", () => {
    let state = dispatch(createInitialSessionState(), { type: "START" });
    state = dispatch(state, {
      type: "CHECK",
      missionIndex: 0,
      stepKey: "PREDICT",
      response: correctResponse(0, "PREDICT"),
    });
    state = dispatch(state, { type: "NEXT", missionIndex: 0 });
    expect(state.stepIndex).toBe(1);
    expect(getStepFlow(0)[1]).toBe("BUILD");
  });

  it("PREDICT 응답은 NEXT 전까지 다시 고를 수 있다", () => {
    let state = dispatch(createInitialSessionState(), { type: "START" });
    state = dispatch(state, {
      type: "CHECK",
      missionIndex: 0,
      stepKey: "PREDICT",
      response: { kind: "predict", choiceId: "pred01-area6-perimeter12" },
    });
    state = dispatch(state, {
      type: "CHECK",
      missionIndex: 0,
      stepKey: "PREDICT",
      response: { kind: "predict", choiceId: "pred01-area6-perimeter10" },
    });
    expect(state.missions[0].steps.PREDICT?.response).toEqual({
      kind: "predict",
      choiceId: "pred01-area6-perimeter10",
    });
  });

  it("올바른 BUILD 응답은 첫 판단에서 승인되고 완결된다", () => {
    let state = dispatch(createInitialSessionState(), { type: "START" });
    state = answerAndAdvance(state); // PREDICT → BUILD
    state = dispatch(state, {
      type: "CHECK",
      missionIndex: 0,
      stepKey: "BUILD",
      response: correctResponse(0, "BUILD"),
    });
    const progress = state.missions[0].steps.BUILD;
    expect(progress?.judgments).toHaveLength(1);
    expect(progress?.judgments[0].accepted).toBe(true);
    expect(progress?.finalized).toBe(true);
  });

  it("틀린 BUILD 응답은 한 번의 수정 기회를 준다", () => {
    let state = dispatch(createInitialSessionState(), { type: "START" });
    state = answerAndAdvance(state); // BUILD로
    state = dispatch(state, {
      type: "CHECK",
      missionIndex: 0,
      stepKey: "BUILD",
      response: wrongResponse(0, "BUILD"),
    });
    expect(state.missions[0].steps.BUILD?.finalized).toBe(false);

    // 수정(두 번째 시도): 올바르게 고치면 완결된다.
    state = dispatch(state, {
      type: "CHECK",
      missionIndex: 0,
      stepKey: "BUILD",
      response: correctResponse(0, "BUILD"),
    });
    const progress = state.missions[0].steps.BUILD;
    expect(progress?.judgments).toHaveLength(2);
    expect(progress?.judgments[1].accepted).toBe(true);
    expect(progress?.finalized).toBe(true);
  });

  it("수정까지 사용하면 두 번째 판단 이후에는 응답이 반영되지 않는다", () => {
    let state = dispatch(createInitialSessionState(), { type: "START" });
    state = answerAndAdvance(state);
    state = dispatch(state, {
      type: "CHECK",
      missionIndex: 0,
      stepKey: "BUILD",
      response: wrongResponse(0, "BUILD"),
    });
    state = dispatch(state, {
      type: "CHECK",
      missionIndex: 0,
      stepKey: "BUILD",
      response: wrongResponse(0, "BUILD"),
    });
    const stale = state.missions[0].steps.BUILD;

    const unchanged = dispatch(state, {
      type: "CHECK",
      missionIndex: 0,
      stepKey: "BUILD",
      response: correctResponse(0, "BUILD"),
    });
    expect(unchanged).toBe(state);
    expect(state.missions[0].steps.BUILD).toBe(stale);
  });

  it("판단이 완결되지 않으면 NEXT가 막힌다", () => {
    let state = dispatch(createInitialSessionState(), { type: "START" });
    state = answerAndAdvance(state); // BUILD로
    state = dispatch(state, {
      type: "CHECK",
      missionIndex: 0,
      stepKey: "BUILD",
      response: wrongResponse(0, "BUILD"),
    });
    const next = dispatch(state, { type: "NEXT", missionIndex: 0 });
    expect(next).toBe(state);
  });

  it("다른 미션 인덱스로 보낸 CHECK는 무시된다", () => {
    let state = dispatch(createInitialSessionState(), { type: "START" });
    state = answerAndAdvance(state); // BUILD로
    const unchanged = dispatch(state, {
      type: "CHECK",
      missionIndex: 3,
      stepKey: "BUILD",
      response: correctResponse(3, "BUILD"),
    });
    expect(unchanged).toBe(state);
  });

  it("현재 단계가 아닌 stepKey로 보낸 응답(이전 revision 응답)은 무시된다", () => {
    let state = dispatch(createInitialSessionState(), { type: "START" });
    state = answerAndAdvance(state); // BUILD로
    const unchanged = dispatch(state, {
      type: "CHECK",
      missionIndex: 0,
      stepKey: "PREDICT",
      response: correctResponse(0, "PREDICT"),
    });
    expect(unchanged).toBe(state);
  });

  it("REVISE 단계는 단 한 번의 응답만 반영한다", () => {
    // 마지막 미션까지 전진한다.
    let state = createInitialSessionState();
    for (let missionIndex = 0; missionIndex < 5; missionIndex += 1) {
      state = dispatch(state, { type: "START" });
      const flow = getStepFlow(missionIndex);
      for (let stepIndex = 0; stepIndex < flow.length; stepIndex += 1) {
        state = answerAndAdvance(state);
      }
    }
    state = dispatch(state, { type: "START" });
    expect(state.missionIndex).toBe(5);
    expect(getStepFlow(5)[state.stepIndex]).toBe("DESIGN");

    state = answerAndAdvance(state); // DESIGN → REVISE
    expect(getStepFlow(5)[state.stepIndex]).toBe("REVISE");

    // 틀린 응답 한 번 → 바로 완결(더는 수정할 수 없다).
    state = dispatch(state, {
      type: "CHECK",
      missionIndex: 5,
      stepKey: "REVISE",
      response: wrongResponse(5, "REVISE"),
    });
    expect(state.missions[5].steps.REVISE?.judgments).toHaveLength(1);
    expect(state.missions[5].steps.REVISE?.finalized).toBe(true);

    const unchanged = dispatch(state, {
      type: "CHECK",
      missionIndex: 5,
      stepKey: "REVISE",
      response: correctResponse(5, "REVISE"),
    });
    expect(unchanged).toBe(state);
  });
});

describe("뒤로 가기와 재시작", () => {
  it("BACK은 응답을 보존한다", () => {
    let state = dispatch(createInitialSessionState(), { type: "START" });
    state = answerAndAdvance(state); // PREDICT → BUILD
    const buildStep = getStepFlow(0)[1];
    state = dispatch(state, {
      type: "CHECK",
      missionIndex: 0,
      stepKey: buildStep,
      response: correctResponse(0, buildStep),
    });
    const withBuild = state;

    state = dispatch(state, { type: "BACK" });
    expect(state.stepIndex).toBe(0);
    expect(state.missions[0].steps.PREDICT?.response).toBeDefined();

    const forward = dispatch(state, { type: "NEXT", missionIndex: 0 });
    expect(forward.stepIndex).toBe(1);
    expect(forward.missions[0].steps.BUILD).toBe(withBuild.missions[0].steps.BUILD);
  });

  it("미션 첫 단계에서 BACK하면 이전 미션의 마지막 단계로 돌아간다", () => {
    let state = createInitialSessionState();
    state = dispatch(state, { type: "START" });
    state = answerAndAdvance(state);
    state = answerAndAdvance(state);
    state = answerAndAdvance(state); // 미션 0 완료 → 미션 1 첫 단계
    expect(state.missionIndex).toBe(1);
    expect(state.stepIndex).toBe(0);

    state = dispatch(state, { type: "BACK" });
    expect(state.missionIndex).toBe(0);
    expect(state.stepIndex).toBe(getStepFlow(0).length - 1);
    // 응답 보존 확인
    expect(state.missions[0].steps.TRACE?.response).toBeDefined();
  });

  it("첫 단계에서 BACK하면 입구로 돌아가고 START는 위치를 이어받는다", () => {
    let state = dispatch(createInitialSessionState(), { type: "START" });
    state = answerAndAdvance(state); // BUILD로
    state = dispatch(state, { type: "BACK" }); // PREDICT
    state = dispatch(state, { type: "BACK" }); // INTRO
    expect(state.phase).toBe("INTRO");

    const resumed = dispatch(state, { type: "START" });
    expect(resumed.phase).toBe("MISSION");
    expect(resumed.missionIndex).toBe(0);
    expect(resumed.stepIndex).toBe(0);
    expect(resumed.missions[0].steps.PREDICT?.response).toBeDefined();
  });

  it("재시작 요청은 확인을 기다리고, 확정하면 새 초기 상태를 만든다", () => {
    let state = dispatch(createInitialSessionState(), { type: "START" });
    state = answerAndAdvance(state);
    state = dispatch(state, { type: "RESTART_REQUEST" });
    expect(state.restartPending).toBe(true);

    const cancelled = dispatch(state, { type: "RESTART_CANCEL" });
    expect(cancelled.restartPending).toBe(false);
    expect(cancelled.missions[0].steps.PREDICT?.response).toBeDefined();

    const restarted = dispatch(state, { type: "RESTART_CONFIRMED" });
    expect(restarted.phase).toBe("INTRO");
    expect(restarted.missionIndex).toBe(0);
    expect(restarted.stepIndex).toBe(0);
    expect(restarted.completed).toBe(false);
    expect(restarted.missions[0].steps).toEqual({});
    expect(restarted).not.toBe(state);
  });
});

describe("완주와 완료 이후 잠금", () => {
  function completeAll(): SessionState {
    let state = dispatch(createInitialSessionState(), { type: "START" });
    for (let missionIndex = 0; missionIndex < 6; missionIndex += 1) {
      const flow = getStepFlow(missionIndex);
      for (let stepIndex = 0; stepIndex < flow.length; stepIndex += 1) {
        state = answerAndAdvance(state);
      }
    }
    return state;
  }

  it("여섯 미션을 모두 끝내면 보고서 단계가 되고 완료 표시가 된다", () => {
    const state = completeAll();
    expect(state.phase).toBe("REPORT");
    expect(state.completed).toBe(true);
    expect(state.missionIndex).toBe(5);
  });

  it("완료 뒤에는 응답·이동이 모두 잠긴다", () => {
    const state = completeAll();
    expect(dispatch(state, { type: "CHECK", missionIndex: 5, stepKey: "REVISE", response: correctResponse(5, "REVISE") })).toBe(state);
    expect(dispatch(state, { type: "NEXT", missionIndex: 5 })).toBe(state);
    expect(dispatch(state, { type: "BACK" })).toBe(state);
    expect(dispatch(state, { type: "START" })).toBe(state);
  });

  it("완료 뒤에도 업데이트 확인과 재시작은 가능하다", () => {
    const state = completeAll();
    const requested = dispatch(state, { type: "RESTART_REQUEST" });
    expect(requested.restartPending).toBe(true);
    const restarted = dispatch(requested, { type: "RESTART_CONFIRMED" });
    expect(restarted.phase).toBe("INTRO");
  });
});

describe("기타 경계", () => {
  it("알 수 없는 action은 상태를 바꾸지 않는다", () => {
    const state = createInitialSessionState();
    expect(reducer(state, { type: "UNKNOWN" } as unknown as SessionAction)).toBe(state);
  });

  it("범위를 벗어난 missionIndex는 상태를 바꾸지 않는다", () => {
    const state = dispatch(createInitialSessionState(), { type: "START" });
    expect(dispatch(state, { type: "NEXT", missionIndex: 99 })).toBe(state);
    expect(dispatch(state, { type: "NEXT", missionIndex: -1 })).toBe(state);
  });

  it("근거 기록은 현재 단계에서만 반영된다", () => {
    let state = dispatch(createInitialSessionState(), { type: "START" });
    state = dispatch(state, {
      type: "CHECK",
      missionIndex: 0,
      stepKey: "PREDICT",
      response: correctResponse(0, "PREDICT"),
    });
    state = dispatch(state, {
      type: "RECORD_EVIDENCE",
      missionIndex: 0,
      stepKey: "PREDICT",
      chosenIds: ["pred-choice"],
    });
    expect(state.missions[0].steps.PREDICT?.evidenceChoice).toEqual(["pred-choice"]);

    const unchanged = dispatch(state, {
      type: "RECORD_EVIDENCE",
      missionIndex: 2,
      stepKey: "PREDICT",
      chosenIds: ["late"],
    });
    expect(unchanged).toBe(state);
  });
});
