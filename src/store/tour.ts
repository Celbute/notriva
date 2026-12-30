import { useSyncExternalStore } from 'react';

/** Passo atual do passeio guiado; nulo quando ele não está em andamento. */
let step: number | null = null;
const listeners = new Set<() => void>();

export function setTourStep(next: number | null): void {
  step = next;
  listeners.forEach((fn) => fn());
}
const subscribe = (fn: () => void) => { listeners.add(fn); return () => { listeners.delete(fn); }; };
const read = () => step;
export const useTourStep = () => useSyncExternalStore(subscribe, read, read);
