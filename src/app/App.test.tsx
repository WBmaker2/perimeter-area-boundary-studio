import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import App from "./App";

describe("앱 셸", () => {
  it("시작하면 첫 미션 제목 머리글로 초점이 옮겨진다", async () => {
    const user = userEvent.setup();
    render(<App />);
    await user.click(screen.getByRole("button", { name: "활동 시작하기" }));
    const heading = screen.getByRole("heading", { level: 1, name: "직사각형 넓이·둘레 세기" });
    expect(heading).toHaveFocus();
  });

  it("업데이트 내역 대화상자는 Escape로 닫으면 호출 버튼으로 초점이 돌아온다", async () => {
    const user = userEvent.setup();
    render(<App />);
    const button = screen.getByRole("button", { name: "업데이트 내역" });
    await user.click(button);
    const dialog = screen.getByRole("dialog", { name: "업데이트 내역" });
    expect(dialog).toBeInTheDocument();
    expect(screen.getByText("2026-08-28")).toBeInTheDocument();
    expect(screen.getByText(/구현 계획 확정/)).toBeInTheDocument();
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(button).toHaveFocus();
  });

  it("처음부터 다시 하기는 확인 대화상자를 거쳐 입구로 돌아간다", async () => {
    const user = userEvent.setup();
    render(<App />);
    await user.click(screen.getByRole("button", { name: "활동 시작하기" }));
    await user.click(screen.getByRole("button", { name: "처음부터 다시 하기" }));
    expect(screen.getByRole("dialog", { name: "처음부터 다시 할까요?" })).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "다시 시작할게요" }));
    expect(
      screen.getByRole("heading", { level: 1, name: "둘레·넓이 경계 설계소" }),
    ).toBeInTheDocument();
  });

  it("입구 화면에 저장하지 않는다는 안내와 진행 상황 요약이 보인다", () => {
    render(<App />);
    expect(screen.getByText(/저장하지 않아요/)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "업데이트 내역" })).toBeInTheDocument();
    expect(screen.getByRole("group", { name: "화면 도우미" })).toBeInTheDocument();
  });

  it("본문 바로가기 링크가 실제 main 영역으로 연결된다", () => {
    render(<App />);
    expect(screen.getByRole("link", { name: "본문으로 건너뛰기" })).toHaveAttribute(
      "href",
      "#main-content",
    );
    expect(screen.getByRole("main")).toHaveAttribute("id", "main-content");
  });
});
