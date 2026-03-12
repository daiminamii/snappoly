import { type ReactNode } from 'react';
import {
  Pressable,
  type PressableProps,
  type ViewStyle,
  type StyleProp,
} from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
} from 'react-native-reanimated';
import { SPRING_SNAPPY, useReducedMotion } from '../../utils/animations';

interface AnimatedPressableProps extends PressableProps {
  children: ReactNode;
  className?: string;
  style?: StyleProp<ViewStyle>;
}

// バウンスアニメーション付き Pressable（押下時 scale + 影 + ハイライト）
export function AnimatedPressable({
  children,
  className,
  style,
  disabled,
  onPressIn,
  onPressOut,
  ...rest
}: AnimatedPressableProps) {
  const scale = useSharedValue(1);
  const elevation = useSharedValue(4);
  const highlightOpacity = useSharedValue(0);
  const reducedMotion = useReducedMotion();

  // スケール + 影のアニメーションスタイル
  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
    elevation: elevation.value,
  }));

  // 白オーバーレイのフェードスタイル
  const highlightStyle = useAnimatedStyle(() => ({
    opacity: highlightOpacity.value,
  }));

  // 押下時: scale 0.92 + 影を沈める + 白ハイライト
  const handlePressIn = (e: Parameters<NonNullable<PressableProps['onPressIn']>>[0]) => {
    if (reducedMotion) {
      scale.value = 0.92;
      elevation.value = 1;
      highlightOpacity.value = 0.1;
    } else {
      scale.value = withSpring(0.92, SPRING_SNAPPY);
      elevation.value = withSpring(1, SPRING_SNAPPY);
      highlightOpacity.value = withSpring(0.1, SPRING_SNAPPY);
    }
    onPressIn?.(e);
  };

  // リリース時: 元に戻す
  const handlePressOut = (e: Parameters<NonNullable<PressableProps['onPressOut']>>[0]) => {
    if (reducedMotion) {
      scale.value = 1;
      elevation.value = 4;
      highlightOpacity.value = 0;
    } else {
      scale.value = withSpring(1, SPRING_SNAPPY);
      elevation.value = withSpring(4, SPRING_SNAPPY);
      highlightOpacity.value = withSpring(0, SPRING_SNAPPY);
    }
    onPressOut?.(e);
  };

  return (
    <Animated.View
      style={[animatedStyle, { overflow: 'hidden' }, style]}
      className={className}
    >
      <Pressable
        disabled={disabled}
        style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        {...rest}
      >
        {children}
        {/* 押下時の半透明白オーバーレイ */}
        <Animated.View
          style={[
            {
              position: 'absolute',
              top: 0,
              left: 0,
              right: 0,
              bottom: 0,
              backgroundColor: 'white',
              borderRadius: 9999,
            },
            highlightStyle,
          ]}
          pointerEvents="none"
        />
      </Pressable>
    </Animated.View>
  );
}
