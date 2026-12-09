import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { C } from '../components/ui';
import { IS_PREVIEW } from '../lib/store';
import { IS_DARK } from '../lib/theme';

export default function RootLayout() {
  return (
    <>
      <StatusBar style={IS_DARK ? 'light' : 'dark'} />
      {IS_PREVIEW && (
        <SafeAreaView edges={['top']} style={{ backgroundColor: '#B45309' }}>
          <View style={{ paddingVertical: 4, alignItems: 'center' }}>
            <Text style={{ color: '#fff', fontSize: 12, fontWeight: '700', textAlign: 'center', paddingHorizontal: 8 }}>
              VORSCHAU – noch nicht freigegeben. Änderungen hier betreffen nicht deine echten Daten.
            </Text>
          </View>
        </SafeAreaView>
      )}
      <Stack
        screenOptions={{
          headerStyle: { backgroundColor: C.bg },
          headerTintColor: C.text,
          headerTitleStyle: { fontWeight: '700' },
          headerShadowVisible: false,
          contentStyle: { backgroundColor: C.bg },
          headerBackTitle: 'Zurück',
        }}
      >
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="workout/[id]" options={{ title: 'Training' }} />
        <Stack.Screen name="exercise/[id]" options={{ title: 'Übung' }} />
        <Stack.Screen name="plan/[id]" options={{ title: 'Plan bearbeiten' }} />
        <Stack.Screen name="article/[id]" options={{ title: 'Wissen' }} />
        <Stack.Screen name="summary/[id]" options={{ title: 'Zusammenfassung' }} />
        <Stack.Screen name="templates" options={{ title: 'Programme' }} />
        <Stack.Screen name="exercises" options={{ title: 'Übungen' }} />
        <Stack.Screen name="settings" options={{ title: 'Einstellungen' }} />
        <Stack.Screen name="log" options={{ title: 'Training nachtragen' }} />
        <Stack.Screen name="calendar" options={{ title: 'Kalender' }} />
        <Stack.Screen name="progress" options={{ title: 'Fortschritt' }} />
        <Stack.Screen name="photos" options={{ title: 'Fortschrittsfotos' }} />
        <Stack.Screen name="calculator" options={{ title: '1RM-Rechner' }} />
        <Stack.Screen name="year" options={{ title: 'Dein Jahr' }} />
      </Stack>
    </>
  );
}
