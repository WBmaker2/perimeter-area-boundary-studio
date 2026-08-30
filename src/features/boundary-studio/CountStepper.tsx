interface CountStepperProps {
  readonly id: string;
  readonly label: string;
  readonly value: number;
  readonly onChange: (value: number) => void;
  readonly disabled?: boolean;
}

/** 마우스·터치·키보드로 같이 쓸 수 있는 세기 입력 도구다. */
export function CountStepper({ id, label, value, onChange, disabled = false }: CountStepperProps) {
  const clamp = (candidate: number) => Math.max(0, Math.min(40, candidate));
  return (
    <div className="count-stepper">
      <label htmlFor={id}>{label}</label>
      <div className="count-stepper__controls">
        <button
          className="tool-button"
          type="button"
          aria-label={`${label} 하나 줄이기`}
          disabled={disabled || value <= 0}
          onClick={() => onChange(clamp(value - 1))}
        >
          −
        </button>
        <input
          className="count-stepper__input"
          id={id}
          type="number"
          inputMode="numeric"
          min={0}
          max={40}
          value={Number.isFinite(value) ? value : 0}
          disabled={disabled}
          onChange={(event) => {
            const parsed = Number.parseInt(event.target.value, 10);
            onChange(Number.isNaN(parsed) ? 0 : clamp(parsed));
          }}
        />
        <button
          className="tool-button"
          type="button"
          aria-label={`${label} 하나 늘리기`}
          disabled={disabled || value >= 40}
          onClick={() => onChange(clamp(value + 1))}
        >
          +
        </button>
      </div>
    </div>
  );
}
