"use client";

import * as React from "react";
import { X, Download, Smartphone } from "lucide-react";

interface ModelViewerArModalProps {
  glbUrl: string | null;
  onClose: () => void;
}

export function ModelViewerArModal({ glbUrl, onClose }: ModelViewerArModalProps) {
  const [ready, setReady] = React.useState(false);

  React.useEffect(() => {
    import("@google/model-viewer")
      .then(() => setReady(true))
      .catch(() => {});
  }, []);

  if (!glbUrl) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-obsidian/80 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl overflow-hidden rounded-sm border border-white/15 bg-[#161614] text-stone-surface shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-white/10 px-4 py-3">
          <div className="flex items-center gap-2">
            <Smartphone className="h-4 w-4 text-[#D89B6E]" />
            <div>
              <h2 className="text-sm font-semibold">Native 3D WebAR Launcher</h2>
              <p className="font-mono text-[10px] text-stone-surface/60">
                WebXR · Android Scene Viewer · iOS Quick Look
              </p>
            </div>
          </div>
          <button type="button" onClick={onClose} className="p-1 cursor-pointer">
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="relative h-[380px] bg-[#ECEAE4]">
          {ready ? (
            React.createElement("model-viewer", {
              src: glbUrl,
              ar: true,
              "ar-modes": "webxr scene-viewer quick-look",
              "camera-controls": true,
              "auto-rotate": true,
              "shadow-intensity": "1",
              style: { width: "100%", height: "100%", display: "block" },
            })
          ) : (
            <div className="flex h-full items-center justify-center text-xs text-obsidian/65">
              Loading WebXR viewer...
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/10 p-3 text-xs">
          <p className="text-[11px] text-stone-surface/70">
            On Android/iOS, tap the AR cube icon inside the viewer to scan your floor.
          </p>
          <a
            href={glbUrl}
            download="spatia-room.glb"
            className="inline-flex h-8 items-center gap-1.5 rounded-sm bg-[#D89B6E] px-3 font-semibold text-obsidian"
          >
            <Download className="h-3.5 w-3.5" />
            Download .GLB
          </a>
        </div>
      </div>
    </div>
  );
}
