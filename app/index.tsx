import { Redirect } from 'expo-router';
import { View } from 'react-native';
import { savedLanguage } from '@/src/platform/language';
import { useApp } from '@/src/state/AppProvider';
import { colors } from '@/src/ui/theme';

export default function Index() {
  const { status, onboarded } = useApp();
  if (status === 'loading') return <View style={{ flex: 1, backgroundColor: colors.bg }} />;
  return <Redirect href={onboarded ? '/(tabs)' : savedLanguage() ? '/welcome' : '/language'} />;
}
