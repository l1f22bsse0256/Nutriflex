import { Ionicons } from '@expo/vector-icons';
import { StyleSheet, TextInput, View, type KeyboardTypeOptions } from 'react-native';
import { RF, RS, RV } from '../theme/responsive';
import { theme } from '../theme';

export function InputField({
  icon,
  placeholder,
  value,
  onChangeText,
  secureTextEntry,
  autoCapitalize,
  keyboardType,
  maxLength,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  placeholder: string;
  value?: string;
  onChangeText?: (t: string) => void;
  secureTextEntry?: boolean;
  autoCapitalize?: 'none' | 'sentences' | 'words' | 'characters';
  keyboardType?: KeyboardTypeOptions;
  maxLength?: number;
}) {
  return (
    <View style={styles.wrap}>
      <View style={styles.iconBox}>
        <Ionicons name={icon} size={20} color={theme.colors.primary} />
      </View>
      <TextInput
        style={styles.input}
        placeholder={placeholder}
        placeholderTextColor={theme.colors.textMuted}
        value={value}
        onChangeText={onChangeText}
        secureTextEntry={secureTextEntry}
        autoCapitalize={autoCapitalize}
        keyboardType={keyboardType}
        maxLength={maxLength}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.lg,
    borderWidth: 1.5,
    borderColor: theme.colors.border,
    marginBottom: theme.spacing.md,
    ...theme.shadow.sm,
  },
  iconBox: {
    width: RS(48),
    height: RV(52),
    alignItems: 'center',
    justifyContent: 'center',
    borderRightWidth: 1,
    borderRightColor: theme.colors.borderLight,
  },
  input: {
    flex: 1,
    fontSize: RF(16),
    color: theme.colors.text,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: RS(14),
  },
});
