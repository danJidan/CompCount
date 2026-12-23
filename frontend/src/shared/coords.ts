export interface ViewTransform {
  fitScale: number;
  zoom: number;
  offsetX: number;
  offsetY: number;
}

export interface Point2D {
  x: number;
  y: number;
}

export interface NormalizedPoint {
  x_normalized: number;
  y_normalized: number;
}

export const MIN_ZOOM = 0.25;
export const MAX_ZOOM = 10;

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

export function computeFitTransform(
  viewportW: number,
  viewportH: number,
  imageW: number,
  imageH: number,
  padding = 24
): ViewTransform {
  if (viewportW <= 0 || viewportH <= 0 || imageW <= 0 || imageH <= 0) {
    return { fitScale: 1, zoom: 1, offsetX: 0, offsetY: 0 };
  }
  const availW = Math.max(1, viewportW - padding * 2);
  const availH = Math.max(1, viewportH - padding * 2);
  const fitScale = Math.min(availW / imageW, availH / imageH);
  const offsetX = (viewportW - imageW * fitScale) / 2;
  const offsetY = (viewportH - imageH * fitScale) / 2;
  return { fitScale, zoom: 1, offsetX, offsetY };
}

export function getEffectiveScale(view: ViewTransform): number {
  return view.fitScale * view.zoom;
}

export function screenToImage(screen: Point2D, view: ViewTransform): Point2D {
  const scale = getEffectiveScale(view);
  return {
    x: (screen.x - view.offsetX) / scale,
    y: (screen.y - view.offsetY) / scale,
  };
}

export function imageToScreen(img: Point2D, view: ViewTransform): Point2D {
  const scale = getEffectiveScale(view);
  return {
    x: img.x * scale + view.offsetX,
    y: img.y * scale + view.offsetY,
  };
}

export function imageToNormalized(
  img: Point2D,
  imageW: number,
  imageH: number
): NormalizedPoint | null {
  if (imageW <= 0 || imageH <= 0) return null;
  if (img.x < 0 || img.x > imageW || img.y < 0 || img.y > imageH) {
    return null;
  }
  return {
    x_normalized: clamp(img.x / imageW, 0, 1),
    y_normalized: clamp(img.y / imageH, 0, 1),
  };
}

export function normalizedToImage(
  norm: NormalizedPoint,
  imageW: number,
  imageH: number
): Point2D {
  return {
    x: clamp(norm.x_normalized, 0, 1) * imageW,
    y: clamp(norm.y_normalized, 0, 1) * imageH,
  };
}

export function screenToNormalized(
  screen: Point2D,
  view: ViewTransform,
  imageW: number,
  imageH: number
): NormalizedPoint | null {
  const img = screenToImage(screen, view);
  return imageToNormalized(img, imageW, imageH);
}

export function normalizedToScreen(
  norm: NormalizedPoint,
  view: ViewTransform,
  imageW: number,
  imageH: number
): Point2D {
  return imageToScreen(normalizedToImage(norm, imageW, imageH), view);
}

export function zoomAtPointer(
  view: ViewTransform,
  pointer: Point2D,
  nextZoomRaw: number
): ViewTransform {
  const nextZoom = clamp(nextZoomRaw, MIN_ZOOM, MAX_ZOOM);
  const imgBefore = screenToImage(pointer, view);
  const nextScale = view.fitScale * nextZoom;
  return {
    fitScale: view.fitScale,
    zoom: nextZoom,
    offsetX: pointer.x - imgBefore.x * nextScale,
    offsetY: pointer.y - imgBefore.y * nextScale,
  };
}
