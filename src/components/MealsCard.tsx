import { Fragment, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { formatInteger, formatTime } from '@/lib/format';
import type { Meal } from '@/db/queries';
import { colors, radius, space } from '@/theme';

import { AppText } from './AppText';
import { MealRow } from './MealRow';

type Props = {
  title: string;
  /** Texto ou link à direita do título. */
  accessory?: ReactNode;
  meals: Meal[];
};

/** Card com a lista de refeições de um dia, separadores a partir do texto. */
export function MealsCard({ title, accessory, meals }: Props) {
  return (
    <View style={styles.root}>
      <View style={styles.header}>
        <AppText variant="h3">{title}</AppText>
        {accessory}
      </View>

      {meals.length === 0 && (
        <AppText variant="small" color={colors.text.secondary}>
          Nenhuma refeição registrada.
        </AppText>
      )}

      {meals.map((meal, i) => {
        return (
          <Fragment key={meal.id}>
            {i > 0 && (
              <View style={styles.separator}>
                <View style={styles.separatorLine} />
              </View>
            )}
            <MealRow
              name={meal.name}
              detail={formatTime(new Date(meal.eatenAt))}
              kcalLabel={`${formatInteger(meal.kcal)} kcal`}
            />
          </Fragment>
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
  separator: {
    paddingLeft: 56,
  },
  separatorLine: {
    height: 1,
    backgroundColor: colors.border.hairline,
  },
});
