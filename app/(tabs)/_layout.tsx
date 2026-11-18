import { Tabs, usePathname } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useApp } from '@/src/state/AppProvider';
import { copy } from '@/src/core/copy';
import { TabIcon } from '@/src/ui/components/TabIcon';
import { colors, fonts, isNightMood, night } from '@/src/ui/theme';

export default function TabsLayout() {
  const app = useApp();
  const pathname = usePathname();
  const showsTerrace = pathname === '/' || pathname === '/heal' || pathname === '/break';
  const homeIsNight = isNightMood(app.mood) && !!app.todayRecord;
  return (
    <>
      <StatusBar style={showsTerrace && homeIsNight ? 'light' : 'dark'} />
      <Tabs screenOptions={({ route }) => {
        const palette = route.name === 'index' && homeIsNight ? night : colors;
        return {
          headerShown: false,
          tabBarActiveTintColor: palette.blue,
          tabBarInactiveTintColor: palette.ink2,
          tabBarStyle: { backgroundColor: palette.card, borderTopColor: palette.border },
          tabBarLabelStyle: { fontFamily: fonts.bodyMedium, fontSize: 13 },
        };
      }}>
        <Tabs.Screen name="index" options={{ title: copy.tabs.home, tabBarIcon: ({ color }) => <TabIcon name="home" color={color ?? colors.ink2} /> }} />
        <Tabs.Screen name="stats" options={{ title: copy.tabs.stats, tabBarIcon: ({ color }) => <TabIcon name="stats" color={color ?? colors.ink2} /> }} />
        <Tabs.Screen name="settings" options={{ title: copy.tabs.settings, tabBarIcon: ({ color }) => <TabIcon name="settings" color={color ?? colors.ink2} /> }} />
      </Tabs>
    </>
  );
}
