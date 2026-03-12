import { useEffect, useMemo, useState } from 'react';
import { View, useWindowDimensions } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withDelay,
  Easing,
} from 'react-native-reanimated';

// アプリのパレットに合わせた confetti カラー
const CONFETTI_COLORS = [
  '#FF8FAB', // pastel-pink
  '#7EC8E3', // pastel-sky
  '#8DD7B0', // mint
  '#C4B4E0', // lavender
  '#FFD166', // yellow
  '#FF6B6B', // coral
];

const SHAPES = ['circle', 'square', 'triangle'] as const;

interface ConfettiPiece {
  id: number;
  color: string;
  shape: (typeof SHAPES)[number];
  startX: number;
  startY: number;
  endX: number;
  endY: number;
  rotation: number;
  size: number;
  delay: number;
}

interface ConfettiBurstProps {
  count?: number;
  duration?: number;
  onComplete?: () => void;
}

/** 放射状 confetti エフェクト → 完了後自動アンマウント */
export function ConfettiBurst({
  count = 18,
  duration = 1000,
  onComplete,
}: ConfettiBurstProps) {
  const { width, height } = useWindowDimensions();
  const [visible, setVisible] = useState(true);

  // ピース配列を初回のみ生成（Math.random が毎レンダーで変わるのを防ぐ）
  const pieces = useMemo<ConfettiPiece[]>(() => {
    return Array.from({ length: count }, (_, i) => {
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.5;
      const distance = 120 + Math.random() * 100;
      return {
        id: i,
        color: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
        shape: SHAPES[i % SHAPES.length],
        startX: width / 2,
        startY: height / 3,
        endX: width / 2 + Math.cos(angle) * distance,
        endY: height / 3 + Math.sin(angle) * distance - 50,
        rotation: Math.random() * 720 - 360,
        size: 8 + Math.random() * 8,
        delay: Math.random() * 150,
      };
    });
  }, [count, width, height]);

  // 完了後に自動アンマウント
  useEffect(() => {
    const timer = setTimeout(() => {
      setVisible(false);
      onComplete?.();
    }, duration + 200);
    return () => clearTimeout(timer);
  }, [duration, onComplete]);

  if (!visible) return null;

  return (
    <View
      style={{
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        pointerEvents: 'none',
        zIndex: 100,
      }}
    >
      {pieces.map((piece) => (
        <ConfettiPieceView
          key={piece.id}
          piece={piece}
          duration={duration}
        />
      ))}
    </View>
  );
}

// 個別の confetti ピース（放射 + 重力 + 回転 + フェードアウト）
function ConfettiPieceView({
  piece,
  duration,
}: {
  piece: ConfettiPiece;
  duration: number;
}) {
  const progress = useSharedValue(0);
  const opacity = useSharedValue(1);

  // 放射アニメーション + フェードアウト
  useEffect(() => {
    progress.value = withDelay(
      piece.delay,
      withTiming(1, {
        duration,
        easing: Easing.out(Easing.cubic),
      }),
    );
    opacity.value = withDelay(
      piece.delay + duration * 0.6,
      withTiming(0, {
        duration: duration * 0.4,
        easing: Easing.in(Easing.ease),
      }),
    );
  }, [progress, opacity, piece.delay, duration]);

  const animatedStyle = useAnimatedStyle(() => {
    // 放射位置 + 重力による落下
    const x = piece.startX + (piece.endX - piece.startX) * progress.value;
    const y =
      piece.startY +
      (piece.endY - piece.startY) * progress.value +
      100 * progress.value * progress.value;

    return {
      position: 'absolute',
      left: x - piece.size / 2,
      top: y - piece.size / 2,
      width: piece.size,
      height: piece.size,
      opacity: opacity.value,
      transform: [{ rotate: `${piece.rotation * progress.value}deg` }],
      // 三角形は border trick で描画
      backgroundColor:
        piece.shape === 'triangle' ? 'transparent' : piece.color,
      borderRadius: piece.shape === 'circle' ? piece.size / 2 : 0,
      borderLeftWidth: piece.shape === 'triangle' ? piece.size / 2 : 0,
      borderRightWidth: piece.shape === 'triangle' ? piece.size / 2 : 0,
      borderBottomWidth: piece.shape === 'triangle' ? piece.size : 0,
      borderLeftColor: 'transparent' as const,
      borderRightColor: 'transparent' as const,
      borderBottomColor:
        piece.shape === 'triangle' ? piece.color : ('transparent' as const),
    };
  });

  return <Animated.View style={animatedStyle} />;
}

/** 小さい confetti（保存成功用） */
export function MiniConfetti({ count = 6 }: { count?: number }) {
  return <ConfettiBurst count={count} duration={800} />;
}
