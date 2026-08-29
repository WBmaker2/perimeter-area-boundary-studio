import type { SessionStep } from "../../domain/types";

export const STEP_LABELS: Record<SessionStep, string> = {
  INTRO: "입구",
  PREDICT: "예측",
  BUILD: "칸 채우기",
  TRACE: "바깥 변 표시",
  COMPARE: "두 도형 비교",
  DESIGN: "조건 설계",
  REVISE: "계산·수정",
  REPORT: "설계 기록",
};
