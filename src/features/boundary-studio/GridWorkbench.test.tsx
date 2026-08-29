import { useReducer, useRef } from "react";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { reducer, type SessionState } from "../../app/sessionReducer";
import { advanceTo } from "../../test/missionFixtures";
import { MissionScreen } from "./MissionScreen";

function MissionHarness({ missionIndex, stepIndex }: { missionIndex: number; stepIndex: number }) {
  const headingRef = useRef<HTMLHeadingElement | null>(null);
  const [state, dispatch] = useReducer(
    reducer,
    undefined,
    (): SessionState => advanceTo(missionIndex, stepIndex),
  );
  return <MissionScreen state={state} dispatch={dispatch} mainHeadingRef={headingRef} />;
}

async function selectCells(gridName: string, coordinates: Array<[number, number]>) {
  const user = userEvent.setup();
  const grid = screen.getByRole("group", { name: gridName });
  for (const [column, row] of coordinates) {
    await user.click(within(grid).getByRole("button", { name: `${column + 1}열 ${row + 1}행 칸` }));
  }
  return user;
}

const RECT_3X2: Array<[number, number]> = [
  [0, 0],
  [1, 0],
  [2, 0],
  [0, 1],
  [1, 1],
  [2, 1],
];

describe("격자 작업대 — 칸 채우기", () => {
  it("셀을 누르면 선택되고 채운 칸 수가 실시간으로 표시된다", async () => {
    render(<MissionHarness missionIndex={0} stepIndex={1} />);
    const user = await selectCells("판넬 A 격자", RECT_3X2);
    expect(screen.getByText("지금 채운 칸: 6칸")).toBeInTheDocument();
    expect(screen.getByText(/선택한 칸: 1열 1행/)).toBeInTheDocument();

    // 같은 셀을 다시 누르면 선택이 해제된다.
    const grid = screen.getByRole("group", { name: "판넬 A 격자" });
    await user.click(within(grid).getByRole("button", { name: "1열 1행 칸" }));
    expect(screen.getByText("지금 채운 칸: 5칸")).toBeInTheDocument();
  });

  it("넓이·둘레 계산으로 올바른 도형을 판정하고 근거를 고르게 한다", async () => {
    render(<MissionHarness missionIndex={0} stepIndex={1} />);
    await selectCells("판넬 A 격자", RECT_3X2);
    const user = userEvent.setup();
    await user.click(screen.getByRole("button", { name: /넓이·둘레 계산/ }));

    expect(screen.getByText("잘했어요!")).toBeInTheDocument();
    expect(screen.getByText(/판넬 A의 모양이 묘사와 같아요/)).toBeInTheDocument();
    const evidenceGroup = screen.getByRole("group", { name: "사용한 근거를 모두 골라요" });
    expect(within(evidenceGroup).getAllByRole("checkbox").length).toBeGreaterThanOrEqual(3);

    const next = screen.getByRole("button", { name: "다음" });
    expect(next).toBeEnabled();
  });

  it("틀린 도형은 근거와 함께 한 번의 수정 기회를 준다", async () => {
    render(<MissionHarness missionIndex={0} stepIndex={1} />);
    const user = await selectCells("판넬 A 격자", [
      [0, 0],
      [1, 0],
      [2, 0],
    ]);
    await user.click(screen.getByRole("button", { name: /넓이·둘레 계산/ }));

    expect(screen.getByText(/판넬 A의 모양이 묘사와 달라요/)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "다음" })).toBeDisabled();
    expect(screen.getByText(/한 번 더 고쳐 볼 수 있어요/)).toBeInTheDocument();

    // 수정(두 번째 시도): 빠진 아랫줄 3칸을 더한다.
    await selectCells("판넬 A 격자", [
      [0, 1],
      [1, 1],
      [2, 1],
    ]);
    await user.click(screen.getByRole("button", { name: /넓이·둘레 계산/ }));
    expect(screen.getByText("잘했어요!")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "다음" })).toBeEnabled();
  });

  it("격자는 방향키와 Enter·Space로도 똑같이 조작된다", async () => {
    render(<MissionHarness missionIndex={0} stepIndex={1} />);
    const user = userEvent.setup();
    const first = screen.getByRole("button", { name: "1열 1행 칸" });
    first.focus();
    await user.keyboard("{ArrowRight}");
    expect(screen.getByRole("button", { name: "2열 1행 칸" })).toHaveFocus();
    await user.keyboard("{Enter}");
    expect(screen.getByRole("button", { name: "2열 1행 칸" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    await user.keyboard("{ArrowDown}");
    expect(screen.getByRole("button", { name: "2열 2행 칸" })).toHaveFocus();
    await user.keyboard(" ");
    expect(screen.getByRole("button", { name: "2열 2행 칸" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    await user.keyboard("{ArrowLeft}");
    expect(screen.getByRole("button", { name: "1열 2행 칸" })).toHaveFocus();
    await user.keyboard("{ArrowUp}");
    expect(screen.getByRole("button", { name: "1열 1행 칸" })).toHaveFocus();
  });
});

describe("경계 추적", () => {
  it("만든 도형의 바깥 변을 한 변씩 보며 둘레를 세어 기록한다", async () => {
    render(<MissionHarness missionIndex={0} stepIndex={2} />);
    const user = userEvent.setup();

    // 경계 오버레이와 한 변씩 보기
    expect(screen.getByRole("button", { name: "한 변씩 보기" })).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "한 변씩 보기" }));
    expect(screen.getByText(/1번 변까지 보이는 중/)).toBeInTheDocument();

    // 잘못 세면 수정 기회
    const spin = screen.getByRole("spinbutton", { name: "판넬 A 바깥 변 수" });
    await user.clear(spin);
    await user.type(spin, "12");
    await user.click(screen.getByRole("button", { name: "둘레 확인" }));
    expect(screen.getByText(/바깥 변 수를 다시 세어 보세요/)).toBeInTheDocument();

    await user.clear(spin);
    await user.type(spin, "10");
    await user.click(screen.getByRole("button", { name: "둘레 확인" }));
    expect(screen.getByText(/바깥 변 수를 정확히 세었어요/)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "다음" })).toBeEnabled();
  });
});

describe("두 도형 비교", () => {
  it("계산된 표를 보고 관계를 고르면 판정한다", async () => {
    render(<MissionHarness missionIndex={1} stepIndex={3} />);
    const user = userEvent.setup();

    // 판넬 A(1×6): 넓이 6·둘레 14, 판넬 B(2×3): 넓이 6·둘레 10
    const table = screen.getByRole("table", { name: "두 도형 계산 비교" });
    expect(within(table).getByText("14개")).toBeInTheDocument();
    expect(within(table).getByText("10개")).toBeInTheDocument();

    // 먼저 틀린 관계를 고르면 근거와 함께 수정 기회가 나온다.
    const wrong = screen.getByRole("radio", { name: "넓이도 같고 둘레도 같아요" });
    await user.click(wrong);
    await user.click(screen.getByRole("button", { name: "비교 확인" }));
    expect(screen.getByText(/고른 관계가 계산과 달라요/)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "다음" })).toBeDisabled();

    // 수정(두 번째이자 마지막 시도)
    const relation = screen.getByRole("radio", { name: "넓이는 같고 둘레는 달라요" });
    await user.click(relation);
    await user.click(screen.getByRole("button", { name: "비교 확인" }));
    expect(screen.getByText("잘했어요!")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "다음" })).toBeEnabled();
  });
});

describe("조건 설계와 계산·수정", () => {
  it("넓이 12 조건을 둘레가 다른 두 도형으로 완료하고 REVISE에서 한 번 확인한다", async () => {
    render(<MissionHarness missionIndex={4} stepIndex={0} />);
    const user = userEvent.setup();

    const slot1 = screen.getByRole("group", { name: "도형 1 격자" });
    for (const [column, row] of RECT_4X3) {
      await user.click(within(slot1).getByRole("button", { name: `${column + 1}열 ${row + 1}행 칸` }));
    }
    const slot2 = screen.getByRole("group", { name: "도형 2 격자" });
    for (const [column, row] of RECT_6X2) {
      await user.click(within(slot2).getByRole("button", { name: `${column + 1}열 ${row + 1}행 칸` }));
    }
    expect(within(screen.getByRole("region", { name: "도형 1" })).getByText(/지금 채운 칸: 12칸/)).toBeInTheDocument();
    expect(within(screen.getByRole("region", { name: "도형 2" })).getByText(/지금 채운 칸: 12칸/)).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /조건 확인/ }));
    expect(screen.getByText("잘했어요!")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "다음" }));
    expect(screen.getByText(/최초 판단/)).toBeInTheDocument();

    // REVISE는 단 한 번의 확인만 반영한다.
    await user.click(screen.getByRole("button", { name: /조건 확인/ }));
    expect(screen.getByRole("button", { name: "다음" })).toBeEnabled();
  });

  it("둘레 16 조건에서 넓이 16 도형은 최적으로 판정된다", async () => {
    render(<MissionHarness missionIndex={5} stepIndex={0} />);
    const user = userEvent.setup();
    const slot = screen.getByRole("group", { name: "탐험 도형 격자" });
    for (const [column, row] of RECT_4X4) {
      await user.click(within(slot).getByRole("button", { name: `${column + 1}열 ${row + 1}행 칸` }));
    }
    await user.click(screen.getByRole("button", { name: /조건 확인/ }));
    expect(screen.getByText(/이 넓이는 이 둘레에서 가장 커요/)).toBeInTheDocument();
  });
});

const RECT_4X3: Array<[number, number]> = Array.from({ length: 12 }, (_, i) => [i % 4, Math.floor(i / 4)]);
const RECT_6X2: Array<[number, number]> = Array.from({ length: 12 }, (_, i) => [i % 6, Math.floor(i / 6)]);
const RECT_4X4: Array<[number, number]> = Array.from({ length: 16 }, (_, i) => [i % 4, Math.floor(i / 4)]);
