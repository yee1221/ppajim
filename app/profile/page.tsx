import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentProfile } from "@/lib/profile-session";
import { LeaveDeviceButton } from "@/components/leave-device-button";
import { NicknameForm } from "@/components/nickname-form";
import { OpenProfileForm } from "@/components/open-profile-form";
import { ProfileCodeBox } from "@/components/profile-code-box";

export default function ProfilePage() {
  return (
    <div className="flex flex-col gap-6">
      <Link href="/" className="text-sm text-zinc-200 hover:text-brand">
        ← 프로젝트 목록
      </Link>
      <div>
        <p className="text-xs font-semibold tracking-wider text-zinc-300">MY PROFILE</p>
        <h1 className="mt-1 text-2xl font-bold text-title">내 프로필</h1>
      </div>
      {/* 쿠키(이 기기의 프로필)는 요청 때 읽으므로 Suspense 안에서 읽는다 (cacheComponents) */}
      <Suspense fallback={<p className="text-sm text-zinc-300">불러오는 중…</p>}>
        <ProfileContent />
      </Suspense>
    </div>
  );
}

async function ProfileContent() {
  const current = await getCurrentProfile();
  if (!current) redirect("/");

  return (
    <div className="flex flex-col gap-4">
      <Section title="닉네임">
        <NicknameForm nickname={current.profile.nickname} />
      </Section>
      <Section title="내 프로필 코드">
        <p className="text-sm text-zinc-500">다른 기기에서 이 코드를 입력하면 같은 프로젝트를 볼 수 있어요.</p>
        <ProfileCodeBox code={current.code} />
      </Section>
      <Section title="다른 프로필 열기">
        <p className="text-sm text-zinc-500">
          다른 기기에서 만든 프로필의 코드를 입력하면 이 기기에서 그 프로필이 열려요.
        </p>
        <OpenProfileForm confirmSwitch />
      </Section>
      <Section title="이 기기에서 나가기">
        <p className="text-sm text-zinc-500">
          발표용 노트북이나 학교 PC처럼 다른 사람도 쓰는 기기라면 다 쓴 뒤 나가 주세요. 프로필과 데이터는 지워지지 않아요.
        </p>
        <LeaveDeviceButton />
      </Section>
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-3 rounded-xl border border-zinc-200 bg-white p-5">
      <h2 className="font-semibold text-zinc-900">{title}</h2>
      {children}
    </section>
  );
}
