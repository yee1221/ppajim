import { dueLabel } from "@/lib/due-date";
import { STATUS_LABEL, URGENCY_LABEL } from "@/lib/labels";
import type { ProjectSummary, TaskStatus, Urgency } from "@/lib/store";

export const URGENCY_STYLE: Record<Urgency, string> = {
  urgent: "bg-brand-dark text-white border-brand-dark",
  important: "bg-brand-soft text-brand-ink border-brand/30",
  normal: "bg-zinc-100 text-zinc-500 border-zinc-200",
};

const STATUS_STYLE: Record<TaskStatus, string> = {
  todo: "bg-zinc-100 text-zinc-500 border-zinc-200",
  in_progress: "bg-brand-soft text-brand-ink border-brand/30",
  done: "bg-brand-soft text-brand-ink border-brand/30",
};

const BASE = "inline-flex shrink-0 items-center rounded-full border px-2 py-0.5 text-xs font-medium";

export function UrgencyBadge({ urgency }: { urgency: Urgency }) {
  return <span className={`${BASE} ${URGENCY_STYLE[urgency]}`}>{URGENCY_LABEL[urgency]}</span>;
}

export function StatusBadge({ status }: { status: TaskStatus }) {
  return <span className={`${BASE} ${STATUS_STYLE[status]}`}>{STATUS_LABEL[status]}</span>;
}

/**
 * 마감까지 남은 일수 배지: D-5, D-day, 마감 지남. 임박 프로젝트는 빨간색.
 * 남은 일수가 없으면(마감일 없음, 완료된 프로젝트) 아무것도 그리지 않는다.
 */
export function DueBadge({ daysLeft, imminent }: Pick<ProjectSummary, "daysLeft" | "imminent">) {
  if (daysLeft === null) return null;
  const label = dueLabel(daysLeft);
  const style = imminent
    ? "bg-brand-dark text-white border-brand-dark"
    : "bg-zinc-100 text-zinc-600 border-zinc-300";
  return <span className={`${BASE} ${style}`}>{label}</span>;
}
