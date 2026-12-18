import { Text, type TextProps } from 'react-native';

import { colors, tabularNums, typography, type TypographyVariant } from '@/theme';

type Props = TextProps & {
  variant?: TypographyVariant;
  color?: string;
  tabular?: boolean;
};

export function AppText({ variant = 'body', color = colors.text.primary, tabular, style, ...rest }: Props) {
  return <Text {...rest} style={[typography[variant], { color }, tabular && tabularNums, style]} />;
}
