import { Volume2, VolumeX } from 'lucide-react';
import { useSpeechStore } from '@/store/speech.store';
import { languageBcp47 } from '@/lib/languages';
import { cn } from '@/lib/utils';

interface Props {
  speakKey: string;
  text: string;
  languageCode: string;
  className?: string;
}

export function SpeakButton({ speakKey, text, languageCode, className }: Props) {
  const playingKey = useSpeechStore((s) => s.playingKey);
  const speak = useSpeechStore((s) => s.speak);
  const isSupported = useSpeechStore((s) => s.isSupported);

  if (!isSupported) return null;

  const isPlaying = playingKey === speakKey;

  return (
    <button
      type="button"
      onClick={() => speak(speakKey, text, languageBcp47(languageCode))}
      className={cn(
        'inline-flex items-center justify-center rounded-md px-1 py-0.5 transition-colors',
        isPlaying ? 'bg-brand-500/20 text-brand-200' : 'hover:bg-white/10',
        className,
      )}
      title={isPlaying ? 'Stop' : 'Listen'}
      aria-label={isPlaying ? 'Stop speaking' : 'Listen to message'}
    >
      {isPlaying ? <VolumeX className="h-3 w-3" /> : <Volume2 className="h-3 w-3" />}
    </button>
  );
}
