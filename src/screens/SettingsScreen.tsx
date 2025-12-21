import { useEffect, useState } from 'react';
import { Alert, View, Text, StyleSheet, Switch, TouchableOpacity } from 'react-native';
import { useQueryClient } from '@tanstack/react-query';
import { useTheme } from '@/theme';
import { loadPreferences, savePreferences, PreferencesPayload } from '@/storage/preferences';
import { exportFinanceSnapshot } from '@/services/exportService';
import { clearAllData } from '@/storage/database';
import { seedInitialData } from '@/storage/seed';

const SettingsScreen = () => {
  const { colors, resolved, setMode } = useTheme();
  const [prefs, setPrefs] = useState<PreferencesPayload | null>(null);
  const [busyAction, setBusyAction] = useState<'export' | 'clear' | null>(null);
  const client = useQueryClient();

  useEffect(() => {
    loadPreferences().then(setPrefs);
  }, []);

  const toggleNotifications = (field: keyof PreferencesPayload['notifications']) => {
    if (!prefs) return;
    const updated: PreferencesPayload = {
      ...prefs,
      notifications: { ...prefs.notifications, [field]: !prefs.notifications[field] }
    };
    setPrefs(updated);
    savePreferences(updated);
  };

  const handleExportData = async () => {
    setBusyAction('export');
    try {
      await exportFinanceSnapshot();
    } catch (error) {
      Alert.alert('Export failed', 'Unable to share the local snapshot right now.');
    } finally {
      setBusyAction(null);
    }
  };

  const confirmClearData = () => {
    Alert.alert(
      'Clear local data?',
      'This removes budgets, expenses, savings buckets, income, alerts, and watch zones from this device.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            setBusyAction('clear');
            try {
              await clearAllData();
              await seedInitialData();
              client.invalidateQueries();
            } catch (error) {
              Alert.alert('Reset failed', 'Something went wrong while clearing local data.');
            } finally {
              setBusyAction(null);
            }
          }
        }
      ]
    );
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}> 
      <Text style={[styles.heading, { color: colors.textPrimary }]}>Settings</Text>
      <Text style={[styles.sectionTitle, { color: colors.textSecondary }]}>Appearance</Text>
      <View style={[styles.row, { borderBottomColor: colors.card }]}> 
        <Text style={[styles.label, { color: colors.textPrimary }]}>Dark mode</Text>
        <Switch value={resolved === 'dark'} onValueChange={value => setMode(value ? 'dark' : 'light')} />
      </View>

      {prefs && (
        <>
          <Text style={[styles.sectionTitle, { color: colors.textSecondary }]}>Notifications</Text>
          <View style={[styles.row, { borderBottomColor: colors.card }]}> 
            <Text style={[styles.label, { color: colors.textPrimary }]}>Budget alerts</Text>
            <Switch
              value={prefs.notifications.enableBudgetAlerts}
              onValueChange={() => toggleNotifications('enableBudgetAlerts')}
            />
          </View>
          <View style={[styles.row, { borderBottomColor: colors.card }]}> 
            <Text style={[styles.label, { color: colors.textPrimary }]}>Gold alerts</Text>
            <Switch
              value={prefs.notifications.enableGoldAlerts}
              onValueChange={() => toggleNotifications('enableGoldAlerts')}
            />
          </View>
          <View style={[styles.row, { borderBottomColor: colors.card }]}> 
            <Text style={[styles.label, { color: colors.textPrimary }]}>Savings milestones</Text>
            <Switch
              value={prefs.notifications.enableSavingsMilestones}
              onValueChange={() => toggleNotifications('enableSavingsMilestones')}
            />
          </View>
        </>
      )}

      <Text style={[styles.sectionTitle, { color: colors.textSecondary }]}>Privacy & data</Text>
      <TouchableOpacity
        style={[styles.actionButton, { borderColor: colors.card }]}
        onPress={handleExportData}
        disabled={busyAction === 'export'}
      >
        <Text style={[styles.label, { color: colors.textPrimary }]}>
          {busyAction === 'export' ? 'Exporting snapshot...' : 'Export local data'}
        </Text>
        <Text style={[styles.actionDescription, { color: colors.textSecondary }]}>
          Shares an encrypted JSON snapshot using the system share sheet.
        </Text>
      </TouchableOpacity>
      <TouchableOpacity
        style={[styles.actionButton, { borderColor: colors.card }]}
        onPress={confirmClearData}
        disabled={busyAction === 'clear'}
      >
        <Text style={[styles.label, { color: colors.error }]}>
          {busyAction === 'clear' ? 'Clearing data...' : 'Clear device data'}
        </Text>
        <Text style={[styles.actionDescription, { color: colors.textSecondary }]}>
          Removes budgets, expenses, savings, and alerts from this device only.
        </Text>
      </TouchableOpacity>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, padding: 16 },
  heading: { fontSize: 26, fontWeight: '700', marginBottom: 16 },
  sectionTitle: { fontSize: 13, textTransform: 'uppercase', marginTop: 24, marginBottom: 8 },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 16, borderBottomWidth: 1 },
  label: { fontSize: 16 },
  actionButton: { borderWidth: 1, borderRadius: 16, padding: 16, marginTop: 12 },
  actionDescription: { fontSize: 13, marginTop: 4 }
});

export default SettingsScreen;
