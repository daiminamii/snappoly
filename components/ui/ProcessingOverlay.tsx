import { useEffect } from 'react';
import { View, Text, Image } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withRepeat,
  withSequence,
  withTiming,
  withSpring,
  FadeInDown,
  FadeOutUp,
  BounceIn,
  Easing,
} from 'react-native-reanimated';
import type { ProcessingStatus } from '../../types/Mesh';
import { useReducedMotion, SPRING_BOUNCY } from '../../utils/animations';

// 処理ステップの定義
const STEPS: { key: ProcessingStatus; label: string }[] = [
  { key: 'resizing', label: 'じゅんび' },
  { key: 'detecting', label: 'けんしゅつ' },
  { key: 'triangulating', label: 'さんかく' },
  { key: 'coloring', label: 'いろぬり' },
];

// ステップごとの表示メッセージ
const STATUS_MESSAGES: Partial<Record<ProcessingStatus, string>> = {
  resizing: 'しゃしんをじゅんびしてるよ...',
  detecting: 'おかおをさがしてるよ...',
  triangulating: 'さんかくをつくってるよ...',
  coloring: 'いろをぬってるよ...',
};

interface ProcessingOverlayProps {
  status: ProcessingStatus;
}

// 処理中の進捗オーバーレイ（マスコット + メッセージ + ドット）
export function ProcessingOverlay({ status }: ProcessingOverlayProps) {
  // Hooks はすべて早期リターンの前に呼ぶ（React Hooks ルール）
  const reducedMotion = useReducedMotion();

  const message = STATUS_MESSAGES[status];
  if (!message) return null;

  const currentIndex = STEPS.findIndex((s) => s.key === status);

  return (
    <View className="flex-1 items-center justify-center gap-6">
      <TiltingMascot reducedMotion={reducedMotion} statusKey={status} />

      {/* ステータスメッセージ（フェードで切り替え） */}
      <Animated.Text
        key={status}
        entering={reducedMotion ? undefined : FadeInDown.duration(300)}
        exiting={reducedMotion ? undefined : FadeOutUp.duration(200)}
        className="text-2xl font-bold text-cocoa"
      >
        {message}
      </Animated.Text>

      <AnimatedProgressDots
        currentIndex={currentIndex}
        reducedMotion={reducedMotion}
      />
    </View>
  );
}

/** マスコット: 呼吸 + 首かしげ + ステップ変化時ジャンプ */
function TiltingMascot({
  reducedMotion,
  statusKey,
}: {
  reducedMotion: boolean;
  statusKey: ProcessingStatus;
}) {
  const scale = useSharedValue(1);
  const rotate = useSharedValue(0);
  const translateY = useSharedValue(0);

  // 呼吸アニメーション（スケール往復）
  useEffect(() => {
    if (reducedMotion) return;
    scale.value = withRepeat(
      withSequence(
        withTiming(1.08, {
          duration: 1000,
          easing: Easing.inOut(Easing.ease),
        }),
        withTiming(1, {
          duration: 1000,
          easing: Easing.inOut(Easing.ease),
        }),
      ),
      -1,
    );
  }, [scale, reducedMotion]);

  // 首かしげ（左右に傾く）
  useEffect(() => {
    if (reducedMotion) return;
    rotate.value = withRepeat(
      withSequence(
        withTiming(5, {
          duration: 750,
          easing: Easing.inOut(Easing.ease),
        }),
        withTiming(-5, {
          duration: 1500,
          easing: Easing.inOut(Easing.ease),
        }),
        withTiming(0, {
          duration: 750,
          easing: Easing.inOut(Easing.ease),
        }),
      ),
      -1,
    );
  }, [rotate, reducedMotion]);

  // ステータス変化時にぴょんとジャンプ
  useEffect(() => {
    if (reducedMotion) return;
    translateY.value = withSequence(
      withSpring(-15, SPRING_BOUNCY),
      withSpring(0, SPRING_BOUNCY),
    );
  }, [statusKey, translateY, reducedMotion]);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [
      { translateY: translateY.value },
      { scale: scale.value },
      { rotate: `${rotate.value}deg` },
    ],
  }));

  return (
    <Animated.View style={animatedStyle}>
      <Image
        source={require('../../assets/mascot.png')}
        style={{ width: 100, height: 100 }}
        resizeMode="contain"
      />
    </Animated.View>
  );
}

/** 進捗ドット（バウンス入場 + パルス + 接続ライン） */
function AnimatedProgressDots({
  currentIndex,
  reducedMotion,
}: {
  currentIndex: number;
  reducedMotion: boolean;
}) {
  return (
    <View className="flex-row items-center">
      {STEPS.map((step, i) => {
        const isActive = i <= currentIndex;
        const isCurrent = i === currentIndex;
        return (
          <View key={step.key} className="flex-row items-center">
            {/* ドット間の接続ライン */}
            {i > 0 && (
              <ConnectingLine
                active={i <= currentIndex}
                reducedMotion={reducedMotion}
              />
            )}
            {/* ドット + ラベル */}
            <View className="items-center gap-1">
              <AnimatedDot
                active={isActive}
                current={isCurrent}
                index={i}
                reducedMotion={reducedMotion}
              />
              <Text
                className="text-xs"
                style={{ color: isActive ? '#8B6F5E' : '#C4B4A8' }}
              >
                {step.label}
              </Text>
            </View>
          </View>
        );
      })}
    </View>
  );
}

// 個別ドット（アクティブ時BounceIn、現在ステップはパルス）
function AnimatedDot({
  active,
  current,
  index,
  reducedMotion,
}: {
  active: boolean;
  current: boolean;
  index: number;
  reducedMotion: boolean;
}) {
  const pulseScale = useSharedValue(1);

  // 現在アクティブなドットだけパルスアニメーション
  useEffect(() => {
    if (reducedMotion || !current) {
      pulseScale.value = 1;
      return;
    }
    pulseScale.value = withRepeat(
      withSequence(
        withTiming(1.4, { duration: 600, easing: Easing.inOut(Easing.ease) }),
        withTiming(1, { duration: 600, easing: Easing.inOut(Easing.ease) }),
      ),
      -1,
    );
  }, [current, pulseScale, reducedMotion]);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: pulseScale.value }],
  }));

  if (active && !reducedMotion) {
    return (
      <Animated.View
        entering={BounceIn.delay(index * 100)}
        style={animatedStyle}
      >
        <View
          className="h-3 w-3 rounded-full"
          style={{ backgroundColor: '#FF8FAB' }}
        />
      </Animated.View>
    );
  }

  return (
    <View
      className="h-3 w-3 rounded-full"
      style={{ backgroundColor: active ? '#FF8FAB' : '#E0D6CC' }}
    />
  );
}

// ドット間の接続ライン（進捗に応じて幅アニメーション）
function ConnectingLine({
  active,
  reducedMotion,
}: {
  active: boolean;
  reducedMotion: boolean;
}) {
  const width = useSharedValue(0);

  useEffect(() => {
    if (active) {
      width.value = reducedMotion ? 24 : withTiming(24, { duration: 400 });
    } else {
      width.value = 24;
    }
  }, [active, width, reducedMotion]);

  const animatedStyle = useAnimatedStyle(() => ({
    width: width.value,
    height: 2,
    backgroundColor: active ? '#FF8FAB' : '#E0D6CC',
    marginHorizontal: 4,
    borderRadius: 1,
  }));

  return <Animated.View style={animatedStyle} />;
}
