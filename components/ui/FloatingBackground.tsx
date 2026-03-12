import { useEffect, useMemo } from 'react';
import { View, Text, useWindowDimensions } from 'react-native';
import { useIsFocused } from '@react-navigation/native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withRepeat,
  withSequence,
  withTiming,
  withDelay,
  cancelAnimation,
  Easing,
} from 'react-native-reanimated';
import { useReducedMotion } from '../../utils/animations';

type Variant = 'home' | 'result';

interface FloatingShape {
  emoji: string;
  x: number;
  y: number;
  size: number;
  opacity: number;
  driftX: number;
  driftY: number;
  duration: number;
  delay: number;
}

// variant ごとの図形パターン
const HOME_EMOJIS = ['🐾', '●', '🐾', '●', '●', '🐾'];
const RESULT_EMOJIS = ['▲', '★', '▲', '●', '★', '▲', '●'];

// 図形のランダム配置を生成（初回のみ）
function generateShapes(
  variant: Variant,
  screenWidth: number,
  screenHeight: number,
): FloatingShape[] {
  const emojis = variant === 'home' ? HOME_EMOJIS : RESULT_EMOJIS;

  return emojis.map((emoji, i) => ({
    emoji,
    x: Math.random() * (screenWidth - 40),
    y: Math.random() * (screenHeight - 40),
    size: 20 + Math.random() * 20,
    opacity: 0.04 + Math.random() * 0.04,
    driftX: 15 + Math.random() * 20,
    driftY: 10 + Math.random() * 15,
    duration: 6000 + Math.random() * 4000,
    delay: i * 500,
  }));
}

interface FloatingBackgroundProps {
  variant: Variant;
}

/** 画面背景のゆっくり漂う半透明図形レイヤー */
export function FloatingBackground({ variant }: FloatingBackgroundProps) {
  const { width, height } = useWindowDimensions();
  const reducedMotion = useReducedMotion();

  // 図形配置を初回のみ生成（Math.random の再計算防止）
  const shapes = useMemo(
    () => generateShapes(variant, width, height),
    [variant, width, height],
  );

  // reduce-motion 時は静止表示
  if (reducedMotion) {
    return (
      <View
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          pointerEvents: 'none',
        }}
      >
        {shapes.map((shape, i) => (
          <View
            key={i}
            style={{
              position: 'absolute',
              left: shape.x,
              top: shape.y,
              opacity: shape.opacity,
            }}
          >
            <Text style={{ fontSize: shape.size }}>{shape.emoji}</Text>
          </View>
        ))}
      </View>
    );
  }

  return (
    <View
      style={{
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        pointerEvents: 'none',
      }}
    >
      {shapes.map((shape, i) => (
        <FloatingShapeView key={i} shape={shape} />
      ))}
    </View>
  );
}

// 個別の浮遊図形（画面フォーカス時のみアニメーション）
function FloatingShapeView({ shape }: { shape: FloatingShape }) {
  const translateX = useSharedValue(0);
  const translateY = useSharedValue(0);
  const isFocused = useIsFocused();

  // 非フォーカス時はアニメーション停止してパフォーマンスを確保
  useEffect(() => {
    if (!isFocused) {
      cancelAnimation(translateX);
      cancelAnimation(translateY);
      return;
    }

    // X 軸ドリフト
    translateX.value = withDelay(
      shape.delay,
      withRepeat(
        withSequence(
          withTiming(shape.driftX, {
            duration: shape.duration,
            easing: Easing.inOut(Easing.ease),
          }),
          withTiming(-shape.driftX, {
            duration: shape.duration,
            easing: Easing.inOut(Easing.ease),
          }),
        ),
        -1,
        true,
      ),
    );

    // Y 軸ドリフト（X と少しずらして自然な動きに）
    translateY.value = withDelay(
      shape.delay + 300,
      withRepeat(
        withSequence(
          withTiming(shape.driftY, {
            duration: shape.duration * 0.8,
            easing: Easing.inOut(Easing.ease),
          }),
          withTiming(-shape.driftY, {
            duration: shape.duration * 0.8,
            easing: Easing.inOut(Easing.ease),
          }),
        ),
        -1,
        true,
      ),
    );
  }, [translateX, translateY, isFocused, shape]);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: translateX.value },
      { translateY: translateY.value },
    ],
  }));

  return (
    <Animated.View
      style={[
        {
          position: 'absolute',
          left: shape.x,
          top: shape.y,
          opacity: shape.opacity,
        },
        animatedStyle,
      ]}
    >
      <Text style={{ fontSize: shape.size }}>{shape.emoji}</Text>
    </Animated.View>
  );
}
