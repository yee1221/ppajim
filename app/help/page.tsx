export default function HelpPage() {
  return (
    <article className="mx-auto flex max-w-3xl flex-col gap-6">
      <header>
        <h1 className="text-2xl font-bold text-title">서비스 이용 안내</h1>
        <p className="mt-1 text-sm text-zinc-200">빠짐표로 프로젝트와 업무를 간단히 정리해 보세요.</p>
      </header>

      <section className="rounded-xl border border-zinc-200 bg-white p-5">
        <h2 className="font-semibold text-zinc-900">주요 기능</h2>
        <ul className="mt-3 list-disc space-y-2 pl-5 text-sm leading-6 text-zinc-600">
          <li>프로젝트를 만들고 마감일, 설명, 세부 업무를 함께 관리할 수 있어요.</li>
          <li>업무 상태와 긴급도를 바꾸면 프로젝트 상태와 진행률이 자동으로 계산돼요.</li>
          <li>프로젝트 마감이 2일 안으로 다가오면 D-day가 빨갛게 표시되고, 그 프로젝트의 업무와 긴급 업무가 &ldquo;먼저 할 업무&rdquo;에 모여요.</li>
          <li>대시보드는 마감이 급한 프로젝트부터 보여 줘요. 업무에 적은 마감일은 참고용이에요.</li>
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

      <p className="rounded-xl border border-brand/20 bg-brand-soft p-4 text-sm leading-6 text-brand-ink">
        로그인 대신 <strong>프로필 코드</strong>로 각자의 데이터를 나눠요. 내 프로젝트는 나만 볼 수 있고, 다른 기기에서 같은 코드를 입력하면 같은 데이터를 이어서 쓸 수 있어요.
        코드는 &ldquo;내 프로필&rdquo;에서 확인할 수 있으니 잊어버리지 않게 꼭 따로 적어 두세요.
      </p>
    </article>
  );
}
