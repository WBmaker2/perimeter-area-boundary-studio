import { Component, useEffect, useReducer, useRef, type ReactNode } from "react";
import {
  createInitialSessionState,
  getCurrentStep,
  reducer,
  type SessionState,
} from "./sessionReducer";
import { MISSIONS } from "../content/missions";
import { AccessibilityToolbar } from "../accessibility/AccessibilityToolbar";
import { ActionButton } from "../components/ActionButton";
import { ModalDialog } from "../components/ModalDialog";
import { ProgressSteps } from "../components/ProgressSteps";
import { UpdateHistoryButton } from "../components/UpdateHistoryButton";
import { EntranceScreen } from "../features/boundary-studio/EntranceScreen";
import { MissionScreen } from "../features/boundary-studio/MissionScreen";
import { STEP_LABELS } from "../features/boundary-studio/stepLabels";
import { LearningReport } from "../features/report/LearningReport";

class ErrorBoundary extends Component<{ children: ReactNode }, { hasError: boolean }> {
  state = { hasError: false };

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return (
        <main id="main-content">
          <h1 tabIndex={-1}>활동을 다시 불러오지 못했어요.</h1>
          <p>잠시 문제가 생겼어요. 처음부터 다시 시작할 수 있어요.</p>
          <ActionButton variant="primary" onClick={() => this.setState({ hasError: false })}>
            처음부터 다시 하기
          </ActionButton>
        </main>
      );
    }
    return this.props.children;
  }
}

interface AppShellProps {
  /** 테스트에서 특정 단계부터 렌더링하기 위해 쓴다. */
  readonly initialSessionState?: SessionState;
}

function AppShell({ initialSessionState }: AppShellProps) {
  const [state, dispatch] = useReducer(
    reducer,
    initialSessionState ?? createInitialSessionState(),
    (value) => value,
  );
  const mainHeadingRef = useRef<HTMLHeadingElement | null>(null);
  const lastLocationRef = useRef<string | null>(null);

  // 단계가 바뀌면 새 단계의 머리글로 초점을 옮기고 시작점으로 스크롤한다.
  useEffect(() => {
    const location = `${state.phase}:${state.missionIndex}:${state.stepIndex}`;
    if (lastLocationRef.current === null) {
      lastLocationRef.current = location;
      return;
    }
    if (lastLocationRef.current === location) return;
    lastLocationRef.current = location;
    const heading = mainHeadingRef.current;
    if (!heading) return;
    // 고정 헤더에 가려지지 않도록 세로 스크롤만 조정한다. 수평 스크롤은 움직이지 않는다.
    heading.focus({ preventScroll: true });
    const headerHeight = document.querySelector<HTMLElement>(".app-header")?.offsetHeight ?? 0;
    const targetTop = Math.max(
      0,
      heading.getBoundingClientRect().top + window.scrollY - headerHeight - 24,
    );
    document.documentElement.scrollTop = targetTop;
    document.body.scrollTop = targetTop;
  }, [state.phase, state.missionIndex, state.stepIndex]);

  const stepKey = getCurrentStep(state);

  return (
    <div className="app">
      <a className="skip-link" href="#main-content">
        본문으로 건너뛰기
      </a>
      <header className="app-header">
        <div className="app-header__brand">
          <span className="app-header__mark" aria-hidden="true" />
          <p className="app-header__title">둘레·넓이 경계 설계소</p>
        </div>
        <div className="app-header__tools">
          <AccessibilityToolbar />
          <UpdateHistoryButton />
          {state.phase !== "INTRO" ? (
            <ActionButton
              variant="ghost"
              onClick={() => dispatch({ type: "RESTART_REQUEST" })}
            >
              처음부터 다시 하기
            </ActionButton>
          ) : null}
        </div>
      </header>

      <main id="main-content">
        {state.phase === "INTRO" ? (
          <EntranceScreen onStart={() => dispatch({ type: "START" })} mainHeadingRef={mainHeadingRef} />
        ) : null}
        {state.phase === "MISSION" ? (
          <>
            <ProgressSteps
              missions={MISSIONS.map((mission) => mission.title)}
              missionIndex={state.missionIndex}
              stepLabel={STEP_LABELS[stepKey]}
            />
            <MissionScreen state={state} dispatch={dispatch} mainHeadingRef={mainHeadingRef} />
          </>
        ) : null}
        {state.phase === "REPORT" ? (
          <LearningReport
            state={state}
            mainHeadingRef={mainHeadingRef}
            onRestart={() => dispatch({ type: "RESTART_REQUEST" })}
          />
        ) : null}
      </main>

      <footer className="app-footer">
        <p>새로고침하면 지금까지의 응답이 사라져요. 활동은 이 탭 안에서만 진행돼요.</p>
      </footer>

      <ModalDialog
        open={state.restartPending}
        onClose={() => dispatch({ type: "RESTART_CANCEL" })}
        title="처음부터 다시 할까요?"
      >
        <p>지금까지의 응답을 모두 지우고 처음부터 시작해요. 지운 응답은 되돌릴 수 없어요.</p>
        <div className="modal__actions">
          <ActionButton variant="secondary" onClick={() => dispatch({ type: "RESTART_CANCEL" })}>
            계속할게요
          </ActionButton>
          <ActionButton variant="primary" onClick={() => dispatch({ type: "RESTART_CONFIRMED" })}>
            다시 시작할게요
          </ActionButton>
        </div>
      </ModalDialog>
    </div>
  );
}

export default function App({ initialSessionState }: AppShellProps) {
  return (
    <ErrorBoundary>
      <AppShell initialSessionState={initialSessionState} />
    </ErrorBoundary>
  );
}
