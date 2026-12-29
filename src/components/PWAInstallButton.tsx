import React, { useState } from "react";
import { Check, Copy, Download, Smartphone, X } from "lucide-react";
import { usePWAInstall } from "../hooks/usePWAInstall";
import { useOnlineStatus } from "../hooks/useOnlineStatus";

export const PWAInstallButton: React.FC = () => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuideModal, setShowGuideModal] = useState(false);
  const [copiedUrl, setCopiedUrl] = useState(false);

  if (isInstalled) {
    return null;
  }

  const currentUrl =
    typeof window !== "undefined" ? window.location.origin : "";

  const handleCopyUrl = async () => {
    try {
      await navigator.clipboard.writeText(currentUrl);
      setCopiedUrl(true);
      setTimeout(() => setCopiedUrl(false), 2000);
    } catch {
      // Clipboard fallback ignored
    }
  };

  return (
    <>
      <div className="pt-3 border-t border-slate-200/80">
        {isInstallable ? (
          <button
            type="button"
            onClick={install}
            className="w-full px-3.5 py-2 rounded-lg border border-blue-300 bg-gradient-to-r from-blue-50 to-indigo-50 text-indigo-900 text-xs font-medium hover:from-blue-100 hover:to-indigo-100 transition-colors flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5 text-blue-700" aria-hidden="true" />
            <span>Install App on Device</span>
          </button>
        ) : (
          <button
            type="button"
            onClick={() => setShowGuideModal(true)}
            className="w-full px-3.5 py-2 rounded-lg border border-indigo-200 bg-gradient-to-r from-indigo-50/80 to-sky-50/80 text-indigo-900 text-xs font-medium hover:from-indigo-100 hover:to-sky-100 transition-colors flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap"
          >
            <Smartphone
              className="w-3.5 h-3.5 text-indigo-600"
              aria-hidden="true"
            />
            <span>{isIOS ? "Install on iPhone / iPad" : "Install on Android"}</span>
          </button>
        )}
      </div>

      {showGuideModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="pwa-install-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
        >
          <div className="w-full max-w-md rounded-lg border border-slate-200 bg-white p-6 space-y-4 shadow-lg">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h3
                  id="pwa-install-title"
                  className="text-base font-semibold text-slate-900"
                >
                  {isIOS
                    ? "Install ClarityLab on iOS"
                    : "Install ClarityLab on Android"}
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Standalone home-screen app without an APK file
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowGuideModal(false)}
                aria-label="Close installation guide"
                className="p-1 text-slate-400 hover:text-slate-700 rounded-md cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {isIOS ? (
              <ol className="space-y-2 text-sm text-slate-700 leading-relaxed">
                <li>
                  <span className="font-mono text-xs text-slate-500 mr-2">
                    01.
                  </span>
                  Open this app directly in <strong>Safari</strong> on your iPhone or iPad.
                </li>
                <li>
                  <span className="font-mono text-xs text-slate-500 mr-2">
                    02.
                  </span>
                  Tap the <strong>Share</strong> icon in the browser toolbar.
                </li>
                <li>
                  <span className="font-mono text-xs text-slate-500 mr-2">
                    03.
                  </span>
                  Scroll down and tap <strong>Add to Home Screen</strong>.
                </li>
              </ol>
            ) : (
              <ol className="space-y-2 text-sm text-slate-700 leading-relaxed">
                <li>
                  <span className="font-mono text-xs text-slate-500 mr-2">
                    01.
                  </span>
                  Open the app URL directly in <strong>Chrome on Android</strong> (outside any embedded preview frame).
                </li>
                <li>
                  <span className="font-mono text-xs text-slate-500 mr-2">
                    02.
                  </span>
                  Tap the <strong>Install App</strong> banner or open Chrome&apos;s{" "}
                  <strong>⋮</strong> menu and choose <strong>Install app</strong> /{" "}
                  <strong>Add to Home screen</strong>.
                </li>
                <li>
                  <span className="font-mono text-xs text-slate-500 mr-2">
                    03.
                  </span>
                  Launch <strong>ClarityLab</strong> from your Android app drawer in standalone full-screen mode.
                </li>
              </ol>
            )}

            {currentUrl && (
              <div className="pt-2 border-t border-slate-200 flex items-center gap-2">
                <input
                  type="text"
                  readOnly
                  value={currentUrl}
                  aria-label="Application URL"
                  className="flex-1 min-w-0 rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-mono text-slate-700"
                />
                <button
                  type="button"
                  onClick={handleCopyUrl}
                  className="px-3 py-1.5 rounded-md border border-slate-200 bg-white text-xs font-medium text-slate-700 hover:bg-slate-50 inline-flex items-center gap-1.5 shrink-0 cursor-pointer"
                >
                  {copiedUrl ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-700" />
                      <span>Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      <span>Copy URL</span>
                    </>
                  )}
                </button>
              </div>
            )}

            <button
              type="button"
              onClick={() => setShowGuideModal(false)}
              className="w-full py-2 rounded-lg bg-slate-900 text-white text-xs font-medium hover:bg-slate-800 transition-colors cursor-pointer"
            >
              Done
            </button>
          </div>
        </div>
      )}
    </>
  );
};

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-4 left-4 z-50 rounded-lg border border-amber-300 bg-amber-50 px-3.5 py-2 text-xs font-mono font-medium text-amber-900 shadow-sm no-print"
    >
      <span aria-hidden="true" className="mr-1.5">
        ▲
      </span>
      Offline Mode — Cached interface active. AI analysis requires connection.
    </div>
  );
};
