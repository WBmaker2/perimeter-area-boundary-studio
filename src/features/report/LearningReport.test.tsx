import { createRef } from "react";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { buildMissionReport } from "./reportModel";
import { LearningReport } from "./LearningReport";
import App from "../../app/App";
import { getMissionByIndex } from "../../content/missions";
import {
  advanceTo,
  completedSessionState,
} from "../../test/missionFixtures";
import { reducer } from "../../app/sessionReducer";

describe("reportModel", () => {
  it("미션 기록에서 최초 판단과 수정 결과를 나눠 담는다", () => {
    // 넓이 12 설계: DESIGN에서 두 번 모두 실패로 완결 → REVISE에서 성공한 상태를 만든다.
    let state = advanceTo(4, 0);
    for (let attempt = 0; attempt < 2; attempt += 1) {
      state = reducer(state, {
        type: "CHECK",
        missionIndex: 4,
        stepKey: "DESIGN",
        response: { kind: "design", slots: { "design-1": [], "design-2": [] } },
      });
    }
    state = reducer(state, { type: "NEXT", missionIndex: 4 });
    state = reducer(state, {
      type: "CHECK",
      missionIndex: 4,
      stepKey: "REVISE",
      response: {
        kind: "design",
        slots: {
          "design-1": getMissionByIndex(4).examples[0].cells,
          "design-2": getMissionByIndex(4).examples[1].cells,
        },
      },
    });

    const report = buildMissionReport(getMissionByIndex(4), state.missions[4].steps);
    const designRow = report.steps.find((row) => row.stepLabel === "조건 설계");
    const reviseRow = report.steps.find((row) => row.stepLabel === "계산·수정");
    expect(designRow?.judgmentText).toContain("조건과 달랐어요");
    expect(reviseRow?.judgmentText).toContain("조건에 맞았어요");
    expect(report.shapes).toHaveLength(2);
    expect(report.shapes[0].area).toBe(12);
  });

  it("점수나 순위 필드를 만들지 않는다", () => {
    const report = buildMissionReport(
      getMissionByIndex(0),
      advanceTo(0, 0).missions[0].steps,
    );
    const json = JSON.stringify(report);
    expect(json).not.toMatch(/score|rank|점수|순위/i);
  });
});

describe("설계 기록 화면", () => {
  it("여섯 미션의 예측·계산·판단·근거를 모두 보여 준다", () => {
    const state = completedSessionState();
    const ref = createRef<HTMLHeadingElement>();
    render(<LearningReport state={state} mainHeadingRef={ref} onRestart={() => {}} />);

    expect(screen.getByRole("heading", { level: 1, name: "설계 기록" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 2, name: "오늘의 정리와 다음에 해 볼 일" })).toBeInTheDocument();
    expect(screen.getAllByRole("heading", { level: 2 })).toHaveLength(7);
    expect(screen.getByText(/종이 격자에 넓이 12칸인 도형 두 개/)).toBeInTheDocument();
    expect(screen.getAllByText(/넓이 6칸/).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/둘레 10개/).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/옳은 근거/).length).toBeGreaterThan(0);
  });

  it("이름 입력란 같은 식별 정보를 넣지 않는다", () => {
    const state = completedSessionState();
    const ref = createRef<HTMLHeadingElement>();
    render(<LearningReport state={state} mainHeadingRef={ref} onRestart={() => {}} />);
    expect(screen.queryByRole("textbox")).not.toBeInTheDocument();
    expect(screen.queryByText(/이름/)).not.toBeInTheDocument();
  });

  it("인쇄 버튼은 인쇄를 호출하고 다시 하기 버튼은 확인 흐름을 연다", async () => {
    const printSpy = vi.spyOn(window, "print").mockImplementation(() => {});
    const state = completedSessionState();
    const onRestart = vi.fn();
    const ref = createRef<HTMLHeadingElement>();
    const user = userEvent.setup();
    render(<LearningReport state={state} mainHeadingRef={ref} onRestart={onRestart} />);

    await user.click(screen.getByRole("button", { name: "인쇄하기" }));
    expect(printSpy).toHaveBeenCalledTimes(1);

    await user.click(screen.getByRole("button", { name: "처음부터 다시 하기" }));
    expect(onRestart).toHaveBeenCalledTimes(1);
    printSpy.mockRestore();
  });
});

describe("업데이트 내역 대화상자", () => {
  it("닫기 버튼으로 닫으면 호출 버튼으로 초점이 돌아온다", async () => {
    const user = userEvent.setup();
    render(<App />);
    const button = screen.getByRole("button", { name: "업데이트 내역" });
    await user.click(button);
    await user.click(screen.getByRole("button", { name: "닫기" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(button).toHaveFocus();
  });
});
