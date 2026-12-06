import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getStore } from "@/lib/db";
import { getCurrentProfile } from "@/lib/profile-session";
import { STATUS_LABEL } from "@/lib/labels";
import { UrgencyBadge } from "@/components/badges";

export default function PriorityTasksPage() {
  return (
    <div className="flex flex-col gap-6">
      <header>
        <h1 className="text-2xl font-bold text-title">먼저 할 업무</h1>
        <p className="mt-1 text-sm text-zinc-500">미완료 긴급 업무와 마감일까지 2일 이하인 업무예요.</p>
      </header>
      <Suspense fallback={<p className="text-sm text-zinc-400">불러오는 중…</p>}>
        <PriorityTasks />
      </Suspense>
    </div>
  );
}

async function PriorityTasks() {
  const current = await getCurrentProfile();
  if (!current) redirect("/");
  const tasks = await (await getStore()).forProfile(current.profile.id).getPriorityTasks();
  if (tasks.length === 0) {
    return (
      <p className="rounded-xl border border-dashed border-zinc-300 bg-white p-8 text-center text-sm text-zinc-500">
        먼저 처리할 업무가 없어요.
      </p>
    );
  }

  return (
    <ul className="divide-y divide-zinc-100 overflow-hidden rounded-xl border border-zinc-200 bg-white">
      {tasks.map((task) => (
        <li key={task.id}>
          <Link
            href={`/projects/${task.projectId}`}
            className="flex min-w-0 flex-col gap-2 p-4 transition hover:bg-[#edf3f8] sm:flex-row sm:items-center sm:gap-4"
          >
            <div className="min-w-0 flex-1">
              <p className="break-words font-semibold text-zinc-900">{task.title}</p>
              <p className="mt-1 break-words text-xs text-zinc-500">{task.projectTitle}</p>
            </div>
            <div className="flex min-w-0 flex-wrap items-center gap-2 sm:justify-end">
              <UrgencyBadge urgency={task.urgency} />
              {task.dueDate && <span className="text-xs text-zinc-600">마감 {task.dueDate}</span>}
              <span className="text-xs text-zinc-500">{STATUS_LABEL[task.status]}</span>
            </div>
          </Link>
        </li>
      ))}
    </ul>
  );
}
