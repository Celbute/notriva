import { useEffect, useState } from 'react';
import { AppState } from 'react-native';
import { onChange } from '@/database/core';
import { toDateStr, toTimeStr } from '@/utils/dates';

/** Consulta que se refaz sempre que algo muda no banco local. */
export function useLive<T>(load: () => Promise<T>, deps: readonly unknown[] = []): T | undefined {
  const [state, setState] = useState<{ data?: T; error?: unknown }>({});
  useEffect(() => {
    let active = true;
    let turn = 0;
    const run = () => {
      const mine = ++turn;
      load().then(
        (data) => active && mine === turn && setState({ data }),
        (error) => active && mine === turn && setState({ error }),
      );
    };
    run();
    const off = onChange(run);
    return () => { active = false; off(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
  // Vai para a tela de erro do Expo Router, com opção de tentar de novo.
  if (state.error) throw state.error;
  return state.data;
}

/** Data e hora locais, atualizadas a cada minuto e ao voltar para o app. */
export function useNow() {
  const read = () => { const d = new Date(); return { today: toDateStr(d), time: toTimeStr(d) }; };
  const [now, setNow] = useState(read);
  useEffect(() => {
    const tick = () => setNow((prev) => {
      const next = read();
      return next.time === prev.time && next.today === prev.today ? prev : next;
    });
    const timer = setInterval(tick, 5_000);
    const sub = AppState.addEventListener('change', tick);
    return () => { clearInterval(timer); sub.remove(); };
  }, []);
  return now;
}
