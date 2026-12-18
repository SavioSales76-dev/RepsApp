import * as Haptics from 'expo-haptics';
import { Check } from 'lucide-react-native';
import { Fragment, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppText } from '@/components/AppText';
import { PressableScale } from '@/components/PressableScale';
import { proteinWeek, volumeView, type Period } from '@/lib/evolution';
import { formatDayLong, formatDecimal, formatInteger, formatPercentDelta, formatRelativeDay } from '@/lib/format';
import { records } from '@/lib/mockData';
import { useNow } from '@/lib/useNow';
import { toUnit, useWeight } from '@/lib/weight';
import { useMealsStore } from '@/stores/mealsStore';
import { useSettingsStore } from '@/stores/settingsStore';
import { useWorkoutStore } from '@/stores/workoutStore';
import { colors, radius, space } from '@/theme';

/** Espaço que o menu flutuante ocupa (64) + distância da base (16) + folga. */
const TAB_BAR_CLEARANCE = 64 + 16 + 60;
/** Altura do maior bar (Figma: 104 dentro da coluna de 136). */
const BAR_MAX = 104;
const RECORDS_SHOWN = 3;

const periods: { id: Period; label: string; volumeLabel: string }[] = [
  { id: 'semana', label: 'Semana', volumeLabel: 'Volume da semana' },
  { id: 'mes', label: 'Mês', volumeLabel: 'Volume das últimas 4 semanas' },
  { id: 'tres-meses', label: '3 meses', volumeLabel: 'Volume dos últimos 3 meses' },
];

export default function Evolucao() {
  const insets = useSafeAreaInsets();
  const weight = useWeight();
  const [period, setPeriod] = useState<Period>('semana');
  const logs = useWorkoutStore((s) => s.logs);
  const exercises = useWorkoutStore((s) => s.exercises);
  const meals = useMealsStore((s) => s.meals);
  const proteinGoal = useSettingsStore((s) => s.proteinGoalG);
  const now = useNow(60_000);

  const volume = volumeView(period, logs, now);
  const maxBar = Math.max(...volume.bars.map((b) => b.volumeKg), 1);
  const protein = proteinWeek(meals, proteinGoal, now);
  const hits = protein.filter((d) => d.hit).length;

  // Recordes: histórico + séries de hoje, por exercício do catálogo.
  const todayTops = exercises.map((e) => ({
    exerciseId: e.id,
    weightKg: Math.max(0, ...logs.filter((l) => l.exerciseId === e.id).map((l) => l.weightKg)),
    at: Math.max(0, ...logs.filter((l) => l.exerciseId === e.id).map((l) => l.loggedAt)),
  }));
  const recent = records(todayTops.filter((t) => t.weightKg > 0)).filter((r) => r.deltaKg > 0).slice(0, RECORDS_SHOWN);

  const current = periods.find((p) => p.id === period)!;
  // Acima de 100 mil não cabe em 40 pt: "153,7 mil kg".
  const totalInUnit = toUnit(volume.totalKg, weight.unit);
  const total =
    totalInUnit >= 100_000
      ? { value: formatDecimal(Math.round(totalInUnit / 100) / 10), unit: `mil ${weight.unit}` }
      : { value: formatInteger(Math.round(totalInUnit)), unit: weight.unit };

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={[
        styles.content,
        { paddingTop: insets.top + 8, paddingBottom: insets.bottom + TAB_BAR_CLEARANCE },
      ]}
      showsVerticalScrollIndicator={false}>
      <View style={styles.title}>
        <AppText variant="small" color={colors.text.secondary}>
          {formatDayLong(new Date(now))}
        </AppText>
        <AppText variant="h1" accessibilityRole="header">
          Evolução
        </AppText>
      </View>

      <View style={styles.segmented} accessibilityRole="tablist">
        {periods.map((p) => {
          const active = p.id === period;
          return (
            <PressableScale
              key={p.id}
              accessibilityRole="tab"
              accessibilityState={{ selected: active }}
              onPress={() => {
                if (active) return;
                Haptics.selectionAsync();
                setPeriod(p.id);
              }}
              style={[styles.segment, active && styles.segmentActive]}>
              <AppText variant="label" color={active ? colors.text.onInverse : colors.text.secondary}>
                {p.label}
              </AppText>
            </PressableScale>
          );
        })}
      </View>

      <View style={[styles.card, styles.volume]}>
        <View style={styles.volumeHeader}>
          <View style={styles.flexShrink}>
            <AppText variant="small" color={colors.text.secondary}>
              {current.volumeLabel}
            </AppText>
            <View style={styles.valueRow}>
              <AppText variant="number40Black" tabular numberOfLines={1}>
                {total.value}
              </AppText>
              <AppText variant="small" color={colors.text.secondary}>
                {total.unit}
              </AppText>
            </View>
          </View>
          {volume.change != null && (
            // Texto laranja pequeno só sobre o card branco (accent/strong passa no AA).
            <AppText
              variant="small"
              numberOfLines={1}
              color={volume.change >= 0 ? colors.accent.strong : colors.text.secondary}
              style={styles.change}>
              {formatPercentDelta(volume.change)} vs. anterior
            </AppText>
          )}
        </View>

        <Animated.View key={period} entering={FadeIn.duration(200)} style={[styles.chart, period === 'tres-meses' && styles.chartDense]}>
          {volume.bars.map((b) => {
            const empty = b.volumeKg <= 0;
            return (
              <View
                key={b.key}
                style={styles.column}
                accessible
                accessibilityLabel={`${b.label || 'Semana'}: ${empty ? 'sem treino' : weight.format(b.volumeKg)}`}>
                <View
                  style={[
                    styles.bar,
                    empty
                      ? styles.barEmpty
                      : {
                          height: Math.max(12, (b.volumeKg / maxBar) * BAR_MAX),
                          backgroundColor: b.current ? colors.accent.default : colors.bg.inverse,
                        },
                  ]}
                />
<View style={styles.labelSlot}>
                  <AppText
                    variant="small"
                    numberOfLines={1}
                    color={b.current ? colors.text.primary : colors.text.secondary}
                    style={period === 'tres-meses' ? styles.labelDense : styles.label}>
                    {b.label}
                  </AppText>
                </View>
              </View>
            );
          })}
        </Animated.View>
      </View>

      <View style={[styles.card, styles.protein]}>
        <View style={styles.cardHeader}>
          <AppText variant="h3">Meta de proteína</AppText>
          <AppText variant="small" color={colors.text.secondary}>
            {hits} de 7 dias
          </AppText>
        </View>
        <View style={styles.days}>
          {protein.map((d) => (
            <View
              key={d.key}
              style={styles.day}
              accessible
              accessibilityLabel={`${d.today ? 'Hoje' : d.label}: ${d.hit ? 'meta batida' : 'abaixo da meta'}`}>
              <View style={[styles.dot, d.hit && styles.dotHit]}>
                {d.hit && <Check size={16} strokeWidth={2.25} color={colors.text.onInverse} />}
              </View>
              <AppText variant="small" color={d.today ? colors.text.primary : colors.text.secondary}>
                {d.label}
              </AppText>
            </View>
          ))}
        </View>
      </View>

      <View style={[styles.card, styles.records]}>
        <AppText variant="h3">Recordes</AppText>
        {recent.length === 0 ? (
          <AppText variant="small" color={colors.text.secondary}>
            Os recordes aparecem quando você supera a maior carga de um exercício.
          </AppText>
        ) : (
          recent.map((r, i) => (
            <Fragment key={r.exerciseId}>
              {i > 0 && <View style={styles.separator} />}
              <View style={styles.record}>
                <View style={styles.flexShrink}>
                  <AppText variant="label" numberOfLines={1}>
                    {r.name}
                  </AppText>
                  <AppText variant="small" color={colors.text.secondary}>
                    {formatRelativeDay(r.at, now)}
                  </AppText>
                </View>
                <View style={styles.recordValue}>
                  <AppText variant="label" tabular>
                    {weight.format(r.weightKg)}
                  </AppText>
                  <AppText variant="small" color={colors.accent.strong} tabular>
                    {weight.delta(r.deltaKg)}
                  </AppText>
                </View>
              </View>
            </Fragment>
          ))
        )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.bg.page,
  },
  content: {
    gap: 20,
    paddingHorizontal: space.screen,
  },
  title: {
    gap: 2,
  },
  flexShrink: {
    flexShrink: 1,
  },
  segmented: {
    flexDirection: 'row',
    padding: 4,
    borderRadius: radius.full,
    backgroundColor: colors.bg.card,
  },
  segment: {
    flex: 1,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.full,
  },
  segmentActive: {
    backgroundColor: colors.bg.inverse,
  },
  card: {
    borderRadius: radius.card,
    borderCurve: 'continuous',
    backgroundColor: colors.bg.card,
  },
  volume: {
    gap: 20,
    padding: 20,
  },
  volumeHeader: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    gap: 12,
  },
  valueRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 6,
  },
  chart: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 10,
  },
  chartDense: {
    gap: 4,
  },
  column: {
    flex: 1,
    height: 136,
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: 8,
  },
  bar: {
    alignSelf: 'stretch',
    borderRadius: 8,
  },
  barEmpty: {
    height: 6,
    borderRadius: radius.full,
    backgroundColor: colors.border.hairline,
  },
  labelSlot: {
    alignSelf: 'stretch',
    height: 18,
  },
  label: {
    textAlign: 'center',
  },
  // Colunas estreitas: o mês começa na coluna e vaza para a direita, sem cortar.
  labelDense: {
    position: 'absolute',
    left: 0,
    width: 48,
    // No web o texto vem com maxWidth 100% da coluna; aqui ele precisa vazar.
    maxWidth: 48,
  },
  change: {
    flexShrink: 0,
    marginBottom: 6,
  },
  protein: {
    gap: 14,
    padding: 20,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  days: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  day: {
    alignItems: 'center',
    gap: 6,
  },
  dot: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.full,
    backgroundColor: colors.bg.page,
  },
  dotHit: {
    backgroundColor: colors.bg.inverse,
  },
  records: {
    gap: 12,
    padding: 16,
  },
  separator: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: colors.border.hairline,
  },
  record: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  recordValue: {
    alignItems: 'flex-end',
  },
});
