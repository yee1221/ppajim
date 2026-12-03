// 프로필 코드: 프로필을 여는 무작위 코드 (GLOSSARY.md, ADR-0002)
// 헷갈리는 0, O, 1, I, L을 뺀 31글자 × 12자리 → 약 7.8×10^17가지

const ALPHABET = "23456789ABCDEFGHJKMNPQRSTUVWXYZ";
const LENGTH = 12;
// 256을 31로 나눈 나머지만큼 버려야 글자가 고르게 뽑힌다 (거부 샘플링)
const UNBIASED_LIMIT = 256 - (256 % ALPHABET.length);

/** 정규화된 12글자 코드를 XXXX-XXXX-XXXX 모양으로 보여 준다. */
export function formatProfileCode(normalized: string): string {
  return `${normalized.slice(0, 4)}-${normalized.slice(4, 8)}-${normalized.slice(8, 12)}`;
}

/** 새 프로필 코드를 만든다 (XXXX-XXXX-XXXX). */
export function generateProfileCode(): string {
  let code = "";
  while (code.length < LENGTH) {
    for (const byte of crypto.getRandomValues(new Uint8Array(LENGTH * 2))) {
      if (byte < UNBIASED_LIMIT && code.length < LENGTH) code += ALPHABET[byte % ALPHABET.length];
    }
  }
  return formatProfileCode(code);
}

/**
 * 사용자가 입력한 코드를 비교할 수 있는 모양(대문자 12글자)으로 바꾼다.
 * 앞뒤 공백, 소문자, `-`와 공백은 받아들인다. 형식이 틀리면 null.
 */
export function normalizeProfileCode(input: string): string | null {
  const code = input.trim().toUpperCase().replace(/[-\s]/g, "");
  if (code.length !== LENGTH) return null;
  for (const char of code) {
    if (!ALPHABET.includes(char)) return null;
  }
  return code;
}

/** DB에는 코드 원문 대신 이 값(정규화한 코드의 SHA-256)을 저장한다. */
export async function hashProfileCode(normalized: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(normalized));
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, "0")).join("");
}
