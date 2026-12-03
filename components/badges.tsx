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
