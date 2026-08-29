import { render } from "@testing-library/react";
import { axe } from "vitest-axe";
import { describe, expect, it } from "vitest";
import App from "../../src/app/App";
import { advanceTo, completedSessionState } from "../../src/test/missionFixtures";
import type { AxeResults } from "axe-core";

function seriousOrCritical(results: AxeResults) {
  return results.violations.filter(
    (violation) => violation.impact === "serious" || violation.impact === "critical",
  );
}

describe("자동 접근성 검사(axe)", () => {
  it("입구 화면에서 serious·critical 위반이 0건이다", async () => {
    const { container } = render(<App />);
    const results = await axe(container);
    expect(seriousOrCritical(results)).toEqual([]);
  });

  it("학습 중 화면(칸 채우기)에서 serious·critical 위반이 0건이다", async () => {
    const state = advanceTo(0, 1);
    const { container } = render(<App initialSessionState={state} />);
    const results = await axe(container);
    expect(seriousOrCritical(results)).toEqual([]);
  });

  it("경계 추적 화면에서 serious·critical 위반이 0건이다", async () => {
    const state = advanceTo(0, 2);
    const { container } = render(<App initialSessionState={state} />);
    const results = await axe(container);
    expect(seriousOrCritical(results)).toEqual([]);
  });

  it("두 도형 비교 화면에서 serious·critical 위반이 0건이다", async () => {
    const state = advanceTo(1, 3);
    const { container } = render(<App initialSessionState={state} />);
    const results = await axe(container);
    expect(seriousOrCritical(results)).toEqual([]);
  });

  it("설계 기록 화면에서 serious·critical 위반이 0건이다", async () => {
    const state = completedSessionState();
    const { container } = render(<App initialSessionState={state} />);
    const results = await axe(container);
    expect(seriousOrCritical(results)).toEqual([]);
  });
});
