import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { createElement } from "react";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import App from "../../src/app/App";
import { advanceTo, completedSessionState } from "../../src/test/missionFixtures";

// 런타임 경계: 학생 응답은 탭 메모리에만 있고, 외부 요청과 브라우저 저장은 0건이어야 한다.

const networkCalls: string[] = [];
const storageCalls: string[] = [];
const cookieCalls: string[] = [];

function installBoundaries() {
  vi.stubGlobal("fetch", ((input: RequestInfo | URL) => {
    networkCalls.push(String(input));
    return Promise.reject(new Error("network disabled"));
  }) as typeof fetch);
  class StubXHR {
    open(method: string, url: string) {
      networkCalls.push(`${method} ${url}`);
    }
    send() {
      throw new Error("network disabled");
    }
  }
  vi.stubGlobal("XMLHttpRequest", StubXHR);
  class StubWebSocket {
    constructor(url: string) {
      networkCalls.push(`ws ${url}`);
    }
  }
  vi.stubGlobal("WebSocket", StubWebSocket);
  class StubEventSource {
    constructor(url: string) {
      networkCalls.push(`sse ${url}`);
    }
  }
  vi.stubGlobal("EventSource", StubEventSource);
  vi.stubGlobal(
    "navigator",
    Object.assign(Object.create(Object.getPrototypeOf(navigator)), navigator, {
      sendBeacon: (url: string) => {
        networkCalls.push(`beacon ${url}`);
        return true;
      },
    }),
  );

  vi.spyOn(Storage.prototype, "setItem").mockImplementation((key, value) => {
    storageCalls.push(`setItem ${key}=${String(value)}`);
  });
  vi.spyOn(Storage.prototype, "removeItem").mockImplementation((key) => {
    storageCalls.push(`removeItem ${key}`);
  });
  vi.spyOn(Storage.prototype, "clear").mockImplementation(() => {
    storageCalls.push("clear");
  });
  Object.defineProperty(document, "cookie", {
    configurable: true,
    get: () => "",
    set: (value: string) => {
      cookieCalls.push(value);
    },
  });
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  networkCalls.length = 0;
  storageCalls.length = 0;
  cookieCalls.length = 0;
});

describe("런타임 개인정보 경계", () => {
  it("입구부터 첫 미션 확인까지 외부 요청·브라우저 저장이 0건이다", async () => {
    installBoundaries();
    const user = userEvent.setup();
    render(createElement(App));

    await user.click(screen.getByRole("button", { name: "활동 시작하기" }));
    await user.click(screen.getAllByRole("radio")[0] as HTMLElement);
    await user.click(screen.getByRole("button", { name: "예측 기록하기" }));
    await user.click(screen.getByRole("button", { name: "다음" }));

    const grid = screen.getByRole("group", { name: "도형 A 격자" });
    for (const name of ["1열 1행 칸", "2열 1행 칸", "3열 1행 칸", "1열 2행 칸", "2열 2행 칸", "3열 2행 칸"]) {
      await user.click(
        (() => {
          const target = new RegExp(`^${name}$`);
          const candidates = Array.from(grid.querySelectorAll("button")).filter((button) =>
            target.test(button.getAttribute("aria-label") ?? ""),
          );
          return candidates[0] as HTMLElement;
        })(),
      );
    }
    await user.click(screen.getByRole("button", { name: /넓이·둘레 계산/ }));
    await waitFor(() => expect(screen.getByText("잘했어요!")).toBeInTheDocument());

    expect(networkCalls).toEqual([]);
    expect(storageCalls).toEqual([]);
    expect(cookieCalls).toEqual([]);
  });

  it("보고서 화면까지 진행해도 외부 요청·저장이 0건이다", async () => {
    installBoundaries();
    render(createElement(App, { initialSessionState: completedSessionState() }));
    expect(screen.getByRole("heading", { level: 1, name: "설계 기록" })).toBeInTheDocument();
    expect(networkCalls).toEqual([]);
    expect(storageCalls).toEqual([]);
    expect(cookieCalls).toEqual([]);
  });

  it("학습 중 화면에서도 저장소에 아무것도 쓰지 않는다", async () => {
    installBoundaries();
    render(createElement(App, { initialSessionState: advanceTo(1, 3) }));
    expect(screen.getByRole("table", { name: "두 도형 계산 비교" })).toBeInTheDocument();
    expect(storageCalls).toEqual([]);
  });

  it("소스 코드에 네트워크·저장소 API 사용이 없다", () => {
    const forbidden =
      /localStorage|sessionStorage|indexedDB|document\.cookie|window\.fetch|[^.]fetch\(|XMLHttpRequest|WebSocket|EventSource|sendBeacon/;
    const files: string[] = [];
    const walk = (dir: string) => {
      for (const entry of readdirSync(dir)) {
        const full = join(dir, entry);
        if (statSync(full).isDirectory()) walk(full);
        else if (/\.(ts|tsx|css)$/.test(entry)) files.push(full);
      }
    };
    walk("src");
    const offenders = files
      .map((file) => ({ file, source: readFileSync(file, "utf8") }))
      .filter(({ source }) => forbidden.test(source));
    expect(offenders.map(({ file }) => file)).toEqual([]);
  });
});
