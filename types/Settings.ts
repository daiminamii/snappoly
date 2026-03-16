export type PaletteId = 'original' | 'pastel' | 'neon' | 'monochrome' | 'warm';

export type ImageQuality = 512 | 1024 | 1536;

export interface AppSettings {
  /** 背景三角形のセルサイズ: 20-80 (default 40) */
  meshDensity: number;
  /** 顔領域三角形のセルサイズ: 15-60 (default 35) */
  faceDensity: number;
  /** 画像の最大辺: 512/1024/1536 (default 1024) */
  imageQuality: ImageQuality;
  /** BGM ON/OFF (default true) */
  bgmEnabled: boolean;
  /** 効果音 ON/OFF (default true) */
  sfxEnabled: boolean;
}

export const DEFAULT_SETTINGS: AppSettings = {
  meshDensity: 40,
  faceDensity: 35,
  imageQuality: 1024,
  bgmEnabled: true,
  sfxEnabled: true,
};
