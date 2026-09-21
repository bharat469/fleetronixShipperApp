import React from 'react';
import { View, Text, StyleSheet, FlatList } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Colors, FontFamily } from '../../helpers';

const SHIPMENTS = [
  { id: 'SHP-98421', route: 'Chicago ➔ Atlanta', status: 'In Transit', driver: 'Marcus Vance' },
  { id: 'SHP-98422', route: 'Dallas ➔ Denver', status: 'Loading', driver: 'Sarah Chen' },
  { id: 'SHP-98423', route: 'Seattle ➔ San Francisco', status: 'Scheduled', driver: 'David Miller' },
  { id: 'SHP-98424', route: 'Miami ➔ New York', status: 'Delivered', driver: 'Robert Taylor' },
];

export const ShipmentsScreen: React.FC = () => {
  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>All Shipments</Text>
      </View>
      <FlatList
        data={SHIPMENTS}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.list}
        renderItem={({ item }) => (
          <View style={styles.card}>
            <View style={styles.row}>
              <Text style={styles.id}>{item.id}</Text>
              <Text style={styles.status}>{item.status}</Text>
            </View>
            <Text style={styles.route}>{item.route}</Text>
            <Text style={styles.driver}>Driver: {item.driver}</Text>
          </View>
        )}
      />
    </SafeAreaView>
  );
};

export default ShipmentsScreen;

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8F9FA' },
  header: { padding: 20, backgroundColor: '#FFFFFF', borderBottomWidth: 1, borderColor: Colors.border.primary },
  title: { fontFamily: FontFamily.bold, fontSize: 22, color: Colors.text.primary },
  list: { padding: 20, gap: 12 },
  card: { backgroundColor: '#FFFFFF', padding: 16, borderRadius: 14, borderWidth: 1, borderColor: Colors.border.primary, gap: 4 },
  row: { flexDirection: 'row', justifyContent: 'space-between' },
  id: { fontFamily: FontFamily.bold, fontSize: 15, color: Colors.text.primary },
  status: { fontFamily: FontFamily.bold, fontSize: 12, color: Colors.primary.main },
  route: { fontFamily: FontFamily.medium, fontSize: 14, color: Colors.text.primary },
  driver: { fontFamily: FontFamily.regular, fontSize: 12, color: Colors.text.secondary },
});
