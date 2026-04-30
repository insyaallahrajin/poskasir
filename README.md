# RapidPOS — Sistem Kasir Android

Aplikasi POS (Point of Sale) untuk UMKM, toko retail, restoran, dan café berbasis React Native + Node.js.

---

## 📁 Struktur File yang Sudah Dibuat

```
rapidpos/
├── App.tsx                          ← Entry point React Native
├── package.json                     ← Dependencies
├── tsconfig.json                    ← TypeScript config
├── src/
│   ├── types/index.ts               ← Semua TypeScript types
│   ├── utils/
│   │   ├── theme.ts                 ← Warna, font, spacing
│   │   └── helpers.ts               ← Format rupiah, tanggal, dll
│   ├── stores/
│   │   ├── authStore.ts             ← Zustand auth state
│   │   └── cartStore.ts             ← Zustand keranjang belanja
│   ├── services/
│   │   ├── api/
│   │   │   ├── client.ts            ← Axios instance + interceptors
│   │   │   └── index.ts             ← Semua API calls
│   │   └── db/
│   │       └── sqlite.ts            ← SQLite lokal (offline)
│   ├── navigation/
│   │   └── AppNavigator.tsx         ← React Navigation setup
│   ├── screens/
│   │   ├── auth/LoginScreen.tsx     ← Halaman login
│   │   └── pos/POSScreen.tsx        ← Layar kasir utama
│   └── components/
│       └── pos/
│           ├── ProductCard.tsx      ← Card produk di grid
│           ├── CartPanel.tsx        ← Panel keranjang
│           └── CheckoutModal.tsx    ← Modal pembayaran
└── backend/
    ├── src/
    │   ├── index.ts                 ← Express server entry
    │   └── modules/
    │       ├── auth/auth.module.ts  ← Login, JWT, middleware
    │       ├── products/            ← CRUD produk + sync
    │       └── orders/              ← Transaksi + laporan
    └── prisma/
        └── schema.prisma            ← Database schema PostgreSQL
```

---

## 🚀 Setup Project

### Prasyarat
- Node.js v20+
- Android Studio + Android SDK
- Java 17 (JDK)
- React Native CLI: `npm install -g react-native-cli`
- Akun Supabase (gratis): https://supabase.com

---

### 1. Setup React Native

```bash
# Buat project React Native CLI
npx react-native init RapidPOS --template react-native-template-typescript

# Copy semua file dari /src, App.tsx, tsconfig.json ke dalam project

# Install dependencies
npm install

# Atau gunakan package.json yang sudah ada:
npm install \
  @react-navigation/native @react-navigation/native-stack \
  @react-navigation/bottom-tabs react-native-screens \
  react-native-safe-area-context react-native-gesture-handler \
  react-native-reanimated zustand @tanstack/react-query \
  axios react-hook-form zod @hookform/resolvers \
  react-native-quick-sqlite react-native-keychain \
  react-native-vector-icons @supabase/supabase-js \
  react-native-url-polyfill react-native-linear-gradient \
  react-native-image-picker date-fns \
  @react-native-async-storage/async-storage \
  react-native-flash-message react-native-modal
```

### 2. Konfigurasi babel.config.js

```js
module.exports = {
  presets: ['module:@react-native/babel-preset'],
  plugins: [
    ['module-resolver', {
      root: ['./src'],
      alias: {
        '@': './src',
        '@screens': './src/screens',
        '@components': './src/components',
        '@stores': './src/stores',
        '@services': './src/services',
        '@hooks': './src/hooks',
        '@types': './src/types',
        '@utils': './src/utils',
        '@navigation': './src/navigation',
      },
    }],
    'react-native-reanimated/plugin',
  ],
};
```

```bash
# Install babel plugin untuk path alias
npm install -D babel-plugin-module-resolver
```

### 3. AndroidManifest.xml

Tambahkan permissions di `android/app/src/main/AndroidManifest.xml`:

```xml
<uses-permission android:name="android.permission.CAMERA" />
<uses-permission android:name="android.permission.BLUETOOTH" />
<uses-permission android:name="android.permission.BLUETOOTH_CONNECT" />
<uses-permission android:name="android.permission.BLUETOOTH_SCAN" />
<uses-permission android:name="android.permission.INTERNET" />
<uses-permission android:name="android.permission.READ_EXTERNAL_STORAGE" />
<uses-permission android:name="android.permission.WRITE_EXTERNAL_STORAGE" />
<uses-permission android:name="android.permission.VIBRATE" />
```

### 4. Jalankan di Android

```bash
# Pastikan emulator berjalan atau perangkat Android terhubung
npx react-native run-android
```

---

### 5. Setup Backend

```bash
cd backend

# Install dependencies
npm install express cors helmet express-rate-limit \
  @prisma/client bcryptjs jsonwebtoken zod \
  multer

npm install -D typescript @types/express @types/node \
  @types/bcryptjs @types/jsonwebtoken \
  prisma ts-node nodemon

# Buat file .env
cat > .env << EOF
DATABASE_URL="postgresql://user:password@host:5432/rapidpos"
JWT_SECRET="ganti-dengan-secret-yang-kuat-dan-random"
PORT=3000
EOF

# Inisialisasi Prisma
npx prisma generate
npx prisma migrate dev --name init

# Jalankan server development
npx ts-node src/index.ts
```

### 6. Setup Supabase

1. Buat project baru di https://supabase.com
2. Salin `DATABASE_URL` dari Settings > Database > Connection String
3. Jalankan `npx prisma migrate deploy`
4. Enable Row Level Security (RLS) di Supabase dashboard

---

## 🔧 Update URL Backend

Di `src/services/api/client.ts`, ganti:
```ts
export const BASE_URL = 'https://your-backend.railway.app/api';
// Dengan URL backend Anda
```

---

## 📱 Build APK

```bash
# Debug APK
cd android && ./gradlew assembleDebug
# APK ada di: android/app/build/outputs/apk/debug/app-debug.apk

# Release APK (perlu keystore)
cd android && ./gradlew assembleRelease
```

---

## 📋 Fitur yang Sudah Dibuat

### ✅ Selesai (Phase 1 Foundation)
- [x] TypeScript types lengkap (User, Product, Order, Cart, dll)
- [x] Auth Store (Zustand) + login/logout + JWT di Keychain
- [x] Cart Store (Zustand) dengan kalkulasi otomatis
- [x] API Client (Axios) + interceptors + refresh token
- [x] API Services (semua endpoint)
- [x] SQLite Service (produk, order, sync queue offline)
- [x] Navigation (Root + Auth + Main Tabs)
- [x] Login Screen
- [x] POS Screen (grid produk + keranjang)
- [x] ProductCard component
- [x] CartPanel component
- [x] CheckoutModal (semua metode bayar + kembalian)
- [x] Theme system (warna, font, spacing, shadow)
- [x] Helper functions (format rupiah, tanggal, dll)
- [x] Backend: Express + Prisma schema
- [x] Backend: Auth module (login, JWT, RBAC)
- [x] Backend: Product module (CRUD + sync)
- [x] Backend: Order module (create, void, bulk)
- [x] Backend: Reports module (summary, top products)

### 🔜 Selanjutnya (Perlu Dibuat)
- [ ] ProductsScreen (list + CRUD produk)
- [ ] OrdersScreen (riwayat transaksi)
- [ ] ReportsScreen (dashboard laporan + chart)
- [ ] SettingsScreen (pengaturan toko)
- [ ] Barcode scanner (Vision Camera)
- [ ] Bluetooth printer (struk thermal)
- [ ] Sync service (background sync offline)
- [ ] Customer management
- [ ] Low stock notifications

---

## 💡 Tips

- Gunakan **tablet Android** untuk UX POS yang optimal (split screen produk + keranjang)
- Test offline: matikan WiFi, lakukan transaksi, nyalakan WiFi lagi → lihat sync otomatis
- Printer: pastikan Bluetooth sudah pair di Settings Android sebelum test print
