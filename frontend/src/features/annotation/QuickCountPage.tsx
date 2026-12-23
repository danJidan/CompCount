import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { Circle, Image as KonvaImage, Layer, Stage } from "react-konva";
import type Konva from "konva";
import {
  Crosshair,
  Download,
  Eraser,
  Hand,
  ImagePlus,
  LogIn,
  Maximize2,
  MousePointer2,
  Redo2,
  RotateCcw,
  Trash2,
  Undo2,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import {
  MAX_ZOOM,
  MIN_ZOOM,
  type ViewTransform,
  clamp,
  computeFitTransform,
  getEffectiveScale,
  imageToNormalized,
  screenToNormalized,
  zoomAtPointer,
} from "../../shared/coords";
import {
  type DotCommand,
  type LocalDot,
  applyCommand,
  revertCommand,
} from "./commandHistory";

type ToolMode = "ADD" | "SELECT" | "PAN" | "ERASE";

const MAX_UNDO_HISTORY = 100;

export const QuickCountPage: React.FC = () => {
  const [imageEl, setImageEl] = useState<HTMLImageElement | null>(null);
  const [objectUrl, setObjectUrl] = useState<string | null>(null);
  const [fileName, setFileName] = useState<string>("");
  const [componentLabel, setComponentLabel] = useState<string>("");
  const [imgSize, setImgSize] = useState({ width: 0, height: 0 });
  const [viewport, setViewport] = useState({ width: 900, height: 600 });
  const [view, setView] = useState<ViewTransform>({
    fitScale: 1,
    zoom: 1,
    offsetX: 0,
    offsetY: 0,
  });

  const [dots, setDots] = useState<LocalDot[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [tool, setTool] = useState<ToolMode>("ADD");
  const [dotColor, setDotColor] = useState("#10b981");
  const [dotScreenRadius, setDotScreenRadius] = useState(7);

  const [undoStack, setUndoStack] = useState<DotCommand[]>([]);
  const [redoStack, setRedoStack] = useState<DotCommand[]>([]);
  const [spacePressed, setSpacePressed] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const containerRef = useRef<HTMLDivElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const lastAddTimeRef = useRef<number>(0);
  const isPanningRef = useRef(false);
  const panStartRef = useRef<{ x: number; y: number; ox: number; oy: number } | null>(null);

  // Revoke object URL on unmount / replace
  useEffect(() => {
    return () => {
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [objectUrl]);

  // Measure viewport responsively
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const observer = new ResizeObserver((entries) => {
      const rect = entries[0]?.contentRect;
      if (rect && rect.width > 0 && rect.height > 0) {
        setViewport({ width: Math.floor(rect.width), height: Math.floor(rect.height) });
      }
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, [imageEl]);

  useEffect(() => {
    if (imgSize.width > 0 && imgSize.height > 0 && viewport.width > 0 && viewport.height > 0) {
      setView(computeFitTransform(viewport.width, viewport.height, imgSize.width, imgSize.height));
    }
  }, [imgSize.width, imgSize.height, viewport.width, viewport.height]);

  // Warn before closing tab if user has dots
  useEffect(() => {
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      if (dots.length > 0) {
        e.preventDefault();
        e.returnValue = "";
      }
    };
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, [dots.length]);

  const loadLocalFile = useCallback(
    (file: File) => {
      setError(null);
      if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
        setError("Format file harus JPG, PNG, atau WebP.");
        return;
      }
      if (dots.length > 0 && !window.confirm("Ganti foto? Semua titik sementara saat ini akan direset.")) {
        return;
      }
      if (objectUrl) URL.revokeObjectURL(objectUrl);
      const nextUrl = URL.createObjectURL(file);
      const img = new window.Image();
      img.onload = () => {
        setObjectUrl(nextUrl);
        setImageEl(img);
        setFileName(file.name);
        setImgSize({ width: img.naturalWidth, height: img.naturalHeight });
        setDots([]);
        setUndoStack([]);
        setRedoStack([]);
        setSelectedId(null);
      };
      img.onerror = () => {
        URL.revokeObjectURL(nextUrl);
        setError("File gambar tidak dapat dibaca.");
      };
      img.src = nextUrl;
    },
    [dots.length, objectUrl]
  );

  const commitCommand = useCallback((cmd: DotCommand) => {
    setDots((prev) => applyCommand(prev, cmd));
    setUndoStack((prev) => [...prev.slice(-(MAX_UNDO_HISTORY - 1)), cmd]);
    setRedoStack([]);
  }, []);

  const handleUndo = useCallback(() => {
    if (undoStack.length === 0) return;
    const last = undoStack[undoStack.length - 1];
    setUndoStack((prev) => prev.slice(0, -1));
    setRedoStack((prev) => [...prev, last]);
    setDots((prev) => revertCommand(prev, last));
    setSelectedId(null);
  }, [undoStack]);

  const handleRedo = useCallback(() => {
    if (redoStack.length === 0) return;
    const next = redoStack[redoStack.length - 1];
    setRedoStack((prev) => prev.slice(0, -1));
    setUndoStack((prev) => [...prev, next]);
    setDots((prev) => applyCommand(prev, next));
    setSelectedId(null);
  }, [redoStack]);

  const handleDeleteSelected = useCallback(() => {
    if (!selectedId) return;
    const target = dots.find((d) => d.localId === selectedId);
    if (!target) return;
    commitCommand({ type: "DELETE", dot: target });
    setSelectedId(null);
  }, [selectedId, dots, commitCommand]);

  const handleClearAll = useCallback(() => {
    if (dots.length === 0) return;
    if (!window.confirm(`Hapus semua ${dots.length} dot sementara? (Dapat di-undo)`)) return;
    commitCommand({ type: "CLEAR", previousDots: dots });
    setSelectedId(null);
  }, [dots, commitCommand]);

  const handleFit = useCallback(() => {
    if (imgSize.width > 0 && imgSize.height > 0) {
      setView(computeFitTransform(viewport.width, viewport.height, imgSize.width, imgSize.height));
    }
  }, [imgSize, viewport]);

  const handleZoomBy = useCallback(
    (factor: number) => {
      setView((prev) =>
        zoomAtPointer(
          prev,
          { x: viewport.width / 2, y: viewport.height / 2 },
          prev.zoom * factor
        )
      );
    },
    [viewport]
  );

  const handleExportCsv = () => {
    const safeCell = (val: string) => {
      const guarded = /^[=+\-@\t\r]/.test(val) ? `'${val}` : val;
      return `"${guarded.replace(/"/g, '""')}"`;
    };
    const lines = [
      "no,component,file,x_normalized,y_normalized",
      ...dots.map(
        (d, idx) =>
          `${idx + 1},${safeCell(componentLabel || "-")},${safeCell(fileName || "-")},${d.x_normalized.toFixed(6)},${d.y_normalized.toFixed(6)}`
      ),
    ];
    const blob = new Blob([lines.join("\n")], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `electrocount-${(componentLabel || "hasil").replace(/[^\w\-]/g, "_")}-${dots.length}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement) return;
      if (e.code === "Space") {
        e.preventDefault();
        setSpacePressed(true);
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z" && !e.shiftKey) {
        e.preventDefault();
        handleUndo();
      } else if (
        (e.ctrlKey || e.metaKey) &&
        (e.key.toLowerCase() === "y" || (e.shiftKey && e.key.toLowerCase() === "z"))
      ) {
        e.preventDefault();
        handleRedo();
      } else if ((e.key === "Delete" || e.key === "Backspace") && selectedId) {
        e.preventDefault();
        handleDeleteSelected();
      } else if (e.key === "0") {
        handleFit();
      } else if (e.key === "+" || e.key === "=") {
        handleZoomBy(1.2);
      } else if (e.key === "-") {
        handleZoomBy(1 / 1.2);
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code === "Space") setSpacePressed(false);
    };
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
    };
  }, [handleUndo, handleRedo, selectedId, handleDeleteSelected, handleFit, handleZoomBy]);

  const effectivePan = tool === "PAN" || spacePressed;
  const effectiveScale = getEffectiveScale(view);
  const renderRadius = useMemo(
    () => dotScreenRadius / Math.max(effectiveScale, 0.001),
    [dotScreenRadius, effectiveScale]
  );

  const handleWheel = (e: Konva.KonvaEventObject<WheelEvent>) => {
    e.evt.preventDefault();
    const ptr = e.target.getStage()?.getPointerPosition();
    if (!ptr) return;
    const scaleBy = e.evt.deltaY < 0 ? 1.12 : 1 / 1.12;
    setView((prev) => zoomAtPointer(prev, ptr, prev.zoom * scaleBy));
  };

  const handleStageMouseDown = (e: Konva.KonvaEventObject<MouseEvent>) => {
    const ptr = e.target.getStage()?.getPointerPosition();
    if (!ptr) return;

    if (effectivePan || e.evt.button === 1) {
      isPanningRef.current = true;
      panStartRef.current = { x: ptr.x, y: ptr.y, ox: view.offsetX, oy: view.offsetY };
      return;
    }

    if (e.target.getClassName() === "Circle") return;

    if (tool === "ADD" && e.evt.button === 0 && imgSize.width > 0 && imgSize.height > 0) {
      const now = Date.now();
      if (now - lastAddTimeRef.current < 100) return;
      const norm = screenToNormalized(ptr, view, imgSize.width, imgSize.height);
      if (!norm) return;
      lastAddTimeRef.current = now;
      const id = crypto.randomUUID();
      commitCommand({
        type: "ADD",
        dot: {
          localId: id,
          serverId: null,
          clientPointId: id,
          x_normalized: norm.x_normalized,
          y_normalized: norm.y_normalized,
          label: null,
        },
      });
      setSelectedId(id);
    } else if (tool === "SELECT") {
      setSelectedId(null);
    }
  };

  const handleStageMouseMove = (e: Konva.KonvaEventObject<MouseEvent>) => {
    if (!isPanningRef.current || !panStartRef.current) return;
    const ptr = e.target.getStage()?.getPointerPosition();
    if (!ptr) return;
    setView((prev) => ({
      ...prev,
      offsetX: panStartRef.current!.ox + (ptr.x - panStartRef.current!.x),
      offsetY: panStartRef.current!.oy + (ptr.y - panStartRef.current!.y),
    }));
  };

  const handleStageMouseUp = () => {
    isPanningRef.current = false;
    panStartRef.current = null;
  };

  const selectedDot = useMemo(
    () => dots.find((d) => d.localId === selectedId) ?? null,
    [dots, selectedId]
  );

  return (
    <div className="h-screen flex flex-col bg-slate-950 text-slate-100 select-none overflow-hidden">
      <input
        ref={fileInputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp"
        className="hidden"
        onChange={(e) => {
          const picked = e.target.files?.[0];
          if (picked) loadLocalFile(picked);
          e.target.value = "";
        }}
      />

      {/* Top Bar */}
      <header className="h-13 py-2 bg-slate-900 border-b border-slate-800 px-4 flex items-center justify-between gap-3 shrink-0">
        <div className="flex items-center gap-3 min-w-0">
          <div className="flex items-center gap-2 font-semibold text-sm shrink-0">
            <Crosshair className="w-5 h-5 text-emerald-400" />
            <span>ElectroCount</span>
          </div>
          {fileName && (
            <span className="text-xs text-slate-400 truncate hidden md:inline">
              {fileName} ({imgSize.width}×{imgSize.height} px)
            </span>
          )}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 rounded-md bg-emerald-600 hover:bg-emerald-500 text-white px-3 py-1.5 text-xs font-medium"
          >
            <ImagePlus className="w-3.5 h-3.5" />
            <span>{imageEl ? "Ganti Foto" : "Pilih Foto"}</span>
          </button>
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 rounded-md bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 px-3 py-1.5 text-xs"
          >
            <LogIn className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Dashboard</span>
          </Link>
        </div>
      </header>

      {error && (
        <div className="bg-red-900/80 border-b border-red-700 px-4 py-2 text-xs text-red-100">
          {error}
        </div>
      )}

      {!imageEl ? (
        <div
          className="flex-1 flex items-center justify-center p-6"
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault();
            const dropped = e.dataTransfer.files?.[0];
            if (dropped) loadLocalFile(dropped);
          }}
        >
          <div className="max-w-md w-full rounded-2xl border-2 border-dashed border-slate-700 bg-slate-900/60 p-10 text-center space-y-4">
            <ImagePlus className="w-12 h-12 text-emerald-400 mx-auto" />
            <div>
              <h1 className="text-lg font-semibold text-white">Pilih foto komponen</h1>
              <p className="text-xs text-slate-400 mt-1">
                Format JPG, PNG, atau WebP. Klik setiap komponen untuk memberi titik.
              </p>
            </div>
            <button
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white px-5 py-2.5 text-sm font-medium"
            >
              <ImagePlus className="w-4 h-4" />
              <span>Pilih Foto dari Perangkat</span>
            </button>
          </div>
        </div>
      ) : (
        <div className="flex-1 flex min-h-0">
          {/* Left Toolbar */}
          <aside className="w-14 bg-slate-900 border-r border-slate-800 py-2 flex flex-col items-center gap-1 shrink-0">
            {[
              { id: "ADD" as ToolMode, label: "Tambah Dot", icon: Crosshair },
              { id: "SELECT" as ToolMode, label: "Pilih / Geser", icon: MousePointer2 },
              { id: "PAN" as ToolMode, label: "Geser Kanvas (Space)", icon: Hand },
              { id: "ERASE" as ToolMode, label: "Hapus Dot", icon: Eraser },
            ].map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                title={label}
                onClick={() => setTool(id)}
                className={`w-10 h-10 rounded-lg flex items-center justify-center transition ${
                  tool === id
                    ? "bg-emerald-500 text-slate-950"
                    : "text-slate-300 hover:bg-slate-800"
                }`}
              >
                <Icon className="w-4 h-4" />
              </button>
            ))}

            <div className="w-8 h-px bg-slate-700 my-1" />

            <button
              title="Undo (Ctrl+Z)"
              onClick={handleUndo}
              disabled={undoStack.length === 0}
              className="w-10 h-10 rounded-lg flex items-center justify-center text-slate-300 hover:bg-slate-800 disabled:opacity-30"
            >
              <Undo2 className="w-4 h-4" />
            </button>
            <button
              title="Redo (Ctrl+Y)"
              onClick={handleRedo}
              disabled={redoStack.length === 0}
              className="w-10 h-10 rounded-lg flex items-center justify-center text-slate-300 hover:bg-slate-800 disabled:opacity-30"
            >
              <Redo2 className="w-4 h-4" />
            </button>
            <button
              title="Hapus Semua"
              onClick={handleClearAll}
              disabled={dots.length === 0}
              className="w-10 h-10 rounded-lg flex items-center justify-center text-slate-300 hover:bg-red-900/60 hover:text-red-300 disabled:opacity-30"
            >
              <Trash2 className="w-4 h-4" />
            </button>

            <div className="w-8 h-px bg-slate-700 my-1" />

            <button
              title="Zoom In (+)"
              onClick={() => handleZoomBy(1.25)}
              className="w-10 h-10 rounded-lg flex items-center justify-center text-slate-300 hover:bg-slate-800"
            >
              <ZoomIn className="w-4 h-4" />
            </button>
            <button
              title="Zoom Out (-)"
              onClick={() => handleZoomBy(1 / 1.25)}
              className="w-10 h-10 rounded-lg flex items-center justify-center text-slate-300 hover:bg-slate-800"
            >
              <ZoomOut className="w-4 h-4" />
            </button>
            <button
              title="Fit to Screen (0)"
              onClick={handleFit}
              className="w-10 h-10 rounded-lg flex items-center justify-center text-slate-300 hover:bg-slate-800"
            >
              <Maximize2 className="w-4 h-4" />
            </button>
            <button
              title="Reset View"
              onClick={handleFit}
              className="w-10 h-10 rounded-lg flex items-center justify-center text-slate-300 hover:bg-slate-800"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          </aside>

          {/* Center Konva Canvas */}
          <div
            ref={containerRef}
            className="flex-1 relative overflow-hidden bg-slate-950"
            style={{
              cursor: effectivePan
                ? "grab"
                : tool === "ADD"
                ? "crosshair"
                : tool === "ERASE"
                ? "not-allowed"
                : "default",
            }}
          >
            <Stage
              width={viewport.width}
              height={viewport.height}
              x={view.offsetX}
              y={view.offsetY}
              scaleX={effectiveScale}
              scaleY={effectiveScale}
              onWheel={handleWheel}
              onMouseDown={handleStageMouseDown}
              onMouseMove={handleStageMouseMove}
              onMouseUp={handleStageMouseUp}
              onMouseLeave={handleStageMouseUp}
            >
              <Layer listening={false}>
                <KonvaImage image={imageEl} width={imgSize.width} height={imgSize.height} />
              </Layer>
              <Layer>
                {dots.map((dot) => {
                  const isSelected = dot.localId === selectedId;
                  return (
                    <Circle
                      key={dot.localId}
                      x={dot.x_normalized * imgSize.width}
                      y={dot.y_normalized * imgSize.height}
                      radius={isSelected ? renderRadius * 1.25 : renderRadius}
                      fill={isSelected ? "#38bdf8" : dotColor}
                      stroke="#ffffff"
                      strokeWidth={2 / Math.max(effectiveScale, 0.001)}
                      hitStrokeWidth={12 / Math.max(effectiveScale, 0.001)}
                      draggable={!effectivePan && tool !== "ERASE"}
                      onClick={(e) => {
                        e.cancelBubble = true;
                        if (tool === "ERASE") {
                          commitCommand({ type: "DELETE", dot });
                          if (selectedId === dot.localId) setSelectedId(null);
                        } else {
                          setSelectedId(dot.localId);
                        }
                      }}
                      onDragStart={(e) => {
                        e.cancelBubble = true;
                        setSelectedId(dot.localId);
                      }}
                      onDragEnd={(e) => {
                        e.cancelBubble = true;
                        const pos = e.target.position();
                        const norm = imageToNormalized(pos, imgSize.width, imgSize.height);
                        const next = norm ?? {
                          x_normalized: clamp(pos.x / imgSize.width, 0, 1),
                          y_normalized: clamp(pos.y / imgSize.height, 0, 1),
                        };
                        if (!norm) {
                          e.target.position({
                            x: next.x_normalized * imgSize.width,
                            y: next.y_normalized * imgSize.height,
                          });
                        }
                        commitCommand({
                          type: "MOVE",
                          localId: dot.localId,
                          from: { x_normalized: dot.x_normalized, y_normalized: dot.y_normalized },
                          to: next,
                        });
                      }}
                    />
                  );
                })}
              </Layer>
            </Stage>

            <div className="absolute bottom-3 left-3 bg-slate-900/85 border border-slate-700 rounded-md px-2.5 py-1 text-[11px] text-slate-300 pointer-events-none">
              Zoom: {Math.round(clamp(view.zoom, MIN_ZOOM, MAX_ZOOM) * 100)}%
            </div>
          </div>

          {/* Right Panel */}
          <aside className="w-64 bg-slate-900 border-l border-slate-800 p-4 flex flex-col gap-5 shrink-0 overflow-y-auto">
            <div className="rounded-xl bg-slate-800/80 border border-slate-700 p-4 text-center">
              <div className="text-[11px] uppercase tracking-wider text-slate-400">
                Total Components
              </div>
              <div className="text-4xl font-bold text-emerald-400 mt-1 tabular-nums">
                {dots.length}
              </div>
              <div className="text-[11px] text-slate-400 mt-1">Sementara di browser</div>
            </div>

            <div className="space-y-1.5 text-xs">
              <label className="text-[11px] text-slate-400 block">
                Nama Komponen (opsional)
              </label>
              <input
                type="text"
                value={componentLabel}
                onChange={(e) => setComponentLabel(e.target.value)}
                placeholder="Mis. Resistor 10kΩ"
                className="w-full rounded-md bg-slate-800 border border-slate-700 px-2.5 py-1.5 text-xs text-white focus:outline-none focus:ring-1 focus:ring-emerald-500"
              />
            </div>

            <button
              onClick={handleExportCsv}
              disabled={dots.length === 0}
              className="w-full inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800 hover:bg-slate-700 text-slate-200 py-2 text-xs font-medium disabled:opacity-40"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export CSV (Opsional)</span>
            </button>

            <div className="space-y-2 text-xs">
              <div className="font-semibold text-slate-300">Dot Terpilih</div>
              {selectedDot ? (
                <div className="rounded-lg bg-slate-800 border border-slate-700 p-3 space-y-2">
                  <div className="text-[11px] text-slate-400 font-mono">
                    x: {selectedDot.x_normalized.toFixed(4)}
                    <br />
                    y: {selectedDot.y_normalized.toFixed(4)}
                  </div>
                  <button
                    onClick={handleDeleteSelected}
                    className="w-full inline-flex items-center justify-center gap-1.5 rounded-md bg-red-600/90 hover:bg-red-600 text-white py-1.5 text-xs font-medium"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Hapus Dot</span>
                  </button>
                </div>
              ) : (
                <div className="text-slate-500 text-[11px]">Klik dot untuk memilih atau menghapus.</div>
              )}
            </div>

            <div className="space-y-3 text-xs">
              <div className="font-semibold text-slate-300">Tampilan Marker</div>
              <div className="flex items-center gap-2">
                {["#10b981", "#f43f5e", "#f59e0b", "#38bdf8"].map((c) => (
                  <button
                    key={c}
                    onClick={() => setDotColor(c)}
                    className={`w-6 h-6 rounded-full border-2 ${
                      dotColor === c ? "border-white scale-110" : "border-slate-700"
                    }`}
                    style={{ backgroundColor: c }}
                  />
                ))}
              </div>
              <div>
                <label className="text-[11px] text-slate-400 block mb-1">
                  Ukuran Dot: {dotScreenRadius}px
                </label>
                <input
                  type="range"
                  min={4}
                  max={14}
                  value={dotScreenRadius}
                  onChange={(e) => setDotScreenRadius(Number(e.target.value))}
                  className="w-full accent-emerald-400"
                />
              </div>
            </div>

            <div className="mt-auto pt-4 border-t border-slate-800 text-[11px] text-slate-400 space-y-1">
              <div><strong className="text-slate-300">Klik</strong>: Tambah dot</div>
              <div><strong className="text-slate-300">Drag dot</strong>: Pindahkan</div>
              <div><strong className="text-slate-300">Space + Drag</strong>: Pan</div>
              <div><strong className="text-slate-300">Scroll</strong>: Zoom</div>
              <div><strong className="text-slate-300">Ctrl+Z / Y</strong>: Undo / Redo</div>
              <div><strong className="text-slate-300">Del</strong>: Hapus terpilih</div>
              <div><strong className="text-slate-300">0</strong>: Fit ke layar</div>
            </div>
          </aside>
        </div>
      )}
    </div>
  );
};
