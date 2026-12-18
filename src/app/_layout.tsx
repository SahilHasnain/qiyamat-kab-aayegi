import { Stack } from 'expo-router';
import { StatusBar, useColorScheme } from 'react-native';

import { Colors } from '@/constants/theme';
import { EditionProvider } from '@/lib/edition';

export default function RootLayout() {
  const scheme = useColorScheme();
  const colors = Colors[scheme === 'dark' ? 'dark' : 'light'];

  return (
    <EditionProvider>
      <StatusBar
        barStyle={scheme === 'dark' ? 'light-content' : 'dark-content'}
        backgroundColor={colors.background}
        translucent={false}
      />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: colors.background },
        }}>
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="read/[topicId]" />
      </Stack>
    </EditionProvider>
  );
}
