import { useEffect, useState } from 'react';

interface TimeLeft {
  isNewYearArrived: boolean;
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
}

function computeNewYearCountdown(): TimeLeft {
  const now = new Date();
  const target = new Date(2027, 0, 1, 0, 0, 0);

  if (now.getTime() >= target.getTime()) {
    return { isNewYearArrived: true, days: 0, hours: 0, minutes: 0, seconds: 0 };
  }

  const diff = Math.max(0, target.getTime() - now.getTime());
  const days = Math.floor(diff / (1000 * 60 * 60 * 24));
  const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
  const minutes = Math.floor((diff / (1000 * 60)) % 60);
  const seconds = Math.floor((diff / 1000) % 60);

  return { isNewYearArrived: false, days, hours, minutes, seconds };
}

export function ChristmasCountdown() {
  const [left, setLeft] = useState<TimeLeft>(() => computeNewYearCountdown());

  useEffect(() => {
    const id = window.setInterval(() => {
      setLeft(computeNewYearCountdown());
    }, 1000);
    return () => window.clearInterval(id);
  }, []);

  if (left.isNewYearArrived) {
    return (
      <p
        className="mt-2.5 text-xs font-semibold tracking-[0.24em] text-[#F5D37A] uppercase"
        style={{ textShadow: '0 2px 14px rgba(0,0,0,0.85)' }}
      >
        Welcome to 2027!
      </p>
    );
  }

  const pad = (n: number) => String(n).padStart(2, '0');

  return (
    <div
      className="mt-2.5 flex items-center justify-center gap-3.5 text-[#E8EEF7]/90 tabular-nums"
      style={{ textShadow: '0 2px 14px rgba(0,0,0,0.85)' }}
      aria-label={`${left.days} days, ${left.hours} hours, ${left.minutes} minutes, ${left.seconds} seconds until 2027`}
    >
      <div className="flex items-baseline gap-1">
        <span className="font-display text-xl font-semibold text-[#F5D37A] sm:text-2xl">
          {left.days}
        </span>
        <span className="text-[10px] tracking-[0.14em] uppercase opacity-75">d</span>
      </div>
      <span className="opacity-35">·</span>
      <div className="flex items-baseline gap-1">
        <span className="font-display text-xl font-semibold text-[#F5D37A] sm:text-2xl">
          {pad(left.hours)}
        </span>
        <span className="text-[10px] tracking-[0.14em] uppercase opacity-75">h</span>
      </div>
      <span className="opacity-35">·</span>
      <div className="flex items-baseline gap-1">
        <span className="font-display text-xl font-semibold text-[#F5D37A] sm:text-2xl">
          {pad(left.minutes)}
        </span>
        <span className="text-[10px] tracking-[0.14em] uppercase opacity-75">m</span>
      </div>
      <span className="opacity-35">·</span>
      <div className="flex items-baseline gap-1">
        <span className="font-display text-xl font-semibold text-[#F5D37A] sm:text-2xl">
          {pad(left.seconds)}
        </span>
        <span className="text-[10px] tracking-[0.14em] uppercase opacity-75">s</span>
      </div>
    </div>
  );
}
