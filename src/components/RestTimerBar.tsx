import { Timer } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';
import Animated, { FadeOut, Keyframe } from 'react-native-reanimated';

import { colors, motion, radius } from '@/theme';

import { AppText } from './AppText';
import { PressableScale } from './PressableScale';

type Props = {
  remainingLabel: string;
  bottomInset: number;
  onSkip: () => void;
};

const enter = new Keyframe({
  0: { opacity: 0, transform: [{ translateY: 16 }, { scale: 0.95 }] },
  100: { opacity: 1, transform: [{ translateY: 0 }, { scale: 1 }], easing: motion.easeOut },
}).duration(280);

/** Barra flutuante de descanso (Figma 30:594). Raio 32, padding 8 → botão "Pular" raio 24. */
export function RestTimerBar({ remainingLabel, bottomInset, onSkip }: Props) {
  return (
    <Animated.View entering={enter} exiting={FadeOut.duration(160)} style={[styles.root, { bottom: bottomInset + 16 }]}>
      <View style={styles.left} accessible accessibilityLiveRegion="polite" accessibilityLabel={`Descanso, ${remainingLabel}`}>
        <Timer size={22} strokeWidth={2} color={colors.accent.default} />
        <View>
          <AppText variant="small" color={colors.text.onInverseSecondary}>
            Descanso
          </AppText>
          <AppText variant="number24Bold" color={colors.text.onInverse} tabular>
            {remainingLabel}
          </AppText>
        </View>
      </View>
      <PressableScale accessibilityRole="button" onPress={onSkip} style={styles.skip}>
        <AppText variant="label" color={colors.text.onInverse}>
          Pular
        </AppText>
      </PressableScale>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  root: {
    position: 'absolute',
    left: 16,
    right: 16,
    height: 64,
    paddingLeft: 20,
    paddingRight: 8,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderRadius: radius.bar,
    borderWidth: 1,
    borderColor: colors.border.hairlineInverse,
    backgroundColor: colors.bg.inverse,
    boxShadow: '0px 12px 32px -4px rgba(0,0,0,0.18), 0px 1px 2px rgba(0,0,0,0.08)',
  },
  left: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  skip: {
    height: 48,
    paddingHorizontal: 20,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.inner,
    backgroundColor: colors.fill.inverseActive,
  },
});
