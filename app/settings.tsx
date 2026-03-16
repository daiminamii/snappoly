import { View, Text, Image } from 'react-native';
import { router } from 'expo-router';
import Animated, { FadeInDown } from 'react-native-reanimated';
import Slider from '@react-native-community/slider';
import { AnimatedPressable } from '../components/ui/AnimatedPressable';
import { FloatingBackground } from '../components/ui/FloatingBackground';
import { useReducedMotion, SPRING_BOUNCY } from '../utils/animations';
import {
  useSettings,
  useUpdateSettings,
  useResetSettings,
} from '../contexts/SettingsContext';
import type { ImageQuality } from '../types/Settings';

const QUALITY_PRESETS: { value: ImageQuality; label: string }[] = [
  { value: 512, label: 'はやい' },
  { value: 1024, label: 'ふつう' },
  { value: 1536, label: 'きれい' },
];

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

      {/* さんかくのおおきさ（meshDensity: 小さい値=細かい、大きい値=粗い） */}
      <Animated.View entering={entering} style={{ marginBottom: 20 }}>
        <Text className="font-maru text-base text-cocoa" style={{ marginBottom: 4 }}>
          はいけいのこまかさ
        </Text>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <Text style={{ fontSize: 18 }}>{'🔺🔺🔺'}</Text>
          <View style={{ flex: 1 }}>
            <Slider
              minimumValue={20}
              maximumValue={80}
              step={5}
              value={settings.meshDensity}
              onValueChange={(v) => update({ meshDensity: v })}
              minimumTrackTintColor="#FF8FAB"
              maximumTrackTintColor="#E8DED4"
              thumbTintColor="#FF8FAB"
            />
          </View>
          <Text style={{ fontSize: 18 }}>{'🔺'}</Text>
        </View>
        <Text className="font-maru text-xs text-cocoa-light" style={{ textAlign: 'center' }}>
          ひだり＝こまかい　みぎ＝おおきい
        </Text>
      </Animated.View>

      {/* おかおのこまかさ（faceDensity） */}
      <Animated.View entering={entering} style={{ marginBottom: 20 }}>
        <Text className="font-maru text-base text-cocoa" style={{ marginBottom: 4 }}>
          おかおのこまかさ
        </Text>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <Text style={{ fontSize: 18 }}>{'😊😊😊'}</Text>
          <View style={{ flex: 1 }}>
            <Slider
              minimumValue={15}
              maximumValue={60}
              step={5}
              value={settings.faceDensity}
              onValueChange={(v) => update({ faceDensity: v })}
              minimumTrackTintColor="#87CEEB"
              maximumTrackTintColor="#E8DED4"
              thumbTintColor="#87CEEB"
            />
          </View>
          <Text style={{ fontSize: 18 }}>{'😊'}</Text>
        </View>
        <Text className="font-maru text-xs text-cocoa-light" style={{ textAlign: 'center' }}>
          ひだり＝こまかい　みぎ＝おおきい
        </Text>
      </Animated.View>

      {/* しゃしんのきれいさ（imageQuality） */}
      <Animated.View entering={entering} style={{ marginBottom: 20 }}>
        <Text className="font-maru text-base text-cocoa" style={{ marginBottom: 8 }}>
          しゃしんのきれいさ
        </Text>
        <View style={{ flexDirection: 'row', gap: 8, justifyContent: 'center' }}>
          {QUALITY_PRESETS.map(({ value, label }) => (
            <AnimatedPressable
              key={value}
              onPress={() => update({ imageQuality: value })}
              className="rounded-2xl px-4 py-3"
              style={{
                backgroundColor: settings.imageQuality === value ? '#FF8FAB' : '#F0E8E0',
                elevation: settings.imageQuality === value ? 3 : 1,
                flex: 1,
              }}
            >
              <Text
                className="font-maru text-sm"
                style={{
                  color: settings.imageQuality === value ? 'white' : '#8B6F5E',
                  textAlign: 'center',
                }}
              >
                {label}
              </Text>
            </AnimatedPressable>
          ))}
        </View>
      </Animated.View>

      {/* おんがく（bgmEnabled） */}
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

      {/* こうかおん（sfxEnabled） */}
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
        className="rounded-full px-4 py-2"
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
