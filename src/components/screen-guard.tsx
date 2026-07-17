import { useEffect, useState } from "react";
import { toast } from "sonner";
import { useCurrentUser } from "@/hooks/use-auth";

/**
 * ScreenGuard applies six client-side deterrents against screen recording /
 * screenshots on authenticated routes. None of these can *prevent* OS-level
 * recorders — they raise friction and make any captured content traceable
 * via a watermark tied to the signed-in user.
 *
 *  1. Blur content when the tab loses focus / visibility.
 *  2. Disable right-click, text selection, copy, drag.
 *  3. Block common capture / devtools keyboard shortcuts with a warning.
 *  4. Detect Picture-in-Picture and getDisplayMedia attempts and warn.
 *  5. Persistent diagonal watermark with user email + timestamp.
 *  6. First-visit warning banner reminding users the session is watermarked.
 */
export function ScreenGuard() {
  const { data: user } = useCurrentUser();
  const [hidden, setHidden] = useState(false);
  const [showBanner, setShowBanner] = useState(false);

  const label = user?.email ?? user?.id ?? "Parho Likho";

  // 6. First-visit warning banner (per session)
  useEffect(() => {
    try {
      if (!sessionStorage.getItem("pl-recording-warned")) {
        setShowBanner(true);
        sessionStorage.setItem("pl-recording-warned", "1");
      }
    } catch {
      /* ignore */
    }
  }, []);

  // 1. Blur on visibility / blur
  useEffect(() => {
    const onVis = () => setHidden(document.visibilityState === "hidden");
    const onBlur = () => setHidden(true);
    const onFocus = () => setHidden(false);
    document.addEventListener("visibilitychange", onVis);
    window.addEventListener("blur", onBlur);
    window.addEventListener("focus", onFocus);
    return () => {
      document.removeEventListener("visibilitychange", onVis);
      window.removeEventListener("blur", onBlur);
      window.removeEventListener("focus", onFocus);
    };
  }, []);

  // 2. Disable right-click, copy, drag, selection start
  useEffect(() => {
    const prevent = (e: Event) => {
      e.preventDefault();
    };
    const onCopy = (e: ClipboardEvent) => {
      e.preventDefault();
      toast.warning("Copying is disabled on Parho Likho.");
    };
    const onContext = (e: MouseEvent) => {
      e.preventDefault();
      toast.warning("Right-click is disabled.");
    };
    document.addEventListener("contextmenu", onContext);
    document.addEventListener("copy", onCopy);
    document.addEventListener("cut", onCopy);
    document.addEventListener("dragstart", prevent);
    document.addEventListener("selectstart", prevent);
    return () => {
      document.removeEventListener("contextmenu", onContext);
      document.removeEventListener("copy", onCopy);
      document.removeEventListener("cut", onCopy);
      document.removeEventListener("dragstart", prevent);
      document.removeEventListener("selectstart", prevent);
    };
  }, []);

  // 3. Block capture / devtools shortcuts
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      const blocked =
        k === "printscreen" ||
        e.key === "PrintScreen" ||
        (e.ctrlKey && e.shiftKey && ["s", "p", "i", "c", "j"].includes(k)) ||
        (e.metaKey && e.shiftKey && ["3", "4", "5", "s"].includes(k)) ||
        k === "f12";
      if (blocked) {
        e.preventDefault();
        e.stopPropagation();
        toast.error("Screen capture shortcuts are disabled. This session is watermarked.");
      }
    };
    window.addEventListener("keydown", onKey, { capture: true });
    return () => window.removeEventListener("keydown", onKey, { capture: true } as any);
  }, []);

  // 4. Detect PiP / getDisplayMedia
  useEffect(() => {
    const md: any = navigator.mediaDevices as any;
    if (!md || typeof md.getDisplayMedia !== "function") return;
    const original = md.getDisplayMedia.bind(md);
    md.getDisplayMedia = async (...args: any[]) => {
      toast.error("Screen capture is prohibited. This session is watermarked with your account.");
      throw new DOMException("Screen capture blocked by Parho Likho.", "NotAllowedError");
    };
    const onPip = () => toast.warning("Picture-in-Picture is disabled during sessions.");
    document.addEventListener("enterpictureinpicture", onPip, true);
    return () => {
      md.getDisplayMedia = original;
      document.removeEventListener("enterpictureinpicture", onPip, true);
    };
  }, []);

  return (
    <>
      {/* 1. Blur overlay on blur/hidden */}
      {hidden && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-background/80 backdrop-blur-2xl">
          <div className="text-center px-6">
            <div className="font-display text-lg font-semibold">Session paused</div>
            <p className="mt-1 text-sm text-muted-foreground">
              Return to the tab to continue. Recording this content is prohibited.
            </p>
          </div>
        </div>
      )}

      {/* 5. Persistent watermark */}
      <Watermark label={label} />

      {/* 6. First-visit banner */}
      {showBanner && (
        <div className="fixed bottom-4 left-1/2 z-[90] -translate-x-1/2 max-w-md rounded-lg border border-border/60 bg-background/95 px-4 py-3 shadow-lg backdrop-blur">
          <div className="flex items-start gap-3">
            <div className="text-sm">
              <div className="font-medium">Recording is prohibited</div>
              <p className="text-muted-foreground mt-0.5">
                Screenshots and screen recording of Parho Likho content violate our Terms of Service. Your session is watermarked with your account.
              </p>
            </div>
            <button
              onClick={() => setShowBanner(false)}
              className="text-muted-foreground hover:text-foreground text-xs"
              aria-label="Dismiss"
            >
              ✕
            </button>
          </div>
        </div>
      )}
    </>
  );
}

function Watermark({ label }: { label: string }) {
  const stamp = new Date().toLocaleString();
  const text = `${label} • ${stamp}`;
  return (
    <div
      aria-hidden
      className="pointer-events-none fixed inset-0 z-[80] overflow-hidden select-none"
      style={{ opacity: 0.06 }}
    >
      <div
        className="absolute inset-0 flex flex-wrap gap-16 p-8 text-xs font-medium text-foreground"
        style={{ transform: "rotate(-30deg) scale(1.4)", transformOrigin: "center" }}
      >
        {Array.from({ length: 120 }).map((_, i) => (
          <span key={i} className="whitespace-nowrap">
            {text}
          </span>
        ))}
      </div>
    </div>
  );
}
