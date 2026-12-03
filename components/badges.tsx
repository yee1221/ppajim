import { STATUS_LABEL, URGENCY_LABEL } from "@/lib/labels";
import type { TaskStatus, Urgency } from "@/lib/store";

export const URGENCY_STYLE: Record<Urgency, string> = {
  urgent: "bg-red-50 text-red-600 border-red-200",
  important: "bg-orange-50 text-orange-600 border-orange-200",
  normal: "bg-zinc-100 text-zinc-500 border-zinc-200",
};

const STATUS_STYLE: Record<TaskStatus, string> = {
  todo: "bg-zinc-100 text-zinc-500 border-zinc-200",
  in_progress: "bg-brand-soft text-brand border-brand/30",
  done: "bg-emerald-50 text-emerald-600 border-emerald-200",
};

const BASE = "inline-flex shrink-0 items-center rounded-full border px-2 py-0.5 text-xs font-medium";

export function UrgencyBadge({ urgency }: { urgency: Urgency }) {
  return <span className={`${BASE} ${URGENCY_STYLE[urgency]}`}>{URGENCY_LABEL[urgency]}</span>;
}

export function StatusBadge({ status }: { status: TaskStatus }) {
  return <span className={`${BASE} ${STATUS_STYLE[status]}`}>{STATUS_LABEL[status]}</span>;
}

type DueBadgeProps = { daysLeft: number | null; imminent: boolean; status: TaskStatus };

/**
 * 마감까지 남은 일수 배지: D-5, D-day, 마감 지남. 임박 프로젝트는 빨간색.
 * 마감일이 없거나 프로젝트가 완료면 아무것도 그리지 않는다.
 */
export function DueBadge({ daysLeft, imminent, status }: DueBadgeProps) {
  if (daysLeft === null || status === "done") return null;
  const label = daysLeft < 0 ? "마감 지남" : daysLeft === 0 ? "D-day" : `D-${daysLeft}`;
  const style = imminent ? "bg-red-600 text-white border-red-600" : "bg-white text-zinc-600 border-zinc-300";
  return <span className={`${BASE} ${style}`}>{label}</span>;
}
