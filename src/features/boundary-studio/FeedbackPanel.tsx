import type { StepJudgment } from "../../domain/types";
import { CONSTRAINT_EVIDENCE_TEXT, STEP_EVIDENCE_TEXT } from "./evidenceText";

interface FeedbackPanelProps {
  readonly heading?: string;
  readonly judgment: StepJudgment | null;
  readonly finalized: boolean;
  readonly slotNames: ReadonlyMap<string, string>;
  readonly guard?: string;
}

function evidenceSentence(key: string, slotNames: ReadonlyMap<string, string>): string | null {
  const separator = key.indexOf(":");
  if (separator > 0) {
    const slotId = key.slice(0, separator);
    const code = key.slice(separator + 1);
    const base = CONSTRAINT_EVIDENCE_TEXT[code];
    if (!base) return null;
    return `${slotNames.get(slotId) ?? slotId}: ${base}`;
  }
  return STEP_EVIDENCE_TEXT[key] ?? CONSTRAINT_EVIDENCE_TEXT[key] ?? null;
}

/** 판정 결과를 정답만 공개하지 않고 근거 문장으로 보여 주는 패널이다. */
export function FeedbackPanel({
  heading,
  judgment,
  finalized,
  slotNames,
  guard,
}: FeedbackPanelProps) {
  if (!judgment) return null;
  const canRevise = !finalized && !judgment.accepted;
  const sentences = judgment.evidenceKeys
    .map((key) => evidenceSentence(key, slotNames))
    .filter((sentence): sentence is string => sentence !== null);

  return (
    <div
      className={judgment.accepted ? "feedback feedback--success" : "feedback feedback--attention"}
      role="status"
    >
      {heading ? <h4 className="feedback__heading">{heading}</h4> : null}
      {judgment.accepted ? (
        <p className="feedback__title feedback__title--ok">잘했어요!</p>
      ) : canRevise ? (
        <p className="feedback__title feedback__title--warn">
          아직 조건과 달라요. 한 번 더 고쳐 볼 수 있어요.
        </p>
      ) : (
        <p className="feedback__title">기록했어요. 근거를 확인하고 다음으로 넘어가요.</p>
      )}
      <ul className="feedback__list">
        {sentences.map((sentence) => (
          <li key={sentence}>{sentence}</li>
        ))}
      </ul>
      {finalized && !judgment.accepted && guard ? (
        <p className="feedback__guard">기억할 것: {guard}</p>
      ) : null}
    </div>
  );
}
