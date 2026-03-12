import { useEffect, useState } from 'react';
import { AccessibilityInfo } from 'react-native';
import { Easing } from 'react-native-reanimated';

// --- Spring 定数（アプリ全体で統一） ---
/** 弾むバウンス（マスコット入場など） */
export const SPRING_BOUNCY = { damping: 8, stiffness: 180, mass: 0.8 };
/** 穏やかな動き（背景アニメなど） */
export const SPRING_GENTLE = { damping: 15, stiffness: 120 };
/** 素早い応答（ボタン押下など） */
export const SPRING_SNAPPY = { damping: 15, stiffness: 300 };

// --- Timing 定数 ---
/** 入場アニメーション用（やや弾む ease-out） */
export const TIMING_ENTRANCE = {
  duration: 500,
  easing: Easing.out(Easing.back(1.4)),
};
/** フェードイン/アウト用 */
export const TIMING_FADE = {
  duration: 300,
  easing: Easing.inOut(Easing.ease),
};

// --- ヘルパー ---

/** スタガー（時間差）アニメーション用のディレイ計算 */
export function staggerDelay(index: number, base = 80): number {
  return index * base;
}

/** OS の「アニメーション軽減」設定を監視する hook */
export function useReducedMotion(): boolean {
  const [reduced, setReduced] = useState(false);

  useEffect(() => {
    // 初期値を取得
    AccessibilityInfo.isReduceMotionEnabled().then(setReduced);
    // 設定変更を監視
    const sub = AccessibilityInfo.addEventListener(
      'reduceMotionChanged',
      setReduced,
    );
    return () => sub.remove();
  }, []);

  return reduced;
}
