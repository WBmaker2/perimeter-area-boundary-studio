import type { RefObject } from "react";

interface LearningReportProps {
  readonly mainHeadingRef: RefObject<HTMLHeadingElement | null>;
}

export function LearningReport({ mainHeadingRef }: LearningReportProps) {
  return (
    <section aria-labelledby="report-heading">
      <h1 id="report-heading" ref={mainHeadingRef} tabIndex={-1}>
        설계 기록
      </h1>
      <p>여섯 미션을 모두 마쳤어요. 인쇄하거나 처음부터 다시 할 수 있어요.</p>
    </section>
  );
}
