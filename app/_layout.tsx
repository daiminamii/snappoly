import '../global.css';
import { useRef, useState } from 'react';
import { View, ActivityIndicator } from 'react-native';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { useFonts } from 'expo-font';
import * as SplashScreen from 'expo-splash-screen';
import { useBgm } from '../hooks/useBgm';
import { AnimatedSplash } from '../components/ui/AnimatedSplash';
import { SettingsProvider } from '../contexts/SettingsContext';

// ネイティブスプラッシュを保持（モジュールトップで呼ぶ）
SplashScreen.preventAutoHideAsync().catch(() => {});

export default function RootLayout() {
  return (
    <SettingsProvider>
      <InnerLayout />
    </SettingsProvider>
  );
}

/** フォント・BGM・スプラッシュ・ナビゲーションを管理する内部レイアウト */
function InnerLayout() {
  // splashDone を ref で管理（戻るナビゲーション時の再表示防止）
  const splashDoneRef = useRef(false);
  const [showSplash, setShowSplash] = useState(true);

  // カスタムフォント（丸ゴシック）のロード
  const [fontsLoaded] = useFonts({
    'ZenMaruGothic-Bold': require('../assets/fonts/ZenMaruGothic-Bold.ttf'),
  });

  // BGMをループ再生
  useBgm();

  // フォント読み込み中はネイティブスプラッシュのまま待機
  if (!fontsLoaded) {
    return (
      <View className="flex-1 items-center justify-center bg-cream">
        <ActivityIndicator size="large" color="#FF8FAB" />
      </View>
    );
  }

  // フォント準備完了 → ネイティブスプラッシュを隠す（カスタムアニメに切り替え）
  if (!splashDoneRef.current && showSplash) {
    SplashScreen.hideAsync().catch(() => {});
  }

  const handleSplashComplete = () => {
    splashDoneRef.current = true;
    setShowSplash(false);
  };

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

      {/* カスタムスプラッシュオーバーレイ */}
      {showSplash && !splashDoneRef.current && (
        <AnimatedSplash onComplete={handleSplashComplete} />
      )}
    </SafeAreaProvider>
  );
}
