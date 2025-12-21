import { PropsWithChildren, useCallback, useEffect, useState } from 'react';
import { View, ActivityIndicator, Text, Button, StyleSheet } from 'react-native';
import { ensureBiometricAuth } from '@/services/biometricService';

const BiometricGate = ({ children }: PropsWithChildren) => {
  const [unlocked, setUnlocked] = useState(false);
  const [isLoading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const authenticate = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const success = await ensureBiometricAuth();
      if (success) {
        setUnlocked(true);
      } else {
        setError('Biometric authentication failed.');
      }
    } catch (authError) {
      const message = authError instanceof Error ? authError.message : 'Authentication error.';
      setError(message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    authenticate();
  }, [authenticate]);

  if (!unlocked) {
    return (
      <View style={styles.container}>
        {isLoading ? (
          <>
            <ActivityIndicator />
            <Text style={styles.message}>Verifying identity...</Text>
          </>
        ) : (
          <>
            <Text style={styles.message}>{error ?? 'Biometric authentication required.'}</Text>
            <Button title="Retry" onPress={authenticate} />
            {__DEV__ ? <Button title="Skip (dev)" onPress={() => setUnlocked(true)} /> : null}
          </>
        )}
      </View>
    );
  }

  return children;
};

const styles = StyleSheet.create({
  container: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 24 },
  message: { marginTop: 12, textAlign: 'center' }
});

export default BiometricGate;
