/** Data de calendário local, "AAAA-MM-DD". */
export type DateStr = string;
/** Horário de relógio local, "HH:MM". */
export type TimeStr = string;

export type Priority = 'low' | 'medium' | 'high';

export type Frequency = 'none' | 'daily' | 'weekly' | 'monthly' | 'yearly';

export interface Recurrence {
  freq: Frequency;
  /** A cada N dias/semanas/meses/anos. */
  interval: number;
  /** 0 = domingo … 6 = sábado. Só para freq "weekly". */
  weekdays?: number[];
  /** Último dia (inclusive) em que a regra vale. */
  until?: DateStr | null;
}

/** Metadados presentes em toda tabela sincronizável. */
export interface Meta {
  id: string;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
}

export interface Category extends Meta {
  name: string;
  color: string;
}

export interface Note extends Meta {
  title: string;
  body: string;
  category_id: string | null;
  tags: string[];
  favorite: boolean;
  archived: boolean;
}

export interface Task extends Meta {
  title: string;
  description: string;
  due_date: DateStr | null;
  due_time: TimeStr | null;
  priority: Priority;
  category_id: string | null;
  tags: string[];
  completed_at: string | null;
}

export interface Subtask extends Meta {
  task_id: string;
  title: string;
  done: boolean;
  position: number;
}

export interface Reminder extends Meta {
  title: string;
  description: string;
  date: DateStr;
  time: TimeStr;
  recurrence: Recurrence;
  lead_minutes: number;
  priority: Priority;
  category_id: string | null;
  note_id: string | null;
  task_id: string | null;
  trip_id: string | null;
  event_id: string | null;
}

export interface CalendarEvent extends Meta {
  title: string;
  description: string;
  date: DateStr;
  time: TimeStr | null;
  duration_min: number;
  location: string;
  notes: string;
  recurrence: Recurrence;
  lead_minutes: number;
}

export type MedicationKind = 'medication' | 'supplement';

export interface Medication extends Meta {
  kind: MedicationKind;
  name: string;
  dosage: string;
  unit: string;
  amount: string;
  times: TimeStr[];
  recurrence: Recurrence;
  start_date: DateStr;
  end_date: DateStr | null;
  notes: string;
  paused: boolean;
}

export type ConsumptionStatus = 'taken' | 'missed';

export interface ConsumptionRecord extends Meta {
  medication_id: string;
  date: DateStr;
  time: TimeStr;
  status: ConsumptionStatus;
  recorded_at: string;
}

export type OccurrenceStatus = 'done' | 'cancelled';

/** Conclusão ou cancelamento de UMA ocorrência de lembrete ou compromisso. */
export interface OccurrenceRecord extends Meta {
  kind: 'reminder' | 'event';
  ref_id: string;
  date: DateStr;
  status: OccurrenceStatus;
  recorded_at: string;
}

export interface Trip extends Meta {
  name: string;
  destination: string;
  start_date: DateStr;
  end_date: DateStr;
  lodging: string;
  notes: string;
}

export interface TripItem extends Meta {
  trip_id: string;
  name: string;
  category: string;
  separated: boolean;
  packed: boolean;
  position: number;
}

export interface ShoppingList extends Meta {
  name: string;
}

export interface ShoppingItem extends Meta {
  list_id: string;
  name: string;
  /** Texto livre: "2 kg", "1 caixa". */
  quantity: string;
  bought: boolean;
  position: number;
}

export interface Snooze {
  id: string;
  kind: 'reminder' | 'event' | 'medication' | 'task';
  ref_id: string;
  date: DateStr;
  time: TimeStr | null;
  fire_at: string;
}

export interface TableRows {
  categories: Category;
  notes: Note;
  tasks: Task;
  subtasks: Subtask;
  reminders: Reminder;
  calendar_events: CalendarEvent;
  medications: Medication;
  consumption_records: ConsumptionRecord;
  occurrence_records: OccurrenceRecord;
  trips: Trip;
  trip_items: TripItem;
  shopping_lists: ShoppingList;
  shopping_items: ShoppingItem;
}
export type TableName = keyof TableRows;
