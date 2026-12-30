import type { AgendaKind } from '@/domain/agenda';
import type { Priority } from '@/types/models';

export const PRIORITIES: { value: Priority; label: string }[] = [
  { value: 'low', label: 'Baixa' }, { value: 'medium', label: 'Média' }, { value: 'high', label: 'Alta' },
];
export const LEADS = [
  { value: 0, label: 'Na hora' }, { value: 5, label: '5 min antes' }, { value: 15, label: '15 min antes' },
  { value: 30, label: '30 min antes' }, { value: 60, label: '1 h antes' }, { value: 1440, label: '1 dia antes' },
];
export const DURATIONS = [
  { value: 15, label: '15 min' }, { value: 30, label: '30 min' }, { value: 60, label: '1 h' },
  { value: 90, label: '1 h 30' }, { value: 120, label: '2 h' }, { value: 240, label: '4 h' },
];
export const KIND_LABEL: Record<AgendaKind, string> = {
  reminder: 'Lembrete', event: 'Compromisso', medication: 'Saúde', task: 'Tarefa', trip: 'Viagem',
};
export const TRIP_CATEGORIES = [
  'Documentos', 'Roupas', 'Higiene pessoal', 'Medicamentos', 'Suplementos', 'Eletrônicos', 'Acessórios',
  'Dinheiro e cartões', 'Trabalho', 'Outros',
];
