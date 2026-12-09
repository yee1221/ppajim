"use client";

import { Fragment, useState, type CSSProperties } from "react";

const CONFETTI = Array.from({ length: 24 }, (_, index) => {
  const angle = (index / 24) * Math.PI * 2;
  const distance = 55 + (index % 3) * 20;
  const colors = ["#e0401c", "#f4b400", "#39a96b", "#5b8def", "#d45caa"];

  return {
    x: `${Math.cos(angle) * distance}px`,
    y: `${Math.sin(angle) * distance}px`,
    rotation: `${index * 113}deg`,
    delay: `${(index % 6) * 25}ms`,
    color: colors[index % colors.length],
  };
});

type ConfettiStyle = CSSProperties & {
  "--confetti-x": string;
  "--confetti-y": string;
  "--confetti-rotation": string;
  "--confetti-delay": string;
};

/**
 * 이 화면에서 업무가 "미완료 → 모두 완료"로 바뀌는 순간에만 폭죽을 터뜨린다.
 * 이미 완료된 프로젝트에 들어올 때는 터지지 않는다.
 * 체크를 풀었다 다시 하거나, 새 업무를 추가한 뒤 그것까지 완료하면 다시 터진다.
 */
export function ProjectCompletionCelebration({
  doneCount,
  taskCount,
}: {
  doneCount: number;
  taskCount: number;
}) {
  const isComplete = taskCount > 0 && doneCount === taskCount;
  // 처음 화면을 열 때의 완료 상태를 기억해 두고, 바뀔 때만 반응한다
  const [wasComplete, setWasComplete] = useState(isComplete);
  // 폭죽을 터뜨린 횟수. key로 써서 다시 완료할 때마다 애니메이션을 처음부터 재생한다
  const [burst, setBurst] = useState(0);
  const [showing, setShowing] = useState(false);

  if (isComplete !== wasComplete) {
    setWasComplete(isComplete);
    if (isComplete) {
      setBurst(burst + 1);
      setShowing(true);
    } else {
      setShowing(false);
    }
  }

  if (!showing) return null;

  return (
    <Fragment key={burst}>
      <span
        role="status"
        aria-live="polite"
        className="project-celebration-message"
        // 문구 애니메이션이 끝나면 폭죽도 함께 치운다
        onAnimationEnd={() => setShowing(false)}
      >
        모든 업무 완료!
      </span>
      {/* 폭죽은 가장 가까운 relative 부모(진행률 카드) 전체를 덮고 터진다 */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-10 overflow-hidden rounded-xl"
      >
        {CONFETTI.map((particle, index) => (
          <span
            key={index}
            className="project-confetti"
            style={
              {
                "--confetti-x": particle.x,
                "--confetti-y": particle.y,
                "--confetti-rotation": particle.rotation,
                "--confetti-delay": particle.delay,
                backgroundColor: particle.color,
              } as ConfettiStyle
            }
          />
        ))}
      </span>
    </Fragment>
  );
}
