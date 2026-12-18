import { Inter_400Regular } from '@expo-google-fonts/inter/400Regular';
import { Inter_600SemiBold } from '@expo-google-fonts/inter/600SemiBold';
import { Unbounded_600SemiBold } from '@expo-google-fonts/unbounded/600SemiBold';
import { Unbounded_700Bold } from '@expo-google-fonts/unbounded/700Bold';
import { Unbounded_900Black } from '@expo-google-fonts/unbounded/900Black';

/**
 * Um fontFamily por peso: no Android, fontWeight não funciona com fonte customizada.
 * Os arquivos vão no bundle do app (funciona offline).
 */
export const fontFamily = {
  unboundedBlack: 'Unbounded-Black',
  unboundedBold: 'Unbounded-Bold',
  unboundedSemiBold: 'Unbounded-SemiBold',
  interRegular: 'Inter-Regular',
  interSemiBold: 'Inter-SemiBold',
} as const;

export const fontAssets = {
  [fontFamily.unboundedBlack]: Unbounded_900Black,
  [fontFamily.unboundedBold]: Unbounded_700Bold,
  [fontFamily.unboundedSemiBold]: Unbounded_600SemiBold,
  [fontFamily.interRegular]: Inter_400Regular,
  [fontFamily.interSemiBold]: Inter_600SemiBold,
};
