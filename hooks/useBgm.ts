import { useEffect, useRef } from 'react';
import { AppState } from 'react-native';
import type { AppStateStatus } from 'react-native';
import { Audio } from 'expo-av';
import { useSettings } from '../contexts/SettingsContext';

/**
 * アプリ起動中にBGMをループ再生する hook
 * _layout.tsx のルートで1回だけ呼び出す
 *
 * staysActiveInBackground: true を固定してネイティブ音声サービスを維持。
 * スリープ/ホーム時は pauseAsync() で JS 側から停止。
 * カメラ/ギャラリー時はフラグで pause をスキップし、ネイティブが鳴らし続ける。
 */

let backgroundKeepAlive = false;

/** カメラ/ギャラリー等の一時離脱前に呼ぶ。復帰時に自動解除される */
export function keepBgmAlive() {
  backgroundKeepAlive = true;
}

/** ImagePicker 完了後にフラグを明示リセット（解除漏れ防止） */
export function clearBgmAlive() {
  backgroundKeepAlive = false;
}

export function useBgm() {
  const soundRef = useRef<Audio.Sound | null>(null);
  const { bgmEnabled } = useSettings();
  const bgmEnabledRef = useRef(bgmEnabled);
  bgmEnabledRef.current = bgmEnabled;

  // BGM のロードと再生開始
  useEffect(() => {
    let unmounted = false;

    const start = async () => {
      // 固定: staysActiveInBackground: true（動的変更なし）
      await Audio.setAudioModeAsync({
        playsInSilentModeIOS: false,
        shouldDuckAndroid: true,
        staysActiveInBackground: true,
      });

      const { sound } = await Audio.Sound.createAsync(
        require('../assets/sounds/bgm.mp3'),
        { isLooping: true, volume: 0.3, shouldPlay: true },
      );

      if (unmounted) {
        await sound.unloadAsync();
        return;
      }

      soundRef.current = sound;
    };

    start();

    return () => {
      unmounted = true;
      soundRef.current?.unloadAsync().catch(() => {});
    };
  }, []);

  // BGM 設定連動: 無効時は pause、有効時は play
  useEffect(() => {
    if (!soundRef.current) return;
    if (bgmEnabled) {
      soundRef.current.playAsync().catch(() => {});
    } else {
      soundRef.current.pauseAsync().catch(() => {});
    }
  }, [bgmEnabled]);

  // AppState 連動: フラグに応じて pauseAsync をスキップ or 実行
  useEffect(() => {
    const handleAppStateChange = async (state: AppStateStatus) => {
      if (state === 'active') {
        // フォアグラウンド復帰: フラグリセット + 設定有効なら再開
        backgroundKeepAlive = false;
        if (bgmEnabledRef.current) {
          await soundRef.current?.playAsync().catch(() => {});
        }
      } else {
        // バックグラウンド移行
        if (backgroundKeepAlive) {
          // カメラ/ギャラリー中 → pause スキップ、ネイティブが鳴らし続ける
          return;
        }
        // スリープ/ホーム → JS 側から一時停止
        await soundRef.current?.pauseAsync().catch(() => {});
      }
    };

    const subscription = AppState.addEventListener('change', handleAppStateChange);
    return () => subscription.remove();
  }, []);
}
