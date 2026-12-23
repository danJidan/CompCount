import { describe, expect, it } from "vitest";
import {
  type LocalDot,
  applyCommand,
  revertCommand,
} from "../src/features/annotation/commandHistory";

const dot1: LocalDot = {
  localId: "d1",
  serverId: null,
  clientPointId: "d1",
  x_normalized: 0.2,
  y_normalized: 0.3,
  label: null,
};
const dot2: LocalDot = {
  localId: "d2",
  serverId: null,
  clientPointId: "d2",
  x_normalized: 0.6,
  y_normalized: 0.7,
  label: null,
};

describe("Undo / Redo command history", () => {
  it("supports add, move, delete, clear and exact revert", () => {
    let dots: LocalDot[] = [];
    const cmdAdd1 = { type: "ADD" as const, dot: dot1 };
    const cmdAdd2 = { type: "ADD" as const, dot: dot2 };
    const cmdMove = {
      type: "MOVE" as const,
      localId: "d1",
      from: { x_normalized: 0.2, y_normalized: 0.3 },
      to: { x_normalized: 0.4, y_normalized: 0.5 },
    };

    dots = applyCommand(dots, cmdAdd1);
    dots = applyCommand(dots, cmdAdd2);
    expect(dots).toHaveLength(2);

    dots = applyCommand(dots, cmdMove);
    expect(dots).toHaveLength(2);
    expect(dots.find((d) => d.localId === "d1")?.x_normalized).toBe(0.4);

    const cmdClear = { type: "CLEAR" as const, previousDots: dots };
    dots = applyCommand(dots, cmdClear);
    expect(dots).toHaveLength(0);

    dots = revertCommand(dots, cmdClear);
    expect(dots).toHaveLength(2);

    dots = revertCommand(dots, cmdMove);
    expect(dots.find((d) => d.localId === "d1")?.x_normalized).toBe(0.2);

    dots = revertCommand(dots, cmdAdd2);
    expect(dots).toHaveLength(1);
  });
});
