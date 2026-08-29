export interface UpdateHistoryEntry {
  readonly date: string;
  readonly title: string;
  readonly detail?: string;
}

// 최신 항목이 맨 앞에 온다. 실제 수정 때마다 최신 날짜를 앞에 추가한다.
export const UPDATE_HISTORY: readonly UpdateHistoryEntry[] = [
  {
    date: "2026-08-28",
    title: "구현 계획 확정",
    detail: "여섯 미션과 학습 흐름, 검수 기준을 확정했어요.",
  },
];
