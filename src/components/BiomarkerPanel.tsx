import React, { useMemo, useState } from "react";
import { ChevronDown, ChevronRight, Search } from "lucide-react";
import type { BiomarkerStatus, ExtractedBiomarker } from "../types/lab";

interface BiomarkerPanelProps {
  biomarkers: ExtractedBiomarker[];
}

function getStatusDisplay(status: BiomarkerStatus): {
  glyph: string;
  label: string;
  textClass: string;
} {
  switch (status) {
    case "Critical":
      return { glyph: "✖", label: "Critical", textClass: "text-rose-700 font-semibold" };
    case "High":
      return { glyph: "▲", label: "High", textClass: "text-amber-700 font-semibold" };
    case "Low":
      return { glyph: "▼", label: "Low", textClass: "text-amber-700 font-semibold" };
    default:
      return { glyph: "●", label: "Normal", textClass: "text-emerald-700 font-medium" };
  }
}

interface CalibratedRangeBarProps {
  numericValue?: number | null;
  referenceLow?: number | null;
  referenceHigh?: number | null;
  status: BiomarkerStatus;
}

const CalibratedRangeBar: React.FC<CalibratedRangeBarProps> = ({
  numericValue,
  referenceLow,
  referenceHigh,
  status,
}) => {
  if (
    numericValue === null ||
    numericValue === undefined ||
    Number.isNaN(numericValue)
  ) {
    return (
      <span className="text-xs font-mono text-slate-400">Qualitative</span>
    );
  }

  const hasLow =
    referenceLow !== null &&
    referenceLow !== undefined &&
    !Number.isNaN(referenceLow);
  const hasHigh =
    referenceHigh !== null &&
    referenceHigh !== undefined &&
    !Number.isNaN(referenceHigh);

  if (!hasLow && !hasHigh) {
    return <span className="text-xs font-mono text-slate-400">—</span>;
  }

  let domainMin: number;
  let domainMax: number;
  let normalStartPct: number;
  let normalWidthPct: number;

  if (hasLow && hasHigh && referenceHigh! > referenceLow!) {
    const span = referenceHigh! - referenceLow!;
    domainMin = Math.max(0, referenceLow! - span * 0.45);
    domainMax = referenceHigh! + span * 0.45;
    if (numericValue < domainMin) domainMin = numericValue - span * 0.1;
    if (numericValue > domainMax) domainMax = numericValue + span * 0.1;
    const total = domainMax - domainMin || 1;
    normalStartPct = ((referenceLow! - domainMin) / total) * 100;
    normalWidthPct = ((referenceHigh! - referenceLow!) / total) * 100;
  } else if (hasHigh) {
    domainMin = 0;
    domainMax = Math.max(referenceHigh! * 1.5, numericValue * 1.15, 1);
    normalStartPct = 0;
    normalWidthPct = (referenceHigh! / domainMax) * 100;
  } else {
    domainMin = 0;
    domainMax = Math.max(referenceLow! * 2.2, numericValue * 1.2, 1);
    normalStartPct = (referenceLow! / domainMax) * 100;
    normalWidthPct = 100 - normalStartPct;
  }

  const totalDomain = domainMax - domainMin || 1;
  const rawMarkerPct = ((numericValue - domainMin) / totalDomain) * 100;
  const markerPct = Math.max(2, Math.min(98, rawMarkerPct));

  const markerColor =
    status === "Critical"
      ? "#be123c"
      : status === "High" || status === "Low"
      ? "#b45309"
      : "#047857";

  return (
    <div
      className="w-32 sm:w-36 flex items-center"
      aria-label={`Measured value position relative to reference range`}
    >
      <svg
        viewBox="0 0 140 16"
        className="w-full h-4 overflow-visible"
        role="img"
        aria-hidden="true"
      >
        {/* Full track */}
        <rect
          x="0"
          y="6"
          width="140"
          height="4"
          rx="2"
          fill="#e2e8f0"
        />
        {/* Normal reference interval band */}
        <rect
          x={(normalStartPct / 100) * 140}
          y="5"
          width={Math.max(4, (normalWidthPct / 100) * 140)}
          height="6"
          rx="2"
          fill="#6ee7b7"
        />
        {/* Boundary ticks */}
        <line
          x1={(normalStartPct / 100) * 140}
          y1="3"
          x2={(normalStartPct / 100) * 140}
          y2="13"
          stroke="#64748b"
          strokeWidth="1"
        />
        <line
          x1={((normalStartPct + normalWidthPct) / 100) * 140}
          y1="3"
          x2={((normalStartPct + normalWidthPct) / 100) * 140}
          y2="13"
          stroke="#64748b"
          strokeWidth="1"
        />
        {/* Patient measured marker */}
        <circle
          cx={(markerPct / 100) * 140}
          cy="8"
          r="4.2"
          fill={markerColor}
          stroke="#ffffff"
          strokeWidth="1.5"
        />
      </svg>
    </div>
  );
};

export const BiomarkerPanel: React.FC<BiomarkerPanelProps> = ({
  biomarkers,
}) => {
  const [statusFilter, setStatusFilter] = useState<"all" | "flagged">("all");
  const [categoryFilter, setCategoryFilter] = useState<string>("All");
  const [searchQuery, setSearchQuery] = useState("");
  const [expandedIndex, setExpandedIndex] = useState<number | null>(null);

  const categories = useMemo(() => {
    const unique = Array.from(new Set(biomarkers.map((b) => b.category)));
    return ["All", ...unique];
  }, [biomarkers]);

  const flaggedCount = useMemo(
    () => biomarkers.filter((b) => b.status !== "Normal").length,
    [biomarkers]
  );

  const filteredBiomarkers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return biomarkers.filter((b) => {
      if (statusFilter === "flagged" && b.status === "Normal") return false;
      if (categoryFilter !== "All" && b.category !== categoryFilter) return false;
      if (
        q &&
        !b.name.toLowerCase().includes(q) &&
        !(b.abbreviation ?? "").toLowerCase().includes(q) &&
        !b.category.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [biomarkers, statusFilter, categoryFilter, searchQuery]);

  return (
    <section id="biomarkers" className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h2 className="text-lg font-semibold text-indigo-950 tracking-tight">
            Extracted Biomarkers & Reference Intervals
          </h2>
          <p className="text-xs text-slate-600 mt-0.5 font-mono tabular-nums">
            {biomarkers.length} total analytes · {flaggedCount} out-of-range · Green band marks reference interval
          </p>
        </div>

        {/* Search + Status Filter Controls */}
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative">
            <Search
              className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Filter analytes..."
              aria-label="Filter analytes"
              className="pl-8 pr-3 py-1.5 text-xs rounded-md border border-slate-200 bg-white text-slate-900 placeholder:text-slate-400 focus:border-sky-600 focus:outline-none w-44"
            />
          </div>

          <div className="flex items-center gap-1 p-1 bg-indigo-50/90 rounded-lg border border-indigo-200/70">
            <button
              type="button"
              onClick={() => setStatusFilter("all")}
              className={`px-3 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                statusFilter === "all"
                  ? "bg-gradient-to-r from-emerald-600 to-teal-600 text-white shadow-xs"
                  : "text-slate-700 hover:text-indigo-950"
              }`}
            >
              All ({biomarkers.length})
            </button>
            <button
              type="button"
              onClick={() => setStatusFilter("flagged")}
              className={`px-3 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                statusFilter === "flagged"
                  ? "bg-gradient-to-r from-amber-500 to-orange-600 text-white shadow-xs"
                  : "text-slate-700 hover:text-indigo-950"
              }`}
            >
              Flagged ({flaggedCount})
            </button>
          </div>
        </div>
      </div>

      {/* Category Filter Tabs */}
      {categories.length > 2 && (
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategoryFilter(cat)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                categoryFilter === cat
                  ? "border-indigo-600 bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-xs"
                  : "border-indigo-200/80 bg-white text-slate-700 hover:text-indigo-950 hover:border-indigo-300"
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      )}

      {/* High-Density Clinical Table */}
      <div className="border border-indigo-200/80 rounded-lg bg-white overflow-hidden shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-indigo-200/80 bg-gradient-to-r from-indigo-50 via-sky-50 to-teal-50 text-xs font-medium text-indigo-900">
                <th className="py-2.5 pl-4 pr-3">Biomarker</th>
                <th className="py-2.5 px-3 text-right">Measured</th>
                <th className="py-2.5 px-3">Reference Interval</th>
                <th className="py-2.5 px-3">Range Calibration</th>
                <th className="py-2.5 pl-3 pr-4">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200/80 text-sm">
              {filteredBiomarkers.length === 0 ? (
                <tr>
                  <td
                    colSpan={5}
                    className="py-8 text-center text-sm text-slate-500"
                  >
                    No biomarkers match the current filter.
                  </td>
                </tr>
              ) : (
                filteredBiomarkers.map((marker, idx) => {
                  const statusMeta = getStatusDisplay(marker.status);
                  const isExpanded = expandedIndex === idx;
                  return (
                    <React.Fragment key={`${marker.name}-${idx}`}>
                      <tr
                        onClick={() =>
                          setExpandedIndex(isExpanded ? null : idx)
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
                            <div>
                              <div className="font-medium text-slate-900">
                                {marker.name}
                                {marker.abbreviation &&
                                  marker.abbreviation !== marker.name && (
                                    <span className="ml-1.5 text-xs font-mono text-slate-400">
                                      {marker.abbreviation}
                                    </span>
                                  )}
                              </div>
                              <div className="text-xs text-slate-500">
                                {marker.category}
                              </div>
                            </div>
                          </div>
                        </td>
                        <td className="py-3 px-3 text-right whitespace-nowrap">
                          <span className="font-mono font-semibold text-slate-900 tabular-nums">
                            {marker.value}
                          </span>
                          {marker.unit && (
                            <span className="ml-1 text-xs font-mono text-slate-500">
                              {marker.unit}
                            </span>
                          )}
                        </td>
                        <td className="py-3 px-3 font-mono text-xs text-slate-600 tabular-nums whitespace-nowrap">
                          {marker.referenceRange}
                        </td>
                        <td className="py-3 px-3">
                          <CalibratedRangeBar
                            numericValue={marker.numericValue}
                            referenceLow={marker.referenceLow}
                            referenceHigh={marker.referenceHigh}
                            status={marker.status}
                          />
                        </td>
                        <td className="py-3 pl-3 pr-4 whitespace-nowrap">
                          <span className={`text-xs font-mono ${statusMeta.textClass}`}>
                            <span aria-hidden="true" className="mr-1.5">
                              {statusMeta.glyph}
                            </span>
                            {statusMeta.label}
                          </span>
                        </td>
                      </tr>
                      {isExpanded && (
                        <tr className="bg-slate-50/60">
                          <td colSpan={5} className="px-10 py-3 text-xs text-slate-700 leading-relaxed">
                            <span className="font-semibold text-slate-900 mr-1.5">
                              Clinical Note:
                            </span>
                            {marker.interpretation}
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
  );
};
