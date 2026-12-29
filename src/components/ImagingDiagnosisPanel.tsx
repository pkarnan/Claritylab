import React, { useMemo, useState } from "react";
import {
  Check,
  ChevronDown,
  ChevronRight,
  Copy,
  Contrast,
  Printer,
  RotateCcw,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import type {
  FindingSeverity,
  ImagingDiagnosisReport,
  UrgencyLevel,
} from "../types/lab";

interface ImagingDiagnosisPanelProps {
  report: ImagingDiagnosisReport;
  imagePreviewUrl?: string;
}

function getUrgencyVisual(level: UrgencyLevel): {
  glyph: string;
  textClass: string;
  surfaceClass: string;
} {
  switch (level) {
    case "Prompt Medical Attention":
      return {
        glyph: "✖",
        textClass: "text-rose-800",
        surfaceClass: "bg-gradient-to-br from-rose-50 via-red-50/70 to-orange-50/60 border-rose-300",
      };
    case "Follow-Up Recommended":
      return {
        glyph: "▲",
        textClass: "text-amber-900",
        surfaceClass: "bg-gradient-to-br from-amber-50 via-orange-50/60 to-yellow-50/70 border-amber-300",
      };
    default:
      return {
        glyph: "●",
        textClass: "text-emerald-900",
        surfaceClass: "bg-gradient-to-br from-emerald-50 via-teal-50/70 to-cyan-50/60 border-emerald-300",
      };
  }
}

function getSeverityDisplay(severity: FindingSeverity): {
  glyph: string;
  label: string;
  textClass: string;
} {
  switch (severity) {
    case "Urgent":
      return {
        glyph: "✖",
        label: "Urgent",
        textClass: "text-rose-700 font-semibold",
      };
    case "Abnormal":
      return {
        glyph: "▲",
        label: "Abnormal",
        textClass: "text-amber-700 font-semibold",
      };
    case "Mild":
      return {
        glyph: "▲",
        label: "Mild",
        textClass: "text-sky-700 font-medium",
      };
    default:
      return {
        glyph: "●",
        label: "Normal",
        textClass: "text-emerald-700 font-medium",
      };
  }
}

export const ImagingDiagnosisPanel: React.FC<ImagingDiagnosisPanelProps> = ({
  report,
  imagePreviewUrl,
}) => {
  const [zoom, setZoom] = useState(1);
  const [brightness, setBrightness] = useState(100);
  const [contrast, setContrast] = useState(100);
  const [inverted, setInverted] = useState(false);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [dragOrigin, setDragOrigin] = useState<{ x: number; y: number } | null>(
    null
  );
  const [imageFailed, setImageFailed] = useState(false);

  const [severityFilter, setSeverityFilter] = useState<"all" | "notable">(
    "all"
  );
  const [expandedFinding, setExpandedFinding] = useState<number | null>(null);
  const [copiedQuestions, setCopiedQuestions] = useState(false);

  const urgency = getUrgencyVisual(report.urgencyLevel);

  const notableCount = useMemo(
    () => report.findings.filter((f) => f.severity !== "Normal").length,
    [report.findings]
  );

  const filteredFindings = useMemo(() => {
    if (severityFilter === "notable") {
      return report.findings.filter((f) => f.severity !== "Normal");
    }
    return report.findings;
  }, [report.findings, severityFilter]);

  const resetViewer = () => {
    setZoom(1);
    setBrightness(100);
    setContrast(100);
    setInverted(false);
    setPan({ x: 0, y: 0 });
  };

  const handleCopyQuestions = async () => {
    const text = report.physicianQuestions
      .map((q, idx) => `${idx + 1}. ${q}`)
      .join("\n");
    try {
      await navigator.clipboard.writeText(text);
      setCopiedQuestions(true);
      setTimeout(() => setCopiedQuestions(false), 2000);
    } catch {
      // Clipboard access denied silently
    }
  };

  const modalityKey = report.modality.toLowerCase();
  const headerGradient = modalityKey.includes("mri")
    ? "from-violet-600 via-indigo-600 to-blue-600"
    : modalityKey.includes("ct")
    ? "from-sky-600 via-cyan-600 to-blue-600"
    : "from-amber-500 via-orange-600 to-rose-600";

  return (
    <div id="diagnosis" className="space-y-8">
      {/* Study Header & Unboxed Metadata */}
      <div
        className={`rounded-xl bg-gradient-to-r ${headerGradient} p-6 text-white shadow-sm flex flex-col md:flex-row md:items-start justify-between gap-4`}
      >
        <div className="space-y-2 max-w-3xl">
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-balance">
            {report.studyTitle}
          </h1>
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-white/90 font-mono tabular-nums">
            <span>Modality: {report.modality}</span>
            <span aria-hidden="true">·</span>
            <span>Region: {report.anatomicalRegion}</span>
            <span aria-hidden="true">·</span>
            <span>Study Date: {report.studyDate}</span>
            <span aria-hidden="true">·</span>
            <span>{report.findings.length} Structures Evaluated</span>
            <span aria-hidden="true">·</span>
            <span>{notableCount} Notable</span>
          </div>
          {report.techniqueSummary && (
            <p className="text-xs font-mono text-white/85">
              Technique: {report.techniqueSummary}
            </p>
          )}
          {report.patientContextSummary && (
            <p className="text-sm text-white/95 pt-0.5">
              {report.patientContextSummary}
            </p>
          )}
        </div>

        <div className="flex items-center gap-2 shrink-0 no-print">
          <button
            type="button"
            onClick={() => window.print()}
            className="px-3.5 py-2 text-xs font-medium text-slate-900 bg-white border border-white/80 rounded-lg hover:bg-slate-50 transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer shadow-xs"
          >
            <Printer className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Print Report</span>
          </button>
        </div>
      </div>

      {/* Interactive Radiology Light-Box Viewer + Impression */}
      <section
        id="viewer"
        className={`grid grid-cols-1 ${
          imagePreviewUrl ? "xl:grid-cols-12" : ""
        } gap-6 items-stretch`}
      >
        {imagePreviewUrl && (
          <div className="xl:col-span-6 border border-slate-800 rounded-lg bg-[#0B0E17] text-slate-200 flex flex-col overflow-hidden">
            {/* Viewer Calibration Bar */}
            <div className="px-3.5 py-2.5 border-b border-slate-800 flex flex-wrap items-center justify-between gap-2 bg-[#111827] no-print">
              <span className="text-xs font-mono text-slate-300 tabular-nums">
                {report.modality} Viewer · {(zoom * 100).toFixed(0)}%
              </span>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setZoom((z) => Math.max(1, Number((z - 0.25).toFixed(2))))}
                  aria-label="Zoom out"
                  className="p-1.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 transition-colors cursor-pointer"
                >
                  <ZoomOut className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setZoom((z) => Math.min(3, Number((z + 0.25).toFixed(2))))}
                  aria-label="Zoom in"
                  className="p-1.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 transition-colors cursor-pointer"
                >
                  <ZoomIn className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setInverted((prev) => !prev)}
                  className={`px-2 py-1 text-xs font-mono rounded transition-colors inline-flex items-center gap-1 cursor-pointer ${
                    inverted
                      ? "bg-sky-600 text-white"
                      : "bg-slate-800 text-slate-200 hover:bg-slate-700"
                  }`}
                >
                  <Contrast className="w-3 h-3" aria-hidden="true" />
                  <span>Invert</span>
                </button>
                <button
                  type="button"
                  onClick={resetViewer}
                  aria-label="Reset scan calibration"
                  className="p-1.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 transition-colors cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {/* Scan Canvas */}
            <div
              onMouseDown={(e) => {
                if (zoom <= 1) return;
                setDragOrigin({ x: e.clientX - pan.x, y: e.clientY - pan.y });
              }}
              onMouseMove={(e) => {
                if (!dragOrigin) return;
                setPan({
                  x: e.clientX - dragOrigin.x,
                  y: e.clientY - dragOrigin.y,
                });
              }}
              onMouseUp={() => setDragOrigin(null)}
              onMouseLeave={() => setDragOrigin(null)}
              className={`relative flex-1 min-h-[300px] sm:min-h-[360px] flex items-center justify-center overflow-hidden select-none p-3 ${
                zoom > 1 ? "cursor-grab active:cursor-grabbing" : "cursor-crosshair"
              }`}
            >
              {!imageFailed ? (
                <img
                  src={imagePreviewUrl}
                  alt={`${report.studyTitle} scan`}
                  referrerPolicy="no-referrer"
                  onError={() => setImageFailed(true)}
                  draggable={false}
                  style={{
                    transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
                    filter: `brightness(${brightness}%) contrast(${contrast}%) invert(${
                      inverted ? 1 : 0
                    })`,
                    transition: dragOrigin ? "none" : "transform 150ms cubic-bezier(0.16, 1, 0.3, 1)",
                  }}
                  className="max-h-[340px] w-auto object-contain"
                />
              ) : (
                <div className="text-center space-y-1 text-slate-400 text-xs font-mono">
                  <p>Scan preview unavailable</p>
                  <p>{report.studyTitle}</p>
                </div>
              )}
            </div>

            {/* Window / Level Sliders */}
            <div className="px-4 py-2.5 border-t border-slate-800 bg-[#111827] grid grid-cols-2 gap-4 no-print">
              <label className="flex items-center gap-2 text-xs font-mono text-slate-400">
                <span className="shrink-0">Level</span>
                <input
                  type="range"
                  min={60}
                  max={160}
                  value={brightness}
                  onChange={(e) => setBrightness(Number(e.target.value))}
                  className="w-full accent-sky-500 cursor-pointer"
                />
                <span className="w-9 text-right tabular-nums text-slate-300">
                  {brightness}%
                </span>
              </label>
              <label className="flex items-center gap-2 text-xs font-mono text-slate-400">
                <span className="shrink-0">Window</span>
                <input
                  type="range"
                  min={60}
                  max={180}
                  value={contrast}
                  onChange={(e) => setContrast(Number(e.target.value))}
                  className="w-full accent-sky-500 cursor-pointer"
                />
                <span className="w-9 text-right tabular-nums text-slate-300">
                  {contrast}%
                </span>
              </label>
            </div>
          </div>
        )}

        {/* Urgency & Radiologic Impression */}
        <div
          className={`${
            imagePreviewUrl ? "xl:col-span-6" : ""
          } flex flex-col gap-4`}
        >
          <div className={`rounded-lg border p-5 ${urgency.surfaceClass}`}>
            <div className="mb-2">
              <span className={`text-xs font-mono font-semibold ${urgency.textClass}`}>
                <span aria-hidden="true" className="mr-1.5">
                  {urgency.glyph}
                </span>
                {report.urgencyLevel}
              </span>
            </div>
            <p className={`text-sm font-medium ${urgency.textClass} mb-2`}>
              {report.urgencyReason}
            </p>
            <p className="text-sm text-slate-800 leading-relaxed">
              {report.impressionSummary}
            </p>
          </div>

          {report.keyObservations.length > 0 && (
            <div className="border border-sky-200 rounded-lg bg-gradient-to-br from-white to-sky-50/70 p-5 flex-1">
              <h3 className="text-sm font-semibold text-sky-950 mb-3">
                Key Radiologic Takeaways
              </h3>
              <ul className="space-y-2">
                {report.keyObservations.map((obs, idx) => (
                  <li
                    key={idx}
                    className="text-sm text-slate-700 leading-relaxed flex items-start gap-2.5"
                  >
                    <span className="font-mono text-xs font-semibold text-sky-600 mt-1 tabular-nums">
                      0{idx + 1}.
                    </span>
                    <span>{obs}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </section>

      {/* Systematic Anatomical Findings Table */}
      <section id="biomarkers" className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold text-slate-900 tracking-tight">
              Systematic Anatomical Findings
            </h2>
            <p className="text-xs text-slate-500 mt-0.5 font-mono tabular-nums">
              {report.findings.length} regions assessed · {notableCount} notable findings · Click any row for clinical significance
            </p>
          </div>

          <div className="flex items-center gap-1 p-1 bg-indigo-50/90 rounded-lg border border-indigo-200/70 self-start sm:self-auto">
            <button
              type="button"
              onClick={() => setSeverityFilter("all")}
              className={`px-3 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                severityFilter === "all"
                  ? "bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-xs"
                  : "text-slate-700 hover:text-indigo-950"
              }`}
            >
              All ({report.findings.length})
            </button>
            <button
              type="button"
              onClick={() => setSeverityFilter("notable")}
              className={`px-3 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                severityFilter === "notable"
                  ? "bg-gradient-to-r from-amber-500 to-orange-600 text-white shadow-xs"
                  : "text-slate-700 hover:text-indigo-950"
              }`}
            >
              Notable ({notableCount})
            </button>
          </div>
        </div>

        <div className="border border-indigo-200/80 rounded-lg bg-white overflow-hidden shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-indigo-200/80 bg-gradient-to-r from-indigo-50 via-sky-50 to-violet-50 text-xs font-medium text-indigo-900">
                  <th className="py-2.5 pl-4 pr-3">Anatomical Structure</th>
                  <th className="py-2.5 px-3">Zone</th>
                  <th className="py-2.5 px-3">Radiologic Observation</th>
                  <th className="py-2.5 px-3">Extent</th>
                  <th className="py-2.5 pl-3 pr-4">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200/80 text-sm">
                {filteredFindings.length === 0 ? (
                  <tr>
                    <td
                      colSpan={5}
                      className="py-8 text-center text-sm text-slate-500"
                    >
                      No abnormal findings flagged in this study.
                    </td>
                  </tr>
                ) : (
                  filteredFindings.map((finding, idx) => {
                    const sev = getSeverityDisplay(finding.severity);
                    const isExpanded = expandedFinding === idx;
                    return (
                      <React.Fragment key={`${finding.structure}-${idx}`}>
                        <tr
                          onClick={() =>
                            setExpandedFinding(isExpanded ? null : idx)
                          }
                          className="hover:bg-slate-50/80 transition-colors cursor-pointer"
                        >
                          <td className="py-3 pl-4 pr-3">
                            <div className="flex items-center gap-2">
                              {isExpanded ? (
                                <ChevronDown className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                              ) : (
                                <ChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                              )}
                              <span className="font-medium text-slate-900">
                                {finding.structure}
                              </span>
                            </div>
                          </td>
                          <td className="py-3 px-3 text-xs text-slate-600 whitespace-nowrap">
                            {finding.anatomicalZone}
                          </td>
                          <td className="py-3 px-3 text-xs text-slate-700 leading-relaxed max-w-md">
                            {finding.observation}
                          </td>
                          <td className="py-3 px-3 text-xs font-mono text-slate-600 whitespace-nowrap">
                            {finding.measurement || "—"}
                          </td>
                          <td className="py-3 pl-3 pr-4 whitespace-nowrap">
                            <span className={`text-xs font-mono ${sev.textClass}`}>
                              <span aria-hidden="true" className="mr-1.5">
                                {sev.glyph}
                              </span>
                              {sev.label}
                            </span>
                          </td>
                        </tr>
                        {isExpanded && (
                          <tr className="bg-slate-50/60">
                            <td
                              colSpan={5}
                              className="px-10 py-3 text-xs text-slate-700 leading-relaxed"
                            >
                              <span className="font-semibold text-slate-900 mr-1.5">
                                Clinical Significance:
                              </span>
                              {finding.clinicalSignificance}
                            </td>
                          </tr>
                        )}
                      </React.Fragment>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* Differential Considerations */}
      <section className="space-y-4">
        <div>
          <h2 className="text-lg font-semibold text-slate-900 tracking-tight">
            Differential Diagnostic Considerations
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Diagnostic possibilities ranked by imaging pattern and clinical presentation
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {report.differentialConsiderations.map((item, idx) => {
            const tierStyle =
              item.likelihood === "Primary Consideration"
                ? {
                    card: "border-violet-200 bg-gradient-to-br from-white to-violet-50/70",
                    label: "text-violet-700 font-semibold",
                  }
                : item.likelihood === "Secondary Consideration"
                ? {
                    card: "border-sky-200 bg-gradient-to-br from-white to-sky-50/60",
                    label: "text-sky-700 font-medium",
                  }
                : {
                    card: "border-slate-200 bg-white",
                    label: "text-slate-600",
                  };
            return (
              <div
                key={`${item.condition}-${idx}`}
                className={`border rounded-lg p-5 space-y-2 ${tierStyle.card}`}
              >
                <div className="flex items-baseline justify-between gap-3">
                  <h3 className="text-base font-semibold text-slate-900">
                    {item.condition}
                  </h3>
                  <span className={`text-xs font-mono shrink-0 ${tierStyle.label}`}>
                    {item.likelihood}
                  </span>
                </div>

                {item.supportingMarkers.length > 0 && (
                  <p className="text-xs font-mono text-indigo-700/80">
                    Imaging Features: {item.supportingMarkers.join(" · ")}
                  </p>
                )}

                <p className="text-sm text-slate-700 leading-relaxed">
                  {item.clinicalRationale}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Follow-Up Imaging, Correlative Labs & Physician Questions */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6 pt-2 border-t border-slate-200">
        <div className="space-y-5 pt-4">
          <div>
            <h3 className="text-base font-semibold text-slate-900 mb-2.5">
              Recommended Radiologic & Clinical Follow-Up
            </h3>
            <ul className="space-y-2">
              {report.recommendedFollowUp.map((step, idx) => (
                <li
                  key={idx}
                  className="text-sm text-slate-700 leading-relaxed flex items-start gap-2.5"
                >
                  <span className="font-mono text-xs text-slate-400 mt-1">
                    —
                  </span>
                  <span>{step}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="pt-4 border-t border-slate-200/80">
            <h3 className="text-base font-semibold text-slate-900 mb-2.5">
              Suggested Correlative Lab Panels
            </h3>
            <ul className="space-y-2">
              {report.correlativeLabsSuggested.map((lab, idx) => (
                <li
                  key={idx}
                  className="text-sm text-slate-700 leading-relaxed flex items-start gap-2.5"
                >
                  <span className="font-mono text-xs text-slate-400 mt-1">
                    —
                  </span>
                  <span>{lab}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="pt-4">
          <div className="border border-violet-200 rounded-lg bg-gradient-to-br from-white via-violet-50/50 to-indigo-50/60 p-5 space-y-3">
            <div className="flex items-center justify-between gap-3">
              <h3 className="text-base font-semibold text-indigo-950">
                Questions for Your Physician
              </h3>
              <button
                type="button"
                onClick={handleCopyQuestions}
                className="px-2.5 py-1.5 text-xs font-medium text-indigo-800 bg-white border border-indigo-200 rounded-md hover:bg-indigo-50 transition-colors inline-flex items-center gap-1.5 cursor-pointer no-print"
              >
                {copiedQuestions ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-700" />
                    <span>Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    <span>Copy List</span>
                  </>
                )}
              </button>
            </div>
            <ol className="space-y-2.5">
              {report.physicianQuestions.map((question, idx) => (
                <li
                  key={idx}
                  className="text-sm text-slate-700 leading-relaxed flex items-start gap-2.5"
                >
                  <span className="font-mono text-xs font-semibold text-violet-600 mt-1 tabular-nums">
                    0{idx + 1}.
                  </span>
                  <span>{question}</span>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </section>

      {/* Clinical Disclaimer */}
      <p className="text-xs text-slate-500 leading-relaxed pt-4 border-t border-slate-200">
        {report.medicalDisclaimer}
      </p>
    </div>
  );
};
