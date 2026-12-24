import { NextResponse, type NextRequest } from "next/server";

export async function GET(request: NextRequest) {
  const origin =
    process.env.NEXT_PUBLIC_APP_URL?.replace(/\/$/, "") ||
    request.nextUrl.origin;

  const script = `(() => {
  const current = document.currentScript;
  if (!current) return;
  const sceneSlug = current.getAttribute("data-scene");
  if (!sceneSlug) return;
  const label = current.getAttribute("data-label") || "Try On Virtually";
  const allowAttr = current.getAttribute("data-allow") || "camera; microphone";
  const baseUrl = "${origin}";
  const targetUrl = baseUrl + "/try/" + encodeURIComponent(sceneSlug) + "?embed=1";

  const btn = document.createElement("button");
  btn.type = "button";
  btn.textContent = label;
  Object.assign(btn.style, {
    position: "fixed",
    right: "20px",
    bottom: "20px",
    zIndex: "2147483000",
    background: "#111110",
    color: "#F7F6F2",
    border: "1px solid #2A2A26",
    borderRadius: "2px",
    padding: "12px 18px",
    fontFamily: "Inter, -apple-system, BlinkMacSystemFont, sans-serif",
    fontSize: "13px",
    fontWeight: "600",
    letterSpacing: "0.01em",
    cursor: "pointer",
    boxShadow: "0 10px 28px rgba(17,17,16,0.28)"
  });

  const openModal = () => {
    const backdrop = document.createElement("div");
    Object.assign(backdrop.style, {
      position: "fixed",
      inset: "0",
      zIndex: "2147483001",
      background: "rgba(17,17,16,0.72)",
      backdropFilter: "blur(4px)",
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      padding: "16px"
    });

    const frameWrap = document.createElement("div");
    Object.assign(frameWrap.style, {
      position: "relative",
      width: "min(430px, 100%)",
      height: "min(780px, 92vh)",
      background: "#111110",
      borderRadius: "8px",
      overflow: "hidden",
      boxShadow: "0 24px 60px rgba(0,0,0,0.45)"
    });

    const closeBtn = document.createElement("button");
    closeBtn.type = "button";
    closeBtn.setAttribute("aria-label", "Close Vetra Try-On");
    closeBtn.textContent = "Close";
    Object.assign(closeBtn.style, {
      position: "absolute",
      top: "10px",
      right: "10px",
      zIndex: "2",
      background: "rgba(17,17,16,0.85)",
      color: "#F7F6F2",
      border: "1px solid rgba(255,255,255,0.2)",
      borderRadius: "2px",
      padding: "6px 10px",
      fontSize: "11px",
      cursor: "pointer"
    });
    closeBtn.onclick = () => backdrop.remove();

    const iframe = document.createElement("iframe");
    iframe.src = targetUrl;
    iframe.setAttribute("allow", allowAttr);
    iframe.setAttribute("title", "Vetra Virtual Try-On");
    Object.assign(iframe.style, {
      width: "100%",
      height: "100%",
      border: "0"
    });

    frameWrap.appendChild(closeBtn);
    frameWrap.appendChild(iframe);
    backdrop.appendChild(frameWrap);
    backdrop.addEventListener("click", (e) => { if (e.target === backdrop) backdrop.remove(); });
    document.body.appendChild(backdrop);
  };

  btn.addEventListener("click", openModal);
  document.body.appendChild(btn);
})();`;

  return new NextResponse(script, {
    status: 200,
    headers: {
      "Content-Type": "application/javascript; charset=utf-8",
      "Cache-Control": "public, max-age=300",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
