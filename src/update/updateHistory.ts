export interface UpdateHistoryEntry {
  readonly date: string;
  readonly title: string;
  readonly detail?: string;
}

// 최신 항목이 맨 앞에 온다. 실제 수정 때마다 최신 날짜를 앞에 추가한다.
export const UPDATE_HISTORY: readonly UpdateHistoryEntry[] = [
  {
    date: "2026-08-31",
    title: "학습자 흐름·완주 전이 개선",
    detail: "도형 이름과 오답 회복 문구를 다듬고, 완주 뒤 오늘의 정리와 다음 학습 행동을 추가했어요.",
  },
  {
    date: "2026-08-30",
    title: "학습 흐름 중심 전체 리디자인",
    detail: "입구 화면의 시작 동선을 앞세우고 격자 작업대·진행 상황·기록 화면을 한 가지 설계 도면 언어로 정리했어요.",
  },
  {
    date: "2026-08-29",
    title: "초판 구현 완료",
    detail: "여섯 미션 화면과 판정, 결과 기록, 접근성·개인정보 검증을 모두 통과했어요.",
  },
  {
    date: "2026-08-28",
    title: "구현 계획 확정",
    detail: "여섯 미션과 학습 흐름, 검수 기준을 확정했어요.",
  },
];
