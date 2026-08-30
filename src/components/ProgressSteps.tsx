interface ProgressStepsProps {
  readonly missions: readonly string[];
  readonly missionIndex: number;
  readonly stepLabel: string;
}

export function ProgressSteps({ missions, missionIndex, stepLabel }: ProgressStepsProps) {
  return (
    <nav className="progress-steps" aria-label="진행 상황">
      <p className="progress-steps__summary">
        미션 {missionIndex + 1}/{missions.length} · {stepLabel}
      </p>
      <ol className="progress-steps__list">
        {missions.map((title, index) => (
          <li
            key={title}
            aria-current={index === missionIndex ? "step" : undefined}
            data-state={index < missionIndex ? "done" : index === missionIndex ? "current" : "upcoming"}
          >
            <span className="progress-steps__marker" aria-hidden="true">
              {index + 1}
            </span>
            <span>{title}</span>
          </li>
        ))}
      </ol>
    </nav>
  );
}
