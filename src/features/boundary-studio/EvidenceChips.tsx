import type { EvidenceOption } from "../../domain/types";

interface EvidenceChipsProps {
  readonly options: readonly EvidenceOption[];
  readonly selectedIds: readonly string[];
  /** 선택된 근거의 판정 결과(id → 옳은 근거 여부). 없으면 판정을 숨긴다. */
  readonly results?: ReadonlyMap<string, boolean>;
  readonly onToggle: (id: string) => void;
}

export function EvidenceChips({ options, selectedIds, results, onToggle }: EvidenceChipsProps) {
  return (
    <fieldset className="evidence-chips">
      <legend>사용한 근거를 모두 골라요</legend>
      {options.map((option) => {
        const checked = selectedIds.includes(option.id);
        const result = results?.get(option.id);
        return (
          <label key={option.id} className={checked ? "evidence-chip evidence-chip--checked" : "evidence-chip"}>
            <input
              type="checkbox"
              checked={checked}
              onChange={() => onToggle(option.id)}
            />
            <span>{option.label}</span>
            {result === true ? <em className="evidence-chip__result evidence-chip__result--ok">옳은 근거예요</em> : null}
            {result === false ? (
              <em className="evidence-chip__result evidence-chip__result--warn">다시 생각해 볼 근거예요</em>
            ) : null}
          </label>
        );
      })}
    </fieldset>
  );
}
