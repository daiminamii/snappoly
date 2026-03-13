import '../global.css';
import { View, ActivityIndicator } from 'react-native';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { useFonts } from 'expo-font';
import { useBgm } from '../hooks/useBgm';

export default function RootLayout() {
  // カスタムフォント（丸ゴシック）のロード
  const [fontsLoaded] = useFonts({
    'ZenMaruGothic-Bold': require('../assets/fonts/ZenMaruGothic-Bold.ttf'),
  });

  // BGMをループ再生
  useBgm();

  // フォント読み込み中はローディング表示
  if (!fontsLoaded) {
    return (
      <View className="flex-1 items-center justify-center bg-cream">
        <ActivityIndicator size="large" color="#FF8FAB" />
      </View>
    );
  }

  return (
    <SafeAreaProvider>
      {/* cream → cream-dark の縦グラデーション背景 */}
      <LinearGradient
        colors={['#FFF8F0', '#FFE8D0']}
        style={{ flex: 1 }}
      >
        <SafeAreaView className="flex-1">
          <StatusBar style="dark" />
          <Stack
            screenOptions={{
              headerShown: false,
              animation: 'slide_from_right',
              contentStyle: { backgroundColor: 'transparent' },
            }}
          />
        </SafeAreaView>
      </LinearGradient>
    </SafeAreaProvider>
  );
}
