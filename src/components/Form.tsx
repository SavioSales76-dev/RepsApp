import * as Haptics from 'expo-haptics';
import { Minus, Plus, type LucideIcon } from 'lucide-react-native';
import { useEffect, useRef, type ComponentRef, type ReactNode } from 'react';
import { StyleSheet, TextInput, View, type StyleProp, type TextInputProps, type ViewStyle } from 'react-native';

import { colors, radius, typography } from '@/theme';

import { AppText } from './AppText';
import { PressableScale } from './PressableScale';

export type InputRef = ComponentRef<typeof TextInput>;

/** Rótulo pequeno em cima do controle. */
export function Field({ label, children, style }: { label: string; children: ReactNode; style?: StyleProp<ViewStyle> }) {
  return (
    <View style={[styles.field, style]}>
      <AppText variant="small" color={colors.text.secondary}>
        {label}
      </AppText>
      {children}
    </View>
  );
}

/** Campo de texto de 52 em bg/page, raio de campo. `bare` tira o fundo (para compor com ícone). */
export function Input({ bare, style, ref, ...props }: TextInputProps & { bare?: boolean; ref?: React.Ref<InputRef> }) {
  return (
    <TextInput
      ref={ref}
      placeholderTextColor={colors.text.secondary}
      selectionColor={colors.accent.strong}
      cursorColor={colors.accent.strong}
      underlineColorAndroid="transparent"
      style={[typography.body, styles.text, !bare && styles.input, style]}
      {...props}
    />
  );
}

/** Segurar o − ou o + repete depois disso, a cada REPEAT_MS. */
const HOLD_MS = 400;
const REPEAT_MS = 70;

type StepperRowProps = {
  label: string;
  /** Valor já formatado ("3", "62,5 kg", "1:30 min"). */
  display: string;
  canDecrease: boolean;
  canIncrease: boolean;
  onStep: (dir: -1 | 1) => void;
};

/**
 * Linha em pílula (altura 56, padding 6) com rótulo, − valor +. Os botões de 44 ficam com raio
 * concêntrico. Segurar acelera, para cargas altas não exigirem dezenas de toques.
 */
export function StepperRow({ label, display, canDecrease, canIncrease, onStep }: StepperRowProps) {
  return (
    <View style={styles.stepper}>
      <AppText variant="body" style={styles.stepperLabel} numberOfLines={1}>
        {label}
      </AppText>
      <RepeatButton icon={Minus} label={`Diminuir ${label.toLowerCase()}`} disabled={!canDecrease} onStep={() => onStep(-1)} />
      <AppText variant="label" tabular style={styles.stepperValue} numberOfLines={1} accessibilityLiveRegion="polite">
        {display}
      </AppText>
      <RepeatButton icon={Plus} label={`Aumentar ${label.toLowerCase()}`} disabled={!canIncrease} onStep={() => onStep(1)} />
    </View>
  );
}

function RepeatButton({
  icon: Icon,
  label,
  disabled,
  onStep,
}: {
  icon: LucideIcon;
  label: string;
  disabled: boolean;
  onStep: () => void;
}) {
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  // A repetição chama sempre a versão mais nova (o valor muda a cada passo).
  const latest = useRef(onStep);
  useEffect(() => {
    latest.current = onStep;
  });

  const stop = () => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
  };
  useEffect(() => stop, []);

  const step = () => {
    Haptics.selectionAsync();
    latest.current();
  };
  const repeat = () => {
    step();
    timer.current = setTimeout(repeat, REPEAT_MS);
  };

  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={step}
      onLongPress={() => {
        timer.current = setTimeout(repeat, 0);
      }}
      delayLongPress={HOLD_MS}
      onPressOut={stop}
      style={styles.round}>
      <Icon size={20} strokeWidth={2.25} color={disabled ? colors.text.secondary : colors.text.primary} />
    </PressableScale>
  );
}

/** Ação de apagar no fim de uma folha: só texto, em accent/strong (sobre bg/card passa no AA). */
export function DestructiveButton({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <PressableScale accessibilityRole="button" onPress={onPress} style={styles.destructive}>
      <AppText variant="label" color={colors.accent.strong}>
        {label}
      </AppText>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  field: {
    gap: 6,
  },
  text: {
    color: colors.text.primary,
    padding: 0,
    // Sem contorno de foco do navegador no web.
    outlineStyle: 'none',
  } as object,
  input: {
    height: 52,
    paddingHorizontal: 16,
    borderRadius: radius.field,
    backgroundColor: colors.bg.page,
  },
  stepper: {
    height: 56,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingLeft: 20,
    paddingRight: 6,
    borderRadius: radius.full,
    backgroundColor: colors.bg.page,
  },
  stepperLabel: {
    flex: 1,
  },
  stepperValue: {
    minWidth: 76,
    textAlign: 'center',
  },
  round: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.full,
    backgroundColor: colors.bg.card,
  },
  destructive: {
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'center',
    paddingHorizontal: 16,
  },
});
