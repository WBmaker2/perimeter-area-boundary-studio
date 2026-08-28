import type { MissionContent, MissionId, SessionStep, StepJudgment, StepResponse } from "../domain/types";
import { judgeStep } from "../domain/gridShapeMath";
import { MISSIONS, getMissionByIndex } from "../content/missions";

// 세션 상태는 정의된 전이표를 통해서만 바뀐다.
// 새로고침 복구나 영구 저장은 하지 않는다: 학생 응답은 탭 메모리에만 있다.

export type SessionPhase = "INTRO" | "MISSION" | "REPORT";

export interface StepProgress {
  readonly response: StepResponse | null;
  /** 첫 판단부터 순서대로. 최대 maxAttemptsFor(stepKey)개. */
  readonly judgments: readonly StepJudgment[];
  /** 승인되었거나 수정 기회를 모두 썼을 때 참. NEXT는 finalized일 때만 통과한다. */
  readonly finalized: boolean;
  /** 학생이 선택한 근거 선택지 ID. */
  readonly evidenceChoice?: readonly string[];
}

export interface MissionProgress {
  readonly missionId: MissionId;
  readonly steps: Readonly<Partial<Record<SessionStep, StepProgress>>>;
}

export interface SessionState {
  readonly phase: SessionPhase;
  readonly missionIndex: number;
  readonly stepIndex: number;
  readonly missions: readonly MissionProgress[];
  readonly completed: boolean;
  readonly restartPending: boolean;
}

export type SessionAction =
  | { type: "START" }
  | { type: "CHECK"; missionIndex: number; stepKey: SessionStep; response: StepResponse }
  | { type: "RECORD_EVIDENCE"; missionIndex: number; stepKey: SessionStep; chosenIds: readonly string[] }
  | { type: "NEXT"; missionIndex: number }
  | { type: "BACK" }
  | { type: "RESTART_REQUEST" }
  | { type: "RESTART_CANCEL" }
  | { type: "RESTART_CONFIRMED" };

export const MISSION_COUNT = MISSIONS.length;

/** 단계별 응답 기회: REVISE는 수정 그 자체이므로 한 번만, 나머지는 첫 판단+수정 한 번. */
export function maxAttemptsFor(stepKey: SessionStep): number {
  return stepKey === "REVISE" ? 1 : 2;
}

export function getStepFlow(missionIndex: number): readonly SessionStep[] {
  return getMissionByIndex(missionIndex).steps.map((step) => step.step);
}

export function getMissionOf(state: SessionState): MissionContent {
  return getMissionByIndex(state.missionIndex);
}

export function getCurrentStep(state: SessionState): SessionStep {
  if (state.phase === "INTRO") return "INTRO";
  if (state.phase === "REPORT") return "REPORT";
  return getStepFlow(state.missionIndex)[state.stepIndex];
}

export function getStepProgress(
  state: SessionState,
  missionIndex: number,
  stepKey: SessionStep,
): StepProgress | undefined {
  return state.missions[missionIndex]?.steps[stepKey];
}

export function canGoNext(state: SessionState): boolean {
  if (state.phase !== "MISSION") return false;
  const stepKey = getCurrentStep(state);
  return getStepProgress(state, state.missionIndex, stepKey)?.finalized === true;
}

export function canGoBack(state: SessionState): boolean {
  return state.phase === "MISSION";
}

function createInitialMissions(): readonly MissionProgress[] {
  return MISSIONS.map((mission) => ({ missionId: mission.id, steps: Object.freeze({}) }));
}

export function createInitialSessionState(): SessionState {
  return Object.freeze({
    phase: "INTRO",
    missionIndex: 0,
    stepIndex: 0,
    missions: createInitialMissions(),
    completed: false,
    restartPending: false,
  });
}

const EMPTY_PROGRESS: StepProgress = Object.freeze({ response: null, judgments: Object.freeze([]), finalized: false });

function progressOf(
  state: SessionState,
  missionIndex: number,
  stepKey: SessionStep,
): StepProgress {
  return state.missions[missionIndex]?.steps[stepKey] ?? EMPTY_PROGRESS;
}

function withMissionProgress(
  state: SessionState,
  missionIndex: number,
  stepKey: SessionStep,
  progress: StepProgress,
): SessionState {
  const mission = state.missions[missionIndex];
  if (!mission) return state;
  const missions = state.missions.map((candidate, index) =>
    index === missionIndex
      ? { ...candidate, steps: { ...candidate.steps, [stepKey]: progress } }
      : candidate,
  );
  return { ...state, missions };
}

function advance(state: SessionState): SessionState {
  const flow = getStepFlow(state.missionIndex);
  if (state.stepIndex + 1 < flow.length) {
    return { ...state, stepIndex: state.stepIndex + 1 };
  }
  if (state.missionIndex + 1 < MISSION_COUNT) {
    return { ...state, missionIndex: state.missionIndex + 1, stepIndex: 0 };
  }
  return { ...state, phase: "REPORT", completed: true };
}

export function reducer(state: SessionState, action: SessionAction): SessionState {
  switch (action.type) {
    case "START": {
      if (state.phase !== "INTRO") return state;
      return { ...state, phase: "MISSION" };
    }
    case "CHECK": {
      if (state.phase !== "MISSION") return state;
      const { missionIndex, stepKey, response } = action;
      if (missionIndex !== state.missionIndex || missionIndex < 0 || missionIndex >= MISSION_COUNT) {
        return state;
      }
      if (stepKey !== getCurrentStep(state)) return state;

      const progress = progressOf(state, missionIndex, stepKey);
      if (stepKey === "PREDICT") {
        return withMissionProgress(state, missionIndex, stepKey, {
          ...progress,
          response,
          finalized: true,
        });
      }
      if (progress.finalized || progress.judgments.length >= maxAttemptsFor(stepKey)) {
        return state;
      }
      const judgment = judgeStep(getMissionByIndex(missionIndex), stepKey, response, {
        buildResponse: state.missions[missionIndex].steps.BUILD?.response ?? undefined,
      });
      const judgments = [...progress.judgments, judgment];
      return withMissionProgress(state, missionIndex, stepKey, {
        ...progress,
        response,
        judgments,
        finalized: judgment.accepted || judgments.length >= maxAttemptsFor(stepKey),
      });
    }
    case "RECORD_EVIDENCE": {
      if (state.phase !== "MISSION") return state;
      const { missionIndex, stepKey, chosenIds } = action;
      if (missionIndex !== state.missionIndex || stepKey !== getCurrentStep(state)) return state;
      const progress = progressOf(state, missionIndex, stepKey);
      return withMissionProgress(state, missionIndex, stepKey, { ...progress, evidenceChoice: [...chosenIds] });
    }
    case "NEXT": {
      if (state.phase !== "MISSION") return state;
      if (action.missionIndex !== state.missionIndex) return state;
      if (!canGoNext(state)) return state;
      return advance(state);
    }
    case "BACK": {
      if (state.phase !== "MISSION") return state;
      if (state.stepIndex > 0) return { ...state, stepIndex: state.stepIndex - 1 };
      if (state.missionIndex > 0) {
        const previousFlow = getStepFlow(state.missionIndex - 1);
        return { ...state, missionIndex: state.missionIndex - 1, stepIndex: previousFlow.length - 1 };
      }
      return { ...state, phase: "INTRO" };
    }
    case "RESTART_REQUEST": {
      if (state.restartPending) return state;
      return { ...state, restartPending: true };
    }
    case "RESTART_CANCEL": {
      if (!state.restartPending) return state;
      return { ...state, restartPending: false };
    }
    case "RESTART_CONFIRMED": {
      return createInitialSessionState();
    }
    default:
      return state;
  }
}
