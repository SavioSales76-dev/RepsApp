import { ArrowRight } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';

import { colors, radius, space } from '@/theme';

import { AppText } from './AppText';
import { ButtonPrimary } from './ButtonPrimary';
import { SetProgress } from './SetProgress';

type NextSet = {
  exercise: string;
  scheme: string;
  weightLabel: string;
};

type Props = {
  title: string;
  done: number;
  total: number;
  nextSet?: NextSet;
  actionLabel: string;
  onAction?: () => void;
};

/** Card principal da Hoje (Figma 12:11). Raio 46, padding 20: o botão interno é pílula de 52 (raio 26). */
export function TodayWorkoutCard({ title, done, total, nextSet, actionLabel, onAction }: Props) {
  return (
    <View style={styles.root}>
      <View style={styles.title}>
        <AppText variant="small" color={colors.text.onInverseSecondary}>
          Treino de hoje
        </AppText>
        <AppText variant="h2" color={colors.text.onInverse} numberOfLines={1}>
          {title}
        </AppText>
      </View>

      <View style={styles.progressRow}>
        <SetProgress done={done} total={total} />
        <AppText variant="number24Black" color={colors.text.onInverse} tabular>
          <AppText variant="number24Black" color={colors.accent.default} tabular>
            {done}
          </AppText>
          /{total}
        </AppText>
      </View>

      {nextSet && (
        <View style={styles.nextSet}>
          <View style={styles.nextSetText}>
            <AppText variant="small" color={colors.text.onInverseSecondary}>
              Próxima série
            </AppText>
            <AppText variant="h3" color={colors.text.onInverse} numberOfLines={1}>
              {nextSet.exercise} · {nextSet.scheme}
            </AppText>
          </View>
          <AppText variant="h3" color={colors.accent.default} tabular>
            {nextSet.weightLabel}
          </AppText>
        </View>
      )}

      <ButtonPrimary label={actionLabel} tamanho="medio" iconeDireita={ArrowRight} onPress={onAction} />
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    gap: 16,
    paddingTop: 24,
    paddingBottom: space.heroPadding,
    paddingHorizontal: space.heroPadding,
    borderRadius: radius.hero,
    borderWidth: 1,
    borderColor: colors.border.hairlineInverse,
    backgroundColor: colors.bg.inverse,
  },
  title: {
    gap: 4,
  },
  progressRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  nextSet: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderRadius: radius.tile,
    backgroundColor: colors.fill.inverseSubtle,
  },
  nextSetText: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
});
