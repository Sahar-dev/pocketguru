import { useState } from 'react';
import { Modal, View, Text, TouchableOpacity, StyleSheet, FlatList } from 'react-native';
import Icon from 'react-native-vector-icons/Feather';
import { useTheme } from '@/theme';

export interface SelectOption {
  label: string;
  value: string;
  description?: string;
}

interface Props {
  label?: string;
  value?: string;
  placeholder?: string;
  options: SelectOption[];
  onChange: (value: string) => void;
}

const SelectField = ({
  label = 'Select an option',
  value,
  placeholder = 'Choose an option',
  options,
  onChange
}: Props) => {
  const { colors } = useTheme();
  const [visible, setVisible] = useState(false);
  const selected = options.find(option => option.value === value);

  return (
    <>
      <TouchableOpacity style={[styles.field, { borderColor: colors.textSecondary }]} onPress={() => setVisible(true)}>
        <View>
          <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>{label}</Text>
          <Text style={[styles.fieldValue, { color: selected ? colors.textPrimary : colors.textSecondary }]}>
            {selected ? selected.label : placeholder}
          </Text>
        </View>
        <Icon name="chevron-down" size={20} color={colors.textSecondary} />
      </TouchableOpacity>
      <Modal transparent visible={visible} animationType="fade" onRequestClose={() => setVisible(false)}>
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor: colors.card }]}>
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: colors.textPrimary }]}>{label}</Text>
              <TouchableOpacity onPress={() => setVisible(false)}>
                <Icon name="x" size={18} color={colors.textSecondary} />
              </TouchableOpacity>
            </View>
            <FlatList
              data={options}
              keyExtractor={item => item.value}
              renderItem={({ item }) => (
                <TouchableOpacity
                  style={styles.optionRow}
                  onPress={() => {
                    onChange(item.value);
                    setVisible(false);
                  }}
                >
                  <View>
                    <Text style={[styles.optionLabel, { color: colors.textPrimary }]}>{item.label}</Text>
                    {item.description ? (
                      <Text style={[styles.optionDescription, { color: colors.textSecondary }]}>{item.description}</Text>
                    ) : null}
                  </View>
                  {value === item.value ? <Icon name="check" size={18} color={colors.accent} /> : null}
                </TouchableOpacity>
              )}
              ItemSeparatorComponent={() => <View style={[styles.divider, { backgroundColor: colors.card }]} />}
              showsVerticalScrollIndicator={false}
            />
          </View>
        </View>
      </Modal>
    </>
  );
};

const styles = StyleSheet.create({
  field: {
    borderWidth: 1,
    borderRadius: 12,
    padding: 12,
    marginTop: 12,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center'
  },
  fieldLabel: { fontSize: 12, textTransform: 'uppercase', letterSpacing: 0.6 },
  fieldValue: { fontSize: 16, fontWeight: '600', marginTop: 4 },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.4)', justifyContent: 'center', padding: 16 },
  modalContent: { borderRadius: 20, padding: 16, maxHeight: '70%' },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  modalTitle: { fontSize: 16, fontWeight: '600' },
  optionRow: { paddingVertical: 12, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  optionLabel: { fontSize: 16, fontWeight: '600' },
  optionDescription: { fontSize: 12, marginTop: 2 },
  divider: { height: 1, opacity: 0.3 }
});

export default SelectField;
