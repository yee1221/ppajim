"use server";

import { revalidatePath } from "next/cache";
import { getStore } from "@/lib/db";
import { ValidationError } from "@/lib/store";

/** 모달 폼이 받는 결과. ok가 false면 error를 화면에 보여 준다. */
export type ActionResult = { ok: true } | { ok: false; error: string };

function text(formData: FormData, name: string): string {
  const value = formData.get(name);
  return typeof value === "string" ? value : "";
}

/** 저장 작업을 실행하고, 실패하면 화면에 보여 줄 한국어 메시지로 바꾼다. */
async function run(work: () => Promise<unknown>): Promise<ActionResult> {
  try {
    await work();
  } catch (error) {
    if (error instanceof ValidationError) return { ok: false, error: error.message };
    console.error(error);
    return { ok: false, error: "저장하지 못했어요. 잠시 후 다시 시도해 주세요." };
  }
  // 대시보드와 상세 화면이 모두 최신 데이터를 보여 주도록 전체를 갱신한다.
  revalidatePath("/", "layout");
  return { ok: true };
}

export async function createProjectAction(formData: FormData): Promise<ActionResult> {
  return run(async () => {
    const store = await getStore();
    await store.createProject({
      title: text(formData, "title"),
      description: text(formData, "description"),
    });
  });
}
