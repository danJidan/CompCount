export interface LocalDot {
  localId: string;
  serverId: string | null;
  clientPointId: string;
  x_normalized: number;
  y_normalized: number;
  label: string | null;
}

export type DotCommand =
  | { type: "ADD"; dot: LocalDot }
  | { type: "DELETE"; dot: LocalDot }
  | {
      type: "MOVE";
      localId: string;
      from: { x_normalized: number; y_normalized: number };
      to: { x_normalized: number; y_normalized: number };
    }
  | { type: "CLEAR"; previousDots: LocalDot[] };

export function applyCommand(dots: LocalDot[], cmd: DotCommand): LocalDot[] {
  switch (cmd.type) {
    case "ADD":
      return [...dots, cmd.dot];
    case "DELETE":
      return dots.filter((d) => d.localId !== cmd.dot.localId);
    case "MOVE":
      return dots.map((d) =>
        d.localId === cmd.localId
          ? { ...d, x_normalized: cmd.to.x_normalized, y_normalized: cmd.to.y_normalized }
          : d
      );
    case "CLEAR":
      return [];
  }
}

export function revertCommand(dots: LocalDot[], cmd: DotCommand): LocalDot[] {
  switch (cmd.type) {
    case "ADD":
      return dots.filter((d) => d.localId !== cmd.dot.localId);
    case "DELETE":
      return [...dots, cmd.dot];
    case "MOVE":
      return dots.map((d) =>
        d.localId === cmd.localId
          ? { ...d, x_normalized: cmd.from.x_normalized, y_normalized: cmd.from.y_normalized }
          : d
      );
    case "CLEAR":
      return [...cmd.previousDots];
  }
}

export function buildReplacePayload(dots: LocalDot[]) {
  return dots.map((d) => ({
    client_point_id: d.clientPointId,
    x_normalized: d.x_normalized,
    y_normalized: d.y_normalized,
    label: d.label,
  }));
}
