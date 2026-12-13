import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useTranslation } from 'react-i18next';
import { LoginFormValues, TOAST_KEYS, loginSchema } from '@tour360/shared-contracts';
import { FormInput } from '../../components/forms/FormInput';
import { useToastStore } from '../../store/useToastStore';
import { useAppTheme } from '../../theme/ThemeProvider';

export function LoginScreen({ onAuthenticated }: { onAuthenticated?: () => void }) {
  const { colors } = useAppTheme();
  const { t } = useTranslation();
  const showToast = useToastStore((s) => s.showToast);

  const {
    control,
    setValue,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
  });

  const onSubmit = (_values: LoginFormValues) => {
    showToast('success', t(TOAST_KEYS.AUTH_LOGIN_SUCCESS));
    onAuthenticated?.();
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.bgCanvas }]}>
      <Text style={[styles.title, { color: colors.textPrimary }]}>{t('auth.login')}</Text>
      <Text style={[styles.subtitle, { color: colors.textMuted }]}>{t('common.tagline')}</Text>

      <FormInput
        control={control}
        name="email"
        label="Email"
        keyboardType="email-address"
        autoCapitalize="none"
        placeholder="customer@tour360.com"
        error={errors.email}
        required
      />

      <FormInput
        control={control}
        name="password"
        label="Password"
        secureTextEntry
        placeholder="••••••••"
        error={errors.password}
        required
      />

      <TouchableOpacity
        onPress={handleSubmit(onSubmit)}
        style={[styles.button, { backgroundColor: colors.primary }]}
      >
        <Text style={[styles.buttonText, { color: colors.onPrimary }]}>{t('auth.login')}</Text>
      </TouchableOpacity>

      {__DEV__ && (
        <View
          style={[
            styles.devBox,
            { backgroundColor: colors.bgSurface, borderColor: colors.borderDefault },
          ]}
        >
          <Text style={[styles.devLabel, { color: colors.primary }]}>
            Development Quick Login
          </Text>
          <Text style={{ color: colors.textMuted, fontSize: 12 }}>
            customer@tour360.com · Tour360User#2026
          </Text>
          <TouchableOpacity
            onPress={() => {
              setValue('email', 'customer@tour360.com');
              setValue('password', 'Tour360User#2026');
            }}
            style={[styles.devBtn, { borderColor: colors.primary }]}
          >
            <Text style={{ color: colors.primary, fontSize: 12, fontWeight: '700' }}>
              Fill Demo Credentials
            </Text>
          </TouchableOpacity>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 24, justifyContent: 'center' },
  title: { fontSize: 26, fontWeight: '700' },
  subtitle: { fontSize: 14, marginTop: 4, marginBottom: 24 },
  button: {
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
    marginTop: 8,
  },
  buttonText: { fontSize: 15, fontWeight: '700' },
  devBox: {
    marginTop: 20,
    borderWidth: 1,
    borderRadius: 12,
    padding: 14,
    gap: 8,
  },
  devLabel: { fontSize: 12, fontWeight: '700' },
  devBtn: {
    borderWidth: 1,
    borderRadius: 8,
    paddingVertical: 8,
    alignItems: 'center',
  },
});
