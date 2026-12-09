import type { CSSProperties } from "react";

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

export function ProjectCompletionCelebration({
  doneCount,
  taskCount,
}: {
  doneCount: number;
  taskCount: number;
}) {
  const isComplete = taskCount > 0 && doneCount === taskCount;
  if (!isComplete) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="pointer-events-none absolute inset-0 z-10 overflow-hidden rounded-xl"
    >
      <span className="project-celebration-message">모든 업무 완료!</span>
      <span aria-hidden="true">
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
    </div>
  );
}
