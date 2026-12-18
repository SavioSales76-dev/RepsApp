import * as Haptics from 'expo-haptics';
import { router, useLocalSearchParams } from 'expo-router';
import { Check, Trophy, X } from 'lucide-react-native';
import { useEffect } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import Animated, { Keyframe } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppText } from '@/components/AppText';
import { ButtonPrimary } from '@/components/ButtonPrimary';
import { IconButton } from '@/components/IconButton';
import { ScrollEdgeFade } from '@/components/ScrollEdgeFade';
import { formatDayShort, formatInteger, formatMinutes } from '@/lib/format';
import { useWeight } from '@/lib/weight';
import { sessionSummary, useSession } from '@/db/queries';
import { colors, motion, radius, space } from '@/theme';

const BOTTOM_CLEARANCE = 56 + 16 + 40;

const badgeEnter = new Keyframe({
  0: { opacity: 0, transform: [{ scale: 0.95 }] },
  100: { opacity: 1, transform: [{ scale: 1 }], easing: motion.easeOut },
}).duration(280);

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.stat} accessible accessibilityLabel={`${label}: ${value}`}>
      <AppText variant="small" color={colors.text.secondary}>
        {label}
      </AppText>
      <AppText variant="number24Bold" tabular numberOfLines={1}>
        {value}
      </AppText>
    </View>
  );
}

export default function TreinoConcluido() {
  const weight = useWeight();
  const insets = useSafeAreaInsets();
  const sessionId = Number(useLocalSearchParams<{ sessaoId: string }>().sessaoId);
  const state = useSession(sessionId);

  useEffect(() => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  }, []);

  if (!state) return null;
  const summary = sessionSummary(state);
  const finishedAt = new Date(state.finishedAt ?? state.startedAt);

  const backHome = () => router.dismissTo('/');

  return (
    <View style={styles.screen}>
      <ScrollView
        contentContainerStyle={[
          styles.content,
          { paddingTop: insets.top + 8, paddingBottom: insets.bottom + BOTTOM_CLEARANCE },
        ]}
        showsVerticalScrollIndicator={false}>
        <View style={styles.nav}>
          <IconButton icon={X} accessibilityLabel="Fechar" onPress={backHome} />
        </View>

        <Animated.View entering={badgeEnter} style={styles.badge}>
          <Check size={44} strokeWidth={2.5} color={colors.text.onAccent} />
        </Animated.View>

        <View style={styles.title}>
          <AppText variant="h1" style={styles.center} accessibilityRole="header">
            {'Treino\nconcluído'}
          </AppText>
          <AppText variant="body" color={colors.text.secondary} style={styles.center}>
            {state.planName} · {formatDayShort(finishedAt)}
          </AppText>
        </View>

        <View style={styles.stats}>
          <View style={styles.statsRow}>
            <Stat label="Duração" value={formatMinutes(summary.durationMs)} />
            <Stat label="Séries" value={`${summary.done}/${summary.total}`} />
          </View>
          <View style={styles.statsRow}>
            <Stat label="Volume" value={`${formatInteger(summary.volumeKg)} kg`} />
            <Stat label="Exercícios" value={String(summary.exercisesDone)} />
          </View>
        </View>

        {summary.record && (
          <View
            style={styles.record}
            accessible
            accessibilityLabel={`Novo recorde: ${summary.record.exercise}, ${weight.format(summary.record.weightKg)}, ${weight.delta(summary.record.deltaKg)}`}>
            <View style={styles.trophy}>
              <Trophy size={22} strokeWidth={2} color={colors.text.onAccent} />
            </View>
            <View style={styles.recordText}>
              <AppText variant="small" color={colors.text.onInverseSecondary}>
                Novo recorde
              </AppText>
              <AppText variant="h3" color={colors.text.onInverse} numberOfLines={1}>
                {summary.record.exercise} · {weight.format(summary.record.weightKg)}
              </AppText>
            </View>
            <AppText variant="label" color={colors.accent.default} tabular>
              {weight.delta(summary.record.deltaKg)}
            </AppText>
          </View>
        )}
      </ScrollView>

      <ScrollEdgeFade bottomInset={insets.bottom} />

      <View style={[styles.footer, { bottom: insets.bottom + 16 }]}>
        <ButtonPrimary label="Salvar e voltar" onPress={backHome} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.bg.page,
  },
  content: {
    paddingHorizontal: space.screen,
    gap: 24,
    alignItems: 'center',
  },
  nav: {
    alignSelf: 'stretch',
    flexDirection: 'row',
    justifyContent: 'flex-end',
  },
  badge: {
    width: 96,
    height: 96,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.full,
    backgroundColor: colors.accent.default,
  },
  title: {
    gap: 8,
    alignItems: 'center',
  },
  center: {
    textAlign: 'center',
  },
  stats: {
    alignSelf: 'stretch',
    gap: 12,
  },
  statsRow: {
    flexDirection: 'row',
    gap: 12,
  },
  stat: {
    flex: 1,
    minWidth: 0,
    gap: 4,
    padding: 16,
    borderRadius: radius.card,
    backgroundColor: colors.bg.card,
  },
  record: {
    alignSelf: 'stretch',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    padding: 16,
    borderRadius: radius.card,
    backgroundColor: colors.bg.inverse,
  },
  trophy: {
    width: 48,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.inner,
    backgroundColor: colors.accent.default,
  },
  recordText: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  footer: {
    position: 'absolute',
    left: space.screen,
    right: space.screen,
  },
});
