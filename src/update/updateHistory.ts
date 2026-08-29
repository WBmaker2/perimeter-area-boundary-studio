export interface UpdateHistoryEntry {
  readonly date: string;
  readonly title: string;
  readonly detail?: string;
}

// 최신 항목이 맨 앞에 온다. 실제 수정 때마다 최신 날짜를 앞에 추가한다.
export const UPDATE_HISTORY: readonly UpdateHistoryEntry[] = [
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
