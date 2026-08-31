// 판정 증거 키를 어린이용 문장으로 바꾸는 표.
// 판정 자체는 src/domain/gridShapeMath.ts가 계산하고, 이 파일은 문장만 담당한다.
export const CONSTRAINT_EVIDENCE_TEXT: Record<string, string> = {
  "area-ok": "채운 칸 수가 조건과 같아요.",
  "failed-area": "채운 칸 수가 조건과 달라요.",
  "perimeter-ok": "바깥 변 수가 조건과 같아요.",
  "failed-perimeter": "바깥 변 수가 조건과 달라요.",
  "connected-ok": "칸이 모두 이어져 있어요.",
  "failed-connected": "이어지지 않은 칸이 있어요. 대각선만 닿으면 이어진 것이 아니에요. 칸의 변이 맞닿게 이어 보세요.",
  "hole-free-ok": "구멍 없이 꽉 찬 도형이에요.",
  "failed-holeFree": "도형 안에 구멍이 있어요. 빈 칸 없이 이어서 채워 보세요.",
  "distinct-ok": "두 도형의 바깥 변 수가 서로 달라요.",
  "failed-distinctFrom": "두 도형의 바깥 변 수가 같아요. 둘레를 다르게 만들어 보세요.",
  "failed-distinctFrom:missing": "비교할 도형 계산을 찾지 못했어요. 다시 확인해 주세요.",
  "optimal-found": "이 넓이는 이 둘레에서 가장 커요!",
  "failed-optimalArea": "같은 둘레로 더 큰 넓이를 만들 수 있어요.",
  "failed-duplicate-cells": "같은 칸이 두 번 선택됐어요. 칸은 한 번만 선택할 수 있어요.",
};

export const STEP_EVIDENCE_TEXT: Record<string, string> = {
  "prediction-recorded": "예측을 기록했어요. 결과와 나중에 비교해 봐요.",
  "panel-A-shape-ok": "도형 A의 모양이 묘사와 같아요.",
  "panel-A-shape-differs": "도형 A의 모양이 묘사와 달라요. 칸 배치를 다시 확인해 보세요.",
  "panel-B-shape-ok": "도형 B의 모양이 묘사와 같아요.",
  "panel-B-shape-differs": "도형 B의 모양이 묘사와 달라요. 칸 배치를 다시 확인해 보세요.",
  "panel-A-perimeter-count-ok": "도형 A의 바깥 변 수를 정확히 세었어요.",
  "panel-A-perimeter-count-mismatch":
    "도형 A의 바깥 변 수를 다시 세어 보세요. 홈의 노출된 변도 잊지 마세요.",
  "panel-B-perimeter-count-ok": "도형 B의 바깥 변 수를 정확히 세었어요.",
  "panel-B-perimeter-count-mismatch": "도형 B의 바깥 변 수를 다시 세어 보세요.",
  "compare-same-area-same-perimeter": "두 도형은 넓이도 같고 둘레도 같아요.",
  "compare-same-area-different-perimeter": "두 도형은 넓이가 같고 둘레는 달라요.",
  "compare-different-area-same-perimeter": "두 도형은 넓이가 다르고 둘레는 같아요.",
  "compare-different-area-different-perimeter": "두 도형은 넓이도 둘레도 달라요.",
  "relation-ok": "고른 관계가 계산과 맞아요.",
  "relation-mismatch": "고른 관계가 계산과 달라요. 넓이 행과 둘레 행을 각각 비교해서 다시 골라 보세요.",
  "response-kind-mismatch": "응답을 확인하지 못했어요. 다시 시도해 주세요.",
  "unknown-step": "이 단계는 판단할 수 없어요.",
};
