import Link from "next/link";
import { getCurrentProfile } from "@/lib/profile-session";

/** 헤더 오른쪽: 프로필이 열려 있으면 "내 프로필" 링크, 없으면 서비스 문구 */
export async function HeaderProfileLink() {
  const current = await getCurrentProfile();
  if (!current) return <HeaderTagline />;
  const { nickname } = current.profile;

  return (
    <Link
      href="/profile"
      className="flex min-w-0 items-center gap-1 rounded-lg px-2 py-1 text-sm font-medium text-zinc-600 hover:bg-zinc-100 hover:text-brand-ink"
    >
      {nickname && <span className="truncate">{nickname}님 ·</span>}
      <span className="shrink-0">내 프로필</span>
    </Link>
  );
}

export function HeaderTagline() {
  return <span className="text-xs font-medium tracking-wide text-zinc-500">MY PROJECT SPACE</span>;
}
