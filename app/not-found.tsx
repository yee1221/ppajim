import Link from "next/link";

export default function NotFound() {
  return (
    <div className="rounded-xl border border-zinc-200 bg-white p-10 text-center">
      <p className="text-lg font-semibold text-zinc-900">페이지를 찾을 수 없어요</p>
      <p className="mt-1 text-sm text-zinc-500">주소가 올바른지 확인해 주세요.</p>
      <Link href="/" className="mt-4 inline-block text-sm font-semibold text-brand-ink hover:underline">
        대시보드로 돌아가기
      </Link>
    </div>
  );
}
