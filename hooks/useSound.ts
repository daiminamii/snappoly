import { useEffect, useRef, useCallback } from 'react';
import { Audio } from 'expo-av';
import { useReducedMotion } from '../utils/animations';
import { useSettings } from '../contexts/SettingsContext';

// 効果音ソースの定義（require はビルド時に解決される）
const SOUND_SOURCES = {
  tap: require('../assets/sounds/tap.wav'),
  celebrate: require('../assets/sounds/celebrate.wav'),
  shutter: require('../assets/sounds/shutter.wav'),
} as const;

/** 効果音名の型 */
type SoundName = keyof typeof SOUND_SOURCES;

/** 効果音の事前ロード + 再生 hook */
export function useSound() {
  const soundsRef = useRef<Map<string, Audio.Sound>>(new Map());
  const readyPromiseRef = useRef<Promise<void>>();
  const reducedMotion = useReducedMotion();
  const { sfxEnabled } = useSettings();

  // マウント時に全効果音をプリロード
  useEffect(() => {
    const loaded = new Map<string, Audio.Sound>();
    let unmounted = false;

    const preload = async () => {
      // NOTE: Audio mode は useBgm で一括設定済み（重複呼び出しを避ける）
      for (const [key, source] of Object.entries(SOUND_SOURCES)) {
        if (unmounted) return;
        try {
          const { sound } = await Audio.Sound.createAsync(source, {
            volume: 0.5,
            shouldPlay: false,
          });
          loaded.set(key, sound);
        } catch (e) {
          console.warn(`Sound preload failed: ${key}`, e);
        }
      }

      if (!unmounted) {
        soundsRef.current = loaded;
      }
    };

    // Promise を保持して play 側で await できるようにする
    readyPromiseRef.current = preload();

    // アンマウント時にリソース解放
    return () => {
      unmounted = true;
      for (const sound of loaded.values()) {
        sound.unloadAsync().catch(() => {});
      }
    };
  }, []);

  // プリロード完了を待ってから先頭リプレイ
  const play = useCallback(
    async (name: SoundName) => {
      if (reducedMotion || !sfxEnabled) return;

      await readyPromiseRef.current;

      const sound = soundsRef.current.get(name);
      if (!sound) return;

      try {
        await sound.replayAsync({ volume: 0.5, positionMillis: 0 });
      } catch (e) {
        console.warn(`Sound play failed: ${name}`, e);
      }
    },
    [reducedMotion, sfxEnabled],
  );

  // 便利メソッド
  const playTap = useCallback(() => play('tap'), [play]);
  const playCelebrate = useCallback(() => play('celebrate'), [play]);
  const playShutter = useCallback(() => play('shutter'), [play]);

  return { play, playTap, playCelebrate, playShutter };
}
