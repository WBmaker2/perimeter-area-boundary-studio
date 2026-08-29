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
          <li key={title} aria-current={index === missionIndex ? "step" : undefined}>
            {index + 1}. {title}
          </li>
        ))}
      </ol>
    </nav>
  );
}
