import { CopyCodeButton } from "./copy-code-button";

/** 프로필 코드, 복사 버튼, 주의 문구 */
export function ProfileCodeBox({ code }: { code: string }) {
  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center justify-between gap-3 rounded-lg border border-zinc-200 bg-zinc-50 px-4 py-3">
        <code id="profile-code" className="font-mono text-lg font-bold tracking-wider text-zinc-900">
          {code}
        </code>
        <CopyCodeButton code={code} codeElementId="profile-code" />
      </div>
      <p className="text-xs text-zinc-500">
        ⚠️ 이 코드를 아는 사람은 누구나 내 프로필을 보고 고칠 수 있어요. 남에게 알려 주지 마세요. 잃어버리면 되찾을 수 없어요.
      </p>
    </div>
  );
}
