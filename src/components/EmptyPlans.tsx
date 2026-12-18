import { router } from 'expo-router';
import { Plus } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';

import { colors, radius, space } from '@/theme';

import { AppText } from './AppText';
import { ButtonPrimary } from './ButtonPrimary';

/**
 * Estado vazio sem fichas (Hoje e Treinos). Raio 46 com padding 20: a pílula de 52 dentro
 * fica concêntrica, como no card do treino.
 */
export function EmptyPlans() {
  return (
    <View style={styles.root}>
      <View style={styles.text}>
        <AppText variant="h3">Nenhuma ficha</AppText>
        <AppText variant="small" color={colors.text.secondary}>
          Monte sua primeira ficha com os exercícios que você faz.
        </AppText>
      </View>
      <ButtonPrimary
        label="Criar ficha"
        tamanho="medio"
        iconeEsquerda={Plus}
        onPress={() => router.push('/ficha/editar')}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    gap: 16,
    padding: space.heroPadding,
    borderRadius: radius.hero,
    backgroundColor: colors.bg.card,
  },
  text: {
    gap: 4,
  },
});
