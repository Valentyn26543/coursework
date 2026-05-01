import { Check, CheckCheck, Clock } from 'lucide-react';
import { cn } from '@/lib/utils';

interface Props {
  status: 'sent' | 'delivered' | 'read';
  groupSummary?: { delivered: number; read: number; others: number };
}

export function ReadReceipt({ status, groupSummary }: Props) {
  const title = groupSummary
    ? `${groupSummary.read}/${groupSummary.others} read · ${groupSummary.delivered}/${groupSummary.others} delivered`
    : status;

  if (status === 'read') {
    return (
      <span title={title} className="inline-flex items-center">
        <CheckCheck className="h-3 w-3 text-sky-400" />
      </span>
    );
  }
  if (status === 'delivered') {
    return (
      <span title={title} className="inline-flex items-center">
        <CheckCheck className={cn('h-3 w-3 text-neutral-50/70')} />
      </span>
    );
  }
  if (status === 'sent') {
    return (
      <span title={title} className="inline-flex items-center">
        <Check className="h-3 w-3 text-neutral-50/70" />
      </span>
    );
  }
  return (
    <span title="sending" className="inline-flex items-center">
      <Clock className="h-3 w-3 text-neutral-50/50" />
    </span>
  );
}
