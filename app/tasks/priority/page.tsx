import { Suspense } from "react";
import { redirect } from "next/navigation";
import { getStore } from "@/lib/db";
import { getCurrentProfile } from "@/lib/profile-session";
import { PriorityTaskList } from "@/components/priority-task-list";

export default function PriorityTasksPage() {
  return (
    <div className="flex flex-col gap-6">
      <header>
        <h1 className="text-2xl font-bold text-title">먼저 할 업무</h1>
        <p className="mt-1 text-sm text-zinc-200">마감이 2일 안으로 다가온 프로젝트의 업무와 긴급 업무예요.</p>
      </header>
      {/* 쿠키(이 기기의 프로필)와 DB는 요청 때 읽으므로 Suspense 안에서 읽는다 (cacheComponents) */}
      <Suspense fallback={<p className="text-sm text-zinc-300">불러오는 중…</p>}>
        <PriorityTasks />
      </Suspense>
    </div>
  );
}

async function PriorityTasks() {
  const current = await getCurrentProfile();
  if (!current) redirect("/");
  const tasks = await (await getStore()).forProfile(current.profile.id).getPriorityTasks();
  return <PriorityTaskList tasks={tasks} />;
}
