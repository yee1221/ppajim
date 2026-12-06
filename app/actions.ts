"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getStore } from "@/lib/db";
import { formatProfileCode, normalizeProfileCode } from "@/lib/profile-code";
import { forgetProfile, getCurrentProfile, rememberProfile } from "@/lib/profile-session";
import { ValidationError, type ProfileStore, type TaskInput, type TaskStatus, type Urgency } from "@/lib/store";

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

/** 이 기기에서 열린 프로필의 저장소. 프로필이 없으면 화면에 보여 줄 오류를 던진다. */
async function profileStore(): Promise<ProfileStore> {
  const current = await getCurrentProfile();
  if (!current) throw new ValidationError("프로필이 열려 있지 않아요. 처음 화면에서 다시 시작해 주세요.");
  return (await getStore()).forProfile(current.profile.id);
}

/** 입력한 코드로 열 수 있는 프로필을 찾는다. 빈 칸, 없는 코드, 이미 열린 프로필이면 화면에 보여 줄 오류를 던진다. */
async function findProfileToOpen(formData: FormData) {
  const typed = text(formData, "code");
  if (!typed.trim()) throw new ValidationError("코드를 입력해 주세요.");
  const profile = await (await getStore()).findProfileByCode(typed);
  if (!profile) throw new ValidationError("없는 코드예요. 다시 확인해 주세요.");
  const current = await getCurrentProfile();
  if (current?.profile.id === profile.id) throw new ValidationError("이미 열려 있는 프로필이에요.");
  return formatProfileCode(normalizeProfileCode(typed)!);
}

/** 새 프로필을 만들어 이 기기에서 열고 대시보드로 이동한다. */
export async function startNewProfileAction(): Promise<ActionResult> {
  const result = await run(async () => {
    const store = await getStore();
    const { code } = await store.createProfile();
    await rememberProfile(code);
  });
  // ?new=1: 대시보드에서 프로필 코드 안내를 한 번 보여 준다
  if (result.ok) redirect("/?new=1");
  return result;
}

/**
 * 프로필 열기: 입력한 프로필 코드의 프로필을 이 기기에서 연다.
 * 지금 열린 프로필의 데이터는 합치지 않고 그대로 둔다. 없는 코드면 아무것도 바꾸지 않는다.
 */
export async function openProfileAction(formData: FormData): Promise<ActionResult> {
  const result = await run(async () => {
    await rememberProfile(await findProfileToOpen(formData));
  });
  if (result.ok) redirect("/");
  return result;
}

/** 프로필 열기 전 확인: 아무것도 바꾸지 않고, 그 코드로 열 수 있는지만 알려 준다. */
export async function checkProfileCodeAction(formData: FormData): Promise<ActionResult> {
  try {
    await findProfileToOpen(formData);
    return { ok: true };
  } catch (error) {
    if (error instanceof ValidationError) return { ok: false, error: error.message };
    console.error(error);
    return { ok: false, error: "확인하지 못했어요. 잠시 후 다시 시도해 주세요." };
  }
}

export async function createProjectAction(formData: FormData): Promise<ActionResult> {
  return run(async () => {
    const store = await profileStore();
    await store.createProject({
      title: text(formData, "title"),
      description: text(formData, "description"),
<<<<<<< HEAD
      dueDate: text(formData, "dueDate") || null,
=======
      dueDate: text(formData, "dueDate"),
>>>>>>> main
    });
  });
}

export async function updateProjectAction(id: number, formData: FormData): Promise<ActionResult> {
  return run(async () => {
    const store = await profileStore();
    await store.updateProject(id, {
      title: text(formData, "title"),
      description: text(formData, "description"),
<<<<<<< HEAD
      dueDate: text(formData, "dueDate") || null,
=======
      dueDate: text(formData, "dueDate"),
>>>>>>> main
    });
  });
}

/** 프로젝트와 그 업무를 지우고 대시보드로 이동한다. */
export async function deleteProjectAction(id: number): Promise<ActionResult> {
  const result = await run(async () => {
    const store = await profileStore();
    await store.deleteProject(id);
  });
  // redirect는 내부적으로 예외를 던지므로 run의 try 밖에서 부른다
  if (result.ok) redirect("/");
  return result;
}

function taskInput(formData: FormData): TaskInput {
  // 진행 상태·긴급도 값은 store에서 검증한다
  return {
    title: text(formData, "title"),
    description: text(formData, "description"),
    status: text(formData, "status") as TaskInput["status"],
    urgency: text(formData, "urgency") as TaskInput["urgency"],
    dueDate: text(formData, "dueDate") || null,
  };
}

export async function createTaskAction(projectId: number, formData: FormData): Promise<ActionResult> {
  return run(async () => {
    const store = await profileStore();
    await store.createTask(projectId, taskInput(formData));
  });
}

export async function updateTaskAction(taskId: number, formData: FormData): Promise<ActionResult> {
  return run(async () => {
    const store = await profileStore();
    await store.updateTask(taskId, taskInput(formData));
  });
}

export async function deleteTaskAction(taskId: number): Promise<ActionResult> {
  return run(async () => {
    const store = await profileStore();
    await store.deleteTask(taskId);
  });
}

export async function setTaskStatusAction(taskId: number, status: TaskStatus): Promise<ActionResult> {
  return run(async () => {
    const store = await profileStore();
    await store.setTaskStatus(taskId, status);
  });
}

export async function setTaskUrgencyAction(taskId: number, urgency: Urgency): Promise<ActionResult> {
  return run(async () => {
    const store = await profileStore();
    await store.setTaskUrgency(taskId, urgency);
  });
}

/** 예시 프로젝트 불러오기: 프로젝트가 없는 프로필에만 데모 데이터를 넣는다. */
export async function loadDemoAction(): Promise<ActionResult> {
  return run(async () => {
    const store = await profileStore();
    await store.loadDemo();
  });
}

/** 내 프로필의 닉네임을 바꾼다. 비우면 닉네임이 없어진다. */
export async function setNicknameAction(formData: FormData): Promise<ActionResult> {
  return run(async () => {
    const store = await profileStore();
    await store.setNickname(text(formData, "nickname"));
  });
}

/** 이 기기에서 나가기: 이 기기와 프로필의 연결만 끊는다. 프로필과 데이터는 그대로다. */
export async function leaveDeviceAction(): Promise<ActionResult> {
  const result = await run(async () => {
    await forgetProfile();
  });
  if (result.ok) redirect("/");
  return result;
}
