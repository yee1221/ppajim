import Link from "next/link";

export default function ProjectNotFound() {
  return (
    <div className="rounded-xl border border-zinc-200 bg-white p-10 text-center">
      <p className="text-lg font-semibold text-zinc-900">프로젝트를 찾을 수 없어요</p>
      <p className="mt-1 text-sm text-zinc-500">삭제되었거나 주소가 잘못되었을 수 있어요.</p>
      <Link href="/" className="mt-4 inline-block text-sm font-semibold text-brand-ink hover:underline">
        대시보드로 돌아가기
      </Link>
    </div>
  );
}
