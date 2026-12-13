import React from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useNavigation } from '@react-navigation/native';
import { AppIcon } from '../../components/ui/AppIcon';
import { formatMobilePrice } from '../../services/api';
import { useAppTheme } from '../../theme/ThemeProvider';

const DESTINATIONS = [
  { id: 'taj-mahal', name: 'Taj Mahal, India', priceMinor: 1200, rating: '4.9' },
  { id: 'paris-france', name: 'Paris, France', priceMinor: 1800, rating: '4.8' },
];

export function DiscoverScreen() {
  const { colors } = useAppTheme();
  const { t } = useTranslation();
  const navigation = useNavigation<any>();

  return (
    <ScrollView style={[styles.root, { backgroundColor: colors.bgCanvas }]} contentContainerStyle={styles.content}>
      <Text style={[styles.heading, { color: colors.textPrimary }]}>{t('nav.discover')}</Text>
      <Text style={[styles.sub, { color: colors.textMuted }]}>{t('common.tagline')}</Text>

      <View style={[styles.searchBar, { backgroundColor: colors.bgSurface, borderColor: colors.borderDefault }]}>
        <AppIcon name="search" size={18} color={colors.textMuted} />
        <Text style={{ color: colors.textMuted, fontSize: 13 }}>{t('common.searchPlaceholder')}</Text>
      </View>

      {DESTINATIONS.map((item) => (
        <View
          key={item.id}
          style={[styles.card, { backgroundColor: colors.bgSurface, borderColor: colors.borderDefault }]}
        >
          <View style={styles.cardHeader}>
            <Text style={[styles.cardTitle, { color: colors.textPrimary }]}>{item.name}</Text>
            <Text style={{ color: colors.warning, fontWeight: '700' }}>★ {item.rating}</Text>
          </View>
          <View style={styles.cardFooter}>
            <Text style={[styles.price, { color: colors.primary }]}>
              {formatMobilePrice(item.priceMinor, 'USD')}
            </Text>
            <TouchableOpacity
              onPress={() => navigation.navigate('LiveTour', { sessionId: item.id })}
              style={[styles.cta, { backgroundColor: colors.primary }]}
            >
              <Text style={{ color: colors.onPrimary, fontWeight: '700', fontSize: 12 }}>
                Join 360° Preview
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  content: { padding: 18, gap: 14 },
  heading: { fontSize: 26, fontWeight: '800' },
  sub: { fontSize: 13 },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderWidth: 1,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  card: { borderWidth: 1, borderRadius: 16, padding: 16, gap: 12 },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  cardTitle: { fontSize: 16, fontWeight: '700' },
  cardFooter: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  price: { fontSize: 16, fontWeight: '800' },
  cta: { borderRadius: 10, paddingHorizontal: 14, paddingVertical: 8 },
});
