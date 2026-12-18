const weekdays = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];

const monthFormat = new Intl.DateTimeFormat('pt-BR', { month: 'long' });
const timeFormat = new Intl.DateTimeFormat('pt-BR', { hour: '2-digit', minute: '2-digit', hour12: false });
const integerFormat = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 0 });
const decimalFormat = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 1 });

/** "Quinta, 17 de dezembro" */
export function formatDayLong(date: Date) {
  return `${weekdays[date.getDay()]}, ${date.getDate()} de ${monthFormat.format(date)}`;
}

/** "08:10" */
export function formatTime(date: Date) {
  return timeFormat.format(date);
}

/** "2.180" */
export function formatInteger(value: number) {
  return integerFormat.format(value);
}

/** "62,5" */
export function formatDecimal(value: number) {
  return decimalFormat.format(value);
}

/** "62,5 kg" */
export function formatKg(value: number) {
  return `${formatDecimal(value)} kg`;
}

/** "Bom dia" / "Boa tarde" / "Boa noite" */
export function greetingFor(date: Date) {
  const hour = date.getHours();
  if (hour >= 5 && hour < 12) return 'Bom dia';
  if (hour >= 12 && hour < 18) return 'Boa tarde';
  return 'Boa noite';
}

const weekdaysLower = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];
const monthShort = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];

/** "quinta, 17 dez" (no meio de frase) */
export function formatDayShort(date: Date) {
  return `${weekdaysLower[date.getDay()]}, ${date.getDate()} ${monthShort[date.getMonth()]}`;
}

const pad = (n: number) => String(n).padStart(2, '0');

/** Tempo decorrido: "32:10" ou "1:05:10" */
export function formatElapsed(ms: number) {
  const total = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  return h > 0 ? `${h}:${pad(m)}:${pad(s)}` : `${pad(m)}:${pad(s)}`;
}

/** Contagem regressiva: "1:24" */
export function formatCountdown(ms: number) {
  const total = Math.max(0, Math.ceil(ms / 1000));
  return `${Math.floor(total / 60)}:${pad(total % 60)}`;
}

/** "52 min" */
export function formatMinutes(ms: number) {
  return `${Math.max(1, Math.round(ms / 60000))} min`;
}

/** "+2,5 kg" */
export function formatKgDelta(value: number) {
  return `${value > 0 ? '+' : value < 0 ? '−' : ''}${formatKg(Math.abs(value))}`;
}

export const weekdaysShort = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
export const weekdayInitials = ['D', 'S', 'T', 'Q', 'Q', 'S', 'S'];

/** "Q" (inicial do dia da semana) */
export function weekdayInitial(date: Date) {
  return weekdayInitials[date.getDay()];
}

/** "Seg e Qui", "Seg, Qua e Sex" (0 = domingo; semana começando na segunda) */
export function formatWeekdays(days: number[]) {
  const names = [...days].sort((a, b) => ((a + 6) % 7) - ((b + 6) % 7)).map((d) => weekdaysShort[d]);
  if (names.length <= 1) return names.join('');
  return `${names.slice(0, -1).join(', ')} e ${names[names.length - 1]}`;
}

const startOfDay = (d: Date | number) => {
  const x = new Date(d);
  x.setHours(0, 0, 0, 0);
  return x.getTime();
};

/** "hoje", "ontem", "última terça", "último sábado", "há 12 dias" ou "nunca feita" */
export function formatLastDone(at: number | null, now = Date.now()) {
  if (at == null) return 'nunca feita';
  const days = Math.round((startOfDay(now) - startOfDay(at)) / 86_400_000);
  if (days <= 0) return 'hoje';
  if (days === 1) return 'ontem';
  if (days < 7) {
    const day = new Date(at).getDay();
    return `${day === 0 || day === 6 ? 'último' : 'última'} ${weekdaysLower[day]}`;
  }
  return `há ${days} dias`;
}

/** "1:30" para descanso em segundos */
export function formatRest(seconds: number) {
  return `${Math.floor(seconds / 60)}:${pad(seconds % 60)}`;
}

/** "4 exercícios", "1 exercício" */
export function plural(n: number, one: string, many: string) {
  return `${n} ${n === 1 ? one : many}`;
}

/** "Hoje", "Ontem", "Sábado" (até 6 dias), senão "12 de nov." */
export function formatRelativeDay(at: number, now = Date.now()) {
  const days = Math.round((startOfDay(now) - startOfDay(at)) / 86_400_000);
  if (days <= 0) return 'Hoje';
  if (days === 1) return 'Ontem';
  if (days < 7) return weekdays[new Date(at).getDay()];
  return new Intl.DateTimeFormat('pt-BR', { day: 'numeric', month: 'short' }).format(at);
}

/** "+12%", "−8%" */
export function formatPercentDelta(ratio: number) {
  const pct = Math.round(ratio * 100);
  return `${pct > 0 ? '+' : pct < 0 ? '−' : ''}${Math.abs(pct)}%`;
}

/** "dez" */
export function formatMonthShort(date: Date) {
  return new Intl.DateTimeFormat('pt-BR', { month: 'short' }).format(date).replace('.', '');
}
