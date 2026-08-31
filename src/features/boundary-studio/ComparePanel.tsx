import type { CompareChoiceSpec, GridCell } from "../../domain/types";
import { compareRelation, getMetrics } from "../../domain/gridShapeMath";
import { ActionButton } from "../../components/ActionButton";
import { CellGrid } from "./CellGrid";

interface ComparePanelProps {
  readonly prompt: string;
  readonly choices: readonly CompareChoiceSpec[];
  readonly builtA: readonly GridCell[];
  readonly builtB: readonly GridCell[];
  readonly value: string | null;
  readonly onChange: (choiceId: string) => void;
  readonly onRecord: () => void;
  readonly recorded: boolean;
}

export function ComparePanel({
  prompt,
  choices,
  builtA,
  builtB,
  value,
  onChange,
  onRecord,
  recorded,
}: ComparePanelProps) {
  const metricsA = getMetrics(builtA);
  const metricsB = getMetrics(builtB);
  const relation = compareRelation(metricsA, metricsB);
  const relationLabel: Record<string, string> = {
    "same-area-same-perimeter": "넓이도 같고 둘레도 같아요",
    "same-area-different-perimeter": "넓이는 같고 둘레는 달라요",
    "different-area-same-perimeter": "넓이는 다르고 둘레는 같아요",
    "different-area-different-perimeter": "넓이도 둘레도 달라요",
  };

  return (
    <div className="compare-panel">
      <p className="step-prompt">{prompt}</p>
      <div className="compare-metrics" aria-label="두 도형 핵심 측정값">
        <div className="compare-metric">
          <h3>도형 A</h3>
          <dl>
            <div>
              <dt>넓이</dt>
              <dd>{metricsA.area}칸</dd>
            </div>
            <div>
              <dt>둘레</dt>
              <dd>{metricsA.perimeter}개</dd>
            </div>
          </dl>
        </div>
        <div className="compare-metric">
          <h3>도형 B</h3>
          <dl>
            <div>
              <dt>넓이</dt>
              <dd>{metricsB.area}칸</dd>
            </div>
            <div>
              <dt>둘레</dt>
              <dd>{metricsB.perimeter}개</dd>
            </div>
          </dl>
        </div>
      </div>
      <div className="compare-table-wrap">
        <table className="compare-table">
          <caption className="visually-hidden">두 도형 계산 비교</caption>
          <thead>
            <tr>
              <th scope="col">계산</th>
              <th scope="col">도형 A</th>
              <th scope="col">도형 B</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <th scope="row">넓이(채운 칸)</th>
              <td>{metricsA.area}칸</td>
              <td>{metricsB.area}칸</td>
            </tr>
            <tr>
              <th scope="row">둘레(바깥 변)</th>
              <td>{metricsA.perimeter}개</td>
              <td>{metricsB.perimeter}개</td>
            </tr>
          </tbody>
        </table>
      </div>

      <div className="compare-panel__grids">
        <CellGrid label="도형 A 격자" selected={builtA} />
        <CellGrid label="도형 B 격자" selected={builtB} />
      </div>

      <fieldset>
        <legend className="visually-hidden">두 도형의 관계 고르기</legend>
        <div className="choice-list">
          {choices.map((choice) => (
            <label key={choice.id} className="choice">
              <input
                type="radio"
                name="compare-choice"
                value={choice.id}
                checked={value === choice.id}
                onChange={() => onChange(choice.id)}
              />
              <span>{choice.label}</span>
            </label>
          ))}
        </div>
      </fieldset>

      <div className="compare-panel__actions">
        <ActionButton variant="primary" disabled={value === null} onClick={onRecord}>
          비교 확인
        </ActionButton>
        {recorded ? (
          <p role="status">계산으로 본 두 도형의 관계: {relationLabel[relation]}</p>
        ) : null}
      </div>
    </div>
  );
}
