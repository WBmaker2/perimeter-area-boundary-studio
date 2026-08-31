import { useState, type Dispatch, type RefObject } from "react";
import type {
  GridCell,
  MissionContent,
  SessionStep,
  ShapeConstraint,
  StepResponse,
  StepSpec,
} from "../../domain/types";
import { boundaryEdgesOf } from "./CellGrid";
import { judgeEvidence } from "../../domain/gridShapeMath";
import {
  getCurrentStep,
  getMissionOf,
  getStepProgress,
  maxAttemptsFor,
  type SessionAction,
  type SessionState,
  type StepProgress,
} from "../../app/sessionReducer";
import { ActionButton } from "../../components/ActionButton";
import { ComparePanel } from "./ComparePanel";
import { EvidenceChips } from "./EvidenceChips";
import { FeedbackPanel } from "./FeedbackPanel";
import { FillArea, TraceArea } from "./GridWorkbench";
import { PredictPanel } from "./PredictPanel";
import { STEP_LABELS } from "./stepLabels";
import "./mission.css";

interface MissionScreenProps {
  readonly state: SessionState;
  readonly dispatch: Dispatch<SessionAction>;
  readonly mainHeadingRef: RefObject<HTMLHeadingElement | null>;
}

export function MissionScreen({ state, dispatch, mainHeadingRef }: MissionScreenProps) {
  const mission = getMissionOf(state);
  const stepKey = getCurrentStep(state);
  const progress = getStepProgress(state, state.missionIndex, stepKey) ?? null;
  const stepSpec = mission.steps.find((step) => step.step === stepKey);

  return (
    <section aria-labelledby="mission-heading" className="mission">
      <div className="mission__heading">
        <h1 id="mission-heading" ref={mainHeadingRef} tabIndex={-1}>
          {mission.title}
        </h1>
        <p className="mission__kicker">
          현재 단계 · {STEP_LABELS[stepKey]}
        </p>
        <p className="mission__scene">{mission.scene}</p>
      </div>
      <p className="mission__guard" role="note">
        <strong>기억할 것</strong> · {mission.misconceptionGuard}
      </p>
      <div className="mission__activity">
        {stepSpec ? (
          <StepBody
            key={`${state.missionIndex}:${state.stepIndex}`}
            state={state}
            dispatch={dispatch}
            mission={mission}
            stepKey={stepKey}
            stepSpec={stepSpec}
            progress={progress}
          />
        ) : null}
      </div>
      <div className="mission__nav">
        <ActionButton variant="ghost" onClick={() => dispatch({ type: "BACK" })}>
          뒤로
        </ActionButton>
        <ActionButton
          variant="primary"
          disabled={progress?.finalized !== true}
          onClick={() => dispatch({ type: "NEXT", missionIndex: state.missionIndex })}
        >
          다음
        </ActionButton>
      </div>
    </section>
  );
}

interface StepBodyProps {
  readonly state: SessionState;
  readonly dispatch: Dispatch<SessionAction>;
  readonly mission: MissionContent;
  readonly stepKey: SessionStep;
  readonly stepSpec: StepSpec;
  readonly progress: StepProgress | null;
}

function constraintLabels(constraint: ShapeConstraint, partnerLabel?: string): string[] {
  const labels: string[] = [];
  if (constraint.area !== undefined) labels.push(`넓이 ${constraint.area}칸`);
  if (constraint.perimeter !== undefined) labels.push(`둘레 ${constraint.perimeter}개 변`);
  if (constraint.distinctFromShapeId) {
    labels.push(partnerLabel ? `${partnerLabel}와 둘레 다르게` : "짝 도형과 둘레 다르게");
  }
  if (constraint.objective === "maximize-area") {
    labels.push(`넓이 최대로(최대 ${constraint.optimalArea ?? "?"}칸)`);
  }
  labels.push("연결하기", "구멍 없이");
  return labels;
}

function StepBody({ state, dispatch, mission, stepKey, stepSpec, progress }: StepBodyProps) {
  const missionIndex = state.missionIndex;
  const designStored = state.missions[missionIndex].steps.DESIGN?.response;
  const designJudgment = state.missions[missionIndex].steps.DESIGN?.judgments[0] ?? null;
  const buildStored = state.missions[missionIndex].steps.BUILD?.response;
  const builtPanels = buildStored?.kind === "build" ? buildStored.panels : {};
  const stored = progress?.response ?? null;

  const [draftCells, setDraftCells] = useState<Record<string, readonly GridCell[]>>(() => {
    if (stored?.kind === "build") return { ...stored.panels };
    if (stored?.kind === "design") return { ...stored.slots };
    if (stepKey === "REVISE" && designStored?.kind === "design") return { ...designStored.slots };
    return {};
  });
  const [draftCounts, setDraftCounts] = useState<Record<string, number>>(() =>
    stored?.kind === "trace" ? { ...stored.panels } : {},
  );
  const [choice, setChoice] = useState<string | null>(() =>
    stored?.kind === "predict" || stored?.kind === "compare" ? stored.choiceId : null,
  );
  const [revealed, setRevealed] = useState(0);

  const judged = progress?.judgments[progress.judgments.length - 1] ?? null;
  const finalized = progress?.finalized ?? false;
  const maxAttempts = maxAttemptsFor(stepKey);

  const areas: ReadonlyArray<{ key: string; label: string; instruction: string }> =
    stepKey === "BUILD" || stepKey === "TRACE"
      ? mission.panels.map((panel) => ({
          key: panel.panelKey,
          label: `도형 ${panel.panelKey}`,
          instruction: panel.instruction,
        }))
      : mission.designSlots.map((slot) => ({
          key: slot.slotId,
          label: slot.label,
          instruction: slot.instruction,
        }));

  const slotNames = new Map(mission.designSlots.map((slot) => [slot.slotId, slot.label]));
  const revealMax =
    stepKey === "TRACE"
      ? Math.max(0, ...areas.map((area) => boundaryEdgesOf(builtPanels[area.key] ?? []).length))
      : 0;
  const totalCells = areas.reduce(
    (sum, area) => sum + (draftCells[area.key]?.length ?? 0),
    0,
  );

  const toggleCell = (key: string) => (cell: GridCell) => {
    setDraftCells((previous) => {
      const current = previous[key] ?? [];
      const exists = current.some(
        (candidate) => candidate.column === cell.column && candidate.row === cell.row,
      );
      const next = exists
        ? current.filter(
            (candidate) => !(candidate.column === cell.column && candidate.row === cell.row),
          )
        : [...current, cell];
      return { ...previous, [key]: next };
    });
  };

  const check = (response: StepResponse) =>
    dispatch({ type: "CHECK", missionIndex, stepKey, response });

  const evidenceChoice = progress?.evidenceChoice ?? [];
  const evidenceResults =
    stepSpec.evidence !== undefined && evidenceChoice.length > 0
      ? (() => {
          const { soundIds } = judgeEvidence(mission, stepKey, evidenceChoice);
          return new Map(evidenceChoice.map((id) => [id, soundIds.includes(id)]));
        })()
      : undefined;

  const toggleEvidence = (id: string) => {
    const next = evidenceChoice.includes(id)
      ? evidenceChoice.filter((candidate) => candidate !== id)
      : [...evidenceChoice, id];
    dispatch({ type: "RECORD_EVIDENCE", missionIndex, stepKey, chosenIds: next });
  };

  const isDesignKind = stepKey === "DESIGN" || stepKey === "REVISE";
  const traceInstruction = "만든 도형의 바깥 변을 한 변씩 세어 보세요.";

  return (
    <div className="step-body">
      {stepKey === "PREDICT" ? (
        <PredictPanel
          stepSpec={stepSpec}
          value={choice}
          onChange={setChoice}
          onRecord={() => check({ kind: "predict", choiceId: choice ?? "" })}
          recorded={stored?.kind === "predict"}
        />
      ) : null}

      {stepKey === "BUILD" || isDesignKind ? (
        <>
          <p className="step-prompt">{stepSpec.prompt}</p>
          {isDesignKind ? (
            <ul className="constraint-chips" aria-label="지금 미션의 조건">
              {mission.constraints.map((constraint, index) => (
                <li key={index}>
                  {constraintLabels(constraint, areas[index]?.label).join(" · ")}
                </li>
              ))}
            </ul>
          ) : null}
          <div className="workbench-grid">
            {areas.map((area) => (
              <FillArea
                key={area.key}
                label={area.label}
                instruction={area.instruction}
                cells={draftCells[area.key] ?? []}
                onToggleCell={toggleCell(area.key)}
                locked={finalized}
              />
            ))}
          </div>
          {!finalized ? (
            <div className="step-actions">
              <ActionButton
                variant="primary"
                emphasis={stepKey === "BUILD" || stepKey === "DESIGN"}
                disabled={totalCells === 0}
                onClick={() =>
                  check(
                    stepKey === "BUILD"
                      ? { kind: "build", panels: draftCells }
                      : { kind: "design", slots: draftCells },
                  )
                }
              >
                {stepKey === "BUILD" ? "넓이·둘레 계산" : "조건 확인"}
              </ActionButton>
              {attemptsNote(progress?.judgments.length ?? 0, maxAttempts)}
            </div>
          ) : null}
          {stepKey === "REVISE" && designJudgment ? (
            <FeedbackPanel
              heading="최초 판단"
              judgment={designJudgment}
              finalized
              slotNames={slotNames}
              guard={mission.misconceptionGuard}
            />
          ) : null}
        </>
      ) : null}

      {stepKey === "TRACE" ? (
        <>
          <p className="step-prompt">{stepSpec.prompt}</p>
          <div className="workbench-grid">
            {areas.map((area) => (
              <TraceArea
                key={area.key}
                label={area.label}
                instruction={traceInstruction}
                built={builtPanels[area.key] ?? []}
                count={draftCounts[area.key] ?? 0}
                onCountChange={(value) =>
                  setDraftCounts((previous) => ({ ...previous, [area.key]: value }))
                }
                revealedEdges={revealed}
                onRevealMore={() => setRevealed((value) => Math.min(revealMax, value + 1))}
                onRevealAll={() => setRevealed(revealMax)}
                edgeCount={revealMax}
              />
            ))}
          </div>
          {!finalized ? (
            <div className="step-actions">
              <ActionButton
                variant="primary"
                onClick={() => check({ kind: "trace", panels: draftCounts })}
              >
                둘레 확인
              </ActionButton>
              {attemptsNote(progress?.judgments.length ?? 0, maxAttempts)}
            </div>
          ) : null}
        </>
      ) : null}

      {stepKey === "COMPARE" ? (
        <ComparePanel
          prompt={stepSpec.prompt}
          choices={stepSpec.compareChoices ?? []}
          builtA={builtPanels.A ?? []}
          builtB={builtPanels.B ?? []}
          value={choice}
          onChange={setChoice}
          onRecord={() => check({ kind: "compare", choiceId: choice ?? "" })}
          recorded={judged !== null}
        />
      ) : null}

      {stepKey !== "PREDICT" && judged ? (
        <FeedbackPanel
          judgment={judged}
          finalized={finalized}
          slotNames={slotNames}
          guard={mission.misconceptionGuard}
        />
      ) : null}

      {stepSpec.evidence !== undefined && finalized ? (
        <EvidenceChips
          options={stepSpec.evidence.options}
          selectedIds={evidenceChoice}
          results={evidenceResults}
          onToggle={toggleEvidence}
        />
      ) : null}
    </div>
  );
}

function attemptsNote(attempts: number, maxAttempts: number) {
  if (attempts === 0 || attempts >= maxAttempts) return null;
  return <p className="attempts-note">한 번 더 고칠 수 있어요. 고친 뒤 다시 확인해 보세요.</p>;
}
