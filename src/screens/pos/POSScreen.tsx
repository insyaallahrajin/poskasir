import React, { useState, useCallback } from 'react';
import {
  View, Text, StyleSheet, FlatList, TouchableOpacity,
  TextInput, StatusBar, SafeAreaView,
} from 'react-native';
import MaterialIcons from 'react-native-vector-icons/MaterialIcons';
import { useQuery } from '@tanstack/react-query';

import { useCartStore } from '@/stores/cartStore';
import { localProductService } from '@/services/db/sqlite';
import { Product } from '@/types';
import { COLORS, FONTS, SPACING, RADIUS, SHADOW } from '@/utils/theme';
import { formatRupiah } from '@/utils/helpers';

import ProductCard from '@/components/pos/ProductCard';
import CartPanel from '@/components/pos/CartPanel';
import CheckoutModal from '@/components/pos/CheckoutModal';

export default function POSScreen() {
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [showCheckout, setShowCheckout] = useState(false);

  const cart = useCartStore();

  // Load produk dari SQLite lokal
  const { data: products = [], isLoading } = useQuery({
    queryKey: ['products-local', search, selectedCategory],
    queryFn: () => localProductService.getAll(search || undefined, selectedCategory || undefined),
    staleTime: 1000 * 60, // 1 menit
  });

  const handleAddToCart = useCallback((product: Product) => {
    cart.addItem(product);
  }, [cart]);

  const totalItems = cart.items.reduce((sum, i) => sum + i.qty, 0);

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor={COLORS.surface} />

      {/* Layout split: Produk (kiri) + Keranjang (kanan) */}
      <View style={styles.layout}>

        {/* ─── Panel Kiri: Produk ─── */}
        <View style={styles.productPanel}>

          {/* Header */}
          <View style={styles.panelHeader}>
            <Text style={styles.panelTitle}>Produk</Text>
            <TouchableOpacity style={styles.scanBtn}>
              <MaterialIcons name="qr-code-scanner" size={22} color={COLORS.primary} />
            </TouchableOpacity>
          </View>

          {/* Search */}
          <View style={styles.searchBar}>
            <MaterialIcons name="search" size={20} color={COLORS.textMuted} />
            <TextInput
              style={styles.searchInput}
              placeholder="Cari nama, barcode, SKU..."
              placeholderTextColor={COLORS.textMuted}
              value={search}
              onChangeText={setSearch}
            />
            {search.length > 0 && (
              <TouchableOpacity onPress={() => setSearch('')}>
                <MaterialIcons name="close" size={18} color={COLORS.textMuted} />
              </TouchableOpacity>
            )}
          </View>

          {/* Grid Produk */}
          {isLoading ? (
            <View style={styles.loadingContainer}>
              <Text style={styles.loadingText}>Memuat produk...</Text>
            </View>
          ) : products.length === 0 ? (
            <View style={styles.emptyContainer}>
              <MaterialIcons name="inventory-2" size={48} color={COLORS.textMuted} />
              <Text style={styles.emptyText}>
                {search ? `Produk "${search}" tidak ditemukan` : 'Belum ada produk'}
              </Text>
            </View>
          ) : (
            <FlatList
              data={products}
              keyExtractor={item => item.id}
              numColumns={3}
              renderItem={({ item }) => (
                <ProductCard product={item} onPress={handleAddToCart} />
              )}
              contentContainerStyle={styles.productGrid}
              showsVerticalScrollIndicator={false}
            />
          )}
        </View>

        {/* ─── Panel Kanan: Keranjang ─── */}
        <View style={styles.cartPanel}>
          <CartPanel />

          {/* Tombol Bayar */}
          <TouchableOpacity
            style={[
              styles.checkoutBtn,
              cart.items.length === 0 && styles.checkoutBtnDisabled,
            ]}
            onPress={() => setShowCheckout(true)}
            disabled={cart.items.length === 0}
            activeOpacity={0.85}
          >
            <View style={styles.checkoutBtnInner}>
              <View>
                <Text style={styles.checkoutLabel}>Total Bayar</Text>
                <Text style={styles.checkoutAmount}>{formatRupiah(cart.total)}</Text>
              </View>
              <View style={styles.checkoutRight}>
                <View style={styles.itemBadge}>
                  <Text style={styles.itemBadgeText}>{totalItems}</Text>
                </View>
                <MaterialIcons name="arrow-forward" size={24} color="#fff" />
              </View>
            </View>
          </TouchableOpacity>
        </View>
      </View>

      {/* Modal Checkout */}
      <CheckoutModal
        visible={showCheckout}
        onClose={() => setShowCheckout(false)}
        onSuccess={() => {
          setShowCheckout(false);
          cart.clearCart();
        }}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  layout: {
    flex: 1,
    flexDirection: 'row',
  },

  // ─── Product Panel ───
  productPanel: {
    flex: 1.6,
    backgroundColor: COLORS.background,
    borderRightWidth: 1,
    borderRightColor: COLORS.border,
  },
  panelHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
    backgroundColor: COLORS.surface,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  panelTitle: {
    fontSize: FONTS.sizes.lg,
    fontWeight: '700',
    color: COLORS.text,
  },
  scanBtn: {
    padding: SPACING.xs,
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
    backgroundColor: COLORS.surface,
    margin: SPACING.md,
    paddingHorizontal: SPACING.md,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    height: 44,
  },
  searchInput: {
    flex: 1,
    fontSize: FONTS.sizes.md,
    color: COLORS.text,
  },
  productGrid: {
    padding: SPACING.md,
    gap: SPACING.sm,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    color: COLORS.textSecondary,
    fontSize: FONTS.sizes.md,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    gap: SPACING.md,
  },
  emptyText: {
    color: COLORS.textSecondary,
    fontSize: FONTS.sizes.md,
    textAlign: 'center',
  },

  // ─── Cart Panel ───
  cartPanel: {
    flex: 1,
    backgroundColor: COLORS.surface,
    flexDirection: 'column',
  },
  checkoutBtn: {
    backgroundColor: COLORS.secondary,
    margin: SPACING.md,
    borderRadius: RADIUS.lg,
    padding: SPACING.md,
    ...SHADOW.md,
  },
  checkoutBtnDisabled: {
    backgroundColor: COLORS.textMuted,
  },
  checkoutBtnInner: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  checkoutLabel: {
    color: 'rgba(255,255,255,0.8)',
    fontSize: FONTS.sizes.xs,
    fontWeight: '500',
  },
  checkoutAmount: {
    color: '#fff',
    fontSize: FONTS.sizes.lg,
    fontWeight: '800',
  },
  checkoutRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
  },
  itemBadge: {
    backgroundColor: 'rgba(255,255,255,0.25)',
    borderRadius: RADIUS.full,
    minWidth: 28,
    height: 28,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 6,
  },
  itemBadgeText: {
    color: '#fff',
    fontSize: FONTS.sizes.sm,
    fontWeight: '700',
  },
});
