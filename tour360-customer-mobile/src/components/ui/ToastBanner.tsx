import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useAppTheme } from '../../theme/ThemeProvider';
import { useToastStore } from '../../store/useToastStore';
import { AppIcon } from './AppIcon';

export function ToastBanner() {
  const { colors } = useAppTheme();
  const { current, hideToast } = useToastStore();

  if (!current) return null;

  const bg =
    current.variant === 'success'
      ? colors.successBg
      : current.variant === 'error'
        ? colors.dangerBg
        : current.variant === 'warning'
          ? colors.warningBg
          : colors.infoBg;

  const fg =
    current.variant === 'success'
      ? colors.success
      : current.variant === 'error'
        ? colors.danger
        : current.variant === 'warning'
          ? colors.warning
          : colors.info;

  return (
    <View style={[styles.container, { backgroundColor: bg, borderColor: fg }]}>
      <AppIcon
        name={
          current.variant === 'success'
            ? 'checkCircle'
            : current.variant === 'error'
              ? 'xCircle'
              : current.variant === 'warning'
                ? 'alertTriangle'
                : 'info'
        }
        size={18}
        color={fg}
      />
      <Text style={[styles.text, { color: fg }]}>{current.message}</Text>
      <TouchableOpacity onPress={hideToast}>
        <Text style={[styles.close, { color: fg }]}>✕</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    bottom: 24,
    left: 16,
    right: 16,
    zIndex: 99,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: 14,
    borderWidth: 1,
    elevation: 4,
  },
  text: {
    flex: 1,
    fontSize: 13,
    fontWeight: '600',
  },
  close: {
    fontSize: 14,
    fontWeight: '700',
    paddingLeft: 6,
  },
});
