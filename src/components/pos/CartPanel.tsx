import React from 'react';
import {
  View, Text, StyleSheet, FlatList, TouchableOpacity,
} from 'react-native';
import MaterialIcons from 'react-native-vector-icons/MaterialIcons';
import { useCartStore } from '@/stores/cartStore';
import { CartItem } from '@/types';
import { COLORS, FONTS, SPACING, RADIUS } from '@/utils/theme';
import { formatRupiah } from '@/utils/helpers';

export default function CartPanel() {
  const cart = useCartStore();

  const renderItem = ({ item }: { item: CartItem }) => (
    <View style={styles.cartItem}>
      <View style={styles.itemInfo}>
        <Text style={styles.itemName} numberOfLines={1}>
          {item.product.name}
          {item.variant ? ` (${item.variant.value})` : ''}
        </Text>
        <Text style={styles.itemPrice}>{formatRupiah(item.unit_price)}</Text>
      </View>

      <View style={styles.itemControls}>
        <TouchableOpacity
          style={styles.qtyBtn}
          onPress={() => cart.updateQty(item.product.id, item.qty - 1, item.variant?.id)}
        >
          <MaterialIcons
            name={item.qty === 1 ? 'delete-outline' : 'remove'}
            size={16}
            color={item.qty === 1 ? COLORS.danger : COLORS.text}
          />
        </TouchableOpacity>

        <Text style={styles.qty}>{item.qty}</Text>

        <TouchableOpacity
          style={styles.qtyBtn}
          onPress={() => cart.updateQty(item.product.id, item.qty + 1, item.variant?.id)}
        >
          <MaterialIcons name="add" size={16} color={COLORS.text} />
        </TouchableOpacity>

        <Text style={styles.subtotal}>{formatRupiah(item.subtotal)}</Text>
      </View>
    </View>
  );

  return (
    <View style={styles.container}>
      {/* Header Keranjang */}
      <View style={styles.header}>
        <Text style={styles.title}>Keranjang</Text>
        {cart.items.length > 0 && (
          <TouchableOpacity onPress={cart.clearCart}>
            <Text style={styles.clearBtn}>Hapus Semua</Text>
          </TouchableOpacity>
        )}
      </View>

      {/* Item List */}
      {cart.items.length === 0 ? (
        <View style={styles.emptyCart}>
          <MaterialIcons name="shopping-cart" size={48} color={COLORS.textMuted} />
          <Text style={styles.emptyText}>Keranjang kosong</Text>
          <Text style={styles.emptySubtext}>Tap produk untuk menambahkan</Text>
        </View>
      ) : (
        <FlatList
          data={cart.items}
          keyExtractor={item => `${item.product.id}-${item.variant?.id ?? 'base'}`}
          renderItem={renderItem}
          style={styles.list}
          showsVerticalScrollIndicator={false}
        />
      )}

      {/* Summary */}
      {cart.items.length > 0 && (
        <View style={styles.summary}>
          <View style={styles.summaryRow}>
            <Text style={styles.summaryLabel}>Subtotal</Text>
            <Text style={styles.summaryValue}>{formatRupiah(cart.subtotal)}</Text>
          </View>

          {cart.discount_total > 0 && (
            <View style={styles.summaryRow}>
              <Text style={[styles.summaryLabel, { color: COLORS.danger }]}>Diskon</Text>
              <Text style={[styles.summaryValue, { color: COLORS.danger }]}>
                -{formatRupiah(cart.discount_total)}
              </Text>
            </View>
          )}

          {cart.tax_amount > 0 && (
            <View style={styles.summaryRow}>
              <Text style={styles.summaryLabel}>Pajak ({cart.tax_rate}%)</Text>
              <Text style={styles.summaryValue}>{formatRupiah(cart.tax_amount)}</Text>
            </View>
          )}

          <View style={[styles.summaryRow, styles.totalRow]}>
            <Text style={styles.totalLabel}>TOTAL</Text>
            <Text style={styles.totalValue}>{formatRupiah(cart.total)}</Text>
          </View>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  title: {
    fontSize: FONTS.sizes.lg,
    fontWeight: '700',
    color: COLORS.text,
  },
  clearBtn: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.danger,
    fontWeight: '500',
  },
  emptyCart: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    gap: SPACING.sm,
    padding: SPACING.xl,
  },
  emptyText: {
    fontSize: FONTS.sizes.md,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  emptySubtext: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.textMuted,
    textAlign: 'center',
  },
  list: {
    flex: 1,
  },
  cartItem: {
    padding: SPACING.md,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.borderLight,
  },
  itemInfo: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SPACING.xs,
  },
  itemName: {
    flex: 1,
    fontSize: FONTS.sizes.sm,
    fontWeight: '500',
    color: COLORS.text,
    marginRight: SPACING.sm,
  },
  itemPrice: {
    fontSize: FONTS.sizes.xs,
    color: COLORS.textSecondary,
  },
  itemControls: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.xs,
  },
  qtyBtn: {
    width: 28,
    height: 28,
    borderRadius: RADIUS.sm,
    backgroundColor: COLORS.surfaceSecondary,
    borderWidth: 1,
    borderColor: COLORS.border,
    justifyContent: 'center',
    alignItems: 'center',
  },
  qty: {
    fontSize: FONTS.sizes.md,
    fontWeight: '700',
    color: COLORS.text,
    minWidth: 24,
    textAlign: 'center',
  },
  subtotal: {
    flex: 1,
    textAlign: 'right',
    fontSize: FONTS.sizes.sm,
    fontWeight: '700',
    color: COLORS.text,
  },
  summary: {
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    padding: SPACING.md,
    gap: SPACING.xs,
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  summaryLabel: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.textSecondary,
  },
  summaryValue: {
    fontSize: FONTS.sizes.sm,
    fontWeight: '500',
    color: COLORS.text,
  },
  totalRow: {
    marginTop: SPACING.xs,
    paddingTop: SPACING.xs,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  totalLabel: {
    fontSize: FONTS.sizes.md,
    fontWeight: '700',
    color: COLORS.text,
  },
  totalValue: {
    fontSize: FONTS.sizes.lg,
    fontWeight: '800',
    color: COLORS.primary,
  },
});
