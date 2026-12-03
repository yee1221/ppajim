import type { TaskStatus, Urgency } from "./store";

type DemoTask = {
  title: string;
  description: string;
  status: TaskStatus;
  urgency: Urgency;
};

type DemoProject = {
  title: string;
  description: string;
  /** 마감일: 불러온 날(한국 날짜)로부터 며칠 뒤. 없으면 마감일 없음 */
  dueInDays?: number;
  tasks: DemoTask[];
};

/** 발표·시연용 데모 데이터. 진행 상태와 긴급도를 고루 섞었다. */
export const DEMO_PROJECTS: DemoProject[] = [
  {
    title: "웹앱 기획서비스",
    description: "바이브코딩 팀 프로젝트 · 12/9 발표",
    dueInDays: 1,
    tasks: [
      { title: "기획서 작성", description: "서비스 소개, 핵심 기능, 화면 구성 정리", status: "done", urgency: "important" },
      { title: "화면 스케치", description: "대시보드와 프로젝트 상세 화면", status: "done", urgency: "normal" },
      { title: "Turso DB 연결", description: "환경변수로 접속 정보 관리", status: "in_progress", urgency: "urgent" },
      { title: "Vercel 배포", description: "", status: "todo", urgency: "urgent" },
      { title: "발표 자료 준비", description: "시연 순서와 역할 정하기", status: "todo", urgency: "important" },
    ],
  },
  {
    title: "타이포그래피 포스터",
    description: "전공 과제 · A2 포스터 1장 제출",
    dueInDays: 5,
    tasks: [
      { title: "레퍼런스 수집", description: "", status: "done", urgency: "normal" },
      { title: "서체 조합 시안 3개", description: "", status: "in_progress", urgency: "important" },
      { title: "최종 출력", description: "학교 출력실 예약 필요", status: "todo", urgency: "urgent" },
    ],
  },
  {
    title: "공모전 브랜딩",
    description: "교내 디자인 공모전 출품",
    dueInDays: 14,
    tasks: [
      { title: "공모 요강 확인", description: "", status: "todo", urgency: "normal" },
      { title: "로고 아이디어 스케치", description: "", status: "todo", urgency: "normal" },
      { title: "팀원 일정 조율", description: "", status: "todo", urgency: "important" },
    ],
  },
];
