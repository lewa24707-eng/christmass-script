import { useState, type FormEvent } from 'react';
import { MessageCircle } from 'lucide-react';
import { sanitizeName } from '../utils/urlParams';

interface QuickNameBarProps {
  onCreateAndShare: (senderName: string) => void;
}

export function QuickNameBar({ onCreateAndShare }: QuickNameBarProps) {
  const [name, setName] = useState('');

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const clean = sanitizeName(name);
    if (!clean) return;
    onCreateAndShare(clean);
    setName('');
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="pointer-events-auto flex w-full max-w-md items-center gap-2 rounded-full border border-[#E8C77B]/35 bg-[#07111D]/88 p-1.5 shadow-2xl"
    >
      <input
        type="text"
        value={name}
        maxLength={40}
        onChange={(e) => setName(e.target.value)}
        placeholder="Enter your name to send..."
        aria-label="Enter your name to create your own Christmas wish link"
        className="min-h-[42px] w-full min-w-0 bg-transparent pl-4 pr-2 text-base text-[#FFF8E9] placeholder-[#FFF8E9]/45 focus:outline-none sm:text-sm"
      />
      <button
        type="submit"
        disabled={!name.trim()}
        className="inline-flex min-h-[42px] shrink-0 items-center justify-center gap-1.5 rounded-full bg-[#102A25] px-5 text-xs font-semibold tracking-[0.12em] text-[#F6E2AE] uppercase transition-all hover:bg-[#194038] disabled:opacity-45 whitespace-nowrap border border-[#E8C77B]/45"
      >
        <MessageCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        <span>Share</span>
      </button>
    </form>
  );
}
