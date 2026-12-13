import React from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import {
  SUPPORTED_CURRENCY_CODES,
  SUPPORTED_LANGUAGES,
  THEME_MODES,
  TOAST_KEYS,
} from '@tour360/shared-contracts';
import { usePreferencesStore } from '../../store/usePreferencesStore';
import { useToastStore } from '../../store/useToastStore';
import { useAppTheme } from '../../theme/ThemeProvider';

export function ProfileScreen() {
  const { colors, mode, setMode } = useAppTheme();
  const { t } = useTranslation();
  const { language, currency, setLanguage, setCurrency } = usePreferencesStore();
  const showToast = useToastStore((s) => s.showToast);

  return (
    <ScrollView style={[styles.root, { backgroundColor: colors.bgCanvas }]} contentContainerStyle={styles.content}>
      <Text style={[styles.heading, { color: colors.textPrimary }]}>{t('nav.profile')}</Text>

      <View style={[styles.section, { backgroundColor: colors.bgSurface, borderColor: colors.borderDefault }]}>
        <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>{t('common.theme.label')}</Text>
        <View style={styles.pillRow}>
          {THEME_MODES.map((m) => (
            <TouchableOpacity
              key={m}
              onPress={() => {
                setMode(m);
                showToast('success', t(TOAST_KEYS.PREFERENCES_SAVED));
              }}
              style={[
                styles.pill,
                {
                  backgroundColor: mode === m ? colors.primary : colors.bgElevated,
                },
              ]}
            >
              <Text style={{ color: mode === m ? colors.onPrimary : colors.textPrimary, fontWeight: '600', fontSize: 12 }}>
                {t(`common.theme.${m}`)}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      <View style={[styles.section, { backgroundColor: colors.bgSurface, borderColor: colors.borderDefault }]}>
        <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>{t('common.language')}</Text>
        <View style={styles.pillRow}>
          {SUPPORTED_LANGUAGES.map((lang) => (
            <TouchableOpacity
              key={lang.code}
              onPress={() => setLanguage(lang.code)}
              style={[
                styles.pill,
                { backgroundColor: language === lang.code ? colors.primary : colors.bgElevated },
              ]}
            >
              <Text style={{ color: language === lang.code ? colors.onPrimary : colors.textPrimary, fontWeight: '600', fontSize: 12 }}>
                {lang.nativeLabel}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      <View style={[styles.section, { backgroundColor: colors.bgSurface, borderColor: colors.borderDefault }]}>
        <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>{t('common.currency')}</Text>
        <View style={styles.pillRow}>
          {SUPPORTED_CURRENCY_CODES.map((code) => (
            <TouchableOpacity
              key={code}
              onPress={() => setCurrency(code)}
              style={[
                styles.pill,
                { backgroundColor: currency === code ? colors.primary : colors.bgElevated },
              ]}
            >
              <Text style={{ color: currency === code ? colors.onPrimary : colors.textPrimary, fontWeight: '600', fontSize: 12 }}>
                {code}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  content: { padding: 18, gap: 14 },
  heading: { fontSize: 24, fontWeight: '800' },
  section: { borderWidth: 1, borderRadius: 16, padding: 14, gap: 10 },
  sectionTitle: { fontSize: 14, fontWeight: '700' },
  pillRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  pill: { borderRadius: 999, paddingHorizontal: 14, paddingVertical: 8 },
});
