/**
 * メッシュの三角形ヒットテスト
 * タップ座標から該当する三角形インデックスを特定する
 */

/**
 * 外積法（barycentric coordinates）で点が三角形内にあるかテスト
 */
function pointInTriangle(
  px: number,
  py: number,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
): boolean {
  const d1 = (px - x1) * (y0 - y1) - (x0 - x1) * (py - y1);
  const d2 = (px - x2) * (y1 - y2) - (x1 - x2) * (py - y2);
  const d3 = (px - x0) * (y2 - y0) - (x2 - x0) * (py - y0);

  const hasNeg = d1 < 0 || d2 < 0 || d3 < 0;
  const hasPos = d1 > 0 || d2 > 0 || d3 > 0;

  return !(hasNeg && hasPos);
}

/**
 * タップ座標 (スクリーン座標) からヒットした三角形のインデックスを返す
 * @param tapX スクリーン上の X 座標
 * @param tapY スクリーン上の Y 座標
 * @param positions メッシュの positions (Float32Array, triangle-list)
 * @param scale 表示スケール (screenWidth / mesh.width)
 * @returns 三角形インデックス (0-based) or null
 */
export function findTriangleAtPoint(
  tapX: number,
  tapY: number,
  positions: Float32Array,
  scale: number,
): number | null {
  // スクリーン座標 → メッシュ座標に変換
  const mx = tapX / scale;
  const my = tapY / scale;

  const triCount = positions.length / 6; // 3 vertices * 2 coords per vertex

  for (let t = 0; t < triCount; t++) {
    const base = t * 6;
    if (
      pointInTriangle(
        mx,
        my,
        positions[base],
        positions[base + 1],
        positions[base + 2],
        positions[base + 3],
        positions[base + 4],
        positions[base + 5],
      )
    ) {
      return t;
    }
  }

  return null;
}
