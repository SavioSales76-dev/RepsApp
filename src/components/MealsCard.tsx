import { router } from 'expo-router';
import { useState, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { formatInteger, formatTime } from '@/lib/format';
import type { Meal } from '@/db/queries';
import { colors, radius, space } from '@/theme';

import { AppText } from './AppText';
import { EmptyMealRow } from './EmptyRow';
import { MealRow } from './MealRow';
import { Reveal } from './Reveal';

type Props = {
  title: string;
  /** Texto ou link à direita do título. */
  accessory?: ReactNode;
  meals: Meal[];
  /** Sem refeições, mostra o esqueleto de uma linha com este botão de adicionar. */
  onAdd?: () => void;
};

/**
 * Card com a lista de refeições de um dia, separadores a partir do texto.
 * As refeições que já estavam ao abrir aparecem paradas; as registradas depois entram com
 * transição. Para trocar de dia, remonte o card (`key`). Tocar numa refeição abre a edição.
 */
export function MealsCard({ title, accessory, meals, onAdd }: Props) {
  const [initialIds] = useState(() => new Set(meals.map((m) => m.id)));
  return (
    <View style={styles.root}>
      <View style={styles.header}>
        <AppText variant="h3">{title}</AppText>
        {accessory}
      </View>

      {meals.length === 0 &&
        (onAdd ? (
          <EmptyMealRow onAdd={onAdd} />
        ) : (
          <AppText variant="small" color={colors.text.secondary}>
            Nenhuma refeição registrada.
          </AppText>
        ))}

      {meals.map((meal, i) => {
        return (
          <Reveal key={meal.id} animate={!initialIds.has(meal.id)} style={styles.item}>
            {i > 0 && (
              <View style={styles.separator}>
                <View style={styles.separatorLine} />
              </View>
            )}
            <MealRow
              name={meal.name}
              detail={formatTime(new Date(meal.eatenAt))}
              kcalLabel={`${formatInteger(meal.kcal)} kcal`}
              onPress={() => router.push({ pathname: '/refeicao/nova', params: { id: String(meal.id) } })}
            />
          </Reveal>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    gap: 12,
    padding: space.cardPadding,
    borderRadius: radius.card,
    backgroundColor: colors.bg.card,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  item: {
    gap: 12,
  },
  separator: {
    paddingLeft: 56,
  },
  separatorLine: {
    height: 1,
    backgroundColor: colors.border.hairline,
  },
});
