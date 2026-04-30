// ─── Colors ───────────────────────────────────────────────────
export const COLORS = {
  primary: '#2563EB',       // Biru utama
  primaryLight: '#DBEAFE',
  primaryDark: '#1D4ED8',
  secondary: '#10B981',     // Hijau sukses / bayar
  secondaryLight: '#D1FAE5',
  danger: '#EF4444',        // Merah error / void
  dangerLight: '#FEE2E2',
  warning: '#F59E0B',       // Kuning peringatan
  warningLight: '#FEF3C7',

  background: '#F1F5F9',    // Background utama
  surface: '#FFFFFF',       // Card background
  surfaceSecondary: '#F8FAFC',
  border: '#E2E8F0',
  borderLight: '#F1F5F9',

  text: '#0F172A',          // Teks utama
  textSecondary: '#64748B', // Teks sekunder
  textMuted: '#94A3B8',     // Teks redup
  textInverse: '#FFFFFF',   // Teks putih

  // Status
  success: '#10B981',
  info: '#3B82F6',
};

// ─── Typography ───────────────────────────────────────────────
export const FONTS = {
  regular: 'System',
  medium: 'System',
  bold: 'System',
  sizes: {
    xs: 11,
    sm: 13,
    md: 15,
    lg: 17,
    xl: 20,
    xxl: 24,
    xxxl: 32,
  },
};

// ─── Spacing ──────────────────────────────────────────────────
export const SPACING = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  xxxl: 32,
};

// ─── Border Radius ────────────────────────────────────────────
export const RADIUS = {
  sm: 6,
  md: 10,
  lg: 14,
  xl: 20,
  full: 9999,
};

// ─── Shadows ──────────────────────────────────────────────────
export const SHADOW = {
  sm: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 2,
  },
  md: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 4,
    elevation: 4,
  },
  lg: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.12,
    shadowRadius: 8,
    elevation: 8,
  },
};
