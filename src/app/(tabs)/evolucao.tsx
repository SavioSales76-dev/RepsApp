import * as Haptics from 'expo-haptics';
import { Check } from 'lucide-react-native';
import { Fragment, useEffect, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import Animated, { FadeIn, useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppText } from '@/components/AppText';
import { PressableScale } from '@/components/PressableScale';
import { startOfDay, useAllLogs, useMealsSince, useSettings } from '@/db/queries';
import { proteinWeek, records, volumeView, type Period } from '@/lib/evolution';
import { formatDayLong, formatDecimal, formatInteger, formatPercentDelta, formatRelativeDay } from '@/lib/format';
import { useNow } from '@/lib/useNow';
import { toUnit, useWeight } from '@/lib/weight';
import { colors, motion, radius, space } from '@/theme';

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

/** Largura útil do seletor, descontado o padding de 4 dos dois lados. */
const SEGMENTED_PADDING = 4;

/**
 * Seletor de período. A pílula preta desliza até a opção nova (mola sem quique). Os rótulos
 * brancos são uma cópia recortada pela própria pílula: a cor troca exatamente onde ela passa,
 * sem texto branco sobre branco no meio do caminho.
 */
function Segmented({ value, onChange }: { value: Period; onChange: (p: Period) => void }) {
  const index = periods.findIndex((p) => p.id === value);
  const width = useSharedValue(0);
  const position = useSharedValue(index);

  useEffect(() => {
    position.value = withSpring(index, motion.spring);
  }, [index, position]);

  const pillStyle = useAnimatedStyle(() => {
    const segment = (width.value - SEGMENTED_PADDING * 2) / periods.length;
    return {
      opacity: width.value > 0 ? 1 : 0,
      width: segment,
      transform: [{ translateX: position.value * segment }],
    };
  });
  // Contra-desloca a cópia branca para os rótulos ficarem parados enquanto a pílula anda.
  const whiteLabelsStyle = useAnimatedStyle(() => {
    const segment = (width.value - SEGMENTED_PADDING * 2) / periods.length;
    return { width: width.value - SEGMENTED_PADDING * 2, transform: [{ translateX: -position.value * segment }] };
  });

  const labels = (color: string) =>
    periods.map((p) => (
      <View key={p.id} style={styles.segment}>
        <AppText variant="label" color={color}>
          {p.label}
        </AppText>
      </View>
    ));

  return (
    <View
      style={styles.segmented}
      accessibilityRole="tablist"
      onLayout={(e) => {
        width.value = e.nativeEvent.layout.width;
      }}>
      {/* Camadas só visuais: o leitor de tela lê as abas de toque abaixo. */}
      <View pointerEvents="none" aria-hidden style={styles.segmentRow}>
        {labels(colors.text.secondary)}
      </View>
      <Animated.View pointerEvents="none" aria-hidden style={[styles.pill, pillStyle]}>
        <Animated.View style={[styles.segmentRow, whiteLabelsStyle]}>{labels(colors.text.onInverse)}</Animated.View>
      </Animated.View>
      <View style={[StyleSheet.absoluteFill, styles.segmentHits]}>
        {periods.map((p, i) => (
          <PressableScale
            key={p.id}
            accessibilityRole="tab"
            accessibilityLabel={p.label}
            accessibilityState={{ selected: i === index }}
            onPress={() => {
              if (i === index) return;
              Haptics.selectionAsync();
              onChange(p.id);
            }}
            style={styles.segment}
          />
        ))}
      </View>
    </View>
  );
}

export default function Evolucao() {
  const insets = useSafeAreaInsets();
  const weight = useWeight();
  const [period, setPeriod] = useState<Period>('semana');
  const now = useNow(60_000);
  const logs = useAllLogs();
  // Só os 7 dias da meta de proteína.
  const meals = useMealsSince(startOfDay(now) - 6 * 86_400_000);
  const proteinGoal = useSettings().proteinGoalG;

  const volume = volumeView(period, logs, now);
  const maxBar = Math.max(...volume.bars.map((b) => b.volumeKg), 1);
  const protein = proteinWeek(meals, proteinGoal, now);
  const hits = protein.filter((d) => d.hit).length;
  const recent = records(logs).slice(0, RECORDS_SHOWN);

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

      <Segmented value={period} onChange={setPeriod} />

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

        <Animated.View
          key={period}
          entering={FadeIn.duration(200)}
          style={[styles.chart, period === 'tres-meses' && styles.chartDense]}>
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
    padding: SEGMENTED_PADDING,
    borderRadius: radius.full,
    backgroundColor: colors.bg.card,
  },
  segmentRow: {
    flexDirection: 'row',
  },
  segment: {
    flex: 1,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.full,
  },
  pill: {
    position: 'absolute',
    top: SEGMENTED_PADDING,
    left: SEGMENTED_PADDING,
    height: 36,
    overflow: 'hidden',
    borderRadius: radius.full,
    backgroundColor: colors.bg.inverse,
  },
  segmentHits: {
    flexDirection: 'row',
    padding: SEGMENTED_PADDING,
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
