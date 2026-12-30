import { leadPassed } from '@/domain/schedule';
import { useNow } from '@/hooks/useLive';
import type { DateStr, Recurrence, TimeStr } from '@/types/models';
import { isValidTime } from '@/utils/dates';
import { Txt } from './ui';

/** Explica o que acontece quando a antecedência escolhida já passou. */
export function LeadHint({ form, time }: { form: { date: DateStr; recurrence: Recurrence; lead_minutes: number }; time: TimeStr }) {
  const now = useNow();
  if (!isValidTime(time) || !leadPassed(form.recurrence, form.date, time, form.lead_minutes, now)) return null;
  return <Txt variant="small" tone="muted">Falta menos tempo do que essa antecedência, então o primeiro aviso será às {time}.</Txt>;
}
