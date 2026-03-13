import { useRef, useState, useEffect } from 'react';
import {
  View,
  Text,
  Image,
  ActivityIndicator,
  Pressable,
  ScrollView,
  useWindowDimensions,
} from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import type { SkiaDomView } from '@shopify/react-native-skia';
import * as Haptics from 'expo-haptics';
import * as Sharing from 'expo-sharing';
import { File, Paths } from 'expo-file-system/next';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withRepeat,
  withSequence,
  withTiming,
  FadeIn,
  FadeInUp,
  BounceIn,
  Easing,
} from 'react-native-reanimated';
import { useFaceMesh } from '../hooks/useFaceMesh';
import { useSaveToGallery } from '../hooks/useSaveToGallery';
import { FaceMeshCanvas } from '../components/mesh/FaceMeshCanvas';
import { ProcessingOverlay } from '../components/ui/ProcessingOverlay';
import { AnimatedPressable } from '../components/ui/AnimatedPressable';
import { ConfettiBurst, MiniConfetti } from '../components/ui/ConfettiBurst';
import { FloatingBackground } from '../components/ui/FloatingBackground';
import { useReducedMotion, SPRING_BOUNCY } from '../utils/animations';
import { useSound } from '../hooks/useSound';

export default function ResultScreen() {
  const { imageUri } = useLocalSearchParams<{ imageUri: string }>();
  const { mesh, status, error, resizedUri, retry } = useFaceMesh(imageUri);
  const canvasRef = useRef<SkiaDomView>(null);
  const { save, status: saveStatus } = useSaveToGallery(canvasRef);
  const [showOriginal, setShowOriginal] = useState(false);
  const [showConfetti, setShowConfetti] = useState(false);
  const reducedMotion = useReducedMotion();
  const { playCelebrate, playTap } = useSound();

  const isProcessing =
    status === 'resizing' ||
    status === 'detecting' ||
    status === 'triangulating' ||
    status === 'coloring';

  // 結果表示時にお祝い confetti + 触覚 + ファンファーレ
  useEffect(() => {
    if (status === 'done' && mesh) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      playCelebrate();
      if (!reducedMotion) {
        setShowConfetti(true);
      }
    }
  }, [status, mesh, reducedMotion, playCelebrate]);

  // 画像なしエラー
  if (!imageUri) {
    return (
      <View className="flex-1 items-center justify-center px-8">
        <Text className="font-maru text-2xl text-cocoa">しゃしんがないよ</Text>
      </View>
    );
  }

  // 処理中
  if (isProcessing) {
    return (
      <View className="flex-1 items-center justify-center px-8">
        <ProcessingOverlay status={status} />
      </View>
    );
  }

  // エラー画面
  if (status === 'error') {
    return (
      <ErrorSection
        error={error}
        imageUri={imageUri}
        retry={retry}
        reducedMotion={reducedMotion}
      />
    );
  }

  if (status !== 'done' || !mesh) return null;

  const isSaving = saveStatus === 'saving';

  // Canvas スナップショットを一時ファイル経由でシェア
  const handleShare = async () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    const image = canvasRef.current?.makeImageSnapshot();
    if (!image) return;

    const tempFile = new File(Paths.cache, `snappoly_share_${Date.now()}.png`);
    tempFile.create();
    tempFile.write(image.encodeToBase64(), { encoding: 'base64' });
    try {
      await Sharing.shareAsync(tempFile.uri);
    } finally {
      tempFile.delete();
    }
  };

  // Before/After 切り替え + 触覚 + タップ音
  const handleToggleOriginal = () => {
    setShowOriginal((v) => !v);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    playTap();
  };

  return (
    <View className="flex-1">
      <FloatingBackground variant="result" />
      <ScrollView
        contentContainerStyle={{ alignItems: 'center', padding: 24, gap: 16 }}
      >
        {/* お祝い confetti */}
        {showConfetti && (
          <ConfettiBurst onComplete={() => setShowConfetti(false)} />
        )}

        {/* タイトル（バウンス入場） */}
        <Animated.Text
          entering={reducedMotion ? undefined : BounceIn.delay(200)}
          className="font-maru text-2xl text-cocoa"
        >
          {'できたよ！✨'}
        </Animated.Text>

        {/* Before/After トグル（クロスフェード） */}
        <Animated.View
          entering={
            reducedMotion ? undefined : FadeIn.duration(400).delay(300)
          }
        >
          <Pressable onPress={handleToggleOriginal}>
            {showOriginal && resizedUri ? (
              <Animated.View
                entering={reducedMotion ? undefined : FadeIn.duration(250)}
              >
                <OriginalImage uri={resizedUri} mesh={mesh} />
              </Animated.View>
            ) : (
              <Animated.View
                entering={reducedMotion ? undefined : FadeIn.duration(250)}
              >
                <FaceMeshCanvas ref={canvasRef} mesh={mesh} />
              </Animated.View>
            )}
          </Pressable>
        </Animated.View>

        <Text className="font-maru text-sm text-cocoa-light">
          {showOriginal ? 'タップでアートにもどる' : 'タップでもとのしゃしん'}
        </Text>

        {/* 保存成功フィードバック（バウンス + ミニ confetti） */}
        {saveStatus === 'saved' && (
          <View>
            <Animated.Text
              entering={reducedMotion ? undefined : BounceIn}
              className="font-maru text-lg text-mint-dark"
            >
              ほぞんしたよ！
            </Animated.Text>
            {!reducedMotion && <MiniConfetti />}
          </View>
        )}
        {saveStatus === 'error' && (
          <Text className="font-maru text-lg text-pastel-pink-dark">
            ほぞんできなかったよ…
          </Text>
        )}

        {/* アクションボタン（スタガー入場） */}
        <Animated.View
          entering={
            reducedMotion
              ? undefined
              : FadeInUp.springify()
                  .damping(SPRING_BOUNCY.damping)
                  .stiffness(SPRING_BOUNCY.stiffness)
                  .delay(500)
          }
          style={{ width: '100%', gap: 12 }}
        >
          <View style={{ flexDirection: 'row', gap: 12 }}>
            <AnimatedPressable
              onPress={save}
              disabled={isSaving}
              android_ripple={{ color: 'rgba(255,255,255,0.3)' }}
              className="min-h-[56px] rounded-full bg-mint"
              style={[
                { elevation: 4, flex: 1 },
                isSaving ? { opacity: 0.6 } : undefined,
              ]}
            >
              {isSaving ? (
                <ActivityIndicator color="white" />
              ) : (
                <Text className="font-maru text-lg text-white">ほぞん</Text>
              )}
            </AnimatedPressable>

            <AnimatedPressable
              onPress={handleShare}
              android_ripple={{ color: 'rgba(255,255,255,0.3)' }}
              className="min-h-[56px] rounded-full bg-pastel-sky"
              style={{ elevation: 4, flex: 1 }}
            >
              <Text className="font-maru text-lg text-white">シェア</Text>
            </AnimatedPressable>
          </View>

          <AnimatedPressable
            onPress={() => router.back()}
            android_ripple={{ color: 'rgba(0,0,0,0.1)' }}
            className="min-h-[48px] rounded-full bg-lavender"
            style={{ elevation: 2 }}
          >
            <Text className="font-maru text-base text-cocoa">もどる</Text>
          </AnimatedPressable>
        </Animated.View>
      </ScrollView>
    </View>
  );
}

/** エラー画面: 傾きマスコット + 励ましテキスト + パルスリトライ */
function ErrorSection({
  error,
  imageUri,
  retry,
  reducedMotion,
}: {
  error: string | null;
  imageUri: string;
  retry: () => void;
  reducedMotion: boolean;
}) {
  return (
    <View className="flex-1 items-center justify-center gap-6 px-8">
      {/* 傾いたマスコット（困った感じ） */}
      <Image
        source={require('../assets/mascot.png')}
        style={{
          width: 100,
          height: 100,
          transform: [{ rotate: '-10deg' }],
        }}
        resizeMode="contain"
      />

      {/* エラーメッセージ */}
      <Text className="font-maru text-center text-2xl text-cocoa">
        {error}
      </Text>

      {/* 励ましテキスト */}
      <Text className="font-maru text-center text-base text-cocoa-light">
        だいじょうぶ、もういっかいやってみよう！
      </Text>

      {/* 元画像プレビュー */}
      <Image
        source={{ uri: imageUri }}
        className="aspect-square w-full rounded-2xl"
        resizeMode="cover"
      />

      {/* リトライ / 戻るボタン */}
      <Animated.View
        entering={
          reducedMotion ? undefined : FadeInUp.springify().damping(8)
        }
        className="w-full gap-3"
      >
        <PulsingRetryButton onPress={retry} reducedMotion={reducedMotion} />
        <AnimatedPressable
          onPress={() => router.back()}
          android_ripple={{ color: 'rgba(0,0,0,0.1)' }}
          className="min-h-[56px] rounded-full bg-lavender"
          style={{ elevation: 2 }}
        >
          <Text className="font-maru text-lg text-cocoa">もどる</Text>
        </AnimatedPressable>
      </Animated.View>
    </View>
  );
}

/** パルスアニメーション付きリトライボタン（注意を引く） */
function PulsingRetryButton({
  onPress,
  reducedMotion,
}: {
  onPress: () => void;
  reducedMotion: boolean;
}) {
  const pulseScale = useSharedValue(1);

  // scale 1→1.05 の脈動でタップを促す
  useEffect(() => {
    if (reducedMotion) return;
    pulseScale.value = withRepeat(
      withSequence(
        withTiming(1.05, {
          duration: 800,
          easing: Easing.inOut(Easing.ease),
        }),
        withTiming(1, {
          duration: 800,
          easing: Easing.inOut(Easing.ease),
        }),
      ),
      -1,
    );
  }, [pulseScale, reducedMotion]);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: pulseScale.value }],
  }));

  return (
    <Animated.View style={animatedStyle}>
      <AnimatedPressable
        onPress={onPress}
        android_ripple={{ color: 'rgba(255,255,255,0.3)' }}
        className="min-h-[56px] rounded-full bg-pastel-pink"
        style={{ elevation: 4 }}
      >
        <Text className="font-maru text-lg text-white">もういっかいやる</Text>
      </AnimatedPressable>
    </Animated.View>
  );
}

// 元画像の Before 表示（メッシュと同じアスペクト比で描画）
function OriginalImage({
  uri,
  mesh,
}: {
  uri: string;
  mesh: { width: number; height: number };
}) {
  const { width: screenWidth } = useWindowDimensions();
  const displayWidth = screenWidth - 48;
  const displayHeight = (mesh.height / mesh.width) * displayWidth;

  return (
    <Image
      source={{ uri }}
      style={{ width: displayWidth, height: displayHeight, borderRadius: 16 }}
      resizeMode="contain"
    />
  );
}
