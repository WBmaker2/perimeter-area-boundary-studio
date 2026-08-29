import type { Dispatch } from "react";
import type { RefObject } from "react";
import type { SessionAction, SessionState } from "../../app/sessionReducer";
import { getCurrentStep, getMissionOf } from "../../app/sessionReducer";
import { STEP_LABELS } from "./stepLabels";

interface MissionScreenProps {
  readonly state: SessionState;
  readonly dispatch: Dispatch<SessionAction>;
  readonly mainHeadingRef: RefObject<HTMLHeadingElement | null>;
}

export function MissionScreen({ state, dispatch: _dispatch, mainHeadingRef }: MissionScreenProps) {
  const mission = getMissionOf(state);
  const stepKey = getCurrentStep(state);
  return (
    <section aria-labelledby="mission-heading">
      <h1 id="mission-heading" ref={mainHeadingRef} tabIndex={-1}>
        {mission.title}
      </h1>
      <p>{mission.intro}</p>
      <p>
        미션 {state.missionIndex + 1}의 {STEP_LABELS[stepKey]} 단계예요.
      </p>
    </section>
  );
}
