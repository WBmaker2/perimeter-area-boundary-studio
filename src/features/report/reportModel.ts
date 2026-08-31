import type { MissionContent, SessionStep } from "../../domain/types";
import type { StepProgress } from "../../app/sessionReducer";
import { getMetrics, judgeEvidence } from "../../domain/gridShapeMath";
import { STEP_LABELS } from "../boundary-studio/stepLabels";

// 설계 기록(보고서) 데이터 조립. 점수·순위 같은 집계는 만들지 않는다.
export interface ReportShapeRecord {
  readonly label: string;
  readonly coordinates: string;
  readonly area: number;
  readonly perimeter: number;
}

export interface ReportStepRecord {
  readonly stepLabel: string;
  readonly summary: readonly string[];
  readonly judgmentText: string;
  readonly evidenceLabels: readonly string[];
  /** evidenceLabels와 같은 순서. 옳은 근거인지 여부. */
  readonly evidenceSound: readonly boolean[];
}

export interface MissionReport {
  readonly title: string;
  readonly guard: string;
  readonly shapes: readonly ReportShapeRecord[];
  readonly steps: readonly ReportStepRecord[];
}

function coordinatesOf(cells: readonly { column: number; row: number }[]): string {
  return [...cells]
    .sort((a, b) => a.row - b.row || a.column - b.column)
    .map((cell) => `${cell.column + 1}열 ${cell.row + 1}행`)
    .join(", ");
}

function judgmentTextOf(progress: StepProgress | undefined): string {
  const judgment = progress?.judgments[0];
  if (!judgment) return "기록만 했어요";
  if (progress?.judgments.length && progress.judgments.length > 1) {
    const final = progress.judgments[progress.judgments.length - 1];
    return final.accepted ? "수정해서 조건에 맞았어요" : "수정했지만 조건과 달랐어요";
  }
  return judgment.accepted ? "조건에 맞았어요" : "조건과 달랐어요";
}

function evidenceRecord(
  mission: MissionContent,
  stepKey: keyof typeof STEP_LABELS,
  progress: StepProgress | undefined,
): { labels: string[]; sound: boolean[] } {
  const spec = mission.steps.find((step) => step.step === stepKey)?.evidence;
  const chosen = progress?.evidenceChoice ?? [];
  if (!spec || chosen.length === 0) return { labels: [], sound: [] };
  const { soundIds } = judgeEvidence(mission, stepKey, chosen);
  const labels = chosen
    .map((id) => spec.options.find((option) => option.id === id)?.label ?? id)
    .filter((label): label is string => Boolean(label));
  return { labels, sound: chosen.map((id) => soundIds.includes(id)) };
}

export function buildMissionReport(
  mission: MissionContent,
  steps: Readonly<Partial<Record<SessionStep, StepProgress>>> | undefined,
): MissionReport {
  const shapes: ReportShapeRecord[] = [];
  const reportSteps: ReportStepRecord[] = [];

  for (const stepSpec of mission.steps) {
    const stepProgress = steps?.[stepSpec.step];
    const response = stepProgress?.response;
    const summary: string[] = [];

    if (response?.kind === "build") {
      for (const panel of mission.panels) {
        const cells = response.panels[panel.panelKey] ?? [];
        const metrics = getMetrics(cells);
        const label = `도형 ${panel.panelKey}`;
        shapes.push({
          label,
          coordinates: coordinatesOf(cells),
          area: metrics.area,
          perimeter: metrics.perimeter,
        });
        summary.push(`${label}: 넓이 ${metrics.area}칸 · 둘레 ${metrics.perimeter}개`);
      }
    }
    if (response?.kind === "trace") {
      for (const panel of mission.panels) {
        summary.push(
          `도형 ${panel.panelKey} 내가 센 바깥 변 수: ${response.panels[panel.panelKey] ?? "?"}개`,
        );
      }
    }
    if (response?.kind === "design") {
      for (const slot of mission.designSlots) {
        const cells = response.slots[slot.slotId] ?? [];
        const metrics = getMetrics(cells);
        summary.push(`${slot.label}: 넓이 ${metrics.area}칸 · 둘레 ${metrics.perimeter}개`);
      }
    }
    if (response?.kind === "predict") {
      const label = stepSpec.choices?.find((choice) => choice.id === response.choiceId)?.label;
      if (label) summary.push(`고른 예측: ${label}`);
    }
    if (response?.kind === "compare") {
      const label = stepSpec.compareChoices?.find(
        (choice) => choice.id === response.choiceId,
      )?.label;
      if (label) summary.push(`고른 관계: ${label}`);
    }

    const evidence = evidenceRecord(mission, stepSpec.step, stepProgress);
    reportSteps.push({
      stepLabel: STEP_LABELS[stepSpec.step],
      summary,
      judgmentText: judgmentTextOf(stepProgress),
      evidenceLabels: evidence.labels,
      evidenceSound: evidence.sound,
    });
  }

  // 설계 도형은 최종 구성(마지막 설계 단계의 응답)만 한 번 기록한다.
  const designSteps = mission.steps.filter(
    (stepSpec) => stepSpec.step === "DESIGN" || stepSpec.step === "REVISE",
  );
  for (const stepSpec of [...designSteps].reverse()) {
    const response = steps?.[stepSpec.step]?.response;
    if (response?.kind !== "design") continue;
    for (const slot of mission.designSlots) {
      const cells = response.slots[slot.slotId] ?? [];
      const metrics = getMetrics(cells);
      shapes.push({
        label: slot.label,
        coordinates: coordinatesOf(cells),
        area: metrics.area,
        perimeter: metrics.perimeter,
      });
    }
    break;
  }

  return { title: mission.title, guard: mission.misconceptionGuard, shapes, steps: reportSteps };
}
