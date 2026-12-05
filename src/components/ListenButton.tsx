import { Volume2, VolumeX } from 'lucide-react';
import { useState } from 'react';
import { speakText, stopSpeaking } from '../utils/speech';

interface ListenButtonProps {
  textToRead: string;
  speechLang: string;
  listenLabel: string;
  stopLabel: string;
  variant?: 'secondary' | 'urgent';
  className?: string;
}

/**
 * Simple audio playback button so low-literacy users can hear any screen or answer.
 */
export function ListenButton({
  textToRead,
  speechLang,
  listenLabel,
  stopLabel,
  variant = 'secondary',
  className = '',
}: ListenButtonProps) {
  const [speaking, setSpeaking] = useState(false);

  const handleToggle = () => {
    if (speaking) {
      stopSpeaking();
      setSpeaking(false);
      return;
    }
    setSpeaking(true);
    speakText(textToRead, speechLang, () => {
      setSpeaking(false);
    });
  };

  const baseStyles =
    variant === 'urgent'
      ? 'bg-red-700 text-white hover:bg-red-800 border-red-800'
      : speaking
        ? 'bg-blue-700 text-white border-blue-700'
        : 'bg-white text-slate-900 border-slate-300 hover:bg-slate-100';

  return (
    <button
      type="button"
      onClick={handleToggle}
      className={`inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2 rounded-xl border text-sm font-semibold whitespace-nowrap shrink-0 transition-colors active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 ${baseStyles} ${className}`}
      aria-pressed={speaking}
    >
      {speaking ? <VolumeX className="w-5 h-5 shrink-0" /> : <Volume2 className="w-5 h-5 shrink-0" />}
      <span>{speaking ? stopLabel : listenLabel}</span>
    </button>
  );
}
