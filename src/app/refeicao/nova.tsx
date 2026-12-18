import * as Haptics from 'expo-haptics';
import { router, useLocalSearchParams } from 'expo-router';
import { Clock } from 'lucide-react-native';
import { useRef, useState, type ComponentRef } from 'react';
import { ScrollView, StyleSheet, TextInput, View, type TextInputProps } from 'react-native';

import { AppText } from '@/components/AppText';
import { ButtonPrimary } from '@/components/ButtonPrimary';
import { PressableScale } from '@/components/PressableScale';
import { Sheet } from '@/components/Sheet';
import { Switch } from '@/components/Switch';
import { formatTime } from '@/lib/format';
import { byUse, useMealsStore } from '@/stores/mealsStore';
import { colors, radius, typography } from '@/theme';

/** "16:00" → minutos do dia; `null` se inválido. */
function parseTime(text: string) {
  const m = /^(\d{1,2}):?(\d{2})$/.exec(text.trim());
  if (!m) return null;
  const h = Number(m[1]);
  const min = Number(m[2]);
  return h < 24 && min < 60 ? h * 60 + min : null;
}

/** Digitando só números, põe os dois-pontos sozinho: "1600" → "16:00". */
function maskTime(text: string) {
  const digits = text.replace(/\D/g, '').slice(0, 4);
  return digits.length <= 2 ? digits : `${digits.slice(0, -2)}:${digits.slice(-2)}`;
}

/** Largura média de um dígito em Unbounded Bold 24. */
const DIGIT_WIDTH = 19;

type InputRef = ComponentRef<typeof TextInput>;

const onlyDigits = (text: string) => text.replace(/\D/g, '').slice(0, 4);

/**
 * Folha "Nova refeição" (Figma 28:324). Abre de três jeitos:
 * - `pendente`: registra uma refeição prevista (nome e horário já preenchidos);
 * - `dia`: nova refeição no dia escolhido em Refeições;
 * - sem parâmetros: hoje, agora.
 */
export default function NovaRefeicao() {
  const params = useLocalSearchParams<{ pendente?: string; dia?: string }>();
  const meals = useMealsStore((s) => s.meals);
  const frequent = useMealsStore((s) => s.frequent);
  const saveMeal = useMealsStore((s) => s.saveMeal);

  // Só lê os parâmetros na abertura.
  const [initial] = useState(() => {
    const pending = params.pendente ? meals.find((m) => m.id === params.pendente && m.kcal == null) : undefined;
    const now = new Date();
    const day = pending ? new Date(pending.eatenAt) : params.dia ? new Date(Number(params.dia)) : now;
    if (!pending) day.setHours(now.getHours(), now.getMinutes(), 0, 0);
    return { pending, day };
  });

  const [frequentId, setFrequentId] = useState<string | null>(null);
  const [name, setName] = useState(initial.pending?.name ?? '');
  const [time, setTime] = useState(formatTime(initial.day));
  const [kcal, setKcal] = useState('');
  const [protein, setProtein] = useState('');
  const [saveAsFrequent, setSaveAsFrequent] = useState(false);

  const timeRef = useRef<InputRef>(null);
  const kcalRef = useRef<InputRef>(null);
  const proteinRef = useRef<InputRef>(null);

  const chosen = frequent.find((f) => f.id === frequentId);
  // Escolheu uma frequente e depois mudou algo: deixa de contar como uso dela.
  const stillChosen =
    chosen != null && chosen.name === name && String(chosen.kcal) === kcal && String(chosen.proteinG) === protein;
  const isAlreadyFrequent = frequent.some((f) => f.name.toLocaleLowerCase('pt-BR') === name.trim().toLocaleLowerCase('pt-BR'));

  const minutes = parseTime(time);
  const canSave = name.trim().length > 0 && kcal.length > 0 && minutes != null;

  const pickFrequent = (id: string) => {
    const f = frequent.find((x) => x.id === id);
    if (!f) return;
    Haptics.selectionAsync();
    setFrequentId(id);
    // Prevista sem nome próprio ("Lanche da tarde") ganha o nome da frequente.
    setName(f.name);
    setKcal(String(f.kcal));
    setProtein(String(f.proteinG));
  };

  const save = () => {
    if (!canSave || minutes == null) return;
    const eatenAt = new Date(initial.day);
    eatenAt.setHours(Math.floor(minutes / 60), minutes % 60, 0, 0);
    saveMeal({
      name: name.trim(),
      eatenAt: eatenAt.getTime(),
      kcal: Number(kcal),
      proteinG: Number(protein || 0),
      pendingId: initial.pending?.id,
      frequentId: stillChosen ? chosen.id : undefined,
      saveAsFrequent: saveAsFrequent && !stillChosen && !isAlreadyFrequent,
    });
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    router.back();
  };

  return (
    <Sheet title="Nova refeição" gap={18}>
      {frequent.length > 0 && (
        <View style={styles.field}>
          <AppText variant="small" color={colors.text.secondary}>
            Usar frequente
          </AppText>
          {/* Chips correm até a borda da folha (margem negativa = padding de 24). */}
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            style={styles.chipsScroll}
            contentContainerStyle={styles.chips}>
            {byUse(frequent).map((f) => {
              const active = stillChosen && f.id === frequentId;
              return (
                <PressableScale
                  key={f.id}
                  accessibilityRole="button"
                  accessibilityState={{ selected: active }}
                  accessibilityHint={`${f.kcal} kcal, ${f.proteinG} g de proteína`}
                  hitSlop={4}
                  onPress={() => pickFrequent(f.id)}
                  style={[styles.chip, active && styles.chipActive]}>
                  <AppText variant="label" color={active ? colors.text.onInverse : colors.text.primary} numberOfLines={1}>
                    {f.name}
                  </AppText>
                </PressableScale>
              );
            })}
          </ScrollView>
        </View>
      )}

      <Field label="Nome">
        <Input
          value={name}
          onChangeText={setName}
          placeholder="Ex.: Almoço"
          autoCapitalize="sentences"
          returnKeyType="next"
          submitBehavior="submit"
          onSubmitEditing={() => kcalRef.current?.focus()}
        />
      </Field>

      <Field label="Horário">
        <PressableScale accessibilityRole="none" onPress={() => timeRef.current?.focus()} style={[styles.input, styles.row]}>
          <Input
            ref={timeRef}
            value={time}
            onChangeText={(t) => setTime(maskTime(t))}
            keyboardType="number-pad"
            placeholder="00:00"
            maxLength={5}
            accessibilityLabel="Horário"
            style={styles.flex}
            bare
          />
          <Clock size={20} strokeWidth={1.75} color={colors.text.secondary} />
        </PressableScale>
      </Field>

      <View style={styles.macros}>
        <Field label="Calorias" style={styles.flex}>
          <BigNumber inputRef={kcalRef} value={kcal} unit="kcal" label="Calorias" onChange={(t) => setKcal(onlyDigits(t))} onSubmit={() => proteinRef.current?.focus()} />
        </Field>
        <Field label="Proteína" style={styles.flex}>
          <BigNumber inputRef={proteinRef} value={protein} unit="g" label="Proteína" onChange={(t) => setProtein(onlyDigits(t))} />
        </Field>
      </View>

      {!stillChosen && !isAlreadyFrequent && (
        <View style={styles.toggle}>
          <View style={styles.flex}>
            <AppText variant="body">Salvar como frequente</AppText>
            <AppText variant="small" color={colors.text.secondary}>
              Aparece em Frequentes para registrar com 1 toque
            </AppText>
          </View>
          <Switch value={saveAsFrequent} onValueChange={setSaveAsFrequent} accessibilityLabel="Salvar como frequente" />
        </View>
      )}

      <ButtonPrimary label="Salvar refeição" tamanho="medio" disabled={!canSave} onPress={save} />
    </Sheet>
  );
}

function Field({ label, children, style }: { label: string; children: React.ReactNode; style?: object }) {
  return (
    <View style={[styles.field, style]}>
      <AppText variant="small" color={colors.text.secondary}>
        {label}
      </AppText>
      {children}
    </View>
  );
}

function Input({ bare, style, ref, ...props }: TextInputProps & { bare?: boolean; ref?: React.Ref<InputRef> }) {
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

/** Campo de 64 com número grande em Unbounded e a unidade ao lado. */
function BigNumber({
  inputRef,
  value,
  unit,
  label,
  onChange,
  onSubmit,
}: {
  inputRef: React.RefObject<InputRef | null>;
  value: string;
  unit: string;
  label: string;
  onChange: (t: string) => void;
  onSubmit?: () => void;
}) {
  return (
    <PressableScale accessibilityRole="none" onPress={() => inputRef.current?.focus()} style={[styles.input, styles.big]}>
      <TextInput
        ref={inputRef}
        value={value}
        onChangeText={onChange}
        keyboardType="number-pad"
        placeholder="0"
        placeholderTextColor={colors.text.secondary}
        selectionColor={colors.accent.strong}
        cursorColor={colors.accent.strong}
        underlineColorAndroid="transparent"
        accessibilityLabel={`${label} em ${unit}`}
        returnKeyType={onSubmit ? 'next' : 'done'}
        onSubmitEditing={onSubmit}
        // Largura pelo número de dígitos: a unidade fica colada ao número, como no Figma.
        style={[typography.number24Bold, styles.text, { width: Math.max(1, value.length) * DIGIT_WIDTH + 4 }]}
      />
      <AppText variant="small" color={colors.text.secondary}>
        {unit}
      </AppText>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  field: {
    gap: 6,
  },
  chipsScroll: {
    marginHorizontal: -24,
    marginTop: 2,
  },
  chips: {
    gap: 8,
    paddingHorizontal: 24,
  },
  chip: {
    height: 36,
    justifyContent: 'center',
    paddingHorizontal: 14,
    borderRadius: radius.full,
    backgroundColor: colors.bg.page,
  },
  chipActive: {
    backgroundColor: colors.bg.inverse,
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
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  macros: {
    flexDirection: 'row',
    gap: 12,
  },
  big: {
    height: 64,
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 6,
    paddingTop: 17,
  },
  toggle: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 4,
  },
});
