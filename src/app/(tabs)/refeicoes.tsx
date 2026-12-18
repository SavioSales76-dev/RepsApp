import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';
import { Plus } from 'lucide-react-native';
import { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppText } from '@/components/AppText';
import { IconButton } from '@/components/IconButton';
import { MealsCard } from '@/components/MealsCard';
import { MetricCard } from '@/components/MetricCard';
import { PressableScale } from '@/components/PressableScale';
import { QuickMeal } from '@/components/QuickMeal';
import { formatDayLong, formatInteger, weekdayInitial } from '@/lib/format';
import { useNow } from '@/lib/useNow';
import { addFrequentMeal } from '@/db/actions';
import { dayTotals, isSameDay, useFrequentMeals, useMealsOfDay, useSettings } from '@/db/queries';
import { colors, space } from '@/theme';

/** Espaço que o menu flutuante ocupa (64) + distância da base (16) + folga. */
const TAB_BAR_CLEARANCE = 64 + 16 + 60;
/** Raio do dia no seletor (Figma). */
const DAY_RADIUS = 22;

/** Segunda a domingo da semana de `date`. */
function weekOf(date: Date) {
  const monday = new Date(date);
  monday.setHours(0, 0, 0, 0);
  monday.setDate(monday.getDate() - ((monday.getDay() + 6) % 7));
  return Array.from({ length: 7 }, (_, i) => {
    const d = new Date(monday);
    d.setDate(monday.getDate() + i);
    return d;
  });
}

export default function Refeicoes() {
  const insets = useSafeAreaInsets();
  const now = useNow(60_000);
  const today = new Date(now);
  const [selected, setSelected] = useState(() => new Date(now));
  const settings = useSettings();
  const goals = { proteinG: settings.proteinGoalG, kcal: settings.kcalGoal };
  const dayMeals = useMealsOfDay(selected);
  const frequent = useFrequentMeals();

  const isToday = isSameDay(selected, today);
  const totals = dayTotals(dayMeals);
  const proteinLeft = Math.max(0, goals.proteinG - totals.proteinG);
  const kcalLeft = Math.max(0, goals.kcal - totals.kcal);

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={[
        styles.content,
        { paddingTop: insets.top + 8, paddingBottom: insets.bottom + TAB_BAR_CLEARANCE },
      ]}
      showsVerticalScrollIndicator={false}>
      <View style={styles.header}>
        <View style={styles.title}>
          <AppText variant="small" color={colors.text.secondary}>
            {formatDayLong(selected)}
          </AppText>
          <AppText variant="h1">Refeições</AppText>
        </View>
        <IconButton
          icon={Plus}
          accessibilityLabel="Nova refeição"
          onPress={() => router.push({ pathname: '/refeicao/nova', params: { dia: String(selected.getTime()) } })}
        />
      </View>

      <View style={styles.week} accessibilityRole="tablist">
        {weekOf(today).map((day) => {
          const active = isSameDay(day, selected);
          const future = day.getTime() > now && !isSameDay(day, today);
          return (
            <PressableScale
              key={day.getTime()}
              accessibilityRole="tab"
              accessibilityState={{ selected: active, disabled: future }}
              accessibilityLabel={formatDayLong(day)}
              disabled={future}
              onPress={() => setSelected(day)}
              style={[styles.day, active ? styles.dayActive : !future && styles.dayPast]}>
              <AppText variant="small" color={active ? colors.text.onInverseSecondary : colors.text.secondary}>
                {weekdayInitial(day)}
              </AppText>
              <AppText
                variant="label"
                tabular
                color={active ? colors.text.onInverse : future ? colors.text.secondary : colors.text.primary}>
                {day.getDate()}
              </AppText>
            </PressableScale>
          );
        })}
      </View>

      <View style={styles.metrics}>
        <MetricCard
          label="Proteína"
          value={`${formatInteger(totals.proteinG)} g`}
          detail={proteinLeft > 0 ? `faltam ${formatInteger(proteinLeft)} g` : 'meta batida'}
          progress={totals.proteinG / goals.proteinG}
        />
        <MetricCard
          label="Calorias"
          value={formatInteger(totals.kcal)}
          detail={kcalLeft > 0 ? `faltam ${formatInteger(kcalLeft)} kcal` : 'meta batida'}
          progress={totals.kcal / goals.kcal}
        />
      </View>

      <View style={styles.frequent}>
        <View style={styles.sectionHeader}>
          <AppText variant="h3">Frequentes</AppText>
        </View>
        {frequent.length === 0 ? (
          <AppText variant="small" color={colors.text.secondary}>
            Ao registrar uma refeição, ligue “Salvar como frequente” para adicioná-la aqui com 1 toque.
          </AppText>
        ) : (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            style={styles.carousel}
            contentContainerStyle={styles.carouselContent}>
            {frequent.map((f) => (
              <QuickMeal
                key={f.id}
                nome={f.name}
                kcalLabel={`${formatInteger(f.kcal)} kcal`}
                proteinLabel={`${formatInteger(f.proteinG)} g prot.`}
                onAdd={() => {
                  addFrequentMeal(f.id, selected);
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                }}
              />
            ))}
          </ScrollView>
        )}
      </View>

      <MealsCard
        key={selected.toDateString()}
        title={isToday ? 'Hoje' : formatDayLong(selected).split(',')[0]}
        accessory={
          dayMeals.length > 0 && (
            <AppText variant="small" color={colors.text.secondary} tabular>
              {formatInteger(totals.kcal)} kcal
            </AppText>
          )
        }
        meals={dayMeals}
        onAdd={() => router.push({ pathname: '/refeicao/nova', params: { dia: String(selected.getTime()) } })}
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.bg.page,
  },
  content: {
    paddingHorizontal: space.screen,
    gap: 20,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  title: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  week: {
    flexDirection: 'row',
    gap: 6,
  },
  day: {
    flex: 1,
    minWidth: 0,
    alignItems: 'center',
    gap: 2,
    paddingVertical: 10,
    borderRadius: DAY_RADIUS,
  },
  dayPast: {
    backgroundColor: colors.bg.card,
  },
  dayActive: {
    backgroundColor: colors.bg.inverse,
  },
  metrics: {
    flexDirection: 'row',
    gap: 16,
  },
  frequent: {
    gap: 12,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  carousel: {
    marginHorizontal: -space.screen,
  },
  carouselContent: {
    gap: 12,
    paddingHorizontal: space.screen,
  },
});
