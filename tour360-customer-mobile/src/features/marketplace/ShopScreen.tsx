import React, { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { CurrencyCode, ENDPOINTS } from '@tour360/shared-contracts';
import { apiClient, formatMobilePrice } from '../../services/api';
import { useAuthStore } from '../../store/useAuthStore';
import { useToastStore } from '../../store/useToastStore';
import { useAppTheme } from '../../theme/ThemeProvider';

interface MobileProduct {
  id: string;
  sku: string;
  title: string;
  category: string;
  basePriceMinor: number;
  baseCurrency: CurrencyCode;
}

const DEMO_PRODUCTS: MobileProduct[] = [
  {
    id: 'demo-prod-jaipur-vase',
    sku: 'JPR-POT-001',
    title: 'Jaipur Hand-Painted Blue Pottery Vase',
    category: 'handicraft',
    basePriceMinor: 3400,
    baseCurrency: 'USD',
  },
  {
    id: 'demo-prod-cardboard-vr',
    sku: 'VR-OPT-003',
    title: 'Tour360 Foldable Aspheric VR Viewer',
    category: 'vr_gear',
    basePriceMinor: 2900,
    baseCurrency: 'USD',
  },
];

export function ShopScreen() {
  const { colors } = useAppTheme();
  const accessToken = useAuthStore((s) => s.accessToken);
  const showToast = useToastStore((s) => s.showToast);

  const [products, setProducts] = useState<MobileProduct[]>(DEMO_PRODUCTS);
  const [cartCount, setCartCount] = useState(0);

  useEffect(() => {
    apiClient
      .get<MobileProduct[]>(ENDPOINTS.MARKETPLACE.PRODUCTS)
      .then((res) => {
        if (res.data && res.data.length > 0) setProducts(res.data);
      })
      .catch(() => {});
  }, []);

  const handleAdd = async (product: MobileProduct) => {
    setCartCount((c) => c + 1);
    if (accessToken) {
      await apiClient
        .post(ENDPOINTS.MARKETPLACE.CART_ITEMS, {
          productId: product.id,
          variantId: 'default',
          qty: 1,
        })
        .catch(() => {});
    }
    showToast('success', `Added ${product.title} to cart`);
  };

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: colors.bgCanvas }]}
      contentContainerStyle={styles.content}
    >
      <View style={styles.headerRow}>
        <Text style={[styles.heading, { color: colors.textPrimary }]}>Craft Marketplace</Text>
        <Text style={[styles.cartPill, { color: colors.primary }]}>Cart ({cartCount})</Text>
      </View>

      {products.map((p) => (
        <View
          key={p.id}
          style={[
            styles.card,
            { backgroundColor: colors.bgSurface, borderColor: colors.borderDefault },
          ]}
        >
          <Text style={[styles.meta, { color: colors.textMuted }]}>
            {p.sku} • {p.category.toUpperCase()}
          </Text>
          <Text style={[styles.title, { color: colors.textPrimary }]}>{p.title}</Text>
          <View style={styles.footerRow}>
            <Text style={[styles.price, { color: colors.textPrimary }]}>
              {formatMobilePrice(p.basePriceMinor, p.baseCurrency)}
            </Text>
            <TouchableOpacity
              onPress={() => handleAdd(p)}
              style={[styles.addBtn, { backgroundColor: colors.primary }]}
            >
              <Text style={{ color: colors.onPrimary, fontSize: 12, fontWeight: '700' }}>
                Add to Cart
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { padding: 16, gap: 12 },
  headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  heading: { fontSize: 22, fontWeight: '800' },
  cartPill: { fontSize: 13, fontWeight: '700' },
  card: { borderWidth: 1, borderRadius: 16, padding: 16, gap: 6 },
  meta: { fontSize: 11, fontWeight: '600' },
  title: { fontSize: 16, fontWeight: '700' },
  footerRow: {
    marginTop: 8,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  price: { fontSize: 16, fontWeight: '800' },
  addBtn: { borderRadius: 10, paddingHorizontal: 14, paddingVertical: 8 },
});
