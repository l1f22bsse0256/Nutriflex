import { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { isBackendOnline, subscribeBackendOnline } from '../services/backendConnectivity';
import { theme } from '../theme';

export function OfflineBanner() {
  const [online, setOnline] = useState(isBackendOnline());

  useEffect(() => subscribeBackendOnline(setOnline), []);

  if (online) return null;

  return (
    <View style={styles.banner} accessibilityRole="alert">
      <Text style={styles.text}>Offline — showing saved data. Sync resumes when the server is back.</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  banner: {
    backgroundColor: '#FFF3E0',
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#FFB74D',
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  text: {
    color: '#E65100',
    fontSize: 13,
    textAlign: 'center',
    fontWeight: '500',
  },
});
