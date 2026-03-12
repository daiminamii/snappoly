import { useEffect } from 'react';
import { type TextStyle } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withRepeat,
  withSequence,
  withTiming,
  withDelay,
  Easing,
} from 'react-native-reanimated';
import { useReducedMotion } from '../../utils/animations';

interface PawPrint {
  top?: number;
  bottom?: number;
  left?: number;
  right?: number;
  rotate?: string;
  opacity?: number;
  size?: number;
  floatDuration?: number;
  floatDelay?: number;
}

// 肉球の配置定義（8個で画面を賑やかに）
const PAWS: PawPrint[] = [
  { top: 20, left: 16, rotate: '-20deg', opacity: 0.15, size: 28, floatDuration: 3000, floatDelay: 0 },
  { top: 60, right: 24, rotate: '15deg', opacity: 0.12, size: 22, floatDuration: 3500, floatDelay: 400 },
  { top: 140, left: 40, rotate: '25deg', opacity: 0.1, size: 20, floatDuration: 4000, floatDelay: 800 },
  { bottom: 180, right: 20, rotate: '-25deg', opacity: 0.11, size: 22, floatDuration: 3200, floatDelay: 200 },
  { bottom: 120, left: 32, rotate: '30deg', opacity: 0.1, size: 24, floatDuration: 4500, floatDelay: 600 },
  { bottom: 80, right: 40, rotate: '-10deg', opacity: 0.13, size: 26, floatDuration: 3800, floatDelay: 1000 },
  { top: 100, right: 50, rotate: '10deg', opacity: 0.09, size: 18, floatDuration: 5000, floatDelay: 1200 },
  { bottom: 40, left: 60, rotate: '-15deg', opacity: 0.1, size: 20, floatDuration: 4200, floatDelay: 300 },
];

// 画面に散りばめる肉球デコレーション（ふわふわ浮遊アニメ付き）
export function PawPrintDecoration() {
  const reducedMotion = useReducedMotion();

  return (
    <>
      {PAWS.map((paw, i) => (
        <FloatingPaw key={i} paw={paw} reducedMotion={reducedMotion} />
      ))}
    </>
  );
}

// 個別の肉球（上下に浮遊する Animated.Text）
function FloatingPaw({
  paw,
  reducedMotion,
}: {
  paw: PawPrint;
  reducedMotion: boolean;
}) {
  const translateY = useSharedValue(0);

  // reduce-motion 時はアニメなし
  useEffect(() => {
    if (reducedMotion) return;
    const dur = paw.floatDuration ?? 3000;
    translateY.value = withDelay(
      paw.floatDelay ?? 0,
      withRepeat(
        withSequence(
          withTiming(-8, { duration: dur / 2, easing: Easing.inOut(Easing.ease) }),
          withTiming(8, { duration: dur / 2, easing: Easing.inOut(Easing.ease) }),
        ),
        -1,
        true,
      ),
    );
  }, [translateY, reducedMotion, paw.floatDuration, paw.floatDelay]);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [
      { rotate: paw.rotate ?? '0deg' },
      { translateY: translateY.value },
    ],
  }));

  // 位置・透明度・サイズは動的値のため style で指定
  const positionStyle: TextStyle = {
    position: 'absolute',
    top: paw.top,
    bottom: paw.bottom,
    left: paw.left,
    right: paw.right,
    opacity: paw.opacity ?? 0.15,
    fontSize: paw.size ?? 24,
    pointerEvents: 'none',
  };

  return (
    <Animated.Text style={[positionStyle, animatedStyle]}>
      {'🐾'}
    </Animated.Text>
  );
}
