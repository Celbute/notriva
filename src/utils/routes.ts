import type { Href } from 'expo-router';
import type { AgendaKind } from '@/domain/agenda';

export function itemHref(kind: AgendaKind, id: string, date = ''): Href {
  switch (kind) {
    case 'reminder': return { pathname: '/reminders/[id]', params: { id } };
    case 'event': return { pathname: '/calendar/[id]', params: { id, date } };
    case 'medication': return { pathname: '/health/[id]', params: { id } };
    case 'task': return { pathname: '/tasks/[id]', params: { id } };
    case 'trip': return { pathname: '/trips/[id]', params: { id } };
  }
}
