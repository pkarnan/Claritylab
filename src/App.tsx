import { useMemo, useState } from "react";
import { Activity, FileSearch, Microscope, Scan } from "lucide-react";
import { LabIntakePanel, type IntakeMode } from "./components/LabIntakePanel";
import { DiagnosisPanel } from "./components/DiagnosisPanel";
import { BiomarkerPanel } from "./components/BiomarkerPanel";
import { ImagingDiagnosisPanel } from "./components/ImagingDiagnosisPanel";
import { FollowUpPanel } from "./components/FollowUpPanel";
import { OfflineIndicator } from "./components/PWAInstallButton";
import {
  SAMPLE_IMAGING_PRESETS,
  SAMPLE_LAB_PRESETS,
} from "./data/sampleReports";
import type {
  AttachedLabFile,
  FollowUpMessage,
  ImagingDiagnosisReport,
  ImagingModality,
  LabDiagnosisReport,
  LabSessionEntry,
  ManualBiomarkerRow,
  PatientContextInput,
  StudyModality,
} from "./types/lab";

const INITIAL_MANUAL_ROWS: ManualBiomarkerRow[] = [
  {
    id: "row-1",
    name: "",
    value: "",
    unit: "",
    referenceLow: "",
    referenceHigh: "",
  },
  {
    id: "row-2",
    name: "",
    value: "",
    unit: "",
    referenceLow: "",
    referenceHigh: "",
  },
];

const INITIAL_CONTEXT: PatientContextInput = {
  age: "",
  sex: "",
  symptoms: "",
  fastingStatus: "",
  anatomicalRegion: "",
  contrastProtocol: "",
};

async function fetchImageAsAttachedFile(
  imageUrl: string,
  imageName: string
): Promise<AttachedLabFile> {
  const response = await fetch(imageUrl);
  if (!response.ok) {
    throw new Error(`Unable to load sample scan image (${response.status}).`);
  }
  const blob = await response.blob();
  const base64Data = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === "string" ? reader.result : "";
      const commaIdx = result.indexOf(",");
      resolve(commaIdx >= 0 ? result.slice(commaIdx + 1) : result);
    };
    reader.onerror = () => reject(new Error("Failed to read sample scan."));
    reader.readAsDataURL(blob);
  });

  return {
    name: imageName,
    mimeType: blob.type || "image/jpeg",
    size: blob.size,
    base64Data,
    previewUrl: imageUrl,
  };
}

export default function App() {
  const [studyModality, setStudyModality] = useState<StudyModality>("lab");
  const [mode, setMode] = useState<IntakeMode>("upload");
  const [attachedFile, setAttachedFile] = useState<AttachedLabFile | null>(null);
  const [rawText, setRawText] = useState("");
  const [manualRows, setManualRows] =
    useState<ManualBiomarkerRow[]>(INITIAL_MANUAL_ROWS);
  const [patientContext, setPatientContext] =
    useState<PatientContextInput>(INITIAL_CONTEXT);

  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisError, setAnalysisError] = useState<string | null>(null);

  const [history, setHistory] = useState<LabSessionEntry[]>([]);
  const [activeReportId, setActiveReportId] = useState<string | null>(null);

  const [threadsByReport, setThreadsByReport] = useState<
    Record<string, FollowUpMessage[]>
  >({});
  const [isAsking, setIsAsking] = useState(false);
  const [askError, setAskError] = useState<string | null>(null);

  const activeEntry = useMemo(
    () => history.find((item) => item.id === activeReportId) ?? null,
    [history, activeReportId]
  );

  const activeThread = activeEntry
    ? threadsByReport[activeEntry.id] ?? []
    : [];

  const handleModalityChange = (next: StudyModality) => {
    setStudyModality(next);
    setAnalysisError(null);
    setAttachedFile(null);
    setRawText("");
  };

  const handleLoadLabPreset = (presetId: string) => {
    const preset = SAMPLE_LAB_PRESETS.find((p) => p.id === presetId);
    if (!preset) return;
    setStudyModality("lab");
    setMode("paste");
    setRawText(preset.rawText);
    setPatientContext({
      ...INITIAL_CONTEXT,
      ...preset.patientContext,
    });
    setAttachedFile(null);
    setAnalysisError(null);
  };

  const handleLoadImagingPreset = async (presetId: string) => {
    const preset = SAMPLE_IMAGING_PRESETS.find((p) => p.id === presetId);
    if (!preset) return;
    setStudyModality(preset.modality);
    setRawText(preset.reportText);
    setPatientContext({
      ...INITIAL_CONTEXT,
      ...preset.patientContext,
    });
    setAnalysisError(null);

    try {
      const fileObj = await fetchImageAsAttachedFile(
        preset.imageUrl,
        preset.imageName
      );
      setAttachedFile(fileObj);
    } catch (err) {
      setAnalysisError(
        err instanceof Error ? err.message : "Could not load sample scan."
      );
    }
  };

  const handleResetIntake = () => {
    setAttachedFile(null);
    setRawText("");
    setManualRows(INITIAL_MANUAL_ROWS);
    setPatientContext(INITIAL_CONTEXT);
    setAnalysisError(null);
    setActiveReportId(null);
  };

  const runLabAnalysis = async (overridePayload?: {
    rawText?: string;
    patientContext?: PatientContextInput;
    sourceLabel?: string;
  }) => {
    setIsAnalyzing(true);
    setAnalysisError(null);

    try {
      const effectiveRawText =
        overridePayload?.rawText ?? (mode === "paste" ? rawText : undefined);
      const effectiveContext = overridePayload?.patientContext ?? patientContext;

      const payload = {
        rawText: effectiveRawText,
        manualRows:
          mode === "manual" && !overridePayload ? manualRows : undefined,
        patientContext: effectiveContext,
        file:
          mode === "upload" && attachedFile && !overridePayload
            ? {
                name: attachedFile.name,
                mimeType: attachedFile.mimeType,
                base64Data: attachedFile.base64Data,
              }
            : undefined,
      };

      const res = await fetch("/api/analyze-lab", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Unable to complete lab analysis.");
      }

      const diagnosis = data.diagnosis as LabDiagnosisReport;
      const entryId = `lab-${Date.now()}`;
      const newEntry: LabSessionEntry = {
        id: entryId,
        kind: "lab",
        modality: "lab",
        createdAt: new Date().toLocaleTimeString([], {
          hour: "2-digit",
          minute: "2-digit",
        }),
        sourceLabel:
          overridePayload?.sourceLabel ??
          (attachedFile?.name || "Manual / Text Entry"),
        report: diagnosis,
      };

      setHistory((prev) => [newEntry, ...prev]);
      setActiveReportId(entryId);
      setAskError(null);
    } catch (err) {
      setAnalysisError(
        err instanceof Error
          ? err.message
          : "An unexpected error occurred while analyzing the lab report."
      );
    } finally {
      setIsAnalyzing(false);
    }
  };

  const runImagingAnalysis = async (overridePayload?: {
    modality: ImagingModality;
    reportText: string;
    patientContext: PatientContextInput;
    file: AttachedLabFile | null;
    sourceLabel: string;
  }) => {
    setIsAnalyzing(true);
    setAnalysisError(null);

    try {
      const modality =
        overridePayload?.modality ?? (studyModality as ImagingModality);
      const effectiveText = overridePayload?.reportText ?? rawText;
      const effectiveContext =
        overridePayload?.patientContext ?? patientContext;
      const effectiveFile = overridePayload?.file ?? attachedFile;

      const res = await fetch("/api/analyze-imaging", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          modality,
          reportText: effectiveText,
          patientContext: effectiveContext,
          file: effectiveFile
            ? {
                name: effectiveFile.name,
                mimeType: effectiveFile.mimeType,
                base64Data: effectiveFile.base64Data,
              }
            : undefined,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Unable to complete imaging analysis.");
      }

      const diagnosis = data.diagnosis as ImagingDiagnosisReport;
      const entryId = `${modality}-${Date.now()}`;
      const newEntry: LabSessionEntry = {
        id: entryId,
        kind: "imaging",
        modality,
        createdAt: new Date().toLocaleTimeString([], {
          hour: "2-digit",
          minute: "2-digit",
        }),
        sourceLabel:
          overridePayload?.sourceLabel ??
          (effectiveFile?.name || `${modality.toUpperCase()} Report`),
        imagePreviewUrl: effectiveFile?.previewUrl,
        report: diagnosis,
      };

      setHistory((prev) => [newEntry, ...prev]);
      setActiveReportId(entryId);
      setAskError(null);
    } catch (err) {
      setAnalysisError(
        err instanceof Error
          ? err.message
          : "An unexpected error occurred while analyzing the imaging study."
      );
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleAnalyze = () => {
    if (studyModality === "lab") {
      runLabAnalysis();
    } else {
      runImagingAnalysis();
    }
  };

  const handleAnalyzeLabPresetDirectly = async (presetId: string) => {
    const preset = SAMPLE_LAB_PRESETS.find((p) => p.id === presetId);
    if (!preset) return;
    setStudyModality("lab");
    setMode("paste");
    setRawText(preset.rawText);
    setPatientContext({ ...INITIAL_CONTEXT, ...preset.patientContext });
    setAttachedFile(null);
    await runLabAnalysis({
      rawText: preset.rawText,
      patientContext: preset.patientContext,
      sourceLabel: preset.title,
    });
  };

  const handleAnalyzeImagingPresetDirectly = async (presetId: string) => {
    const preset = SAMPLE_IMAGING_PRESETS.find((p) => p.id === presetId);
    if (!preset) return;
    setStudyModality(preset.modality);
    setRawText(preset.reportText);
    setPatientContext({ ...INITIAL_CONTEXT, ...preset.patientContext });
    setAnalysisError(null);
    setIsAnalyzing(true);

    try {
      const fileObj = await fetchImageAsAttachedFile(
        preset.imageUrl,
        preset.imageName
      );
      setAttachedFile(fileObj);
      await runImagingAnalysis({
        modality: preset.modality,
        reportText: preset.reportText,
        patientContext: preset.patientContext,
        file: fileObj,
        sourceLabel: preset.title,
      });
    } catch (err) {
      setIsAnalyzing(false);
      setAnalysisError(
        err instanceof Error
          ? err.message
          : "Could not load sample imaging study."
      );
    }
  };

  const handleSendFollowUp = async (question: string) => {
    if (!activeEntry) return;
    setIsAsking(true);
    setAskError(null);

    const userMsg: FollowUpMessage = {
      id: `msg-${Date.now()}-u`,
      role: "user",
      content: question,
      timestamp: new Date().toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit",
      }),
    };

    const existingThread = threadsByReport[activeEntry.id] ?? [];
    setThreadsByReport((prev) => ({
      ...prev,
      [activeEntry.id]: [...existingThread, userMsg],
    }));

    try {
      const res = await fetch("/api/ask-lab", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          question,
          studyKind: activeEntry.kind,
          report: activeEntry.report,
          history: existingThread.map((m) => ({
            role: m.role,
            content: m.content,
          })),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Unable to answer follow-up question.");
      }

      const assistantMsg: FollowUpMessage = {
        id: `msg-${Date.now()}-a`,
        role: "assistant",
        content: data.answer,
        timestamp: new Date().toLocaleTimeString([], {
          hour: "2-digit",
          minute: "2-digit",
        }),
      };

      setThreadsByReport((prev) => ({
        ...prev,
        [activeEntry.id]: [...(prev[activeEntry.id] ?? []), assistantMsg],
      }));
    } catch (err) {
      setAskError(
        err instanceof Error
          ? err.message
          : "Failed to get a follow-up response."
      );
    } finally {
      setIsAsking(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col text-slate-900">
      {/* Top Bar Contract: Brand Wordmark — 4 Nav Links — 1 Primary Action */}
      <header className="bg-white/90 backdrop-blur-md border-b border-indigo-200/80 px-6 py-3.5 flex items-center justify-between gap-8 no-print">
        <a
          href="#top"
          onClick={(e) => {
            e.preventDefault();
            window.scrollTo({ top: 0, behavior: "smooth" });
          }}
          className="text-lg font-bold tracking-tight bg-gradient-to-r from-blue-600 via-indigo-600 to-teal-600 bg-clip-text text-transparent whitespace-nowrap shrink-0"
          style={{ fontFamily: "var(--font-display)" }}
        >
          ClarityLab
        </a>

        <nav
          aria-label="Workspace sections"
          className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-700"
        >
          <a
            href="#intake"
            className="hover:text-indigo-700 transition-colors whitespace-nowrap shrink-0"
          >
            Intake
          </a>
          <a
            href="#diagnosis"
            className="hover:text-indigo-700 transition-colors whitespace-nowrap shrink-0"
          >
            Diagnosis
          </a>
          <a
            href="#biomarkers"
            className="hover:text-indigo-700 transition-colors whitespace-nowrap shrink-0"
          >
            Findings
          </a>
          <a
            href="#follow-up"
            className="hover:text-indigo-700 transition-colors whitespace-nowrap shrink-0"
          >
            Follow-Up
          </a>
        </nav>

        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={handleResetIntake}
            className="px-4 py-2 text-xs font-medium text-white bg-gradient-to-r from-blue-600 via-indigo-600 to-violet-600 rounded-lg hover:from-blue-700 hover:via-indigo-700 hover:to-violet-700 shadow-sm transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            New Study
          </button>
        </div>
      </header>

      {/* Main Split Workstation */}
      <div id="intake" className="flex-1 flex flex-col lg:flex-row">
        <LabIntakePanel
          studyModality={studyModality}
          onStudyModalityChange={handleModalityChange}
          mode={mode}
          onModeChange={setMode}
          attachedFile={attachedFile}
          onFileSelect={setAttachedFile}
          rawText={rawText}
          onRawTextChange={setRawText}
          manualRows={manualRows}
          onManualRowsChange={setManualRows}
          patientContext={patientContext}
          onPatientContextChange={setPatientContext}
          onAnalyze={handleAnalyze}
          onLoadLabPreset={handleLoadLabPreset}
          onLoadImagingPreset={handleLoadImagingPreset}
          isAnalyzing={isAnalyzing}
          errorMessage={analysisError}
          history={history}
          activeReportId={activeReportId}
          onSelectHistory={(id) => {
            setActiveReportId(id);
            setAskError(null);
          }}
        />

        <main className="flex-1 min-w-0 p-6 sm:p-8 lg:p-10 max-w-5xl">
          {/* Patient Diagnostic Study Switcher when multiple studies exist */}
          {history.length > 1 && !isAnalyzing && (
            <div className="mb-6 pb-4 border-b border-indigo-200/70 flex flex-wrap items-center justify-between gap-3 no-print">
              <span className="text-xs font-mono text-indigo-700 font-medium">
                Patient Diagnostic Record ({history.length} studies)
              </span>
              <div className="flex flex-wrap items-center gap-1.5">
                {history.map((entry) => {
                  const isActive = entry.id === activeReportId;
                  const activeColors: Record<StudyModality, string> = {
                    lab: "border-emerald-600 bg-gradient-to-r from-emerald-600 to-teal-600 text-white",
                    mri: "border-violet-600 bg-gradient-to-r from-violet-600 to-indigo-600 text-white",
                    ct: "border-sky-600 bg-gradient-to-r from-sky-600 to-cyan-600 text-white",
                    xray: "border-amber-600 bg-gradient-to-r from-amber-500 to-orange-600 text-white",
                  };
                  const label =
                    entry.kind === "lab"
                      ? `Lab · ${entry.report.reportTitle}`
                      : `${entry.report.modality} · ${entry.report.anatomicalRegion}`;
                  return (
                    <button
                      key={entry.id}
                      type="button"
                      onClick={() => {
                        setActiveReportId(entry.id);
                        setAskError(null);
                      }}
                      className={`px-3 py-1.5 text-xs font-medium rounded-md border transition-colors max-w-[220px] truncate cursor-pointer ${
                        isActive
                          ? activeColors[entry.modality]
                          : "border-indigo-200 bg-white/90 text-slate-700 hover:text-indigo-950"
                      }`}
                    >
                      {label}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {isAnalyzing ? (
            <div
              aria-live="polite"
              aria-label="Analyzing diagnostic study"
              className="space-y-8 animate-pulse"
            >
              <div className="space-y-3 pb-6 border-b border-slate-200">
                <div className="h-7 w-72 bg-slate-200 rounded" />
                <div className="h-4 w-96 max-w-full bg-slate-200 rounded" />
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="h-64 bg-slate-200/70 border border-slate-200 rounded-lg" />
                <div className="h-64 bg-white border border-slate-200 rounded-lg" />
              </div>
              <div className="space-y-2">
                <div className="h-10 bg-white border border-slate-200 rounded-lg" />
                <div className="h-10 bg-white border border-slate-200 rounded-lg" />
                <div className="h-10 bg-white border border-slate-200 rounded-lg" />
              </div>
            </div>
          ) : activeEntry ? (
            <div className="space-y-10">
              {activeEntry.kind === "lab" ? (
                <>
                  <DiagnosisPanel report={activeEntry.report} />
                  <BiomarkerPanel biomarkers={activeEntry.report.biomarkers} />
                </>
              ) : (
                <ImagingDiagnosisPanel
                  report={activeEntry.report}
                  imagePreviewUrl={activeEntry.imagePreviewUrl}
                />
              )}
              <FollowUpPanel
                studyTitle={
                  activeEntry.kind === "lab"
                    ? activeEntry.report.reportTitle
                    : activeEntry.report.studyTitle
                }
                studyKind={activeEntry.kind}
                messages={activeThread}
                onSendQuestion={handleSendFollowUp}
                isSending={isAsking}
                errorMessage={askError}
              />
            </div>
          ) : (
            <div className="space-y-8">
              {/* Vibrant Hero Banner */}
              <div className="rounded-xl bg-gradient-to-br from-blue-600 via-indigo-600 to-teal-600 p-6 sm:p-8 text-white shadow-sm">
                <div className="space-y-3 max-w-2xl">
                  <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-balance">
                    Patient Diagnostic Dashboard: Labs, MRI, CT & X-Ray AI Analysis
                  </h1>
                  <p className="text-sm sm:text-base text-blue-50 leading-relaxed">
                    Review blood panels alongside MRI scans, CT slices, and X-ray radiographs in one unified diagnostic workstation. Upload scans or reports on the left, calibrate imagery, inspect structured findings, and prepare targeted physician questions.
                  </p>
                </div>
              </div>

              {/* Four Color-Coded Modalities */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <button
                  type="button"
                  onClick={() => handleModalityChange("lab")}
                  className="text-left border border-emerald-200 rounded-lg bg-gradient-to-br from-white via-emerald-50/70 to-teal-50 p-4 hover:border-emerald-400 transition-colors space-y-2.5 cursor-pointer"
                >
                  <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-emerald-500 to-teal-600 flex items-center justify-center text-white shadow-xs">
                    <FileSearch className="w-4 h-4" aria-hidden="true" />
                  </div>
                  <h2 className="text-sm font-semibold text-emerald-950">
                    Lab Reports
                  </h2>
                  <p className="text-xs text-slate-700 leading-relaxed">
                    CBC, CMP, lipid, thyroid, and vitamin panels with calibrated reference bars.
                  </p>
                </button>
                <button
                  type="button"
                  onClick={() => handleModalityChange("mri")}
                  className="text-left border border-violet-200 rounded-lg bg-gradient-to-br from-white via-violet-50/70 to-indigo-50 p-4 hover:border-violet-400 transition-colors space-y-2.5 cursor-pointer"
                >
                  <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-violet-500 to-indigo-600 flex items-center justify-center text-white shadow-xs">
                    <Microscope className="w-4 h-4" aria-hidden="true" />
                  </div>
                  <h2 className="text-sm font-semibold text-violet-950">
                    MRI Scan Reports
                  </h2>
                  <p className="text-xs text-slate-700 leading-relaxed">
                    Brain, spine, and soft-tissue T1/T2/FLAIR signal analysis and differential review.
                  </p>
                </button>
                <button
                  type="button"
                  onClick={() => handleModalityChange("ct")}
                  className="text-left border border-sky-200 rounded-lg bg-gradient-to-br from-white via-sky-50/70 to-cyan-50 p-4 hover:border-sky-400 transition-colors space-y-2.5 cursor-pointer"
                >
                  <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-sky-500 to-cyan-600 flex items-center justify-center text-white shadow-xs">
                    <Activity className="w-4 h-4" aria-hidden="true" />
                  </div>
                  <h2 className="text-sm font-semibold text-sky-950">
                    CT Scan Studies
                  </h2>
                  <p className="text-xs text-slate-700 leading-relaxed">
                    Thoracic, abdominal, and cranial slice inspection with window/level controls.
                  </p>
                </button>
                <button
                  type="button"
                  onClick={() => handleModalityChange("xray")}
                  className="text-left border border-amber-200 rounded-lg bg-gradient-to-br from-white via-amber-50/70 to-orange-50 p-4 hover:border-amber-400 transition-colors space-y-2.5 cursor-pointer"
                >
                  <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-amber-500 to-orange-600 flex items-center justify-center text-white shadow-xs">
                    <Scan className="w-4 h-4" aria-hidden="true" />
                  </div>
                  <h2 className="text-sm font-semibold text-amber-950">
                    X-Ray Images
                  </h2>
                  <p className="text-xs text-slate-700 leading-relaxed">
                    Chest and musculoskeletal radiographs with zoom, invert, and structural breakdown.
                  </p>
                </button>
              </div>

              {/* Sample Imaging Studies */}
              <div className="space-y-3 pt-4 border-t border-indigo-200/70">
                <div>
                  <h2 className="text-sm font-semibold text-indigo-950">
                    Sample Radiology Scans (MRI, CT & X-Ray)
                  </h2>
                  <p className="text-xs text-slate-600 mt-0.5">
                    Select any imaging study below to open it in the radiology viewer and run multimodal AI analysis
                  </p>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {SAMPLE_IMAGING_PRESETS.map((preset) => {
                    const cardStyle =
                      preset.modality === "mri"
                        ? {
                            border: "border-violet-200 hover:border-violet-400",
                            accent: "bg-gradient-to-r from-violet-600 to-indigo-600",
                            meta: "text-violet-700",
                            cta: "text-violet-700",
                            tint: "bg-gradient-to-b from-white to-violet-50/60",
                          }
                        : preset.modality === "ct"
                        ? {
                            border: "border-sky-200 hover:border-sky-400",
                            accent: "bg-gradient-to-r from-sky-600 to-cyan-600",
                            meta: "text-sky-700",
                            cta: "text-sky-700",
                            tint: "bg-gradient-to-b from-white to-sky-50/60",
                          }
                        : {
                            border: "border-amber-200 hover:border-amber-400",
                            accent: "bg-gradient-to-r from-amber-500 to-orange-600",
                            meta: "text-amber-700",
                            cta: "text-amber-700",
                            tint: "bg-gradient-to-b from-white to-amber-50/60",
                          };
                    return (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() =>
                          handleAnalyzeImagingPresetDirectly(preset.id)
                        }
                        className={`text-left border rounded-lg overflow-hidden transition-colors flex flex-col cursor-pointer ${cardStyle.border} ${cardStyle.tint}`}
                      >
                        <div className={`h-1 w-full ${cardStyle.accent}`} />
                        <div className="h-44 w-full bg-[#0B0E17] flex items-center justify-center overflow-hidden border-b border-slate-200">
                          <img
                            src={preset.imageUrl}
                            alt={preset.title}
                            referrerPolicy="no-referrer"
                            className="h-full w-full object-cover"
                          />
                        </div>
                        <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                          <div className="space-y-1">
                            <div
                              className={`text-xs font-mono font-medium ${cardStyle.meta}`}
                            >
                              {preset.modality.toUpperCase()} ·{" "}
                              {preset.patientContext.anatomicalRegion}
                            </div>
                            <div className="text-sm font-semibold text-slate-900">
                              {preset.title}
                            </div>
                            <div className="text-xs text-slate-600 leading-relaxed">
                              {preset.subtitle}
                            </div>
                          </div>
                          <span
                            className={`text-xs font-semibold ${cardStyle.cta}`}
                          >
                            Analyze {preset.modality.toUpperCase()} Scan →
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Sample Lab Reports */}
              <div className="space-y-3 pt-4 border-t border-indigo-200/70">
                <div>
                  <h2 className="text-sm font-semibold text-indigo-950">
                    Sample Laboratory Reports
                  </h2>
                  <p className="text-xs text-slate-600 mt-0.5">
                    Or run a clinical blood panel to inspect extracted biomarkers and differential considerations
                  </p>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {SAMPLE_LAB_PRESETS.map((preset, idx) => {
                    const labThemes = [
                      {
                        card: "border-emerald-200 bg-gradient-to-br from-white to-emerald-50/80 hover:border-emerald-400",
                        bar: "bg-gradient-to-r from-emerald-500 to-teal-500",
                        cta: "text-emerald-700",
                      },
                      {
                        card: "border-rose-200 bg-gradient-to-br from-white to-rose-50/75 hover:border-rose-400",
                        bar: "bg-gradient-to-r from-rose-500 to-pink-500",
                        cta: "text-rose-700",
                      },
                      {
                        card: "border-teal-200 bg-gradient-to-br from-white to-cyan-50/80 hover:border-teal-400",
                        bar: "bg-gradient-to-r from-teal-500 to-sky-500",
                        cta: "text-teal-700",
                      },
                    ];
                    const t = labThemes[idx % labThemes.length];
                    return (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => handleAnalyzeLabPresetDirectly(preset.id)}
                        className={`text-left border rounded-lg overflow-hidden transition-colors flex flex-col justify-between cursor-pointer ${t.card}`}
                      >
                        <div className={`h-1 w-full ${t.bar}`} />
                        <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                          <div className="space-y-1">
                            <div className="text-sm font-semibold text-slate-900">
                              {preset.title}
                            </div>
                            <div className="text-xs text-slate-600 leading-relaxed">
                              {preset.subtitle}
                            </div>
                          </div>
                          <span className={`text-xs font-semibold ${t.cta}`}>
                            Analyze Lab Report →
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </main>
      </div>
      <OfflineIndicator />
    </div>
  );
}
