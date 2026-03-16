import { useCallback, useEffect, useRef, useState } from 'react';
import type { MeshData, ProcessingStatus } from '../types/Mesh';
import {
  runMeshPipeline,
  regenerateMesh,
  type IntermediateCache,
} from '../services/meshPipeline';
import { useSettings } from '../contexts/SettingsContext';

interface UseFaceMeshResult {
  mesh: MeshData | null;
  status: ProcessingStatus;
  error: string | null;
  /** リサイズ済み画像の URI（before/after 表示用） */
  resizedUri: string | null;
  /** パイプライン再実行 */
  retry: () => void;
  /** 密度を変えて再生成（resize+detect スキップ、高速） */
  regenerate: (scatterCellSize: number, faceCellSize: number) => void;
  /** 再生成中フラグ */
  isRegenerating: boolean;
}

const ERROR_MESSAGES: Record<string, string> = {
  color_sample_failed: 'いろがよめなかったよ。\nもういっかいやってみよう！',
  unknown: 'うまくいかなかったよ。\nもういっかいやってみよう！',
};

// 画像 URI からメッシュ生成パイプラインを実行
export function useFaceMesh(imageUri: string | undefined): UseFaceMeshResult {
  const [mesh, setMesh] = useState<MeshData | null>(null);
  const [status, setStatus] = useState<ProcessingStatus>('idle');
  const [error, setError] = useState<string | null>(null);
  const [resizedUri, setResizedUri] = useState<string | null>(null);
  const [runCount, setRunCount] = useState(0);
  const [isRegenerating, setIsRegenerating] = useState(false);
  const cancelledRef = useRef(false);
  const cacheRef = useRef<IntermediateCache | null>(null);
  const regenIdRef = useRef(0);

  const settings = useSettings();

  const retry = useCallback(() => {
    setRunCount((c) => c + 1);
  }, []);

  useEffect(() => {
    if (!imageUri) return;

    cancelledRef.current = false;
    setMesh(null);
    setError(null);
    setResizedUri(null);
    setStatus('idle');
    cacheRef.current = null;

    const run = async () => {
      try {
        const result = await runMeshPipeline(
          imageUri,
          (s) => {
            if (!cancelledRef.current) setStatus(s);
          },
          {
            scatterCellSize: settings.meshDensity,
            faceCellSize: settings.faceDensity,
            maxDimension: settings.imageQuality,
          },
        );

        if (cancelledRef.current) return;

        setResizedUri(result.resizedUri);
        if (result.intermediateCache) {
          cacheRef.current = result.intermediateCache;
        }

        if (result.mesh) {
          setMesh(result.mesh);
        } else {
          setStatus('error');
          setError(
            ERROR_MESSAGES[result.error ?? 'unknown'] ??
              ERROR_MESSAGES.unknown,
          );
        }
      } catch (e) {
        if (cancelledRef.current) return;
        setStatus('error');
        setError(ERROR_MESSAGES.unknown);
        console.error('meshPipeline error:', e);
      }
    };

    run();

    return () => {
      cancelledRef.current = true;
    };
  }, [imageUri, runCount, settings.meshDensity, settings.faceDensity, settings.imageQuality]);

  // 密度を変えて高速再生成（resize+detect スキップ）
  const regenerate = useCallback(
    (scatterCellSize: number, faceCellSize: number) => {
      const cache = cacheRef.current;
      if (!cache) return;

      const id = ++regenIdRef.current;
      setIsRegenerating(true);

      regenerateMesh(cache, () => {}, { scatterCellSize, faceCellSize })
        .then((result) => {
          // 古いリクエストは無視
          if (regenIdRef.current !== id) return;

          if (result.mesh) {
            setMesh(result.mesh);
            setStatus('done');
          }
        })
        .catch((e) => {
          if (regenIdRef.current !== id) return;
          console.error('regenerate error:', e);
        })
        .finally(() => {
          if (regenIdRef.current === id) {
            setIsRegenerating(false);
          }
        });
    },
    [],
  );

  // unmount 時にキャッシュクリア
  useEffect(() => {
    return () => {
      cacheRef.current = null;
    };
  }, []);

  return { mesh, status, error, resizedUri, retry, regenerate, isRegenerating };
}
