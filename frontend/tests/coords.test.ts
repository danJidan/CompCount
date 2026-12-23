import { describe, expect, it } from "vitest";
import {
  computeFitTransform,
  imageToNormalized,
  normalizedToScreen,
  screenToNormalized,
  zoomAtPointer,
} from "../src/shared/coords";

describe("Normalized coordinate transformation", () => {
  it("maps center accurately across fit, zoom, pan, and viewport resize", () => {
    const view1 = computeFitTransform(1280, 720, 4000, 3000);
    const screenCenter1 = normalizedToScreen({ x_normalized: 0.5, y_normalized: 0.5 }, view1, 4000, 3000);
    const back1 = screenToNormalized(screenCenter1, view1, 4000, 3000);
    expect(back1).not.toBeNull();
    expect(back1!.x_normalized).toBeCloseTo(0.5, 6);
    expect(back1!.y_normalized).toBeCloseTo(0.5, 6);

    // Zoom at arbitrary pointer and pan
    const zoomed = zoomAtPointer(view1, { x: 400, y: 300 }, 3.2);
    const panned = { ...zoomed, offsetX: zoomed.offsetX + 123, offsetY: zoomed.offsetY - 47 };
    const dotScreen = normalizedToScreen({ x_normalized: 0.73, y_normalized: 0.28 }, panned, 4000, 3000);
    const back2 = screenToNormalized(dotScreen, panned, 4000, 3000);
    expect(back2!.x_normalized).toBeCloseTo(0.73, 6);
    expect(back2!.y_normalized).toBeCloseTo(0.28, 6);

    // Resize viewport keeps normalized dot accurate
    const viewResized = computeFitTransform(1920, 1080, 4000, 3000);
    const dotResized = normalizedToScreen({ x_normalized: 0.73, y_normalized: 0.28 }, viewResized, 4000, 3000);
    const back3 = screenToNormalized(dotResized, viewResized, 4000, 3000);
    expect(back3!.x_normalized).toBeCloseTo(0.73, 6);
    expect(back3!.y_normalized).toBeCloseTo(0.28, 6);
  });

  it("ignores clicks outside image bounds", () => {
    expect(imageToNormalized({ x: -10, y: 50 }, 800, 600)).toBeNull();
    expect(imageToNormalized({ x: 801, y: 50 }, 800, 600)).toBeNull();
    expect(imageToNormalized({ x: 100, y: 650 }, 800, 600)).toBeNull();
  });

  it("keeps zoom-to-pointer anchor fixed in image space", () => {
    const view = computeFitTransform(1000, 800, 2000, 1000);
    const pointer = { x: 640, y: 310 };
    const before = screenToNormalized(pointer, view, 2000, 1000)!;
    const zoomed = zoomAtPointer(view, pointer, 4.0);
    const after = screenToNormalized(pointer, zoomed, 2000, 1000)!;
    expect(after.x_normalized).toBeCloseTo(before.x_normalized, 6);
    expect(after.y_normalized).toBeCloseTo(before.y_normalized, 6);
  });
});
