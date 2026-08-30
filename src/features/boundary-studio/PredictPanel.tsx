import type { StepSpec } from "../../domain/types";
import { ActionButton } from "../../components/ActionButton";

interface PredictPanelProps {
  readonly stepSpec: StepSpec;
  readonly value: string | null;
  readonly onChange: (choiceId: string) => void;
  readonly onRecord: () => void;
  readonly recorded: boolean;
}

export function PredictPanel({ stepSpec, value, onChange, onRecord, recorded }: PredictPanelProps) {
  return (
    <div className="predict-panel">
      <fieldset>
        <legend className="step-prompt">{stepSpec.prompt}</legend>
        <div className="choice-list">
          {(stepSpec.choices ?? []).map((choiceOption) => (
            <label key={choiceOption.id} className="choice">
              <input
                type="radio"
                name="predict-choice"
                value={choiceOption.id}
                checked={value === choiceOption.id}
                onChange={() => onChange(choiceOption.id)}
              />
              <span>{choiceOption.label}</span>
            </label>
          ))}
        </div>
      </fieldset>
      <div className="predict-panel__actions">
        <ActionButton variant="primary" disabled={value === null} onClick={onRecord}>
          예측 기록하기
        </ActionButton>
        {recorded ? <p role="status">예측을 기록했어요. 결과와 나중에 비교해 보세요.</p> : null}
      </div>
    </div>
  );
}
