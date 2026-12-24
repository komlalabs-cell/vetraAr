"use client";

import * as React from "react";
import { X, Download, ArrowLeft, Smartphone } from "lucide-react";

interface ModelViewerArModalProps {
  glbUrl: string | null;
  onClose: () => void;
}

export function ModelViewerArModal({ glbUrl, onClose }: ModelViewerArModalProps) {
  const [ready, setReady] = React.useState(false);
  const [viewerError, setViewerError] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (!glbUrl) return;
    setViewerError(null);
    import("@google/model-viewer")
      .then(() => setReady(true))
      .catch(() => setViewerError("Could not load 3D viewer on this browser."));

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [glbUrl, onClose]);

  if (!glbUrl) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="3D Room Export Preview"
      className="fixed inset-0 z-[100] flex flex-col bg-obsidian/92 p-3 pt-4 pb-5 backdrop-blur-md"
      onClick={onClose}
    >
      <div
        className="mx-auto flex h-full max-h-[680px] w-full max-w-lg flex-col overflow-hidden rounded-2xl border border-white/20 bg-[#161614] text-stone-surface shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Guaranteed-clickable top bar */}
        <div className="flex shrink-0 items-center justify-between gap-2 border-b border-white/15 bg-obsidian px-4 py-3">
          <div className="flex min-w-0 items-center gap-2">
            <Smartphone className="h-4 w-4 shrink-0 text-[#D89B6E]" />
            <div className="min-w-0">
              <h2 className="truncate text-sm font-semibold">3D Room Model (.GLB)</h2>
              <p className="truncate font-mono text-[10px] text-stone-surface/65">
                Orbit preview · Download to share
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close 3D modal"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white/15 text-stone-surface active:bg-white/25 cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Viewer Body */}
        <div className="relative flex-1 min-h-[260px] bg-[#ECEAE4]">
          {viewerError ? (
            <div className="flex h-full flex-col items-center justify-center p-6 text-center text-xs text-obsidian">
              <p className="font-semibold">{viewerError}</p>
              <p className="mt-1 text-obsidian/70">You can still download the .GLB file below.</p>
            </div>
          ) : ready ? (
            React.createElement("model-viewer", {
              src: glbUrl,
              "camera-controls": true,
              "auto-rotate": true,
              "shadow-intensity": "1",
              style: { width: "100%", height: "100%", display: "block", touchAction: "pan-y" },
            })
          ) : (
            <div className="flex h-full items-center justify-center text-xs text-obsidian/70">
              Loading 3D preview...
            </div>
          )}
        </div>

        {/* Honest note + Guaranteed Back & Download buttons */}
        <div className="shrink-0 space-y-2.5 border-t border-white/15 bg-obsidian p-3.5">
          <p className="text-[11px] leading-4 text-stone-surface/75">
            For <strong className="text-stone-surface">live camera placement</strong>, tap{" "}
            <strong>Back to Camera</strong> and use <strong>AR Camera</strong> directly. Native
            OS Scene Viewer / Quick Look requires a public hosted <span className="font-mono">https://</span>{" "}
            <span className="font-mono">.glb</span> URL (uploaded in Studio).
          </p>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={onClose}
              className="inline-flex h-11 items-center justify-center gap-1.5 rounded-full border border-white/25 bg-white/10 text-xs font-semibold text-stone-surface active:bg-white/20 cursor-pointer"
            >
              <ArrowLeft className="h-4 w-4" />
              Back to Camera
            </button>
            <a
              href={glbUrl}
              download="spatia-room.glb"
              className="inline-flex h-11 items-center justify-center gap-1.5 rounded-full bg-[#D89B6E] text-xs font-semibold text-obsidian"
            >
              <Download className="h-4 w-4" />
              Download .GLB
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
