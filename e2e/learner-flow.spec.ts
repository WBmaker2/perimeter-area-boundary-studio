import { expect, test, type Page } from "@playwright/test";
import { getMissionByIndex } from "../src/content/missions";
import { calculatePerimeter, compareRelation, getMetrics } from "../src/domain/gridShapeMath";
import type { GridCell } from "../src/domain/types";

// GitHub Pages 하위 경로 검증: baseURL이 이미 /perimeter-area-boundary-studio/이므로 상대 이동만 쓴다.

async function startActivity(page: Page) {
  await page.goto("./");
  await expect(page.getByRole("heading", { level: 1, name: "둘레·넓이 경계 설계소" })).toBeVisible();
  await page.getByRole("button", { name: "활동 시작하기" }).click();
}

async function toggleCell(page: Page, gridName: string, cell: [number, number]) {
  const grid = page.getByRole("group", { name: gridName });
  await grid
    .getByRole("button", { name: `${cell[0] + 1}열 ${cell[1] + 1}행 칸` })
    .click();
}

async function fillCells(page: Page, gridName: string, cells: readonly GridCell[]) {
  for (const cell of cells) {
    await toggleCell(page, gridName, [cell.column, cell.row]);
  }
}

async function proceed(page: Page) {
  await page.getByRole("button", { name: "다음" }).click();
}

const RELATION_LABELS: Record<string, string> = {
  "same-area-same-perimeter": "넓이도 같고 둘레도 같아요",
  "same-area-different-perimeter": "넓이는 같고 둘레는 달라요",
  "different-area-same-perimeter": "넓이는 다르고 둘레는 같아요",
  "different-area-different-perimeter": "넓이도 둘레도 달라요",
};

async function runMission(page: Page, missionIndex: number) {
  const mission = getMissionByIndex(missionIndex);

  for (const step of mission.steps) {
    if (step.step === "PREDICT") {
      await page.getByRole("radio").first().check();
      await page.getByRole("button", { name: "예측 기록하기" }).click();
      await proceed(page);
      continue;
    }
    if (step.step === "BUILD") {
      for (const panel of mission.panels) {
        const starter = mission.starterShapes.find((shape) => shape.id === panel.shapeId);
        await fillCells(page, `도형 ${panel.panelKey} 격자`, starter?.cells ?? []);
      }
      await page.getByRole("button", { name: /넓이·둘레 계산/ }).click();
      await expect(page.getByText("잘했어요!")).toBeVisible();
      await proceed(page);
      continue;
    }
    if (step.step === "TRACE") {
      for (const panel of mission.panels) {
        const starter = mission.starterShapes.find((shape) => shape.id === panel.shapeId);
        const perimeter = calculatePerimeter(starter?.cells ?? []);
        await page
          .getByRole("spinbutton", { name: `도형 ${panel.panelKey} 바깥 변 수` })
          .fill(String(perimeter));
      }
      await page.getByRole("button", { name: "둘레 확인" }).click();
      await expect(page.getByText(/정확히 세었어요/).first()).toBeVisible();
      await proceed(page);
      continue;
    }
    if (step.step === "COMPARE") {
      const [a, b] = mission.starterShapes.map((shape) => getMetrics(shape.cells));
      const relation = compareRelation(a, b);
      await page.getByRole("radio", { name: RELATION_LABELS[relation] }).check();
      await page.getByRole("button", { name: "비교 확인" }).click();
      await expect(page.getByText("잘했어요!")).toBeVisible();
      await proceed(page);
      continue;
    }
    if (step.step === "DESIGN") {
      for (const slot of mission.designSlots) {
        const example = mission.examples[mission.designSlots.indexOf(slot)];
        await fillCells(page, `${slot.label} 격자`, example.cells);
      }
      await page.getByRole("button", { name: /조건 확인/ }).click();
      await expect(page.getByText("잘했어요!")).toBeVisible();
      await proceed(page);
      continue;
    }
    if (step.step === "REVISE") {
      await page.getByRole("button", { name: /조건 확인/ }).click();
      await proceed(page);
      continue;
    }
  }
}

test("여섯 미션을 처음부터 끝까지 완주하고 설계 기록에 도달한다", async ({ page }) => {
  await startActivity(page);
  for (let missionIndex = 0; missionIndex < 6; missionIndex += 1) {
    await runMission(page, missionIndex);
  }
  await expect(page.getByRole("heading", { level: 1, name: "설계 기록" })).toBeVisible();
  await expect(page.getByRole("heading", { level: 2, name: "오늘의 정리와 다음에 해 볼 일" })).toBeVisible();
  await expect(page.getByText(/종이 격자에 넓이 12칸인 도형 두 개/)).toBeVisible();
  await expect(page.getByRole("button", { name: "인쇄하기" })).toBeEnabled();
  await expect(page.getByText(/점수나 순위는 없어요/)).toBeVisible();

  // 인쇄 버튼이 대화상자를 열지 않고 print를 호출하는지 확인은 생략하고, 다시 하기 확인만 본다.
  await page.getByRole("button", { name: "처음부터 다시 하기" }).first().click();
  await page.getByRole("button", { name: "다시 시작할게요" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "둘레·넓이 경계 설계소" })).toBeVisible();
});

test("오답은 근거와 함께 한 번의 수정 기회를 제공한다", async ({ page }) => {
  await startActivity(page);
  await page.getByRole("radio").first().check();
  await page.getByRole("button", { name: "예측 기록하기" }).click();
  await proceed(page);

  // 틀린 모양: 한 줄만 채운다.
  await fillCells(page, "도형 A 격자", getMissionByIndex(0).starterShapes[0].cells.slice(0, 3));
  await page.getByRole("button", { name: /넓이·둘레 계산/ }).click();
  await expect(page.getByText(/도형 A의 모양이 묘사와 달라요/)).toBeVisible();
  await expect(page.getByRole("button", { name: "다음" })).toBeDisabled();

  // 수정: 나머지 3칸을 더한다.
  await fillCells(page, "도형 A 격자", getMissionByIndex(0).starterShapes[0].cells.slice(3));
  await page.getByRole("button", { name: /넓이·둘레 계산/ }).click();
  await expect(page.getByText("잘했어요!")).toBeVisible();
  await expect(page.getByRole("button", { name: "다음" })).toBeEnabled();
});
