import { useRef, useState, useEffect, useMemo } from 'react';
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
import { useSettings } from '../contexts/SettingsContext';
import Slider from '@react-native-community/slider';
import {
  applyPalette,
  PALETTE_PREVIEWS,
  PALETTE_LABELS,
} from '../services/colorPalette';
import type { PaletteId } from '../types/Settings';
import { findTriangleAtPoint } from '../utils/hitTest';

// おえかき用: 簡易 HSL→RGB（明るいランダム色生成用）
function hslToRgbSimple(
  h: number,
  s: number,
  l: number,
): [number, number, number] {
  const sf = s / 100;
  const lf = l / 100;
  const q = lf < 0.5 ? lf * (1 + sf) : lf + sf - lf * sf;
  const p = 2 * lf - q;
  const hf = h / 360;
  const hue2rgb = (pp: number, qq: number, t: number) => {
    let tt = t;
    if (tt < 0) tt += 1;
    if (tt > 1) tt -= 1;
    if (tt < 1 / 6) return pp + (qq - pp) * 6 * tt;
    if (tt < 1 / 2) return qq;
    if (tt < 2 / 3) return pp + (qq - pp) * (2 / 3 - tt) * 6;
    return pp;
  };
  return [
    Math.round(hue2rgb(p, q, hf + 1 / 3) * 255),
    Math.round(hue2rgb(p, q, hf) * 255),
    Math.round(hue2rgb(p, q, hf - 1 / 3) * 255),
  ];
}

const PALETTE_IDS: PaletteId[] = ['original', 'pastel', 'neon', 'monochrome', 'warm'];

export default function ResultScreen() {
  const { imageUri } = useLocalSearchParams<{ imageUri: string }>();
  const { mesh, status, error, resizedUri, retry, regenerate, isRegenerating } = useFaceMesh(imageUri);
  const canvasRef = useRef<SkiaDomView>(null);
  const { save, status: saveStatus } = useSaveToGallery(canvasRef);
  const [showOriginal, setShowOriginal] = useState(false);
  const [showConfetti, setShowConfetti] = useState(false);
  const reducedMotion = useReducedMotion();
  const { playCelebrate, playTap } = useSound();
  const { width: screenWidth } = useWindowDimensions();

  // こまかさスライダー（操作後 500ms でメッシュ再生成）
  const settings = useSettings();
  const [sliderMeshDensity, setSliderMeshDensity] = useState(settings.meshDensity);
  const [sliderFaceDensity, setSliderFaceDensity] = useState(settings.faceDensity);
  const meshDebounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const faceDebounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const handleMeshDensityChange = (value: number) => {
    setSliderMeshDensity(value);
    if (meshDebounceRef.current) clearTimeout(meshDebounceRef.current);
    meshDebounceRef.current = setTimeout(() => {
      regenerate(value, sliderFaceDensity);
    }, 500);
  };

  const handleFaceDensityChange = (value: number) => {
    setSliderFaceDensity(value);
    if (faceDebounceRef.current) clearTimeout(faceDebounceRef.current);
    faceDebounceRef.current = setTimeout(() => {
      regenerate(sliderMeshDensity, value);
    }, 500);
  };

  // こまかさ調整パネルの開閉
  const [densityOpen, setDensityOpen] = useState(false);

  // クリーンアップ
  useEffect(() => {
    return () => {
      if (meshDebounceRef.current) clearTimeout(meshDebounceRef.current);
      if (faceDebounceRef.current) clearTimeout(faceDebounceRef.current);
    };
  }, []);

  // カラーパレット
  const [activePalette, setActivePalette] = useState<PaletteId>('original');
  const [displayColors, setDisplayColors] = useState<Int32Array | null>(null);

  // おえかきモード
  const [paintMode, setPaintMode] = useState(false);
  const paintColorsRef = useRef<Int32Array | null>(null);
  const undoStackRef = useRef<Int32Array[]>([]);

  // 組み立てアニメーション
  const [assemblyDone, setAssemblyDone] = useState(false);

  // 三角形を中心からの距離でソートしたインデックス順序 (初回のみ計算)
  const sortedOrder = useMemo(() => {
    if (!mesh) return null;
    const triCount = mesh.positions.length / 6;
    const cx = mesh.width / 2;
    const cy = mesh.height / 2;

    // 各三角形の重心と中心からの距離を計算
    const indices = new Array(triCount);
    for (let t = 0; t < triCount; t++) {
      const base = t * 6;
      const mx = (mesh.positions[base] + mesh.positions[base + 2] + mesh.positions[base + 4]) / 3;
      const my = (mesh.positions[base + 1] + mesh.positions[base + 3] + mesh.positions[base + 5]) / 3;
      const dist = (mx - cx) ** 2 + (my - cy) ** 2;
      indices[t] = { index: t, dist };
    }
    indices.sort((a: { dist: number }, b: { dist: number }) => a.dist - b.dist);

    // ソート順に positions と colors を並べ替えた新しい MeshData を作成
    const sortedPositions = new Float32Array(mesh.positions.length);
    const sortedColors = new Int32Array(mesh.colors.length);
    const sortedOriginalColors = new Int32Array(mesh.originalColors.length);

    for (let i = 0; i < triCount; i++) {
      const srcBase = indices[i].index * 3;
      const dstBase = i * 3;
      for (let v = 0; v < 3; v++) {
        sortedPositions[(dstBase + v) * 2] = mesh.positions[(srcBase + v) * 2];
        sortedPositions[(dstBase + v) * 2 + 1] = mesh.positions[(srcBase + v) * 2 + 1];
        sortedColors[dstBase + v] = mesh.colors[srcBase + v];
        sortedOriginalColors[dstBase + v] = mesh.originalColors[srcBase + v];
      }
    }

    return { sortedPositions, sortedColors, sortedOriginalColors };
  }, [mesh]);

  // ソート済み配列をメッシュに適用（一度だけ）
  useEffect(() => {
    if (!mesh || !sortedOrder) return;
    mesh.positions = sortedOrder.sortedPositions;
    mesh.colors = sortedOrder.sortedColors;
    mesh.originalColors = sortedOrder.sortedOriginalColors;
  }, [mesh, sortedOrder]);

  // 組み立てアニメーション: JS 側で 30fps で頂点数を更新
  const [visibleVerts, setVisibleVerts] = useState<number | undefined>(undefined);

  useEffect(() => {
    if (status !== 'done' || !mesh) return;

    if (reducedMotion) {
      setAssemblyDone(true);
      setVisibleVerts(undefined);
      return;
    }

    const totalVerts = mesh.positions.length / 2;
    const totalTris = totalVerts / 3;
    const duration = 1500;
    const startTime = Date.now();

    setVisibleVerts(0);

    const tick = () => {
      const elapsed = Date.now() - startTime;
      const t = Math.min(elapsed / duration, 1);
      // ease-out
      const eased = 1 - (1 - t) * (1 - t);
      const visibleTris = Math.floor(totalTris * eased);
      setVisibleVerts(visibleTris * 3);

      if (t < 1) {
        requestAnimationFrame(tick);
      } else {
        setVisibleVerts(undefined); // 完了後は全表示
        setAssemblyDone(true);
      }
    };

    requestAnimationFrame(tick);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status, mesh, reducedMotion]);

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

  // パレット変更時に色を再計算
  useEffect(() => {
    if (!mesh) return;
    const newColors = applyPalette(mesh.originalColors, activePalette);
    setDisplayColors(newColors);
    // パレット変更時はおえかき編集をリセット
    paintColorsRef.current = null;
    undoStackRef.current = [];
  }, [mesh, activePalette]);

  // パレット選択ハンドラ
  const handlePaletteSelect = (palette: PaletteId) => {
    setActivePalette(palette);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    playTap();
  };

  // おえかきモード: 三角形タップで色変え
  const handleTriangleTap = (triangleIndex: number) => {
    if (!displayColors) return;

    // undo 用に現在の色を保存
    const currentColors = paintColorsRef.current ?? new Int32Array(displayColors);
    undoStackRef.current.push(new Int32Array(currentColors));
    if (undoStackRef.current.length > 20) undoStackRef.current.shift();

    // ランダムな明るい色を生成
    const hue = Math.random() * 360;
    const [r, g, b] = hslToRgbSimple(hue, 80, 60);
    // eslint-disable-next-line no-bitwise
    const color = (0xff << 24) | (r << 16) | (g << 8) | b;

    // 三角形の3頂点に同じ色を適用
    const base = triangleIndex * 3;
    const newColors = new Int32Array(currentColors);
    newColors[base] = color;
    newColors[base + 1] = color;
    newColors[base + 2] = color;

    paintColorsRef.current = newColors;
    setDisplayColors(newColors);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    playTap();
  };

  // おえかき undo
  const handleUndo = () => {
    const stack = undoStackRef.current;
    if (stack.length === 0) return;
    const prev = stack.pop()!;
    paintColorsRef.current = prev;
    setDisplayColors(prev);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  };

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

  // メッシュタップ: おえかきモード時はヒットテスト、通常時は before/after
  const handleCanvasPress = (event: { nativeEvent: { locationX: number; locationY: number } }) => {
    if (paintMode && mesh) {
      const scale = screenWidth / mesh.width;
      const triIndex = findTriangleAtPoint(
        event.nativeEvent.locationX,
        event.nativeEvent.locationY,
        mesh.positions,
        scale,
      );
      if (triIndex !== null) {
        handleTriangleTap(triIndex);
      }
    } else {
      handleToggleOriginal();
    }
  };

  // おえかきモードトグル
  const handlePaintToggle = () => {
    setPaintMode((v) => !v);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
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

        {/* Before/After トグル or おえかきタップ */}
        <Animated.View
          entering={
            reducedMotion ? undefined : FadeIn.duration(400).delay(300)
          }
        >
          <Pressable onPress={handleCanvasPress}>
            {showOriginal && resizedUri && !paintMode ? (
              <Animated.View
                entering={reducedMotion ? undefined : FadeIn.duration(250)}
              >
                <OriginalImage uri={resizedUri} mesh={mesh} />
              </Animated.View>
            ) : (
              <Animated.View
                entering={reducedMotion ? undefined : FadeIn.duration(250)}
              >
                <FaceMeshCanvas
                  ref={canvasRef}
                  mesh={mesh}
                  overrideColors={displayColors ?? undefined}
                  visibleVertexCount={visibleVerts}
                />
              </Animated.View>
            )}
          </Pressable>
        </Animated.View>

        <Text className="font-maru text-sm text-cocoa-light">
          {paintMode
            ? 'さんかくをタップしていろをぬろう！'
            : showOriginal
              ? 'タップでアートにもどる'
              : 'タップでもとのしゃしん'}
        </Text>

        {/* おえかきモード + undo ボタン */}
        <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}>
          <AnimatedPressable
            onPress={handlePaintToggle}
            android_ripple={{ color: 'rgba(255,255,255,0.3)' }}
            className="rounded-full px-4 py-2"
            style={{
              backgroundColor: paintMode ? '#FF8FAB' : '#E8DED4',
              elevation: 2,
            }}
          >
            <Text
              className="font-maru text-sm"
              style={{ color: paintMode ? 'white' : '#8B6F5E' }}
            >
              {paintMode ? 'おえかきちゅう' : 'おえかきモード'}
            </Text>
          </AnimatedPressable>

          {paintMode && undoStackRef.current.length > 0 && (
            <AnimatedPressable
              onPress={handleUndo}
              android_ripple={{ color: 'rgba(0,0,0,0.1)' }}
              className="rounded-full px-3 py-2"
              style={{ backgroundColor: '#E8DED4', elevation: 2 }}
            >
              <Text className="font-maru text-sm text-cocoa">もどす</Text>
            </AnimatedPressable>
          )}
        </View>

        {/* こまかさ調整パネル（折りたたみ） */}
        <Animated.View
          entering={reducedMotion ? undefined : FadeIn.duration(300).delay(350)}
          style={{ width: '100%' }}
        >
          <Pressable
            onPress={() => {
              setDensityOpen((v) => !v);
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
            }}
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
              backgroundColor: '#F0E8E0',
              borderRadius: 16,
              paddingHorizontal: 16,
              paddingVertical: 10,
            }}
          >
            <Text className="font-maru text-sm text-cocoa">
              こまかさちょうせい
            </Text>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              {isRegenerating && (
                <ActivityIndicator size="small" color="#FF8FAB" />
              )}
              <Text style={{ fontSize: 16 }}>
                {densityOpen ? '▲' : '▼'}
              </Text>
            </View>
          </Pressable>

          {densityOpen && (
            <View style={{ paddingHorizontal: 4, paddingTop: 8, gap: 8 }}>
              {/* はいけいのこまかさ */}
              <View>
                <Text className="font-maru text-xs text-cocoa" style={{ marginBottom: 2 }}>
                  はいけいのこまかさ
                </Text>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                  <Text style={{ fontSize: 12 }}>{'🔺🔺🔺'}</Text>
                  <View style={{ flex: 1 }}>
                    <Slider
                      minimumValue={20}
                      maximumValue={80}
                      step={5}
                      value={sliderMeshDensity}
                      onValueChange={handleMeshDensityChange}
                      minimumTrackTintColor="#FF8FAB"
                      maximumTrackTintColor="#E8DED4"
                      thumbTintColor="#FF8FAB"
                    />
                  </View>
                  <Text style={{ fontSize: 12 }}>{'🔺'}</Text>
                </View>
              </View>

              {/* おかおのこまかさ */}
              <View>
                <Text className="font-maru text-xs text-cocoa" style={{ marginBottom: 2 }}>
                  おかおのこまかさ
                </Text>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                  <Text style={{ fontSize: 12 }}>{'😊😊😊'}</Text>
                  <View style={{ flex: 1 }}>
                    <Slider
                      minimumValue={15}
                      maximumValue={60}
                      step={5}
                      value={sliderFaceDensity}
                      onValueChange={handleFaceDensityChange}
                      minimumTrackTintColor="#87CEEB"
                      maximumTrackTintColor="#E8DED4"
                      thumbTintColor="#87CEEB"
                    />
                  </View>
                  <Text style={{ fontSize: 12 }}>{'😊'}</Text>
                </View>
              </View>
            </View>
          )}
        </Animated.View>

        {/* カラーパレット選択 */}
        <Animated.View
          entering={
            reducedMotion ? undefined : FadeIn.duration(300).delay(400)
          }
        >
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ gap: 10, paddingHorizontal: 4 }}
          >
            {PALETTE_IDS.map((id) => (
              <Pressable
                key={id}
                onPress={() => handlePaletteSelect(id)}
                style={{
                  alignItems: 'center',
                  gap: 4,
                  opacity: activePalette === id ? 1 : 0.6,
                }}
              >
                {/* 色プレビュー丸 */}
                <View
                  style={{
                    flexDirection: 'row',
                    borderRadius: 20,
                    overflow: 'hidden',
                    borderWidth: activePalette === id ? 3 : 1,
                    borderColor: activePalette === id ? '#FF8FAB' : '#D4C4B4',
                  }}
                >
                  {PALETTE_PREVIEWS[id].map((color, i) => (
                    <View
                      key={i}
                      style={{
                        width: 16,
                        height: 32,
                        backgroundColor: color,
                      }}
                    />
                  ))}
                </View>
                <Text
                  className="font-maru"
                  style={{
                    fontSize: 11,
                    color: activePalette === id ? '#8B6F5E' : '#A89080',
                  }}
                >
                  {PALETTE_LABELS[id]}
                </Text>
              </Pressable>
            ))}
          </ScrollView>
        </Animated.View>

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
      </ScrollView>

      {/* ほぞん・シェア・もどる */}
      <Animated.View
        entering={
          reducedMotion
            ? undefined
            : FadeInUp.springify()
                .damping(SPRING_BOUNCY.damping)
                .stiffness(SPRING_BOUNCY.stiffness)
                .delay(500)
        }
        style={{ paddingHorizontal: 24, paddingBottom: 16, paddingTop: 8, gap: 8 }}
      >
        <View style={{ flexDirection: 'row', gap: 12 }}>
          <AnimatedPressable
            onPress={save}
            disabled={isSaving}
            android_ripple={{ color: 'rgba(255,255,255,0.3)' }}
            className="min-h-[48px] rounded-full bg-mint"
            style={[
              { elevation: 4, flex: 1 },
              isSaving ? { opacity: 0.6 } : undefined,
            ]}
          >
            {isSaving ? (
              <ActivityIndicator color="white" />
            ) : (
              <Text className="font-maru text-base text-white">ほぞん</Text>
            )}
          </AnimatedPressable>

          <AnimatedPressable
            onPress={handleShare}
            android_ripple={{ color: 'rgba(255,255,255,0.3)' }}
            className="min-h-[48px] rounded-full bg-pastel-sky"
            style={{ elevation: 4, flex: 1 }}
          >
            <Text className="font-maru text-base text-white">シェア</Text>
          </AnimatedPressable>

          <AnimatedPressable
            onPress={() => router.back()}
            android_ripple={{ color: 'rgba(0,0,0,0.1)' }}
            className="min-h-[48px] rounded-full bg-lavender"
            style={{ elevation: 2, flex: 1 }}
          >
            <Text className="font-maru text-base text-cocoa">もどる</Text>
          </AnimatedPressable>
        </View>
      </Animated.View>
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
