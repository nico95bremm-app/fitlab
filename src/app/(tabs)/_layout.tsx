import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { Tabs } from 'expo-router/tabs';
import { Pressable } from 'react-native';
import { C } from '../../components/ui';

export default function TabLayout() {
  return (
    <Tabs
      screenOptions={{
        headerStyle: { backgroundColor: C.bg },
        headerTintColor: C.text,
        headerTitleStyle: { fontWeight: '800', fontSize: 20 },
        headerShadowVisible: false,
        tabBarStyle: { backgroundColor: C.card, borderTopColor: C.border },
        tabBarActiveTintColor: C.accent,
        tabBarInactiveTintColor: C.muted,
        sceneStyle: { backgroundColor: C.bg },
        tabBarLabelStyle: { fontWeight: '600' },
        headerRight: () => (
          <Pressable onPress={() => router.push('/settings')} hitSlop={10} style={{ marginRight: 16 }} accessibilityLabel="Einstellungen">
            <Ionicons name="settings-outline" size={22} color={C.muted} />
          </Pressable>
        ),
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'Training',
          tabBarIcon: ({ color, size }) => <Ionicons name="barbell" color={color as string} size={size} />,
        }}
      />
      <Tabs.Screen
        name="koerper"
        options={{
          title: 'Körper',
          tabBarIcon: ({ color, size }) => <Ionicons name="body" color={color as string} size={size} />,
        }}
      />
      <Tabs.Screen
        name="wissen"
        options={{
          title: 'Wissen',
          tabBarIcon: ({ color, size }) => <Ionicons name="flask" color={color as string} size={size} />,
        }}
      />
    </Tabs>
  );
}
