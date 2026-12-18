import { StyleSheet, View } from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';

import { colors } from '@/theme';

type Props = {
  bottomInset: number;
  height?: number;
};

/** Degradê do bg/page na base da tela, por baixo de controles flutuantes. */
export function ScrollEdgeFade({ bottomInset, height = 150 }: Props) {
  return (
    <View pointerEvents="none" style={[styles.root, { height: height + bottomInset }]}>
      <Svg width="100%" height="100%">
        <Defs>
          <LinearGradient id="scroll-edge-fade" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={colors.bg.page} stopOpacity={0} />
            <Stop offset="0.55" stopColor={colors.bg.page} stopOpacity={1} />
            <Stop offset="1" stopColor={colors.bg.page} stopOpacity={1} />
          </LinearGradient>
        </Defs>
        <Rect width="100%" height="100%" fill="url(#scroll-edge-fade)" />
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
  },
});
