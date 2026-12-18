/**
 * Dados fixos da Hoje, iguais ao frame do Figma (14:78).
 * O card do treino lê o store do treino. Saem quando o banco entrar (passo 4).
 */
const at = (hours: number, minutes: number) => {
  const d = new Date();
  d.setHours(hours, minutes, 0, 0);
  return d;
};

export const mockHome = {
  userName: 'Sávio',
  goals: { proteinG: 180, kcal: 2600 },
  totals: { proteinG: 142, kcal: 2180 },
  meals: [
    { id: 'm1', name: 'Café da manhã', at: at(8, 10), kcal: 520 },
    { id: 'm2', name: 'Almoço', at: at(12, 40), kcal: 840 },
    { id: 'm3', name: 'Lanche da tarde', at: at(16, 0), kcal: null },
  ],
};
