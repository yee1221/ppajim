import { cache } from "react";
import { cookies } from "next/headers";
import { getStore } from "./db";
import { formatProfileCode, normalizeProfileCode } from "./profile-code";
import type { Profile } from "./store";

// 서버에서만 사용한다. 이 기기에서 열린 프로필을 쿠키로 기억한다 (ADR-0002).
// 쿠키 값은 프로필 코드 자체라서 비밀번호처럼 다룬다: 로그나 오류 메시지에 출력하지 않는다.
const PROFILE_COOKIE = "ppajim_profile";
const MAX_AGE_SECONDS = 400 * 24 * 60 * 60; // 브라우저가 허용하는 최대 기간

export type CurrentProfile = { profile: Profile; code: string };

/**
 * 이 기기에서 열린 프로필. 쿠키가 없거나, 코드가 틀렸거나, 프로필이 DB에 없으면 null.
 * 한 요청 안에서는 한 번만 DB를 읽는다(헤더와 본문이 함께 불러도 됨).
 */
export const getCurrentProfile = cache(async (): Promise<CurrentProfile | null> => {
  const value = (await cookies()).get(PROFILE_COOKIE)?.value;
  const normalized = value ? normalizeProfileCode(value) : null;
  if (!normalized) return null;
  const store = await getStore();
  const profile = await store.findProfileByCode(normalized);
  return profile ? { profile, code: formatProfileCode(normalized) } : null;
});

/** 이 기기에서 프로필을 연다. Server Action에서만 부를 수 있다. */
export async function rememberProfile(code: string): Promise<void> {
  (await cookies()).set(PROFILE_COOKIE, code, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: MAX_AGE_SECONDS,
  });
}

/** 이 기기와 프로필의 연결만 끊는다. 프로필과 데이터는 그대로다. Server Action에서만 부를 수 있다. */
export async function forgetProfile(): Promise<void> {
  (await cookies()).delete(PROFILE_COOKIE);
}
