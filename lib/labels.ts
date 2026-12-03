import { TASK_STATUSES, URGENCIES as URGENCY_VALUES, type TaskStatus, type Urgency } from "./store";

/** DB에는 영어 코드값, 화면에는 한국어 */
export const STATUS_LABEL: Record<TaskStatus, string> = {
  todo: "시작 전",
  in_progress: "진행 중",
  done: "완료",
};

export const URGENCY_LABEL: Record<Urgency, string> = {
  normal: "일반",
  important: "중요",
  urgent: "긴급",
};

export const STATUSES = TASK_STATUSES;
export const URGENCIES = URGENCY_VALUES;

const WEEKDAYS = ["일", "월", "화", "수", "목", "금", "토"];

/** 마감일 표시: "2026-12-08" → "12월 8일 (화)" */
export function formatDueDate(date: string): string {
  const [y, m, d] = date.split("-").map(Number);
  const weekday = WEEKDAYS[new Date(Date.UTC(y, m - 1, d)).getUTCDay()];
  return `${m}월 ${d}일 (${weekday})`;
}
