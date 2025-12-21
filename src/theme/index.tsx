import { createContext, useContext, useEffect, useMemo, useState, PropsWithChildren, useCallback } from 'react';
import { ActivityIndicator, View, useColorScheme } from 'react-native';
import { darkPalette, lightPalette } from './colors';
import { loadPreferences, savePreferences, PreferencesPayload } from '@/storage/preferences';

export type ThemeMode = 'system' | 'light' | 'dark';

interface ThemeValue {
  colors: typeof darkPalette;
  mode: ThemeMode;
  resolved: 'light' | 'dark';
  setMode: (mode: ThemeMode) => void;
}

const ThemeContext = createContext<ThemeValue | null>(null);

export const ThemeProvider = ({ children }: PropsWithChildren) => {
  const system = useColorScheme();
  const [mode, setMode] = useState<ThemeMode>('system');
  const [prefs, setPrefs] = useState<PreferencesPayload | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    loadPreferences().then(stored => {
      setPrefs(stored);
      setMode(stored.theme ?? 'system');
      setReady(true);
    });
  }, []);

  const resolved = mode === 'system' ? system ?? 'light' : mode;
  const colors = useMemo(() => (resolved === 'dark' ? darkPalette : lightPalette), [resolved]);

  const handleSetMode = useCallback(
    (next: ThemeMode) => {
      setMode(next);
      if (prefs) {
        const updated = { ...prefs, theme: next };
        setPrefs(updated);
        savePreferences(updated);
      }
    },
    [prefs]
  );

  const value = useMemo<ThemeValue>(
    () => ({ colors, mode, resolved: resolved === 'dark' ? 'dark' : 'light', setMode: handleSetMode }),
    [colors, mode, resolved, handleSetMode]
  );

  if (!ready) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
        <ActivityIndicator />
      </View>
    );
  }

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
};

export const useTheme = () => {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error('useTheme must be used within ThemeProvider');
  return ctx;
};
