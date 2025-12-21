import { PropsWithChildren, useEffect, useState } from 'react';
import { ActivityIndicator, View, Text, StyleSheet } from 'react-native';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { initializeNotifications } from '@/services/notificationService';
import { setupBackgroundPriceChecks } from '@/services/backgroundTasks';
import { runMigrations } from '@/storage/database';
import { seedInitialData } from '@/storage/seed';
import { FinanceProvider } from './FinanceProvider';

const client = new QueryClient();

export const AppProviders = ({ children }: PropsWithChildren) => {
  const [isReady, setReady] = useState(false);
  const [error, setError] = useState<Error | null>(null);

  useEffect(() => {
    let isMounted = true;

    const bootstrap = async () => {
      try {
        await runMigrations();
        await seedInitialData();
        await initializeNotifications();
        await setupBackgroundPriceChecks();
        if (isMounted) {
          setReady(true);
        }
      } catch (err) {
        console.error('App bootstrap failed', err);
        if (isMounted) {
          setError(err as Error);
        }
      }
    };

    bootstrap();

    return () => {
      isMounted = false;
    };
  }, []);

  if (error) {
    return (
      <View style={styles.centered}>
        <Text style={styles.message}>Unable to initialize the app.</Text>
        <Text style={styles.details}>{error.message}</Text>
      </View>
    );
  }

  if (!isReady) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator />
        <Text style={styles.message}>Preparing your finance workspace...</Text>
      </View>
    );
  }

  return (
    <QueryClientProvider client={client}>
      <FinanceProvider>{children}</FinanceProvider>
    </QueryClientProvider>
  );
};

const styles = StyleSheet.create({
  centered: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 24 },
  message: { marginTop: 12, textAlign: 'center', fontWeight: '600' },
  details: { marginTop: 8, textAlign: 'center' }
});
