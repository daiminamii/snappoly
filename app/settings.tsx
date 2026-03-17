import { View, Text, Image } from 'react-native';
import { router } from 'expo-router';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { AnimatedPressable } from '../components/ui/AnimatedPressable';
import { FloatingBackground } from '../components/ui/FloatingBackground';
import { useReducedMotion } from '../utils/animations';
import {
  useSettings,
  useUpdateSettings,
  useResetSettings,
} from '../contexts/SettingsContext';

export default function SettingsScreen() {
  const settings = useSettings();
  const update = useUpdateSettings();
  const reset = useResetSettings();
  const reducedMotion = useReducedMotion();

  const entering = reducedMotion ? undefined : FadeInDown.duration(400);

  return (
    <View className="flex-1 px-6 pt-4">
      <FloatingBackground variant="home" />

      {/* ヘッダー */}
      <View style={{ alignItems: 'center', marginBottom: 16 }}>
        <Image
          source={require('../assets/mascot.png')}
          style={{ width: 60, height: 60 }}
          resizeMode="contain"
        />
        <Text className="font-maru text-2xl text-cocoa">せってい</Text>
      </View>

      {/* おんがく ON/OFF */}
      <Animated.View entering={entering} style={{ marginBottom: 12 }}>
        <AnimatedPressable
          onPress={() => update({ bgmEnabled: !settings.bgmEnabled })}
          className="rounded-2xl px-4 py-3"
          style={{
            backgroundColor: '#F0E8E0',
            flexDirection: 'row',
            justifyContent: 'space-between',
            alignItems: 'center',
          }}
        >
          <Text className="font-maru text-base text-cocoa">おんがく</Text>
          <Text style={{ fontSize: 24 }}>{settings.bgmEnabled ? '🔊' : '🔇'}</Text>
        </AnimatedPressable>
      </Animated.View>

      {/* こうかおん ON/OFF */}
      <Animated.View entering={entering} style={{ marginBottom: 20 }}>
        <AnimatedPressable
          onPress={() => update({ sfxEnabled: !settings.sfxEnabled })}
          className="rounded-2xl px-4 py-3"
          style={{
            backgroundColor: '#F0E8E0',
            flexDirection: 'row',
            justifyContent: 'space-between',
            alignItems: 'center',
          }}
        >
          <Text className="font-maru text-base text-cocoa">こうかおん</Text>
          <Text style={{ fontSize: 24 }}>{settings.sfxEnabled ? '🔊' : '🔇'}</Text>
        </AnimatedPressable>
      </Animated.View>

      {/* リセット */}
      <AnimatedPressable
        onPress={reset}
        android_ripple={{ color: 'rgba(0,0,0,0.1)' }}
        className="min-h-[40px] rounded-full px-4"
        style={{ backgroundColor: '#E8DED4', alignSelf: 'center', marginBottom: 12 }}
      >
        <Text className="font-maru text-sm text-cocoa">リセット</Text>
      </AnimatedPressable>

      {/* もどる */}
      <AnimatedPressable
        onPress={() => router.back()}
        android_ripple={{ color: 'rgba(0,0,0,0.1)' }}
        className="min-h-[48px] rounded-full bg-lavender"
        style={{ elevation: 2 }}
      >
        <Text className="font-maru text-base text-cocoa">もどる</Text>
      </AnimatedPressable>
    </View>
  );
}
