"use client";

import { Fragment, useState, type CSSProperties } from "react";

// 밝고 산뜻한 색: 브랜드 주황에 가까운 산호빨강을 중심으로 노랑, 파랑, 민트, 라벤더, 핑크
const COLORS = ["#ff5a36", "#ffc02e", "#4a8cff", "#2fd18a", "#a98bff", "#ff86b0"];
const PIECE_COUNT = 44;
// 모든 조각이 이 시간(ms) 안에 사라진다
const LAST_MS = 2950;

// 매번 같은 모양이 나오도록 Math.random 대신 정해진 규칙으로 흩뿌린다
const spread = (index: number, salt: number) => {
  const value = Math.sin(index * 12.9898 + salt * 78.233) * 43758.5453;
  return value - Math.floor(value);
};

const CONFETTI = Array.from({ length: PIECE_COUNT }, (_, index) => {
  const drift = (spread(index, 2) - 0.5) * 160;
  const swayDirection = index % 2 === 0 ? 1 : -1;
  // 각진 네모 색종이: 정사각형과 직사각형을 섞고, 크기도 조금씩 다르게 한다
  const square = index % 3 === 0;
  const size = 7 + spread(index, 8) * 3;
  const duration = 1400 + spread(index, 4) * 1400;
  const swayDuration = 800 + spread(index, 14) * 700;
  return {
    left: `${(index / PIECE_COUNT) * 100 + spread(index, 1) * (100 / PIECE_COUNT)}%`,
    width: `${size}px`,
    height: `${square ? size : size * (1.4 + spread(index, 13) * 0.4)}px`,
    // 떨어지면서 옆으로 조금씩 흘러가는 거리
    drift: `${drift}px`,
    // 좌우로 살랑살랑 흔들리는 폭과, 그때 진자처럼 기울어지는 각도
    sway: `${(14 + spread(index, 6) * 16) * swayDirection}px`,
    tilt: `${(18 + spread(index, 9) * 22) * swayDirection}deg`,
    // 사라질 때 흘러가던 쪽으로 휙 날아가는 거리
    fly: `${(60 + spread(index, 7) * 70) * (drift >= 0 ? 1 : -1)}px`,
    // 조각마다 다른 축으로, 다른 빠르기로 뒤집힌다
    flipX: (spread(index, 10) * 2 - 1).toFixed(2),
    flipY: (spread(index, 11) * 2 - 1).toFixed(2),
    flipDuration: `${500 + spread(index, 12) * 700}ms`,
    // 조각마다 떨어지는 빠르기를 크게 다르게 한다 (75vh까지 1.4~2.8초)
    // → 빠른 조각이 느린 조각을 앞질러서, 한 장의 판처럼 같이 내려오지 않는다
    duration: `${duration}ms`,
    // 출발 시점은 -0.7초부터, 3초 안에 사라질 수 있는 가장 늦은 시점 사이에서 고른다
    // 음수면 이미 떨어지던 중인 높이에서 나타나서 시작하자마자 위아래로 퍼진다
    // 바로 옆 조각끼리는 출발 시점이 크게 다르게 섞는다 (17과 44는 서로소라서 고르게 섞인다)
    delay: `${-700 + (((index * 17) % PIECE_COUNT) / PIECE_COUNT) * (LAST_MS - duration + 700)}ms`,
    // 흔들리는 박자(0.8~1.5초)와 시작 위치도 조각마다 다르게 한다
    swayDuration: `${swayDuration}ms`,
    swayDelay: `${-spread(index, 15) * swayDuration * 2}ms`,
    color: COLORS[index % COLORS.length],
  };
});

type ConfettiStyle = CSSProperties & {
  "--confetti-w": string;
  "--confetti-h": string;
  "--confetti-drift": string;
  "--confetti-sway": string;
  "--confetti-tilt": string;
  "--confetti-fly": string;
  "--confetti-duration": string;
  "--confetti-delay": string;
  "--sway-duration": string;
  "--sway-delay": string;
};

type PaperStyle = CSSProperties & {
  "--flip-x": string;
  "--flip-y": string;
  "--flip-duration": string;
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
      <span aria-hidden="true" className="pointer-events-none fixed inset-0 z-50 overflow-hidden">
        {CONFETTI.map((piece, index) => (
          <span
            key={index}
            className="project-confetti"
            style={
              {
                left: piece.left,
                "--confetti-w": piece.width,
                "--confetti-h": piece.height,
                "--confetti-drift": piece.drift,
                "--confetti-sway": piece.sway,
                "--confetti-tilt": piece.tilt,
                "--confetti-fly": piece.fly,
                "--confetti-duration": piece.duration,
                "--confetti-delay": piece.delay,
                "--sway-duration": piece.swayDuration,
                "--sway-delay": piece.swayDelay,
              } as ConfettiStyle
            }
          >
            <span className="project-confetti-sway">
              <span
                className="project-confetti-paper"
                style={
                  {
                    backgroundColor: piece.color,
                    "--flip-x": piece.flipX,
                    "--flip-y": piece.flipY,
                    "--flip-duration": piece.flipDuration,
                  } as PaperStyle
                }
              />
            </span>
          </span>
        ))}
      </span>
    </Fragment>
  );
}
