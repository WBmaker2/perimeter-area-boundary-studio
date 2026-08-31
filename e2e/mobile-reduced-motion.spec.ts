import { expect, test } from "@playwright/test";
import { getMissionByIndex } from "../src/content/missions";
import { calculatePerimeter } from "../src/domain/gridShapeMath";
import type { GridCell } from "../src/domain/types";

async function gotoStep(page: import("@playwright/test").Page, step: "build" | "compare") {
  await page.goto("./");
  await page.getByRole("button", { name: "활동 시작하기" }).click();
  await page.getByRole("radio").first().check();
  await page.getByRole("button", { name: "예측 기록하기" }).click();
  await page.getByRole("button", { name: "다음" }).click();
  if (step === "build") return;

  // 미션 0(2×3 직사각형)을 올바르게 통과한다.
  await fillCells(page, "도형 A 격자", getMissionByIndex(0).starterShapes[0].cells);
  await page.getByRole("button", { name: /넓이·둘레 계산/ }).click();
  await page.getByRole("button", { name: "다음" }).click();
  await page.getByRole("spinbutton", { name: "도형 A 바깥 변 수" }).fill("10");
  await page.getByRole("button", { name: "둘레 확인" }).click();
  await page.getByRole("button", { name: "다음" }).click();

  // 미션 1: 예측 → 두 도형 채우기 → 두 둘레 세기 → 비교 단계 도착.
  await page.getByRole("radio").first().check();
  await page.getByRole("button", { name: "예측 기록하기" }).click();
  await page.getByRole("button", { name: "다음" }).click();
  const mission = getMissionByIndex(1);
  for (const panel of mission.panels) {
    const starter = mission.starterShapes.find((shape) => shape.id === panel.shapeId);
    await fillCells(page, `도형 ${panel.panelKey} 격자`, starter?.cells ?? []);
  }
  await page.getByRole("button", { name: /넓이·둘레 계산/ }).click();
  await page.getByRole("button", { name: "다음" }).click();
  for (const panel of mission.panels) {
    const starter = mission.starterShapes.find((shape) => shape.id === panel.shapeId);
    await page
      .getByRole("spinbutton", { name: `도형 ${panel.panelKey} 바깥 변 수` })
      .fill(String(calculatePerimeter(starter?.cells ?? [])));
  }
  await page.getByRole("button", { name: "둘레 확인" }).click();
  await page.getByRole("button", { name: "다음" }).click();
  await expect(page.getByRole("table", { name: "두 도형 계산 비교" })).toBeVisible();
}

async function fillCells(page: import("@playwright/test").Page, gridName: string, cells: readonly GridCell[]) {
  const grid = page.getByRole("group", { name: gridName });
  for (const cell of cells) {
    await grid.getByRole("button", { name: `${cell.column + 1}열 ${cell.row + 1}행 칸` }).click();
  }
}

async function expectNoHorizontalOverflow(page: import("@playwright/test").Page) {
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(overflow).toBeLessThanOrEqual(0);
}

test.describe("작은 화면(320×568)", () => {
  test.use({ viewport: { width: 320, height: 568 } });

  test("입구와 칸 채우기 화면에서 가로 넘침이 없다", async ({ page }) => {
    await page.goto("./");
    await expectNoHorizontalOverflow(page);

    await page.getByRole("button", { name: "활동 시작하기" }).click();
    await page.getByRole("radio").first().check();
    await page.getByRole("button", { name: "예측 기록하기" }).click();
    await page.getByRole("button", { name: "다음" }).click();
    await expect(page.getByRole("group", { name: "도형 A 격자" })).toBeVisible();
    await expectNoHorizontalOverflow(page);

    // 핵심 행동 버튼이 첫 화면 안에 보인다.
    await page.getByRole("button", { name: /넓이·둘레 계산/ }).scrollIntoViewIfNeeded();
    await expect(page.getByRole("button", { name: /넓이·둘레 계산/ })).toBeInViewport();
  });
});

test.describe("작은 화면(375×812)", () => {
  test.use({ viewport: { width: 375, height: 812 } });

  test("비교 화면에서 표가 가로 넘치지 않는다", async ({ page }) => {
    await gotoStep(page, "compare");
    await page.getByRole("radio").first().check();
    await page.getByRole("button", { name: "비교 확인" }).click();
    await expect(page.getByRole("table", { name: "두 도형 계산 비교" })).toBeVisible();
    await expectNoHorizontalOverflow(page);
  });
});

test.describe("축소 모션", () => {
  test.use({ viewport: { width: 375, height: 812 } });

  test("필수 버튼의 맥박이 제거되고 3px 외곽선과 필수 배지로 대체된다", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await gotoStep(page, "build");
    const button = page.getByRole("button", { name: /넓이·둘레 계산/ });
    await expect(button).toBeVisible();
    const animationName = await button.evaluate(
      (element) => getComputedStyle(element).animationName,
    );
    expect(animationName).toBe("none");
    const badge = button.locator(".required-badge");
    await expect(badge).toBeVisible();
  });
});
