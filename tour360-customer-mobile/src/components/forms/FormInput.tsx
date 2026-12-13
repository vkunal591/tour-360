import React from 'react';
import { Control, Controller, FieldError, FieldValues, Path } from 'react-hook-form';
import { StyleSheet, Text, TextInput, TextInputProps, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useAppTheme } from '../../theme/ThemeProvider';

interface FormInputProps<T extends FieldValues> extends TextInputProps {
  control: Control<T>;
  name: Path<T>;
  label: string;
  error?: FieldError;
  required?: boolean;
}

export function FormInput<T extends FieldValues>({
  control,
  name,
  label,
  error,
  required,
  ...inputProps
}: FormInputProps<T>) {
  const { colors } = useAppTheme();
  const { t } = useTranslation();

  return (
    <View style={styles.wrapper}>
      <Text style={[styles.label, { color: colors.textPrimary }]}>
        {label}
        {required ? <Text style={{ color: colors.danger }}> *</Text> : null}
      </Text>
      <Controller
        control={control}
        name={name}
        render={({ field: { onChange, onBlur, value } }) => (
          <TextInput
            value={value ? String(value) : ''}
            onChangeText={onChange}
            onBlur={onBlur}
            placeholderTextColor={colors.textMuted}
            style={[
              styles.input,
              {
                backgroundColor: colors.bgSurface,
                color: colors.textPrimary,
                borderColor: error ? colors.danger : colors.borderDefault,
              },
            ]}
            {...inputProps}
          />
        )}
      />
      {error?.message ? (
        <Text style={[styles.error, { color: colors.danger }]}>{t(error.message)}</Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: { marginBottom: 14 },
  label: { fontSize: 13, fontWeight: '600', marginBottom: 6 },
  input: {
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 11,
    fontSize: 14,
  },
  error: { fontSize: 12, marginTop: 4, fontWeight: '500' },
});
