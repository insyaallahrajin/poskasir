import React, { useState } from 'react';
import {
  View, Text, StyleSheet, Modal, TouchableOpacity,
  TextInput, ScrollView, Alert, ActivityIndicator,
} from 'react-native';
import MaterialIcons from 'react-native-vector-icons/MaterialIcons';
import { useCartStore } from '@/stores/cartStore';
import { useAuthStore } from '@/stores/authStore';
import { PaymentMethod } from '@/types';
import { COLORS, FONTS, SPACING, RADIUS, SHADOW } from '@/utils/theme';
import { formatRupiah, generateOrderNumber, generateId, paymentMethodLabel, paymentMethodIcon } from '@/utils/helpers';
import { localOrderService } from '@/services/db/sqlite';
import { orderApi } from '@/services/api';

interface CheckoutModalProps {
  visible: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

const PAYMENT_METHODS: PaymentMethod[] = ['cash', 'qris', 'transfer', 'debit', 'credit'];

// Nominal cepat untuk tunai
const QUICK_AMOUNTS = [5000, 10000, 20000, 50000, 100000];

export default function CheckoutModal({ visible, onClose, onSuccess }: CheckoutModalProps) {
  const cart = useCartStore();
  const { user } = useAuthStore();

  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('cash');
  const [amountReceived, setAmountReceived] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);

  const received = parseFloat(amountReceived.replace(/\D/g, '')) || 0;
  const change = Math.max(0, received - cart.total);
  const isCashValid = paymentMethod !== 'cash' || received >= cart.total;

  const handlePay = async () => {
    if (!isCashValid) {
      Alert.alert('Perhatian', 'Nominal bayar kurang dari total belanja');
      return;
    }

    setIsProcessing(true);
    try {
      const orderId = generateId();
      const orderNumber = generateOrderNumber();
      const now = new Date().toISOString();

      const order: any = {
        id: orderId,
        order_number: orderNumber,
        cashier_id: user?.id ?? 'unknown',
        subtotal: cart.subtotal,
        discount_amount: cart.discount_total,
        tax_amount: cart.tax_amount,
        total: cart.total,
        payment_method: paymentMethod,
        payment_received: paymentMethod === 'cash' ? received : cart.total,
        change: paymentMethod === 'cash' ? change : 0,
        status: 'paid',
        created_at: now,
        synced: false,
      };

      const orderItems: any[] = cart.items.map(item => ({
        id: generateId(),
        order_id: orderId,
        product_id: item.product.id,
        variant_id: item.variant?.id,
        product: item.product,
        qty: item.qty,
        unit_price: item.unit_price,
        discount_amount: item.discount_amount,
        subtotal: item.subtotal,
      }));

      // Simpan ke SQLite lokal
      await localOrderService.save(order, orderItems);

      // Coba sync ke server (jika online)
      try {
        await orderApi.create(order);
        await localOrderService.markSynced(orderId);
      } catch (_) {
        // Offline - akan sync nanti
      }

      onSuccess();
      setAmountReceived('');
      setPaymentMethod('cash');
    } catch (error) {
      Alert.alert('Error', 'Gagal memproses pembayaran. Coba lagi.');
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent
      onRequestClose={onClose}
    >
      <View style={styles.overlay}>
        <View style={styles.modal}>

          {/* Header */}
          <View style={styles.header}>
            <Text style={styles.title}>Pembayaran</Text>
            <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
              <MaterialIcons name="close" size={24} color={COLORS.text} />
            </TouchableOpacity>
          </View>

          <ScrollView showsVerticalScrollIndicator={false}>

            {/* Total */}
            <View style={styles.totalContainer}>
              <Text style={styles.totalLabel}>Total yang harus dibayar</Text>
              <Text style={styles.totalAmount}>{formatRupiah(cart.total)}</Text>
            </View>

            {/* Metode Bayar */}
            <Text style={styles.sectionTitle}>Metode Pembayaran</Text>
            <View style={styles.paymentMethods}>
              {PAYMENT_METHODS.map(method => (
                <TouchableOpacity
                  key={method}
                  style={[
                    styles.methodBtn,
                    paymentMethod === method && styles.methodBtnActive,
                  ]}
                  onPress={() => setPaymentMethod(method)}
                >
                  <MaterialIcons
                    name={paymentMethodIcon[method] as any}
                    size={20}
                    color={paymentMethod === method ? COLORS.primary : COLORS.textSecondary}
                  />
                  <Text style={[
                    styles.methodLabel,
                    paymentMethod === method && styles.methodLabelActive,
                  ]}>
                    {paymentMethodLabel[method]}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            {/* Input nominal (hanya untuk tunai) */}
            {paymentMethod === 'cash' && (
              <>
                <Text style={styles.sectionTitle}>Nominal Diterima</Text>
                <View style={styles.inputWrapper}>
                  <Text style={styles.currencyPrefix}>Rp</Text>
                  <TextInput
                    style={styles.amountInput}
                    placeholder="0"
                    placeholderTextColor={COLORS.textMuted}
                    value={amountReceived}
                    onChangeText={text => setAmountReceived(text.replace(/\D/g, ''))}
                    keyboardType="numeric"
                  />
                </View>

                {/* Tombol nominal cepat */}
                <View style={styles.quickAmounts}>
                  {QUICK_AMOUNTS.map(amount => (
                    <TouchableOpacity
                      key={amount}
                      style={styles.quickBtn}
                      onPress={() => setAmountReceived(String(amount))}
                    >
                      <Text style={styles.quickBtnText}>{formatRupiah(amount)}</Text>
                    </TouchableOpacity>
                  ))}
                  <TouchableOpacity
                    style={styles.quickBtn}
                    onPress={() => setAmountReceived(String(Math.ceil(cart.total / 1000) * 1000))}
                  >
                    <Text style={styles.quickBtnText}>Uang Pas</Text>
                  </TouchableOpacity>
                </View>

                {/* Kembalian */}
                {received >= cart.total && (
                  <View style={styles.changeContainer}>
                    <Text style={styles.changeLabel}>Kembalian</Text>
                    <Text style={styles.changeAmount}>{formatRupiah(change)}</Text>
                  </View>
                )}
              </>
            )}
          </ScrollView>

          {/* Tombol Konfirmasi */}
          <TouchableOpacity
            style={[
              styles.confirmBtn,
              (!isCashValid || isProcessing) && styles.confirmBtnDisabled,
            ]}
            onPress={handlePay}
            disabled={!isCashValid || isProcessing}
          >
            {isProcessing ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <>
                <MaterialIcons name="check-circle" size={22} color="#fff" />
                <Text style={styles.confirmBtnText}>
                  {paymentMethod === 'cash'
                    ? `Bayar ${formatRupiah(cart.total)}`
                    : `Konfirmasi ${paymentMethodLabel[paymentMethod]}`}
                </Text>
              </>
            )}
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  modal: {
    backgroundColor: COLORS.surface,
    borderTopLeftRadius: RADIUS.xl,
    borderTopRightRadius: RADIUS.xl,
    padding: SPACING.xl,
    maxHeight: '90%',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SPACING.xl,
  },
  title: {
    fontSize: FONTS.sizes.xl,
    fontWeight: '700',
    color: COLORS.text,
  },
  closeBtn: {
    padding: SPACING.xs,
  },
  totalContainer: {
    backgroundColor: COLORS.primaryLight,
    borderRadius: RADIUS.lg,
    padding: SPACING.lg,
    alignItems: 'center',
    marginBottom: SPACING.xl,
  },
  totalLabel: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.primary,
    fontWeight: '500',
  },
  totalAmount: {
    fontSize: FONTS.sizes.xxxl,
    fontWeight: '800',
    color: COLORS.primary,
    marginTop: 4,
  },
  sectionTitle: {
    fontSize: FONTS.sizes.sm,
    fontWeight: '600',
    color: COLORS.textSecondary,
    marginBottom: SPACING.sm,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  paymentMethods: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: SPACING.sm,
    marginBottom: SPACING.xl,
  },
  methodBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.xs,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    borderRadius: RADIUS.md,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surface,
  },
  methodBtnActive: {
    borderColor: COLORS.primary,
    backgroundColor: COLORS.primaryLight,
  },
  methodLabel: {
    fontSize: FONTS.sizes.sm,
    fontWeight: '500',
    color: COLORS.textSecondary,
  },
  methodLabelActive: {
    color: COLORS.primary,
    fontWeight: '600',
  },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: COLORS.border,
    borderRadius: RADIUS.md,
    paddingHorizontal: SPACING.md,
    marginBottom: SPACING.md,
  },
  currencyPrefix: {
    fontSize: FONTS.sizes.lg,
    fontWeight: '600',
    color: COLORS.textSecondary,
    marginRight: SPACING.xs,
  },
  amountInput: {
    flex: 1,
    fontSize: FONTS.sizes.xxl,
    fontWeight: '700',
    color: COLORS.text,
    height: 56,
  },
  quickAmounts: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: SPACING.sm,
    marginBottom: SPACING.xl,
  },
  quickBtn: {
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.surfaceSecondary,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  quickBtnText: {
    fontSize: FONTS.sizes.sm,
    fontWeight: '600',
    color: COLORS.text,
  },
  changeContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: COLORS.secondaryLight,
    borderRadius: RADIUS.md,
    padding: SPACING.md,
    marginBottom: SPACING.xl,
  },
  changeLabel: {
    fontSize: FONTS.sizes.md,
    fontWeight: '600',
    color: COLORS.secondary,
  },
  changeAmount: {
    fontSize: FONTS.sizes.xl,
    fontWeight: '800',
    color: COLORS.secondary,
  },
  confirmBtn: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: SPACING.sm,
    backgroundColor: COLORS.secondary,
    borderRadius: RADIUS.lg,
    height: 56,
    marginTop: SPACING.md,
    ...SHADOW.md,
  },
  confirmBtnDisabled: {
    backgroundColor: COLORS.textMuted,
  },
  confirmBtnText: {
    fontSize: FONTS.sizes.lg,
    fontWeight: '700',
    color: '#fff',
  },
});
