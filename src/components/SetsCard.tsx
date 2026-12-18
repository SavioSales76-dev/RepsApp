import { Check } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';

import { colors, radius } from '@/theme';

import { AppText } from './AppText';

export type SetRowStatus = 'done' | 'current' | 'pending';

export type SetRowData = {
  index: number;
  status: SetRowStatus;
  /** "Agora", "Próxima", "Feita", "Pendente" */
  statusLabel: string;
  detail: string;
};

function StatusDot({ status }: { status: SetRowStatus }) {
  if (status === 'done') {
    return (
      <View style={[styles.dot, styles.dotDone]}>
        <Check size={16} strokeWidth={3} color={colors.text.onAccent} />
      </View>
    );
  }
  return <View style={[styles.dot, status === 'current' ? styles.dotCurrent : styles.dotPending]} />;
}

/** Lista de séries do exercício atual. */
export function SetsCard({ rows }: { rows: SetRowData[] }) {
  return (
    <View style={styles.root}>
      <AppText variant="h3">Séries</AppText>
      {rows.map((row) => (
        <View
          key={row.index}
          style={styles.row}
          accessible
          accessibilityLabel={`Série ${row.index + 1}, ${row.statusLabel}, ${row.detail}`}>
          <StatusDot status={row.status} />
          <View style={styles.text}>
            <AppText variant="label">Série {row.index + 1}</AppText>
            {/* Texto laranja pequeno sobre branco usa accent/strong (contraste AA). */}
            <AppText variant="small" color={row.status === 'current' ? colors.accent.strong : colors.text.secondary}>
              {row.statusLabel}
            </AppText>
          </View>
          <AppText variant="label" tabular color={row.status === 'pending' ? colors.text.secondary : colors.text.primary}>
            {row.detail}
          </AppText>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    gap: 14,
    padding: 16,
    borderRadius: radius.card,
    backgroundColor: colors.bg.card,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  text: {
    flex: 1,
    minWidth: 0,
  },
  dot: {
    width: 28,
    height: 28,
    borderRadius: radius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dotDone: {
    backgroundColor: colors.accent.default,
  },
  dotCurrent: {
    borderWidth: 2,
    borderColor: colors.accent.default,
  },
  dotPending: {
    backgroundColor: colors.bg.page,
  },
});
