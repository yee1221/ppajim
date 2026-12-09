"use client";

import { Fragment, useState, type CSSProperties } from "react";

// 앱 색깔만 쓴다: 브랜드 주황빨강, 연한 주황, 제목 회청색, 연한 회청색
const COLORS = ["#e0401c", "#f39a7c", "#4b6685", "#a9bbd0"];
const PIECE_COUNT = 44;

// 매번 같은 모양이 나오도록 Math.random 대신 정해진 규칙으로 흩뿌린다
const spread = (index: number, salt: number) => {
  const value = Math.sin(index * 12.9898 + salt * 78.233) * 43758.5453;
  return value - Math.floor(value);
};

const CONFETTI = Array.from({ length: PIECE_COUNT }, (_, index) => ({
  left: `${(index / PIECE_COUNT) * 100 + spread(index, 1) * (100 / PIECE_COUNT)}%`,
  drift: `${(spread(index, 2) - 0.5) * 160}px`,
  spin: `${360 + spread(index, 3) * 540}deg`,
  duration: `${2200 + spread(index, 4) * 1000}ms`,
  delay: `${spread(index, 5) * 700}ms`,
  // 길쭉한 종이 조각과 작은 동그라미를 섞는다
  round: index % 4 === 0,
  color: COLORS[index % COLORS.length],
}));

type ConfettiStyle = CSSProperties & {
  "--confetti-drift": string;
  "--confetti-spin": string;
  "--confetti-duration": string;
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
        // 문구 애니메이션(조각이 다 떨어진 뒤 끝남)이 끝나면 폭죽도 함께 치운다
        onAnimationEnd={() => setShowing(false)}
      >
        모든 업무 완료!
      </span>
      {/* 종이 조각은 화면 맨 위에서 살랑살랑 떨어진다 */}
      <span aria-hidden="true" className="project-confetti-layer pointer-events-none fixed inset-0 z-50 overflow-hidden">
        {CONFETTI.map((piece, index) => (
          <span
            key={index}
            className={`project-confetti ${piece.round ? "project-confetti-round" : ""}`}
            style={
              {
                left: piece.left,
                backgroundColor: piece.color,
                "--confetti-drift": piece.drift,
                "--confetti-spin": piece.spin,
                "--confetti-duration": piece.duration,
                "--confetti-delay": piece.delay,
              } as ConfettiStyle
            }
          />
        ))}
      </span>
    </Fragment>
  );
}
