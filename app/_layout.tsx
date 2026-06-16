import 'react-native-gesture-handler';
import 'react-native-reanimated';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { InteractionManager, LogBox } from 'react-native';
import { useEffect } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { OfflineBanner } from '../src/components/OfflineBanner';
import { SessionBootstrap } from '../src/components/SessionBootstrap';
import { PremiumProvider } from '../src/context/PremiumContext';
import { UserProvider } from '../src/context/UserContext';
import { prefetchPremiumImages } from '../src/utils/prefetchImages';

export default function RootLayout() {
  useEffect(() => {
    LogBox.ignoreLogs([
      'SafeAreaView has been deprecated',
      'expo-notifications: Android Push notifications',
    ]);
    const task = InteractionManager.runAfterInteractions(() => {
      prefetchPremiumImages();
    });
    return () => task.cancel();
  }, []);
  return (
    <SafeAreaProvider>
      <UserProvider>
        <PremiumProvider>
        <SessionBootstrap>
          <StatusBar style="dark" />
          <OfflineBanner />
          <Stack
            screenOptions={{
              headerShown: false,
              animation: 'slide_from_right',
              gestureEnabled: true,
              fullScreenGestureEnabled: true,
              animationMatchesGesture: true,
            }}
          >
          <Stack.Screen name="index" />
          <Stack.Screen name="loading" options={{ animation: 'fade' }} />
          <Stack.Screen name="splash" />
          <Stack.Screen name="sign-in" />
          <Stack.Screen name="forgot-password" />
          <Stack.Screen name="register" />
          <Stack.Screen name="input-metrics" />
          <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
          <Stack.Screen name="diet-plan" />
          <Stack.Screen name="workout-plan" />
          <Stack.Screen name="workout-instruction" />
          <Stack.Screen name="time-to-goal" />
          <Stack.Screen name="edit-profile" />
          <Stack.Screen name="notifications" />
          <Stack.Screen name="privacy" />
          <Stack.Screen name="change-password" />
          <Stack.Screen name="subscription" />
          <Stack.Screen name="premium-features" />
          <Stack.Screen name="payment" />
        </Stack>
        </SessionBootstrap>
        </PremiumProvider>
      </UserProvider>
    </SafeAreaProvider>
  );
}
