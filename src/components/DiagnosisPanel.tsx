import React, { useState } from "react";
import { Check, Copy, Printer } from "lucide-react";
import type { LabDiagnosisReport, UrgencyLevel } from "../types/lab";

interface DiagnosisPanelProps {
  report: LabDiagnosisReport;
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

export const DiagnosisPanel: React.FC<DiagnosisPanelProps> = ({ report }) => {
  const [copiedQuestions, setCopiedQuestions] = useState(false);

  const urgency = getUrgencyVisual(report.urgencyLevel);
  const flaggedCount = report.biomarkers.filter(
    (b) => b.status !== "Normal"
  ).length;
  const normalCount = report.biomarkers.length - flaggedCount;

  const handleCopyQuestions = async () => {
    const text = report.physicianQuestions
      .map((q, idx) => `${idx + 1}. ${q}`)
      .join("\n");
    try {
      await navigator.clipboard.writeText(text);
      setCopiedQuestions(true);
      setTimeout(() => setCopiedQuestions(false), 2000);
    } catch {
      // Clipboard fallback ignored silently
    }
  };

  return (
    <div id="diagnosis" className="space-y-8">
      {/* Report Header & Unboxed Metadata Strip */}
      <div className="rounded-xl bg-gradient-to-r from-emerald-600 via-teal-600 to-cyan-600 p-6 text-white shadow-sm flex flex-col md:flex-row md:items-start justify-between gap-4">
        <div className="space-y-2 max-w-3xl">
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-balance">
            {report.reportTitle}
          </h1>
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-emerald-50 font-mono tabular-nums">
            <span>Specimen Date: {report.specimenDate}</span>
            <span aria-hidden="true">·</span>
            <span>{report.biomarkers.length} Biomarkers</span>
            <span aria-hidden="true">·</span>
            <span>{normalCount} Normal</span>
            <span aria-hidden="true">·</span>
            <span>{flaggedCount} Flagged</span>
          </div>
          {report.patientContextSummary && (
            <p className="text-sm text-teal-50 pt-0.5">
              {report.patientContextSummary}
            </p>
          )}
        </div>

        <div className="flex items-center gap-2 shrink-0 no-print">
          <button
            type="button"
            onClick={() => window.print()}
            className="px-3.5 py-2 text-xs font-medium text-teal-900 bg-white border border-white/80 rounded-lg hover:bg-emerald-50 transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer shadow-xs"
          >
            <Printer className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Print Summary</span>
          </button>
        </div>
      </div>

      {/* Urgency & Clinical Synthesis */}
      <section className="space-y-4">
        <div className={`rounded-lg border p-5 ${urgency.surfaceClass}`}>
          <div className="flex flex-wrap items-baseline justify-between gap-2 mb-2">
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
          <p className="text-sm text-slate-800 leading-relaxed max-w-4xl">
            {report.clinicalSummary}
          </p>
        </div>

        {report.keyPatterns.length > 0 && (
          <div className="border border-sky-200 rounded-lg bg-gradient-to-br from-white to-sky-50/70 p-5">
            <h3 className="text-sm font-semibold text-sky-950 mb-3">
              Key Laboratory Patterns
            </h3>
            <ul className="space-y-2">
              {report.keyPatterns.map((pattern, i) => (
                <li
                  key={i}
                  className="text-sm text-slate-700 leading-relaxed flex items-start gap-2.5"
                >
                  <span className="font-mono text-xs font-semibold text-sky-600 mt-1 tabular-nums">
                    0{i + 1}.
                  </span>
                  <span>{pattern}</span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </section>

      {/* Differential Considerations */}
      <section className="space-y-4">
        <div>
          <h2 className="text-lg font-semibold text-slate-900 tracking-tight">
            Differential Diagnostic Considerations
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Clinical possibilities ranked by alignment with measured biomarker deviations and patient context
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {report.differentialConsiderations.map((item, idx) => {
            const tierStyle =
              item.likelihood === "Primary Consideration"
                ? {
                    card: "border-indigo-200 bg-gradient-to-br from-white to-indigo-50/70",
                    label: "text-indigo-700 font-semibold",
                  }
                : item.likelihood === "Secondary Consideration"
                ? {
                    card: "border-teal-200 bg-gradient-to-br from-white to-teal-50/60",
                    label: "text-teal-700 font-medium",
                  }
                : {
                    card: "border-slate-200 bg-white",
                    label: "text-slate-600",
                  };
            return (
              <div
                key={`${item.condition}-${idx}`}
                className={`border rounded-lg p-5 flex flex-col justify-between space-y-3 ${tierStyle.card}`}
              >
                <div className="space-y-2">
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
                      Supporting Markers: {item.supportingMarkers.join(" · ")}
                    </p>
                  )}

                  <p className="text-sm text-slate-700 leading-relaxed">
                    {item.clinicalRationale}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Confirmatory Tests, Guidance & Physician Questions */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6 pt-2 border-t border-slate-200">
        <div className="space-y-5 pt-4">
          <div>
            <h3 className="text-base font-semibold text-slate-900 mb-2.5">
              Recommended Confirmatory Workup
            </h3>
            <ul className="space-y-2">
              {report.recommendedConfirmatoryTests.map((test, idx) => (
                <li
                  key={idx}
                  className="text-sm text-slate-700 leading-relaxed flex items-start gap-2.5"
                >
                  <span className="font-mono text-xs text-slate-400 mt-1 tabular-nums">
                    —
                  </span>
                  <span>{test}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="pt-4 border-t border-slate-200/80">
            <h3 className="text-base font-semibold text-slate-900 mb-2.5">
              Actionable Next Steps
            </h3>
            <ul className="space-y-2">
              {report.actionableGuidance.map((step, idx) => (
                <li
                  key={idx}
                  className="text-sm text-slate-700 leading-relaxed flex items-start gap-2.5"
                >
                  <span className="font-mono text-xs text-slate-400 mt-1 tabular-nums">
                    —
                  </span>
                  <span>{step}</span>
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
