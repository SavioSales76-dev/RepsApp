import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';
import { ChevronLeft, ChevronRight } from 'lucide-react-native';
import { Fragment, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppText } from '@/components/AppText';
import { PressableScale } from '@/components/PressableScale';
import { exportData } from '@/lib/exportData';
import { formatInteger, formatRest } from '@/lib/format';
import { updateSettings } from '@/db/actions';
import { useSettings } from '@/db/queries';
import { colors, radius, space } from '@/theme';

type Row = { label: string; value?: string; onPress: () => void; hint?: string };

/** Perfil (Figma 22:535): metas, preferências do treino e dados. Abre pelo avatar da Home. */
export default function Perfil() {
  const insets = useSafeAreaInsets();
  const s = useSettings();
  const [exporting, setExporting] = useState(false);

  const since = new Intl.DateTimeFormat('pt-BR', { month: 'long' }).format(s.createdAt);
  const edit = (campo: string) => router.push({ pathname: '/meta/[campo]', params: { campo } });

  const groups: { title: string; rows: Row[] }[] = [
    {
      title: 'Metas diárias',
      rows: [
        { label: 'Calorias', value: `${formatInteger(s.kcalGoal)} kcal`, onPress: () => edit('calorias') },
        { label: 'Proteína', value: `${formatInteger(s.proteinGoalG)} g`, onPress: () => edit('proteina') },
        { label: 'Treinos por semana', value: String(s.weeklyWorkoutGoal), onPress: () => edit('treinos') },
      ],
    },
    {
      title: 'Treino',
      rows: [
        { label: 'Descanso padrão', value: formatRest(s.defaultRestSeconds), onPress: () => edit('descanso') },
        {
          label: 'Unidade de peso',
          value: s.weightUnit,
          hint: `Toque para usar ${s.weightUnit === 'kg' ? 'lb' : 'kg'}`,
          onPress: () => {
            Haptics.selectionAsync();
            updateSettings({ weightUnit: s.weightUnit === 'kg' ? 'lb' : 'kg' });
          },
        },
      ],
    },
    {
      title: 'Dados',
      rows: [
        {
          label: 'Exportar dados',
          value: exporting ? 'Preparando…' : undefined,
          hint: 'Gera um arquivo JSON com fichas, treinos e refeições',
          onPress: async () => {
            if (exporting) return;
            setExporting(true);
            try {
              await exportData();
            } finally {
              setExporting(false);
            }
          },
        },
      ],
    },
  ];

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={[styles.content, { paddingTop: insets.top + 8, paddingBottom: insets.bottom + 40 }]}
      showsVerticalScrollIndicator={false}>
      <View style={styles.nav}>
        <PressableScale
          accessibilityRole="button"
          accessibilityLabel="Voltar para Hoje"
          onPress={() => (router.canGoBack() ? router.back() : router.navigate('/'))}
          style={styles.back}>
          <ChevronLeft size={22} strokeWidth={2} color={colors.text.primary} />
          <AppText variant="label">Hoje</AppText>
        </PressableScale>
      </View>

      <View style={styles.profile}>
        <View style={styles.avatar}>
          <AppText variant="number24Black" color={colors.text.onInverse}>
            {s.userName.charAt(0).toUpperCase()}
          </AppText>
        </View>
        <View style={styles.flex}>
          <AppText variant="h1" numberOfLines={1} accessibilityRole="header">
            {s.userName}
          </AppText>
          <AppText variant="small" color={colors.text.secondary}>
            Usando o Reps desde {since}
          </AppText>
        </View>
      </View>

      {groups.map((g) => (
        <View key={g.title} style={styles.section}>
          <AppText variant="small" color={colors.text.secondary} style={styles.sectionTitle}>
            {g.title}
          </AppText>
          <View style={styles.group}>
            {g.rows.map((r, i) => (
              <Fragment key={r.label}>
                {i > 0 && (
                  <View style={styles.separatorWrap}>
                    <View style={styles.separator} />
                  </View>
                )}
                <PressableScale
                  accessibilityRole="button"
                  accessibilityLabel={r.value ? `${r.label}, ${r.value}` : r.label}
                  accessibilityHint={r.hint}
                  onPress={r.onPress}
                  style={styles.row}>
                  <AppText variant="body" style={styles.flex} numberOfLines={1}>
                    {r.label}
                  </AppText>
                  {r.value != null && (
                    <AppText variant="body" color={colors.text.secondary} tabular>
                      {r.value}
                    </AppText>
                  )}
                  <ChevronRight size={18} strokeWidth={1.75} color={colors.text.secondary} />
                </PressableScale>
              </Fragment>
            ))}
          </View>
        </View>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.bg.page,
  },
  content: {
    gap: 24,
    paddingHorizontal: space.screen,
  },
  flex: {
    flex: 1,
  },
  nav: {
    flexDirection: 'row',
  },
  back: {
    height: 44,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    paddingLeft: 8,
    paddingRight: 16,
    borderRadius: radius.full,
    backgroundColor: colors.bg.card,
  },
  profile: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
  },
  avatar: {
    width: 72,
    height: 72,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.full,
    backgroundColor: colors.bg.inverse,
  },
  section: {
    gap: 8,
  },
  sectionTitle: {
    paddingLeft: 16,
  },
  group: {
    borderRadius: radius.card,
    borderCurve: 'continuous',
    backgroundColor: colors.bg.card,
    overflow: 'hidden',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    minHeight: 54,
    paddingVertical: 15,
    paddingLeft: 16,
    paddingRight: 12,
  },
  separatorWrap: {
    paddingLeft: 16,
  },
  separator: {
    height: 1,
    backgroundColor: colors.border.hairline,
  },
});
