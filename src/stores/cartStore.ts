import { create } from 'zustand';
import { CartItem, Product, ProductVariant, Customer, Cart, PaymentMethod } from '@/types';

interface CartStore extends Cart {
  // Actions
  addItem: (product: Product, variant?: ProductVariant) => void;
  removeItem: (productId: string, variantId?: string) => void;
  updateQty: (productId: string, qty: number, variantId?: string) => void;
  setItemDiscount: (productId: string, discount: number, type: 'amount' | 'percent', variantId?: string) => void;
  setCartDiscount: (discount: number, type: 'amount' | 'percent') => void;
  setCustomer: (customer: Customer | undefined) => void;
  clearCart: () => void;
  recalculate: () => void;
}

const TAX_RATE = 0; // Default 0%, bisa diambil dari outlet settings

const initialCart: Cart = {
  items: [],
  customer: undefined,
  discount_amount: 0,
  discount_percent: 0,
  tax_rate: TAX_RATE,
  subtotal: 0,
  discount_total: 0,
  tax_amount: 0,
  total: 0,
};

const recalculateCart = (state: Cart): Partial<Cart> => {
  const subtotal = state.items.reduce((sum, item) => sum + item.subtotal, 0);

  let discount_total = 0;
  if (state.discount_percent > 0) {
    discount_total = subtotal * (state.discount_percent / 100);
  } else {
    discount_total = state.discount_amount;
  }

  const afterDiscount = Math.max(0, subtotal - discount_total);
  const tax_amount = afterDiscount * (state.tax_rate / 100);
  const total = afterDiscount + tax_amount;

  return { subtotal, discount_total, tax_amount, total };
};

const calcItemSubtotal = (item: CartItem): number => {
  const basePrice = item.unit_price * item.qty;
  let discount = 0;
  if (item.discount_percent > 0) {
    discount = basePrice * (item.discount_percent / 100);
  } else {
    discount = item.discount_amount * item.qty;
  }
  return Math.max(0, basePrice - discount);
};

export const useCartStore = create<CartStore>((set, get) => ({
  ...initialCart,

  addItem: (product, variant) => {
    const { items } = get();
    const variantId = variant?.id;
    const existing = items.find(
      i => i.product.id === product.id && i.variant?.id === variantId,
    );

    let newItems: CartItem[];
    const unit_price = product.price + (variant?.price_modifier ?? 0);

    if (existing) {
      newItems = items.map(i =>
        i.product.id === product.id && i.variant?.id === variantId
          ? { ...i, qty: i.qty + 1, subtotal: calcItemSubtotal({ ...i, qty: i.qty + 1 }) }
          : i,
      );
    } else {
      const newItem: CartItem = {
        product,
        variant,
        qty: 1,
        unit_price,
        discount_amount: 0,
        discount_percent: 0,
        subtotal: unit_price,
      };
      newItems = [...items, newItem];
    }

    set(state => {
      const next = { ...state, items: newItems };
      return { ...next, ...recalculateCart(next) };
    });
  },

  removeItem: (productId, variantId) => {
    set(state => {
      const items = state.items.filter(
        i => !(i.product.id === productId && i.variant?.id === variantId),
      );
      const next = { ...state, items };
      return { ...next, ...recalculateCart(next) };
    });
  },

  updateQty: (productId, qty, variantId) => {
    if (qty <= 0) {
      get().removeItem(productId, variantId);
      return;
    }
    set(state => {
      const items = state.items.map(i =>
        i.product.id === productId && i.variant?.id === variantId
          ? { ...i, qty, subtotal: calcItemSubtotal({ ...i, qty }) }
          : i,
      );
      const next = { ...state, items };
      return { ...next, ...recalculateCart(next) };
    });
  },

  setItemDiscount: (productId, discount, type, variantId) => {
    set(state => {
      const items = state.items.map(i => {
        if (i.product.id === productId && i.variant?.id === variantId) {
          const updated = {
            ...i,
            discount_amount: type === 'amount' ? discount : 0,
            discount_percent: type === 'percent' ? discount : 0,
          };
          return { ...updated, subtotal: calcItemSubtotal(updated) };
        }
        return i;
      });
      const next = { ...state, items };
      return { ...next, ...recalculateCart(next) };
    });
  },

  setCartDiscount: (discount, type) => {
    set(state => {
      const next = {
        ...state,
        discount_amount: type === 'amount' ? discount : 0,
        discount_percent: type === 'percent' ? discount : 0,
      };
      return { ...next, ...recalculateCart(next) };
    });
  },

  setCustomer: customer => set({ customer }),

  clearCart: () => set({ ...initialCart }),

  recalculate: () => {
    set(state => ({ ...state, ...recalculateCart(state) }));
  },
}));
