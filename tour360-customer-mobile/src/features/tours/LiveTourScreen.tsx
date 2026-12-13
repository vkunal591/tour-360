import React, { useEffect, useState } from 'react';
import { Linking, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useRoute } from '@react-navigation/native';
import { useTranslation } from 'react-i18next';
import { ENDPOINTS, TOAST_KEYS } from '@tour360/shared-contracts';
import { AppIcon } from '../../components/ui/AppIcon';
import { apiClient } from '../../services/api';
import { useAuthStore } from '../../store/useAuthStore';
import { useToastStore } from '../../store/useToastStore';
import { useAppTheme } from '../../theme/ThemeProvider';

export function LiveTourScreen() {
  const { colors } = useAppTheme();
  const { t } = useTranslation();
  const route = useRoute<any>();
  const accessToken = useAuthStore((s) => s.accessToken);
  const showToast = useToastStore((s) => s.showToast);

  const sessionId: string = route.params?.sessionId ?? 'demo-taj-360';
  const [topology, setTopology] = useState('dual_stream');
  const [hlsUrl, setHlsUrl] = useState<string | null>(null);
  const [handoffUrl, setHandoffUrl] = useState<string | null>(null);
  const [handoffCode, setHandoffCode] = useState<string | null>(null);

  useEffect(() => {
    if (!accessToken) return;
    apiClient
      .post<{ streamTopology: string; hlsPlaybackUrl: string | null }>(
        ENDPOINTS.SESSIONS.JOIN(sessionId),
        {},
      )
      .then((res) => {
        setTopology(res.data.streamTopology);
        setHlsUrl(res.data.hlsPlaybackUrl);
      })
      .catch(() => {});
  }, [accessToken, sessionId]);

  const handleVrHandoff = async () => {
    if (!accessToken) {
      const fallbackUrl = `https://tour360.example.com/virtual-tour/${sessionId}`;
      setHandoffUrl(fallbackUrl);
      setHandoffCode('PREVIEW');
      showToast('info', t(TOAST_KEYS.VR_HANDOFF_READY));
      return;
    }

    try {
      const res = await apiClient.post<{ code: string; vrUrl: string }>(
        ENDPOINTS.SESSIONS.VR_HANDOFF(sessionId),
        {},
      );
      setHandoffCode(res.data.code);
      setHandoffUrl(res.data.vrUrl);
      showToast('success', `Headset code ${res.data.code} ready`);
    } catch {
      showToast('warning', 'Confirmed booking required for live VR handoff');
    }
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.bgCanvas }]}>
      <View style={[styles.viewport, { backgroundColor: colors.bgSidebar }]}>
        <AppIcon name="video360" size={40} color="#2DD4BF" />
        <Text style={styles.viewportTitle}>Native 2D / 360° Gyroscope Player</Text>
        <Text style={styles.viewportNote}>
          Session: {sessionId} • Topology: {topology}
        </Text>
        <Text style={styles.viewportNote}>
          {hlsUrl ? `HLS: ${hlsUrl}` : 'MediaMTX HLS (video) + LiveKit RN (two-way voice)'}
        </Text>
      </View>

      <View
        style={[
          styles.handoffCard,
          { backgroundColor: colors.bgSurface, borderColor: colors.borderDefault },
        ]}
      >
        <Text style={[styles.handoffTitle, { color: colors.textPrimary }]}>
          {t('vr.openInHeadset')}
        </Text>
        <Text style={{ color: colors.textMuted, fontSize: 12 }}>
          {t('vr.androidFallbackNote')}
        </Text>
        {handoffUrl && (
          <TouchableOpacity onPress={() => Linking.openURL(handoffUrl).catch(() => {})}>
            <Text style={{ color: colors.primary, fontSize: 12, fontWeight: '700' }}>
              Code {handoffCode}: {handoffUrl}
            </Text>
          </TouchableOpacity>
        )}
        <TouchableOpacity
          onPress={handleVrHandoff}
          style={[styles.handoffBtn, { backgroundColor: colors.primary }]}
        >
          <AppIcon name="vrHeadset" size={16} color={colors.onPrimary} />
          <Text style={{ color: colors.onPrimary, fontWeight: '700', fontSize: 13 }}>
            Generate VR Pairing Link
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 16, gap: 16 },
  viewport: {
    flex: 1,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
    gap: 10,
  },
  viewportTitle: { color: '#FFFFFF', fontSize: 18, fontWeight: '700', textAlign: 'center' },
  viewportNote: { color: '#94A3B8', fontSize: 12, textAlign: 'center' },
  handoffCard: { borderWidth: 1, borderRadius: 16, padding: 16, gap: 10 },
  handoffTitle: { fontSize: 15, fontWeight: '700' },
  handoffBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderRadius: 12,
    paddingVertical: 12,
  },
});
