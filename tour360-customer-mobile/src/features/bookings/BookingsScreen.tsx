import React, { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { ENDPOINTS } from '@tour360/shared-contracts';
import { AppIcon } from '../../components/ui/AppIcon';
import { apiClient, formatMobilePrice } from '../../services/api';
import { useAuthStore } from '../../store/useAuthStore';
import { useToastStore } from '../../store/useToastStore';
import { useAppTheme } from '../../theme/ThemeProvider';

interface MobileBooking {
  id: string;
  bookingCode: string;
  status: string;
  tourSessionId?: string | null;
  packageSnapshot?: { title?: string };
  pricingSnapshot?: { totalMinor?: number };
}

const DEMO_BOOKINGS: MobileBooking[] = [
  {
    id: 'demo-bk-1',
    bookingCode: 'BK-2026-1042',
    status: 'confirmed',
    tourSessionId: 'demo-taj-360',
    packageSnapshot: { title: 'Taj Mahal — 360° Live Guided Tour' },
    pricingSnapshot: { totalMinor: 99900 },
  },
];

export function BookingsScreen() {
  const { colors } = useAppTheme();
  const navigation = useNavigation<any>();
  const accessToken = useAuthStore((s) => s.accessToken);
  const showToast = useToastStore((s) => s.showToast);

  const [bookings, setBookings] = useState<MobileBooking[]>(DEMO_BOOKINGS);

  useEffect(() => {
    if (!accessToken) return;
    apiClient
      .get<MobileBooking[]>(ENDPOINTS.BOOKINGS.LIST)
      .then((res) => {
        if (res.data && res.data.length > 0) setBookings(res.data);
      })
      .catch(() => {});
  }, [accessToken]);

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: colors.bgCanvas }]}
      contentContainerStyle={styles.content}
    >
      <Text style={[styles.heading, { color: colors.textPrimary }]}>My Virtual Tour Bookings</Text>
      <Text style={[styles.subtext, { color: colors.textSecondary }]}>
        Join scheduled live 2D/360° tours or launch a VR headset pairing handoff.
      </Text>

      {bookings.map((b) => (
        <View
          key={b.id}
          style={[
            styles.card,
            { backgroundColor: colors.bgSurface, borderColor: colors.borderDefault },
          ]}
        >
          <View style={styles.row}>
            <Text style={[styles.code, { color: colors.textMuted }]}>{b.bookingCode}</Text>
            <Text style={[styles.badge, { color: colors.primary }]}>{b.status.toUpperCase()}</Text>
          </View>
          <Text style={[styles.title, { color: colors.textPrimary }]}>
            {b.packageSnapshot?.title ?? 'Virtual Tour'}
          </Text>
          <Text style={[styles.price, { color: colors.textSecondary }]}>
            {formatMobilePrice(b.pricingSnapshot?.totalMinor ?? 0)}
          </Text>

          <TouchableOpacity
            onPress={() => {
              const sid = b.tourSessionId ?? 'demo-taj-360';
              showToast('info', `Opening live session ${sid}`);
              navigation.navigate('LiveTour', { sessionId: sid });
            }}
            style={[styles.joinBtn, { backgroundColor: colors.primary }]}
          >
            <AppIcon name="vrHeadset" size={16} color={colors.onPrimary} />
            <Text style={{ color: colors.onPrimary, fontWeight: '700', fontSize: 13 }}>
              Join 360° / VR Session
            </Text>
          </TouchableOpacity>
        </View>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { padding: 16, gap: 12 },
  heading: { fontSize: 22, fontWeight: '800' },
  subtext: { fontSize: 13, marginBottom: 4 },
  card: { borderWidth: 1, borderRadius: 16, padding: 16, gap: 8 },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  code: { fontSize: 11, fontWeight: '600' },
  badge: { fontSize: 11, fontWeight: '800' },
  title: { fontSize: 16, fontWeight: '700' },
  price: { fontSize: 14, fontWeight: '600' },
  joinBtn: {
    marginTop: 6,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderRadius: 12,
    paddingVertical: 11,
  },
});
