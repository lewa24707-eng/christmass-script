import { Volume2, VolumeX } from 'lucide-react';
import type { AudioState } from '../types';

interface MusicControllerProps {
  audio: AudioState;
  onToggleMusic: () => void;
  onToggleSfx: () => void;
}

/**
 * Single discreet icon toggle — keeps the 3D scene completely calm and film-like.
 * Toggling sound smoothly mutes/unmutes both music and effects together.
 */
export function MusicController({
  audio,
  onToggleMusic,
}: MusicControllerProps) {
  if (!audio.isSupported) return null;

  return (
    <button
      type="button"
      onClick={onToggleMusic}
      aria-pressed={audio.musicEnabled}
      aria-label={audio.musicEnabled ? 'Mute sound' : 'Unmute sound'}
      title={audio.musicEnabled ? 'Mute sound' : 'Play sound'}
      className={`inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#E8C77B] ${
        audio.musicEnabled
          ? 'border-[#E8C77B]/45 bg-[#07111D]/40 text-[#F6E2AE] hover:border-[#E8C77B]/75'
          : 'border-[#FFF8E9]/18 bg-[#07111D]/35 text-[#FFF8E9]/55 hover:border-[#E8C77B]/45 hover:text-[#FFF8E9]'
      }`}
    >
      {audio.musicEnabled ? (
        <Volume2 className="h-4 w-4 shrink-0" aria-hidden="true" />
      ) : (
        <VolumeX className="h-4 w-4 shrink-0" aria-hidden="true" />
      )}
    </button>
  );
}
