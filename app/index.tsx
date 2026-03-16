import { useEffect } from 'react';
import { View, Text, Image, Pressable } from 'react-native';
import { router } from 'expo-router';
import * as ImagePicker from 'expo-image-picker';
import * as Haptics from 'expo-haptics';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withRepeat,
  withSequence,
  withTiming,
  FadeInDown,
  FadeInUp,
  ZoomIn,
  Easing,
} from 'react-native-reanimated';
import { AnimatedPressable } from '../components/ui/AnimatedPressable';
import { PawPrintDecoration } from '../components/ui/PawPrintDecoration';
import { FloatingBackground } from '../components/ui/FloatingBackground';
import { useReducedMotion, SPRING_BOUNCY } from '../utils/animations';
import { useSound } from '../hooks/useSound';
import { keepBgmAlive, clearBgmAlive } from '../hooks/useBgm';

export default function HomeScreen() {
  const reducedMotion = useReducedMotion();
  const { playTap, playShutter } = useSound();

  // 結果画面へ遷移
  const navigateToResult = (uri: string) => {
    router.push({ pathname: '/result', params: { imageUri: uri } });
  };

  // カメラ撮影
  const handleTakePhoto = async () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    playShutter();
    keepBgmAlive();
    try {
      const result = await ImagePicker.launchCameraAsync({
        mediaTypes: ['images'],
        quality: 1,
      });
      if (!result.canceled) {
        navigateToResult(result.assets[0].uri);
      }
    } finally {
      clearBgmAlive();
    }
  };

  // ギャラリーから選択
  const handlePickImage = async () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    playTap();
    keepBgmAlive();
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        quality: 1,
      });
      if (!result.canceled) {
        navigateToResult(result.assets[0].uri);
      }
    } finally {
      clearBgmAlive();
    }
  };

  return (
    <View className="flex-1 items-center justify-center gap-6 px-8">
      {/* 背景装飾レイヤー */}
      <FloatingBackground variant="home" />
      <PawPrintDecoration />

      {/* 設定ボタン（右上） */}
      <Pressable
        onPress={() => router.push('/settings')}
        style={{
          position: 'absolute',
          top: 8,
          right: 16,
          width: 40,
          height: 40,
          borderRadius: 20,
          backgroundColor: 'rgba(255,255,255,0.6)',
          alignItems: 'center',
          justifyContent: 'center',
          elevation: 2,
          zIndex: 10,
        }}
      >
        <Text style={{ fontSize: 20 }}>{'⚙️'}</Text>
      </Pressable>

      {/* マスコット + 吹き出しガイダンス */}
      <View className="items-center">
        <Animated.View
          entering={
            reducedMotion
              ? undefined
              : ZoomIn.springify()
                  .damping(SPRING_BOUNCY.damping)
                  .stiffness(SPRING_BOUNCY.stiffness)
                  .mass(SPRING_BOUNCY.mass)
          }
        >
          <IdleMascot reducedMotion={reducedMotion} />
        </Animated.View>

        {/* 吹き出し */}
        <Animated.View
          entering={
            reducedMotion ? undefined : FadeInDown.duration(400).delay(600)
          }
          style={{
            marginTop: 8,
            backgroundColor: 'white',
            paddingHorizontal: 16,
            paddingVertical: 8,
            borderRadius: 16,
            elevation: 2,
          }}
        >
          <Text style={{ color: '#8B6F5E', fontSize: 14, fontFamily: 'ZenMaruGothic-Bold' }}>
            しゃしんをえらんでね！
          </Text>
          {/* 吹き出し上部の三角ポインタ */}
          <View
            style={{
              position: 'absolute',
              top: -8,
              left: '50%',
              marginLeft: -8,
              width: 0,
              height: 0,
              borderLeftWidth: 8,
              borderRightWidth: 8,
              borderBottomWidth: 8,
              borderLeftColor: 'transparent',
              borderRightColor: 'transparent',
              borderBottomColor: 'white',
            }}
          />
        </Animated.View>
      </View>

      {/* タイトル + サブタイトル */}
      <Animated.View
        entering={
          reducedMotion ? undefined : FadeInDown.duration(500).delay(150)
        }
        className="items-center gap-1"
      >
        <Text className="text-4xl font-maru text-cocoa">snappoly</Text>
        <Animated.Text
          entering={
            reducedMotion ? undefined : FadeInDown.duration(500).delay(250)
          }
          className="font-maru text-base text-cocoa-light"
        >
          しゃしんをカクカクアートにしよう！
        </Animated.Text>
      </Animated.View>

      {/* アクションボタン */}
      <Animated.View
        entering={
          reducedMotion
            ? undefined
            : FadeInUp.springify()
                .damping(SPRING_BOUNCY.damping)
                .stiffness(SPRING_BOUNCY.stiffness)
                .delay(400)
        }
        className="w-full gap-4"
      >
        <AnimatedPressable
          onPress={handleTakePhoto}
          android_ripple={{ color: 'rgba(255,255,255,0.3)' }}
          className="min-h-[64px] rounded-full bg-pastel-pink"
          style={{ elevation: 4 }}
        >
          <Text className="font-maru text-xl text-white">
            {'📷  しゃしんをとる'}
          </Text>
        </AnimatedPressable>

        <AnimatedPressable
          onPress={handlePickImage}
          android_ripple={{ color: 'rgba(255,255,255,0.3)' }}
          className="min-h-[64px] rounded-full bg-pastel-sky"
          style={{ elevation: 4 }}
        >
          <Text className="font-maru text-xl text-white">
            {'🖼️  アルバムからえらぶ'}
          </Text>
        </AnimatedPressable>
      </Animated.View>
    </View>
  );
}

/** マスコット：ふわふわ浮遊 + ゆらゆら回転のアイドルアニメーション */
function IdleMascot({ reducedMotion }: { reducedMotion: boolean }) {
  const translateY = useSharedValue(0);
  const rotate = useSharedValue(0);

  // 上下浮遊（±6px, 2s 周期）
  useEffect(() => {
    if (reducedMotion) return;
    translateY.value = withRepeat(
      withSequence(
        withTiming(-6, { duration: 1000, easing: Easing.inOut(Easing.ease) }),
        withTiming(6, { duration: 1000, easing: Easing.inOut(Easing.ease) }),
      ),
      -1,
      true,
    );
  }, [translateY, reducedMotion]);

  // 左右傾き（±2deg, 3s 周期）
  useEffect(() => {
    if (reducedMotion) return;
    rotate.value = withRepeat(
      withSequence(
        withTiming(-2, { duration: 1500, easing: Easing.inOut(Easing.ease) }),
        withTiming(2, { duration: 1500, easing: Easing.inOut(Easing.ease) }),
      ),
      -1,
      true,
    );
  }, [rotate, reducedMotion]);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [
      { translateY: translateY.value },
      { rotate: `${rotate.value}deg` },
    ],
  }));

  return (
    <Animated.View style={animatedStyle}>
      <Image
        source={require('../assets/mascot.png')}
        style={{ width: 120, height: 120 }}
        resizeMode="contain"
      />
    </Animated.View>
  );
}
