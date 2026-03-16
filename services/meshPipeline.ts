import type { MeshData, Point, ProcessingStatus, Rect } from '../types/Mesh';
import { resizeImage } from './imageResizer';
import { detectFaces } from './faceDetector';
import { triangulate } from './triangulator';
import { buildMeshData } from './colorSampler';

export interface PipelineOptions {
  scatterCellSize?: number;
  faceCellSize?: number;
  maxDimension?: number;
}

export interface PipelineResult {
  mesh: MeshData | null;
  resizedUri: string;
  /** 中間結果キャッシュ（再生成時に resize+detect をスキップ用） */
  intermediateCache?: IntermediateCache;
  error?: string;
}

export interface IntermediateCache {
  resizedUri: string;
  resizedWidth: number;
  resizedHeight: number;
  facePoints: Point[];
  faceRects: Rect[];
}

// 画像 → リサイズ → 顔検出 → 三角形分割 → 色サンプリング
// 顔がなくても背景グリッドのみでメッシュ生成
export async function runMeshPipeline(
  imageUri: string,
  onStatus: (status: ProcessingStatus) => void,
  options?: PipelineOptions,
): Promise<PipelineResult> {
  // リサイズ
  onStatus('resizing');
  const resized = await resizeImage(imageUri, options?.maxDimension);

  // 顔検出（失敗時はスキャッター点のみで続行）
  onStatus('detecting');
  let facePoints: Point[] = [];
  let faceRects: Rect[] = [];
  try {
    const faceData = await detectFaces(resized.uri);
    facePoints = faceData.points;
    faceRects = faceData.rects;
  } catch {
    // 検出失敗時はスキャッター点のみ
  }

  // 三角形分割
  onStatus('triangulating');
  const triangulation = triangulate(
    facePoints,
    faceRects,
    resized.width,
    resized.height,
    { scatterCellSize: options?.scatterCellSize, faceCellSize: options?.faceCellSize },
  );

  // 色サンプリング + メッシュ構築
  onStatus('coloring');
  const mesh = await buildMeshData(
    triangulation,
    resized.uri,
    resized.width,
    resized.height,
  );

  const intermediateCache: IntermediateCache = {
    resizedUri: resized.uri,
    resizedWidth: resized.width,
    resizedHeight: resized.height,
    facePoints,
    faceRects,
  };

  if (!mesh) {
    return { mesh: null, resizedUri: resized.uri, intermediateCache, error: 'color_sample_failed' };
  }

  onStatus('done');
  return { mesh, resizedUri: resized.uri, intermediateCache };
}

/**
 * 中間キャッシュを使って triangulate + color のみ再実行（高速再生成）
 */
export async function regenerateMesh(
  cache: IntermediateCache,
  onStatus: (status: ProcessingStatus) => void,
  options?: { scatterCellSize?: number; faceCellSize?: number },
): Promise<PipelineResult> {
  onStatus('triangulating');
  const triangulation = triangulate(
    cache.facePoints,
    cache.faceRects,
    cache.resizedWidth,
    cache.resizedHeight,
    options,
  );

  onStatus('coloring');
  const mesh = await buildMeshData(
    triangulation,
    cache.resizedUri,
    cache.resizedWidth,
    cache.resizedHeight,
  );

  if (!mesh) {
    return { mesh: null, resizedUri: cache.resizedUri, error: 'color_sample_failed' };
  }

  onStatus('done');
  return { mesh, resizedUri: cache.resizedUri };
}
