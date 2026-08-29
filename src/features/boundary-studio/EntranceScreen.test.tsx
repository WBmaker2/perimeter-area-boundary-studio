import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { MISSIONS } from "../../content/missions";
import { EntranceScreen } from "./EntranceScreen";

describe("입구 화면", () => {
  it("학습 목표와 넓이·둘레 계산 방법을 소개한다", () => {
    render(<EntranceScreen onStart={() => {}} />);
    expect(screen.getByRole("heading", { level: 1, name: "둘레·넓이 경계 설계소" })).toBeInTheDocument();
    expect(screen.getByText(/채운 칸을 세어/)).toBeInTheDocument();
    expect(screen.getByText(/바깥 변을 따라가/)).toBeInTheDocument();
  });

  it("여섯 개 미션을 모두 보여 준다", () => {
    render(<EntranceScreen onStart={() => {}} />);
    for (const mission of MISSIONS) {
      expect(screen.getByText(mission.title, { exact: false })).toBeInTheDocument();
    }
    expect(screen.getAllByRole("listitem").length).toBeGreaterThanOrEqual(6);
  });

  it("예상 시간과 저장하지 않는다는 안내를 보여 준다", () => {
    render(<EntranceScreen onStart={() => {}} />);
    expect(screen.getByText(/20~30분/)).toBeInTheDocument();
    expect(screen.getByText(/저장하지 않아요/)).toBeInTheDocument();
  });

  it("시작 버튼은 클릭·Enter·Space로 모두 동작한다", async () => {
    const user = userEvent.setup();
    const onStart = vi.fn();
    render(<EntranceScreen onStart={onStart} />);
    const start = screen.getByRole("button", { name: "활동 시작하기" });
    await user.click(start);
    expect(onStart).toHaveBeenCalledTimes(1);
    start.focus();
    await user.keyboard("{Enter}");
    expect(onStart).toHaveBeenCalledTimes(2);
    await user.keyboard(" ");
    expect(onStart).toHaveBeenCalledTimes(3);
  });
});
