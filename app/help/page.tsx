export default function HelpPage() {
  return (
    <article className="mx-auto flex max-w-3xl flex-col gap-6">
      <header>
        <h1 className="text-2xl font-bold text-title">서비스 이용 안내</h1>
        <p className="mt-1 text-sm text-zinc-500">빠짐표로 프로젝트와 업무를 간단히 정리해 보세요.</p>
      </header>

      <section className="rounded-xl border border-zinc-200 bg-white p-5">
        <h2 className="font-semibold text-zinc-900">주요 기능</h2>
        <ul className="mt-3 list-disc space-y-2 pl-5 text-sm leading-6 text-zinc-600">
          <li>프로젝트를 만들고 마감일, 설명, 세부 업무를 함께 관리할 수 있어요.</li>
          <li>업무 상태와 긴급도를 바꾸면 프로젝트 상태와 진행률이 자동으로 계산돼요.</li>
          <li>먼저 할 업무에는 미완료 긴급 업무와 마감일까지 2일 이하인 업무가 모여요.</li>
          <li>완료된 프로젝트도 삭제되지 않고 완료된 프로젝트 목록에서 다시 볼 수 있어요.</li>
        </ul>
      </section>

      <section className="rounded-xl border border-zinc-200 bg-white p-5">
        <h2 className="font-semibold text-zinc-900">사용 방법</h2>
        <ol className="mt-3 list-decimal space-y-2 pl-5 text-sm leading-6 text-zinc-600">
          <li>사이드바의 새 프로젝트 추가 버튼을 눌러 프로젝트를 만들어요.</li>
          <li>프로젝트 안에서 업무를 추가하고 상태, 긴급도, 마감일을 설정해요.</li>
          <li>대시보드와 메뉴별 목록에서 진행 현황과 먼저 처리할 일을 확인해요.</li>
        </ol>
      </section>

      <p className="rounded-xl border border-blue-100 bg-blue-50 p-4 text-sm leading-6 text-title">
        현재는 로그인과 사용자별 데이터 분리가 없습니다. Vercel 앱과 Turso DB를 사용하는 모든 방문자가 같은 프로젝트와 업무를 조회하고 수정할 수 있어요.
        개인 데이터 보호나 사용자 기기 간 개인 동기화가 필요하다면 계정 인증과 데이터 소유권을 별도로 설계해야 합니다.
      </p>
    </article>
  );
}
