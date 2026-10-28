import { Tabs } from 'expo-router';
import { ar } from '@/src/core/copy/ar-TN';
import { TabIcon } from '@/src/ui/components/TabIcon';
import { colors, fonts } from '@/src/ui/theme';

export default function TabsLayout() {
  return (
    <Tabs screenOptions={{
      headerShown: false,
      tabBarActiveTintColor: colors.blue,
      tabBarInactiveTintColor: colors.ink2,
      tabBarStyle: { backgroundColor: colors.card, borderTopColor: colors.border },
      tabBarLabelStyle: { fontFamily: fonts.bodyMedium, fontSize: 13 },
    }}>
      <Tabs.Screen name="index" options={{ title: ar.tabs.home, tabBarIcon: ({ color }) => <TabIcon name="home" color={color ?? colors.ink2} /> }} />
      <Tabs.Screen name="stats" options={{ title: ar.tabs.stats, tabBarIcon: ({ color }) => <TabIcon name="stats" color={color ?? colors.ink2} /> }} />
      <Tabs.Screen name="settings" options={{ title: ar.tabs.settings, tabBarIcon: ({ color }) => <TabIcon name="settings" color={color ?? colors.ink2} /> }} />
    </Tabs>
  );
}
