import React, { useEffect } from 'react';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import FlashMessage from 'react-native-flash-message';
import { StyleSheet } from 'react-native';
import AppNavigator from '@/navigation/AppNavigator';
import { useAuthStore } from '@/stores/authStore';
import { initDatabase } from '@/services/db/sqlite';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 1000 * 60 * 5,    // 5 menit
      gcTime: 1000 * 60 * 30,      // 30 menit
      retry: 2,
      retryDelay: 1000,
    },
    mutations: {
      retry: 1,
    },
  },
});

export default function App() {
  const loadStoredAuth = useAuthStore(s => s.loadStoredAuth);

  useEffect(() => {
    const init = async () => {
      // Inisialisasi SQLite database
      await initDatabase();
      // Load token tersimpan
      await loadStoredAuth();
    };
    init();
  }, []);

  return (
    <GestureHandlerRootView style={styles.root}>
      <QueryClientProvider client={queryClient}>
        <AppNavigator />
        <FlashMessage position="top" />
      </QueryClientProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
});
