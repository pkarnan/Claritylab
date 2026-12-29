import React, { useRef, useState } from "react";
import {
  FileText,
  Upload,
  Plus,
  Trash2,
  X,
  ClipboardList,
  Loader2,
  FlaskConical,
  ChevronDown,
  ChevronUp,
  Scan,
} from "lucide-react";
import type {
  AttachedLabFile,
  LabSessionEntry,
  ManualBiomarkerRow,
  PatientContextInput,
  StudyModality,
} from "../types/lab";
import {
  SAMPLE_IMAGING_PRESETS,
  SAMPLE_LAB_PRESETS,
} from "../data/sampleReports";
import { PWAInstallButton } from "./PWAInstallButton";

export type IntakeMode = "upload" | "paste" | "manual";

interface LabIntakePanelProps {
  studyModality: StudyModality;
  onStudyModalityChange: (modality: StudyModality) => void;
  mode: IntakeMode;
  onModeChange: (mode: IntakeMode) => void;
  attachedFile: AttachedLabFile | null;
  onFileSelect: (file: AttachedLabFile | null) => void;
  rawText: string;
  onRawTextChange: (text: string) => void;
  manualRows: ManualBiomarkerRow[];
  onManualRowsChange: (rows: ManualBiomarkerRow[]) => void;
  patientContext: PatientContextInput;
  onPatientContextChange: (ctx: PatientContextInput) => void;
  onAnalyze: () => void;
  onLoadLabPreset: (presetId: string) => void;
  onLoadImagingPreset: (presetId: string) => void;
  isAnalyzing: boolean;
  errorMessage: string | null;
  history: LabSessionEntry[];
  activeReportId: string | null;
  onSelectHistory: (id: string) => void;
}

const ACCEPTED_MIME_TYPES = new Set([
  "image/png",
  "image/jpeg",
  "image/webp",
  "application/pdf",
]);

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function getModalityDisplayName(modality: StudyModality): string {
  switch (modality) {
    case "mri":
      return "MRI Scan";
    case "ct":
      return "CT Scan";
    case "xray":
      return "X-Ray";
    default:
      return "Lab Report";
  }
}

const MODALITY_THEME: Record<
  StudyModality,
  {
    activeTab: string;
    button: string;
    dropzoneIdle: string;
    dropzoneActive: string;
    iconBox: string;
    presetCard: string;
    presetTitle: string;
    historyActive: string;
  }
> = {
  lab: {
    activeTab: "bg-gradient-to-r from-emerald-600 to-teal-600 text-white shadow-sm",
    button:
      "bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white shadow-sm",
    dropzoneIdle:
      "border-emerald-300 bg-gradient-to-br from-emerald-50/80 to-teal-50/70 hover:border-emerald-400 hover:from-emerald-50 hover:to-teal-50",
    dropzoneActive: "border-emerald-600 bg-emerald-100/70",
    iconBox: "bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-sm",
    presetCard:
      "border-emerald-200/80 bg-emerald-50/50 hover:bg-emerald-100/70 hover:border-emerald-300",
    presetTitle: "text-emerald-950",
    historyActive: "border-emerald-500 bg-emerald-50/80",
  },
  mri: {
    activeTab: "bg-gradient-to-r from-violet-600 to-indigo-600 text-white shadow-sm",
    button:
      "bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-700 hover:to-indigo-700 text-white shadow-sm",
    dropzoneIdle:
      "border-violet-300 bg-gradient-to-br from-violet-50/80 to-indigo-50/70 hover:border-violet-400 hover:from-violet-50 hover:to-indigo-50",
    dropzoneActive: "border-violet-600 bg-violet-100/70",
    iconBox: "bg-gradient-to-br from-violet-500 to-indigo-600 text-white shadow-sm",
    presetCard:
      "border-violet-200/80 bg-violet-50/50 hover:bg-violet-100/70 hover:border-violet-300",
    presetTitle: "text-violet-950",
    historyActive: "border-violet-500 bg-violet-50/80",
  },
  ct: {
    activeTab: "bg-gradient-to-r from-sky-600 to-cyan-600 text-white shadow-sm",
    button:
      "bg-gradient-to-r from-sky-600 to-cyan-600 hover:from-sky-700 hover:to-cyan-700 text-white shadow-sm",
    dropzoneIdle:
      "border-sky-300 bg-gradient-to-br from-sky-50/80 to-cyan-50/70 hover:border-sky-400 hover:from-sky-50 hover:to-cyan-50",
    dropzoneActive: "border-sky-600 bg-sky-100/70",
    iconBox: "bg-gradient-to-br from-sky-500 to-cyan-600 text-white shadow-sm",
    presetCard:
      "border-sky-200/80 bg-sky-50/50 hover:bg-sky-100/70 hover:border-sky-300",
    presetTitle: "text-sky-950",
    historyActive: "border-sky-500 bg-sky-50/80",
  },
  xray: {
    activeTab: "bg-gradient-to-r from-amber-500 to-orange-600 text-white shadow-sm",
    button:
      "bg-gradient-to-r from-amber-500 to-orange-600 hover:from-amber-600 hover:to-orange-700 text-white shadow-sm",
    dropzoneIdle:
      "border-amber-300 bg-gradient-to-br from-amber-50/80 to-orange-50/70 hover:border-amber-400 hover:from-amber-50 hover:to-orange-50",
    dropzoneActive: "border-amber-600 bg-amber-100/70",
    iconBox: "bg-gradient-to-br from-amber-500 to-orange-600 text-white shadow-sm",
    presetCard:
      "border-amber-200/80 bg-amber-50/50 hover:bg-amber-100/70 hover:border-amber-300",
    presetTitle: "text-amber-950",
    historyActive: "border-amber-500 bg-amber-50/80",
  },
};

export const LabIntakePanel: React.FC<LabIntakePanelProps> = ({
  studyModality,
  onStudyModalityChange,
  mode,
  onModeChange,
  attachedFile,
  onFileSelect,
  rawText,
  onRawTextChange,
  manualRows,
  onManualRowsChange,
  patientContext,
  onPatientContextChange,
  onAnalyze,
  onLoadLabPreset,
  onLoadImagingPreset,
  isAnalyzing,
  errorMessage,
  history,
  activeReportId,
  onSelectHistory,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [fileError, setFileError] = useState<string | null>(null);
  const [showContext, setShowContext] = useState(true);

  const isImagingModality = studyModality !== "lab";

  const handleFiles = (fileList: FileList | null) => {
    setFileError(null);
    if (!fileList || fileList.length === 0) return;
    const file = fileList[0];

    if (!ACCEPTED_MIME_TYPES.has(file.type)) {
      setFileError(
        "Unsupported file format. Please upload a PNG, JPG, WebP image, or PDF document."
      );
      return;
    }

    if (file.size > 15 * 1024 * 1024) {
      setFileError(
        "File exceeds 15 MB limit. Please upload a smaller scan or PDF."
      );
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = typeof reader.result === "string" ? reader.result : "";
      const commaIdx = dataUrl.indexOf(",");
      const base64Data = commaIdx >= 0 ? dataUrl.slice(commaIdx + 1) : dataUrl;
      onFileSelect({
        name: file.name,
        mimeType: file.type,
        size: file.size,
        base64Data,
        previewUrl: file.type.startsWith("image/") ? dataUrl : undefined,
      });
    };
    reader.onerror = () => {
      setFileError("Could not read the selected file.");
    };
    reader.readAsDataURL(file);
  };

  const addManualRow = () => {
    onManualRowsChange([
      ...manualRows,
      {
        id: `row-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        name: "",
        value: "",
        unit: "",
        referenceLow: "",
        referenceHigh: "",
      },
    ]);
  };

  const updateManualRow = (
    id: string,
    field: keyof Omit<ManualBiomarkerRow, "id">,
    val: string
  ) => {
    onManualRowsChange(
      manualRows.map((row) => (row.id === id ? { ...row, [field]: val } : row))
    );
  };

  const removeManualRow = (id: string) => {
    if (manualRows.length <= 1) {
      onManualRowsChange([
        {
          id: manualRows[0]?.id ?? "row-1",
          name: "",
          value: "",
          unit: "",
          referenceLow: "",
          referenceHigh: "",
        },
      ]);
      return;
    }
    onManualRowsChange(manualRows.filter((row) => row.id !== id));
  };

  const hasValidManual = manualRows.some(
    (r) => r.name.trim().length > 0 && r.value.trim().length > 0
  );

  const canAnalyze =
    !isAnalyzing &&
    (isImagingModality
      ? attachedFile !== null || rawText.trim().length > 0
      : (mode === "upload" && attachedFile !== null) ||
        (mode === "paste" && rawText.trim().length > 0) ||
        (mode === "manual" && hasValidManual));

  const matchingImagingPresets = SAMPLE_IMAGING_PRESETS.filter(
    (p) => p.modality === studyModality
  );

  const theme = MODALITY_THEME[studyModality];

  return (
    <aside className="w-full lg:w-[400px] xl:w-[420px] shrink-0 border-b lg:border-b-0 lg:border-r border-indigo-200/70 bg-white/95 backdrop-blur-sm flex flex-col no-print">
      <div className="h-1 w-full bg-gradient-to-r from-emerald-500 via-sky-500 to-violet-600 shrink-0" />
      <div className="p-5 sm:p-6 space-y-5 flex-1">
        {/* Section Heading */}
        <div>
          <h2 className="text-base font-semibold text-indigo-950 tracking-tight">
            Diagnostic Study Intake
          </h2>
          <p className="mt-1 text-xs text-slate-600 leading-relaxed">
            Select a study modality and provide a scan, PDF, report text, or biomarker values for AI evaluation.
          </p>
        </div>

        {/* Modality Selector */}
        <div className="space-y-1.5">
          <span className="text-xs font-medium text-indigo-900 block">
            Study Modality
          </span>
          <div
            role="tablist"
            aria-label="Diagnostic study modality"
            className="grid grid-cols-4 gap-1 p-1 bg-indigo-50/90 rounded-lg border border-indigo-200/70"
          >
            {(
              [
                { id: "lab", label: "Lab" },
                { id: "mri", label: "MRI" },
                { id: "ct", label: "CT" },
                { id: "xray", label: "X-Ray" },
              ] as const
            ).map((item) => (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={studyModality === item.id}
                onClick={() => onStudyModalityChange(item.id)}
                className={`px-2 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  studyModality === item.id
                    ? MODALITY_THEME[item.id].activeTab
                    : "text-slate-700 hover:text-indigo-950 hover:bg-white/70"
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>

        {/* Lab Input Sub-Modes */}
        {!isImagingModality && (
          <div
            role="tablist"
            aria-label="Lab report input method"
            className="grid grid-cols-3 gap-1 p-1 bg-emerald-50/80 rounded-lg border border-emerald-200/70"
          >
            <button
              type="button"
              role="tab"
              aria-selected={mode === "upload"}
              onClick={() => onModeChange("upload")}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 flex items-center justify-center gap-1.5 cursor-pointer ${
                mode === "upload"
                  ? "bg-white text-emerald-900 shadow-xs border border-emerald-200/60"
                  : "text-slate-600 hover:text-emerald-900"
              }`}
            >
              <Upload className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Upload</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === "paste"}
              onClick={() => onModeChange("paste")}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 flex items-center justify-center gap-1.5 cursor-pointer ${
                mode === "paste"
                  ? "bg-white text-emerald-900 shadow-xs border border-emerald-200/60"
                  : "text-slate-600 hover:text-emerald-900"
              }`}
            >
              <FileText className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Paste Text</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === "manual"}
              onClick={() => onModeChange("manual")}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 flex items-center justify-center gap-1.5 cursor-pointer ${
                mode === "manual"
                  ? "bg-white text-emerald-900 shadow-xs border border-emerald-200/60"
                  : "text-slate-600 hover:text-emerald-900"
              }`}
            >
              <ClipboardList className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Manual</span>
            </button>
          </div>
        )}

        {/* File Upload Dropzone (Always shown for MRI/CT/X-Ray, or when Lab mode === 'upload') */}
        {(isImagingModality || mode === "upload") && (
          <div className="space-y-2.5">
            <input
              ref={fileInputRef}
              type="file"
              accept=".png,.jpg,.jpeg,.webp,.pdf,image/png,image/jpeg,image/webp,application/pdf"
              className="hidden"
              onChange={(e) => handleFiles(e.target.files)}
            />

            {!attachedFile ? (
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setIsDragging(true);
                }}
                onDragLeave={() => setIsDragging(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setIsDragging(false);
                  handleFiles(e.dataTransfer.files);
                }}
                onClick={() => fileInputRef.current?.click()}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    fileInputRef.current?.click();
                  }
                }}
                className={`border border-dashed rounded-lg p-5 text-center transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600 ${
                  isDragging ? theme.dropzoneActive : theme.dropzoneIdle
                }`}
              >
                <div
                  className={`mx-auto w-9 h-9 rounded-lg flex items-center justify-center mb-2.5 ${theme.iconBox}`}
                >
                  {isImagingModality ? (
                    <Scan className="w-4 h-4" aria-hidden="true" />
                  ) : (
                    <Upload className="w-4 h-4" aria-hidden="true" />
                  )}
                </div>
                <p className="text-sm font-medium text-slate-900">
                  {isImagingModality
                    ? `Drop ${getModalityDisplayName(studyModality)} image or PDF`
                    : "Drop lab report PDF or image"}
                </p>
                <p className="mt-1 text-xs text-slate-600">
                  {isImagingModality
                    ? "PNG, JPG, WebP scan export or radiology report PDF (up to 15 MB)"
                    : "LabCorp, Quest, hospital PDFs, or scans (PNG, JPG, WebP up to 15 MB)"}
                </p>
                <span className="inline-block mt-2.5 px-3 py-1 text-xs font-medium text-slate-800 bg-white border border-slate-200 rounded-md shadow-xs">
                  Select File
                </span>
              </div>
            ) : (
              <div className="border border-slate-200 rounded-lg bg-slate-50 p-3 space-y-2.5">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-xs font-medium text-slate-900 truncate">
                      {attachedFile.name}
                    </p>
                    <p className="text-xs font-mono text-slate-500 mt-0.5 tabular-nums">
                      {attachedFile.mimeType} · {formatFileSize(attachedFile.size)}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onFileSelect(null)}
                    aria-label="Remove attached file"
                    className="p-1.5 text-slate-500 hover:text-slate-900 hover:bg-slate-200/70 rounded-md transition-colors cursor-pointer shrink-0"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                {attachedFile.previewUrl && (
                  <div
                    className={`rounded-md overflow-hidden border border-slate-200 max-h-44 flex items-center justify-center ${
                      isImagingModality ? "bg-[#0B0E17]" : "bg-white"
                    }`}
                  >
                    <img
                      src={attachedFile.previewUrl}
                      alt={`Preview of ${attachedFile.name}`}
                      referrerPolicy="no-referrer"
                      className="max-h-44 w-auto object-contain"
                    />
                  </div>
                )}
              </div>
            )}

            {fileError && (
              <p className="text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-md px-3 py-2">
                {fileError}
              </p>
            )}
          </div>
        )}

        {/* Report Text Input (Shown for MRI/CT/X-Ray alongside scan upload, or for Lab Paste mode) */}
        {(isImagingModality || mode === "paste") && (
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label
                htmlFor="study-raw-text"
                className="text-xs font-medium text-slate-700"
              >
                {isImagingModality
                  ? "Radiology Report / Scan Notes (Optional with image)"
                  : "Lab Report Text"}
              </label>
              {rawText.trim().length > 0 && (
                <button
                  type="button"
                  onClick={() => onRawTextChange("")}
                  className="text-xs text-slate-500 hover:text-slate-800 cursor-pointer"
                >
                  Clear
                </button>
              )}
            </div>
            <textarea
              id="study-raw-text"
              value={rawText}
              onChange={(e) => onRawTextChange(e.target.value)}
              rows={isImagingModality ? 5 : 9}
              placeholder={
                isImagingModality
                  ? `Paste radiologist findings, technique notes, or leave blank to analyze the uploaded ${getModalityDisplayName(studyModality)} directly...`
                  : `Paste results from MyChart, LabCorp, or Quest...\nExample:\nHemoglobin: 10.1 g/dL (Ref: 11.6 - 15.0)\nFerritin: 8 ng/mL (Ref: 15 - 150)`
              }
              className="w-full rounded-lg border border-slate-200 bg-slate-50/50 px-3 py-2 text-xs font-mono leading-relaxed text-slate-900 placeholder:text-slate-400 focus:bg-white focus:border-sky-600 focus:outline-none"
            />
          </div>
        )}

        {/* Lab Manual Biomarker Entry */}
        {!isImagingModality && mode === "manual" && (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-700">
                Biomarker Values
              </span>
              <button
                type="button"
                onClick={addManualRow}
                className="inline-flex items-center gap-1 text-xs font-medium text-sky-700 hover:text-sky-800 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Add Row</span>
              </button>
            </div>

            <div className="space-y-2.5 max-h-72 overflow-y-auto pr-1">
              {manualRows.map((row, idx) => (
                <div
                  key={row.id}
                  className="p-2.5 rounded-lg border border-slate-200 bg-slate-50/70 space-y-2"
                >
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      aria-label={`Biomarker ${idx + 1} name`}
                      placeholder="Test name (e.g., TSH)"
                      value={row.name}
                      onChange={(e) =>
                        updateManualRow(row.id, "name", e.target.value)
                      }
                      className="flex-1 min-w-0 rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-900 placeholder:text-slate-400 focus:border-sky-600 focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => removeManualRow(row.id)}
                      aria-label={`Remove row ${idx + 1}`}
                      className="p-1.5 text-slate-400 hover:text-rose-600 rounded-md transition-colors cursor-pointer shrink-0"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <div className="grid grid-cols-4 gap-1.5">
                    <input
                      type="text"
                      aria-label={`Biomarker ${idx + 1} value`}
                      placeholder="Value"
                      value={row.value}
                      onChange={(e) =>
                        updateManualRow(row.id, "value", e.target.value)
                      }
                      className="rounded-md border border-slate-200 bg-white px-2 py-1.5 text-xs font-mono tabular-nums text-slate-900 placeholder:text-slate-400 focus:border-sky-600 focus:outline-none"
                    />
                    <input
                      type="text"
                      aria-label={`Biomarker ${idx + 1} unit`}
                      placeholder="Unit"
                      value={row.unit}
                      onChange={(e) =>
                        updateManualRow(row.id, "unit", e.target.value)
                      }
                      className="rounded-md border border-slate-200 bg-white px-2 py-1.5 text-xs font-mono text-slate-900 placeholder:text-slate-400 focus:border-sky-600 focus:outline-none"
                    />
                    <input
                      type="text"
                      aria-label={`Biomarker ${idx + 1} reference low`}
                      placeholder="Ref Low"
                      value={row.referenceLow}
                      onChange={(e) =>
                        updateManualRow(row.id, "referenceLow", e.target.value)
                      }
                      className="rounded-md border border-slate-200 bg-white px-2 py-1.5 text-xs font-mono tabular-nums text-slate-900 placeholder:text-slate-400 focus:border-sky-600 focus:outline-none"
                    />
                    <input
                      type="text"
                      aria-label={`Biomarker ${idx + 1} reference high`}
                      placeholder="Ref High"
                      value={row.referenceHigh}
                      onChange={(e) =>
                        updateManualRow(row.id, "referenceHigh", e.target.value)
                      }
                      className="rounded-md border border-slate-200 bg-white px-2 py-1.5 text-xs font-mono tabular-nums text-slate-900 placeholder:text-slate-400 focus:border-sky-600 focus:outline-none"
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Quick Sample Presets */}
        <div className="pt-2 border-t border-indigo-100 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-indigo-900 flex items-center gap-1.5">
              <FlaskConical
                className="w-3.5 h-3.5 text-indigo-500"
                aria-hidden="true"
              />
              <span>
                {isImagingModality
                  ? `Sample ${getModalityDisplayName(studyModality)} Case`
                  : "Sample Lab Reports"}
              </span>
            </span>
          </div>
          <div className="grid grid-cols-1 gap-1.5">
            {!isImagingModality
              ? SAMPLE_LAB_PRESETS.map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => onLoadLabPreset(preset.id)}
                    className={`text-left px-3 py-2 rounded-md border transition-colors cursor-pointer ${theme.presetCard}`}
                  >
                    <div
                      className={`text-xs font-medium truncate ${theme.presetTitle}`}
                    >
                      {preset.title}
                    </div>
                    <div className="text-xs text-slate-600 truncate">
                      {preset.subtitle}
                    </div>
                  </button>
                ))
              : matchingImagingPresets.map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => onLoadImagingPreset(preset.id)}
                    className={`text-left px-3 py-2 rounded-md border transition-colors cursor-pointer ${theme.presetCard}`}
                  >
                    <div
                      className={`text-xs font-medium truncate ${theme.presetTitle}`}
                    >
                      {preset.title}
                    </div>
                    <div className="text-xs text-slate-600 truncate">
                      {preset.subtitle}
                    </div>
                  </button>
                ))}
          </div>
        </div>

        {/* Patient & Study Context */}
        <div className="pt-2 border-t border-slate-200/80">
          <button
            type="button"
            onClick={() => setShowContext((prev) => !prev)}
            className="w-full flex items-center justify-between text-xs font-medium text-slate-700 py-1 cursor-pointer"
          >
            <span>
              {isImagingModality
                ? "Patient & Scan Context (Optional)"
                : "Patient Context (Optional)"}
            </span>
            {showContext ? (
              <ChevronUp className="w-4 h-4 text-slate-400" />
            ) : (
              <ChevronDown className="w-4 h-4 text-slate-400" />
            )}
          </button>

          {showContext && (
            <div className="mt-2.5 space-y-2.5">
              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label
                    htmlFor="ctx-age"
                    className="block text-xs text-slate-500 mb-1"
                  >
                    Age
                  </label>
                  <input
                    id="ctx-age"
                    type="text"
                    placeholder="e.g. 44"
                    value={patientContext.age}
                    onChange={(e) =>
                      onPatientContextChange({
                        ...patientContext,
                        age: e.target.value,
                      })
                    }
                    className="w-full rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-mono tabular-nums text-slate-900 placeholder:text-slate-400 focus:border-sky-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label
                    htmlFor="ctx-sex"
                    className="block text-xs text-slate-500 mb-1"
                  >
                    Sex
                  </label>
                  <select
                    id="ctx-sex"
                    value={patientContext.sex}
                    onChange={(e) =>
                      onPatientContextChange({
                        ...patientContext,
                        sex: e.target.value,
                      })
                    }
                    className="w-full rounded-md border border-slate-200 bg-white px-2 py-1.5 text-xs text-slate-900 focus:border-sky-600 focus:outline-none"
                  >
                    <option value="">Unspecified</option>
                    <option value="Female">Female</option>
                    <option value="Male">Male</option>
                  </select>
                </div>
                {!isImagingModality ? (
                  <div>
                    <label
                      htmlFor="ctx-fasting"
                      className="block text-xs text-slate-500 mb-1"
                    >
                      Fasting
                    </label>
                    <select
                      id="ctx-fasting"
                      value={patientContext.fastingStatus}
                      onChange={(e) =>
                        onPatientContextChange({
                          ...patientContext,
                          fastingStatus: e.target.value,
                        })
                      }
                      className="w-full rounded-md border border-slate-200 bg-white px-2 py-1.5 text-xs text-slate-900 focus:border-sky-600 focus:outline-none"
                    >
                      <option value="">Unknown</option>
                      <option value="Fasting (8-12 hrs)">Fasting</option>
                      <option value="Non-fasting">Non-fasting</option>
                    </select>
                  </div>
                ) : (
                  <div>
                    <label
                      htmlFor="ctx-region"
                      className="block text-xs text-slate-500 mb-1"
                    >
                      Region
                    </label>
                    <input
                      id="ctx-region"
                      type="text"
                      placeholder="e.g. Chest"
                      value={patientContext.anatomicalRegion ?? ""}
                      onChange={(e) =>
                        onPatientContextChange({
                          ...patientContext,
                          anatomicalRegion: e.target.value,
                        })
                      }
                      className="w-full rounded-md border border-slate-200 bg-white px-2 py-1.5 text-xs text-slate-900 placeholder:text-slate-400 focus:border-sky-600 focus:outline-none"
                    />
                  </div>
                )}
              </div>

              {isImagingModality && (
                <div>
                  <label
                    htmlFor="ctx-protocol"
                    className="block text-xs text-slate-500 mb-1"
                  >
                    Sequence / Contrast / View Protocol
                  </label>
                  <input
                    id="ctx-protocol"
                    type="text"
                    placeholder="e.g., T2/FLAIR without contrast, PA upright"
                    value={patientContext.contrastProtocol ?? ""}
                    onChange={(e) =>
                      onPatientContextChange({
                        ...patientContext,
                        contrastProtocol: e.target.value,
                      })
                    }
                    className="w-full rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-900 placeholder:text-slate-400 focus:border-sky-600 focus:outline-none"
                  />
                </div>
              )}

              <div>
                <label
                  htmlFor="ctx-symptoms"
                  className="block text-xs text-slate-500 mb-1"
                >
                  Clinical indication, symptoms, or prior history
                </label>
                <textarea
                  id="ctx-symptoms"
                  rows={2}
                  placeholder="e.g., Persistent cough, headache, routine screening..."
                  value={patientContext.symptoms}
                  onChange={(e) =>
                    onPatientContextChange({
                      ...patientContext,
                      symptoms: e.target.value,
                    })
                  }
                  className="w-full rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-900 placeholder:text-slate-400 focus:border-sky-600 focus:outline-none"
                />
              </div>
            </div>
          )}
        </div>

        {/* Error Banner */}
        {errorMessage && (
          <div
            role="alert"
            className="rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-800 leading-relaxed"
          >
            {errorMessage}
          </div>
        )}

        {/* Primary Analyze CTA */}
        <button
          type="button"
          disabled={!canAnalyze}
          onClick={onAnalyze}
          className={`w-full py-2.5 px-4 rounded-lg text-sm font-medium disabled:from-slate-200 disabled:to-slate-200 disabled:bg-slate-200 disabled:text-slate-500 disabled:shadow-none disabled:cursor-not-allowed transition-colors flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap ${theme.button}`}
        >
          {isAnalyzing ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
              <span>Analyzing {getModalityDisplayName(studyModality)}...</span>
            </>
          ) : (
            <span>Analyze {getModalityDisplayName(studyModality)}</span>
          )}
        </button>

        {/* Patient Diagnostic History */}
        {history.length > 0 && (
          <div className="pt-3 border-t border-indigo-100 space-y-2">
            <span className="text-xs font-medium text-indigo-900">
              Patient Studies ({history.length})
            </span>
            <div className="space-y-1.5">
              {history.map((item) => {
                const isActive = item.id === activeReportId;
                const itemTheme = MODALITY_THEME[item.modality];
                if (item.kind === "lab") {
                  const flaggedCount = item.report.biomarkers.filter(
                    (b) => b.status !== "Normal"
                  ).length;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => onSelectHistory(item.id)}
                      className={`w-full text-left px-3 py-2 rounded-md border transition-colors cursor-pointer ${
                        isActive
                          ? itemTheme.historyActive
                          : "border-slate-200 bg-white hover:bg-emerald-50/40"
                      }`}
                    >
                      <div className="text-xs font-medium text-slate-900 truncate">
                        {item.report.reportTitle}
                      </div>
                      <div className="text-xs text-emerald-700 font-mono tabular-nums mt-0.5 truncate">
                        Lab · {item.report.biomarkers.length} analytes ·{" "}
                        {flaggedCount} flagged
                      </div>
                    </button>
                  );
                }

                const abnormalFindings = item.report.findings.filter(
                  (f) => f.severity !== "Normal"
                ).length;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onSelectHistory(item.id)}
                    className={`w-full text-left px-3 py-2 rounded-md border transition-colors cursor-pointer ${
                      isActive
                        ? itemTheme.historyActive
                        : "border-slate-200 bg-white hover:bg-indigo-50/40"
                    }`}
                  >
                    <div className="text-xs font-medium text-slate-900 truncate">
                      {item.report.studyTitle}
                    </div>
                    <div className="text-xs text-indigo-700 font-mono tabular-nums mt-0.5 truncate">
                      {item.report.modality} · {item.report.anatomicalRegion} ·{" "}
                      {abnormalFindings} notable
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        <PWAInstallButton />
      </div>
    </aside>
  );
};
