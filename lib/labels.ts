import type { TaskStatus, Urgency } from "./store";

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

export const STATUSES: TaskStatus[] = ["todo", "in_progress", "done"];
export const URGENCIES: Urgency[] = ["normal", "important", "urgent"];
