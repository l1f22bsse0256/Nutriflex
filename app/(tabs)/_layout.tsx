import { Slot, usePathname } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { BottomTabBar } from '../../src/components/BottomTabBar';
import { useResponsiveLayout } from '../../src/hooks/useResponsiveLayout';

const hideTabRoutes = ['/diet-plan', '/workout-plan', '/workout-instruction', '/time-to-goal'];

export default function TabsLayout() {
  const pathname = usePathname();
  const { tabBarOffset } = useResponsiveLayout();
  const showTabs = !hideTabRoutes.some((r) => pathname.includes(r));

  return (
    <View style={styles.container}>
      <View style={[styles.content, showTabs && { marginBottom: tabBarOffset }]}>
        <Slot />
      </View>
      {showTabs && <BottomTabBar />}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { flex: 1 },
});
