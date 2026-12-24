import { useEffect, useState } from 'react';

interface TimeLeft {
  isChristmasDay: boolean;
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
}

function computeChristmasCountdown(): TimeLeft {
  const now = new Date();
  const year = now.getFullYear();

  if (now.getMonth() === 11 && now.getDate() === 25) {
    return { isChristmasDay: true, days: 0, hours: 0, minutes: 0, seconds: 0 };
  }

  let target = new Date(year, 11, 25, 0, 0, 0);
  if (now.getTime() > target.getTime()) {
    target = new Date(year + 1, 11, 25, 0, 0, 0);
  }

  const diff = Math.max(0, target.getTime() - now.getTime());
  const days = Math.floor(diff / (1000 * 60 * 60 * 24));
  const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
  const minutes = Math.floor((diff / (1000 * 60)) % 60);
  const seconds = Math.floor((diff / 1000) % 60);

  return { isChristmasDay: false, days, hours, minutes, seconds };
}

export function ChristmasCountdown() {
  const [left, setLeft] = useState<TimeLeft>(() => computeChristmasCountdown());

  useEffect(() => {
    const id = window.setInterval(() => {
      setLeft(computeChristmasCountdown());
    }, 1000);
    return () => window.clearInterval(id);
  }, []);

  if (left.isChristmasDay) {
    return (
      <p
        className="mt-3 text-xs font-semibold tracking-[0.22em] text-[#E8C77B] uppercase"
        style={{ textShadow: '0 2px 14px rgba(0,0,0,0.85)' }}
      >
        Today is Christmas Day
      </p>
    );
  }

  const pad = (n: number) => String(n).padStart(2, '0');

  return (
    <div
      className="mt-3 flex items-center justify-center gap-4 text-[#FFF8E9]/90 tabular-nums"
      style={{ textShadow: '0 2px 14px rgba(0,0,0,0.85)' }}
      aria-label={`${left.days} days, ${left.hours} hours, ${left.minutes} minutes, ${left.seconds} seconds until Christmas`}
    >
      <div className="flex items-baseline gap-1">
        <span className="font-display text-xl font-semibold text-[#E8C77B] sm:text-2xl">
          {left.days}
        </span>
        <span className="text-[10px] tracking-[0.14em] uppercase opacity-75">d</span>
      </div>
      <span className="opacity-35">·</span>
      <div className="flex items-baseline gap-1">
        <span className="font-display text-xl font-semibold text-[#E8C77B] sm:text-2xl">
          {pad(left.hours)}
        </span>
        <span className="text-[10px] tracking-[0.14em] uppercase opacity-75">h</span>
      </div>
      <span className="opacity-35">·</span>
      <div className="flex items-baseline gap-1">
        <span className="font-display text-xl font-semibold text-[#E8C77B] sm:text-2xl">
          {pad(left.minutes)}
        </span>
        <span className="text-[10px] tracking-[0.14em] uppercase opacity-75">m</span>
      </div>
      <span className="opacity-35">·</span>
      <div className="flex items-baseline gap-1">
        <span className="font-display text-xl font-semibold text-[#E8C77B] sm:text-2xl">
          {pad(left.seconds)}
        </span>
        <span className="text-[10px] tracking-[0.14em] uppercase opacity-75">s</span>
      </div>
    </div>
  );
}
