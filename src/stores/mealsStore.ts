import { create } from 'zustand';

/**
 * Refeições em memória, com os dados do Figma.
 * Provisório: quando o banco entrar (passo 4), vira meals + frequent_meals.
 */

export type Meal = {
  id: string;
  name: string;
  eatenAt: number;
  /** `null`: refeição prevista ainda não registrada (só nos dados de exemplo). */
  kcal: number | null;
  proteinG: number | null;
};

export type FrequentMeal = {
  id: string;
  name: string;
  kcal: number;
  proteinG: number;
  useCount: number;
};

const DAY = 24 * 60 * 60 * 1000;

function at(dayOffset: number, hours: number, minutes: number) {
  const d = new Date();
  d.setHours(hours, minutes, 0, 0);
  return d.getTime() + dayOffset * DAY;
}

let nextId = 1;
const meal = (dayOffset: number, h: number, m: number, name: string, kcal: number | null, proteinG: number | null): Meal => ({
  id: `m${nextId++}`,
  name,
  eatenAt: at(dayOffset, h, m),
  kcal,
  proteinG,
});

/** Hoje igual ao Figma; dias anteriores da semana com um dia comum. */
function seedMeals(): Meal[] {
  const meals: Meal[] = [
    meal(0, 8, 10, 'Café da manhã', 520, 38),
    meal(0, 12, 40, 'Almoço', 840, 52),
    meal(0, 16, 0, 'Lanche da tarde', null, null),
    meal(0, 20, 0, 'Jantar', null, null),
  ];
  // Duas semanas para trás: dá a semana de Refeições e os 7 dias da meta de proteína.
  // Em 2 de cada 3 dias entra um whey à noite e a meta de 180 g é batida.
  for (let d = -14; d < 0; d++) {
    meals.push(
      meal(d, 8, 0, 'Café da manhã', 480, 32),
      meal(d, 12, 30, 'Arroz, feijão e frango', 640, 45),
      meal(d, 16, 10, 'Whey + banana', 260, 32),
      meal(d, 20, 15, 'Jantar', 720, 48),
    );
    if (Math.abs(d) % 3 !== 0) meals.push(meal(d, 22, 0, 'Whey', 120, 24));
  }
  return meals;
}

type MealsState = {
  meals: Meal[];
  frequent: FrequentMeal[];
  /** Registra uma frequente com 1 toque no dia escolhido, no horário atual. */
  addFrequent: (frequentId: string, day: Date) => void;
  /**
   * Salva a refeição da folha "Nova refeição". Com `pendingId`, registra a refeição prevista
   * em vez de criar outra. `frequentId`: veio de uma frequente (conta o uso).
   */
  saveMeal: (input: {
    name: string;
    eatenAt: number;
    kcal: number;
    proteinG: number;
    pendingId?: string;
    frequentId?: string;
    saveAsFrequent?: boolean;
  }) => void;
};

export const useMealsStore = create<MealsState>((set, get) => ({
  meals: seedMeals(),
  frequent: [
    { id: 'f1', name: 'Whey + banana', kcal: 260, proteinG: 32, useCount: 24 },
    { id: 'f2', name: 'Ovos mexidos', kcal: 220, proteinG: 18, useCount: 15 },
    { id: 'f3', name: 'Arroz, feijão e frango', kcal: 640, proteinG: 45, useCount: 12 },
    { id: 'f4', name: 'Iogurte + granola', kcal: 310, proteinG: 15, useCount: 8 },
  ],

  addFrequent: (frequentId, day) => {
    const { frequent, meals } = get();
    const f = frequent.find((x) => x.id === frequentId);
    if (!f) return;
    const now = new Date();
    const eatenAt = new Date(day);
    eatenAt.setHours(now.getHours(), now.getMinutes(), 0, 0);
    set({
      meals: [...meals, { id: `m${nextId++}`, name: f.name, eatenAt: eatenAt.getTime(), kcal: f.kcal, proteinG: f.proteinG }],
      frequent: frequent.map((x) => (x.id === f.id ? { ...x, useCount: x.useCount + 1 } : x)),
    });
  },

  saveMeal: ({ name, eatenAt, kcal, proteinG, pendingId, frequentId, saveAsFrequent }) => {
    const { meals, frequent } = get();
    const pending = pendingId ? meals.find((m) => m.id === pendingId && m.kcal == null) : undefined;
    const nextMeals = pending
      ? meals.map((m) => (m.id === pending.id ? { ...m, name, eatenAt, kcal, proteinG } : m))
      : [...meals, { id: `m${nextId++}`, name, eatenAt, kcal, proteinG }];

    let nextFrequent = frequent.map((f) => (f.id === frequentId ? { ...f, useCount: f.useCount + 1 } : f));
    const alreadyFrequent = frequent.some((f) => f.name.toLocaleLowerCase('pt-BR') === name.toLocaleLowerCase('pt-BR'));
    if (saveAsFrequent && !frequentId && !alreadyFrequent) {
      nextFrequent = [...nextFrequent, { id: `f${nextId++}`, name, kcal, proteinG, useCount: 1 }];
    }
    set({ meals: nextMeals, frequent: nextFrequent });
  },
}));

/** Frequentes da mais usada para a menos usada. */
export function byUse(frequent: FrequentMeal[]) {
  return [...frequent].sort((a, b) => b.useCount - a.useCount);
}

/**
 * Refeição prevista a registrar agora: a primeira pendente que já passou do horário,
 * senão a próxima prevista do dia.
 */
export function pendingMeal(meals: Meal[], now: number) {
  const pending = mealsOfDay(meals, new Date(now)).filter((m) => m.kcal == null);
  return pending.find((m) => m.eatenAt <= now) ?? pending[0] ?? null;
}

export function isSameDay(a: Date | number, b: Date | number) {
  const x = new Date(a);
  const y = new Date(b);
  return x.getFullYear() === y.getFullYear() && x.getMonth() === y.getMonth() && x.getDate() === y.getDate();
}

/** Refeições do dia, por horário. */
export function mealsOfDay(meals: Meal[], day: Date) {
  return meals.filter((m) => isSameDay(m.eatenAt, day)).sort((a, b) => a.eatenAt - b.eatenAt);
}

/** Totais derivados das refeições registradas. */
export function dayTotals(meals: Meal[]) {
  return meals.reduce(
    (t, m) => ({ kcal: t.kcal + (m.kcal ?? 0), proteinG: t.proteinG + (m.proteinG ?? 0) }),
    { kcal: 0, proteinG: 0 },
  );
}
