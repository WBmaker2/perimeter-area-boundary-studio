import { existsSync, readFileSync, readdirSync } from "node:fs";
import { describe, expect, it } from "vitest";

describe("GitHub Pages 배포 자산 계약", () => {
  it("vite 설정의 production base가 /perimeter-area-boundary-studio/로 고정되어 있다", () => {
    const config = readFileSync("vite.config.ts", "utf8");
    expect(config).toContain('"/perimeter-area-boundary-studio/"');
  });

  it("playwright 설정도 같은 하위 경로를 검증한다", () => {
    const config = readFileSync("playwright.config.ts", "utf8");
    expect(config).toContain("/perimeter-area-boundary-studio/");
  });

  it("index.html은 favicon과 진입 스크립트를 참조하고 한국어 문서다", () => {
    const index = readFileSync("index.html", "utf8");
    expect(index).toContain('lang="ko"');
    expect(index).toContain("/favicon.svg");
    expect(index).toContain("/src/main.tsx");
    expect(index).toContain("둘레·넓이 경계 설계소");
  });

  it("빌드 결과물이 있으면 하위 경로와 해시 자산을 참조한다", () => {
    if (!existsSync("dist/index.html")) {
      console.warn("dist가 없어 빌드 산출물 검사를 건너뛴다. npm run build 후 다시 실행하세요.");
      return;
    }
    const index = readFileSync("dist/index.html", "utf8");
    expect(index).toContain("/perimeter-area-boundary-studio/");
    const assetReferences = [...index.matchAll(/(\/perimeter-area-boundary-studio\/assets\/[^"]+)/g)].map(
      (match) => match[1],
    );
    expect(assetReferences.length).toBeGreaterThanOrEqual(2);
    for (const reference of assetReferences) {
      const relative = reference.replace("/perimeter-area-boundary-studio/", "dist/");
      expect(existsSync(relative), relative).toBe(true);
    }
    // favicon도 하위 경로로 복사되어 있어야 한다.
    expect(existsSync("dist/favicon.svg")).toBe(true);
    expect(readdirSync("dist/assets").some((name) => name.endsWith(".webp"))).toBe(true);
  });
});
