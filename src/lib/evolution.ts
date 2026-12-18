import type { HistoryLog, Meal } from '@/db/queries';

/**
 * Derivados da Evolução (calculados, nunca guardados): volume por período, meta de proteína
 * dos últimos 7 dias e recordes.
 */

export type Period = 'semana' | 'mes' | 'tres-meses';

const DAY = 86_400_000;

function startOfDay(t: number | Date) {
  const d = new Date(t);
  d.setHours(0, 0, 0, 0);
  return d.getTime();
}

/** Segunda-feira da semana de `t`, 0h. */
export function startOfWeek(t: number | Date) {
  const d = new Date(startOfDay(t));
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
  return d.getTime();
}

/** Volume (Σ peso × reps) entre `from` (incluso) e `to` (excluso). */
function volumeBetween(logs: HistoryLog[], from: number, to: number) {
  let total = 0;
  for (const l of logs) if (l.loggedAt >= from && l.loggedAt < to) total += l.weightKg * l.reps;
  return total;
}

export type VolumeBar = { key: string; label: string; volumeKg: number; current: boolean };

export type VolumeView = {
  totalKg: number;
  /** Variação contra o mesmo intervalo do período anterior; `null` se o anterior foi zero. */
  change: number | null;
  bars: VolumeBar[];
};

/**
 * - Semana: um bar por dia (segunda a domingo), comparando com a semana passada até o mesmo dia.
 * - Mês: as últimas 4 semanas, contra as 4 anteriores.
 * - 3 meses: as últimas 13 semanas, contra as 13 anteriores; rótulo só na semana que vira o mês.
 */
export function volumeView(period: Period, logs: HistoryLog[], now = Date.now()): VolumeView {
  const end = startOfDay(now) + DAY; // até o fim de hoje
  if (period === 'semana') {
    const monday = startOfWeek(now);
    const bars: VolumeBar[] = Array.from({ length: 7 }, (_, i) => {
      const from = monday + i * DAY;
      return {
        key: String(from),
        label: ['S', 'T', 'Q', 'Q', 'S', 'S', 'D'][i],
        volumeKg: from < end ? volumeBetween(logs, from, from + DAY) : 0,
        current: from === startOfDay(now),
      };
    });
    const totalKg = volumeBetween(logs, monday, end);
    const previous = volumeBetween(logs, monday - 7 * DAY, end - 7 * DAY);
    return { totalKg, change: previous > 0 ? totalKg / previous - 1 : null, bars };
  }

  const weeks = period === 'mes' ? 4 : 13;
  const firstMonday = startOfWeek(now) - (weeks - 1) * 7 * DAY;
  const bars: VolumeBar[] = Array.from({ length: weeks }, (_, i) => {
    const from = firstMonday + i * 7 * DAY;
    const to = Math.min(from + 7 * DAY, end);
    const monday = new Date(from);
    const sunday = new Date(from + 6 * DAY);
    let label: string;
    if (period === 'mes') {
      label = `${monday.getDate()}/${monday.getMonth() + 1}`;
    } else {
      // Só a semana em que um mês começa: "dez".
      const turns = sunday.getMonth() !== monday.getMonth() || monday.getDate() === 1;
      label = turns ? new Intl.DateTimeFormat('pt-BR', { month: 'short' }).format(sunday).replace('.', '') : '';
    }
    return { key: String(from), label, volumeKg: volumeBetween(logs, from, to), current: i === weeks - 1 };
  });
  const span = weeks * 7 * DAY;
  const totalKg = volumeBetween(logs, firstMonday, end);
  const previous = volumeBetween(logs, firstMonday - span, end - span);
  return { totalKg, change: previous > 0 ? totalKg / previous - 1 : null, bars };
}

export type ProteinDay = { key: string; label: string; hit: boolean; today: boolean };

/** Últimos 7 dias (terminando hoje): bateu a meta de proteína? */
export function proteinWeek(meals: Meal[], goalG: number, now = Date.now()): ProteinDay[] {
  const today = startOfDay(now);
  return Array.from({ length: 7 }, (_, i) => {
    const from = today - (6 - i) * DAY;
    const total = meals.filter((m) => m.eatenAt >= from && m.eatenAt < from + DAY).reduce((n, m) => n + m.proteinG, 0);
    return {
      key: String(from),
      label: ['D', 'S', 'T', 'Q', 'Q', 'S', 'S'][new Date(from).getDay()],
      hit: total >= goalG,
      today: from === today,
    };
  });
}

export type RecordEntry = { exerciseId: number; name: string; weightKg: number; deltaKg: number; at: number };

/**
 * Recordes: maior carga de cada exercício do catálogo, com a data em que foi batida e quanto
 * subiu em relação ao recorde anterior. Só entram os que superaram uma marca anterior.
 */
export function records(logs: HistoryLog[]): RecordEntry[] {
  const best = new Map<number, RecordEntry>();
  for (const l of logs) {
    if (l.weightKg <= 0) continue;
    const current = best.get(l.exerciseId);
    if (!current || l.weightKg > current.weightKg) {
      best.set(l.exerciseId, {
        exerciseId: l.exerciseId,
        name: l.name,
        weightKg: l.weightKg,
        deltaKg: current ? l.weightKg - current.weightKg : 0,
        at: l.loggedAt,
      });
    }
  }
  return [...best.values()].filter((r) => r.deltaKg > 0).sort((a, b) => b.at - a.at);
}
