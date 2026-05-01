import { Languages } from 'lucide-react';
import { useTranslate } from '@/hooks/useTranslate';
import { cn } from '@/lib/utils';

interface Props {
  messageId: string;
  chatId: string;
  targetLanguage: string;
  hasTranslation: boolean;
  showing: boolean;
  onToggle: () => void;
}

export function TranslateButton({
  messageId,
  chatId,
  targetLanguage,
  hasTranslation,
  showing,
  onToggle,
}: Props) {
  const translate = useTranslate(chatId);

  const onClick = async () => {
    if (hasTranslation) {
      onToggle();
      return;
    }
    await translate.mutateAsync({ messageId, target: targetLanguage });
    if (!showing) onToggle();
  };

  return (
    <button
      onClick={onClick}
      disabled={translate.isPending}
      className={cn(
        'inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 transition-colors',
        'hover:bg-white/10 disabled:opacity-60',
      )}
      title="Translate to your language"
    >
      <Languages className="h-3 w-3" />
      <span>
        {translate.isPending
          ? 'Translating…'
          : showing && hasTranslation
            ? 'Hide'
            : 'Translate'}
      </span>
    </button>
  );
}
