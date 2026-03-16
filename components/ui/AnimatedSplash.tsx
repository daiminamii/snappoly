import { useEffect, useRef } from 'react';
import { Image, StyleSheet } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  withTiming,
  withDelay,
  withSequence,
  runOnJS,
  Easing,
} from 'react-native-reanimated';
import { useReducedMotion, SPRING_BOUNCY } from '../../utils/animations';

interface AnimatedSplashProps {
  onComplete: () => void;
}

/**
 * カスタムスプラッシュオーバーレイ
 * ネイティブスプラッシュ → マスコットバウンスイン → タイトル表示 → フェードアウト
 */
export function AnimatedSplash({ onComplete }: AnimatedSplashProps) {
  const reducedMotion = useReducedMotion();
  const completeCalled = useRef(false);

  // アニメーション値
  const mascotTranslateY = useSharedValue(300);
  const mascotScale = useSharedValue(0.3);
  const titleOpacity = useSharedValue(0);
  const titleScale = useSharedValue(0.5);
  const overlayOpacity = useSharedValue(1);

  const fireComplete = () => {
    if (completeCalled.current) return;
    completeCalled.current = true;
    onComplete();
  };

  useEffect(() => {
    if (reducedMotion) {
      fireComplete();
      return;
    }

    // マスコット: 下からバウンスイン
    mascotTranslateY.value = withSpring(0, {
      damping: SPRING_BOUNCY.damping,
      stiffness: SPRING_BOUNCY.stiffness,
      mass: SPRING_BOUNCY.mass,
    });
    mascotScale.value = withSpring(1, {
      damping: SPRING_BOUNCY.damping,
      stiffness: SPRING_BOUNCY.stiffness,
    });

    // タイトル: 0.4秒後にフェードイン + スケール
    titleOpacity.value = withDelay(
      400,
      withTiming(1, { duration: 400, easing: Easing.out(Easing.ease) }),
    );
    titleScale.value = withDelay(
      400,
      withSpring(1, { damping: 12, stiffness: 150 }),
    );

    // 全体: 2秒後にフェードアウト → 完了コールバック
    overlayOpacity.value = withDelay(
      2000,
      withTiming(0, { duration: 400, easing: Easing.in(Easing.ease) }, () => {
        runOnJS(fireComplete)();
      }),
    );
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const mascotStyle = useAnimatedStyle(() => ({
    transform: [
      { translateY: mascotTranslateY.value },
      { scale: mascotScale.value },
    ],
  }));

  const titleStyle = useAnimatedStyle(() => ({
    opacity: titleOpacity.value,
    transform: [{ scale: titleScale.value }],
  }));

  const overlayStyle = useAnimatedStyle(() => ({
    opacity: overlayOpacity.value,
  }));

  return (
    <Animated.View style={[styles.overlay, overlayStyle]} pointerEvents="none">
      <LinearGradient
        colors={['#FFF8F0', '#FFE8D0']}
        style={styles.gradient}
      >
        <Animated.View style={mascotStyle}>
          <Image
            source={require('../../assets/mascot.png')}
            style={styles.mascot}
            resizeMode="contain"
          />
        </Animated.View>

        <Animated.Text style={[styles.title, titleStyle]}>
          snappoly
        </Animated.Text>

        <Animated.Text style={[styles.subtitle, titleStyle]}>
          しゃしんをカクカクアートにしよう！
        </Animated.Text>
      </LinearGradient>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    ...StyleSheet.absoluteFillObject,
    zIndex: 999,
  },
  gradient: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
  },
  mascot: {
    width: 140,
    height: 140,
  },
  title: {
    fontFamily: 'ZenMaruGothic-Bold',
    fontSize: 36,
    color: '#8B6F5E',
  },
  subtitle: {
    fontFamily: 'ZenMaruGothic-Bold',
    fontSize: 16,
    color: '#A89080',
  },
});
