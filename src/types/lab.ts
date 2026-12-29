export type BiomarkerStatus = "Normal" | "Low" | "High" | "Critical";

export type UrgencyLevel =
  | "Routine"
  | "Follow-Up Recommended"
  | "Prompt Medical Attention";

export type LikelihoodTier =
  | "Primary Consideration"
  | "Secondary Consideration"
  | "Rule Out";

export type StudyModality = "lab" | "mri" | "ct" | "xray";

export type ImagingModality = "mri" | "ct" | "xray";

export type FindingSeverity = "Normal" | "Mild" | "Abnormal" | "Urgent";

export interface ExtractedBiomarker {
  name: string;
  abbreviation?: string;
  category: string;
  value: string;
  numericValue?: number | null;
  unit: string;
  referenceRange: string;
  referenceLow?: number | null;
  referenceHigh?: number | null;
  status: BiomarkerStatus;
  interpretation: string;
}

export interface DifferentialConsideration {
  condition: string;
  likelihood: LikelihoodTier;
  supportingMarkers: string[];
  clinicalRationale: string;
}

export interface LabDiagnosisReport {
  reportTitle: string;
  specimenDate: string;
  patientContextSummary: string;
  urgencyLevel: UrgencyLevel;
  urgencyReason: string;
  clinicalSummary: string;
  keyPatterns: string[];
  biomarkers: ExtractedBiomarker[];
  differentialConsiderations: DifferentialConsideration[];
  recommendedConfirmatoryTests: string[];
  physicianQuestions: string[];
  actionableGuidance: string[];
  medicalDisclaimer: string;
}

export interface RadiologicFinding {
  structure: string;
  anatomicalZone: string;
  observation: string;
  measurement?: string;
  severity: FindingSeverity;
  clinicalSignificance: string;
}

export interface ImagingDiagnosisReport {
  studyTitle: string;
  modality: string;
  anatomicalRegion: string;
  studyDate: string;
  techniqueSummary: string;
  patientContextSummary: string;
  urgencyLevel: UrgencyLevel;
  urgencyReason: string;
  impressionSummary: string;
  keyObservations: string[];
  findings: RadiologicFinding[];
  differentialConsiderations: DifferentialConsideration[];
  recommendedFollowUp: string[];
  correlativeLabsSuggested: string[];
  physicianQuestions: string[];
  medicalDisclaimer: string;
}

export interface ManualBiomarkerRow {
  id: string;
  name: string;
  value: string;
  unit: string;
  referenceLow: string;
  referenceHigh: string;
}

export interface PatientContextInput {
  age: string;
  sex: string;
  symptoms: string;
  fastingStatus: string;
  anatomicalRegion?: string;
  contrastProtocol?: string;
}

export interface AttachedLabFile {
  name: string;
  mimeType: string;
  size: number;
  base64Data: string;
  previewUrl?: string;
}

export type LabSessionEntry =
  | {
      id: string;
      kind: "lab";
      modality: "lab";
      createdAt: string;
      sourceLabel: string;
      report: LabDiagnosisReport;
    }
  | {
      id: string;
      kind: "imaging";
      modality: ImagingModality;
      createdAt: string;
      sourceLabel: string;
      imagePreviewUrl?: string;
      report: ImagingDiagnosisReport;
    };

export interface FollowUpMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  timestamp: string;
}
