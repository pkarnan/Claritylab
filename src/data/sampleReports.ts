import type { ImagingModality, PatientContextInput } from "../types/lab";

export interface SampleLabPreset {
  id: string;
  title: string;
  subtitle: string;
  rawText: string;
  patientContext: PatientContextInput;
}

export interface SampleImagingPreset {
  id: string;
  modality: ImagingModality;
  title: string;
  subtitle: string;
  imageUrl: string;
  imageName: string;
  reportText: string;
  patientContext: PatientContextInput;
}

export const SAMPLE_LAB_PRESETS: SampleLabPreset[] = [
  {
    id: "cmp-lipid-glycemic",
    title: "Metabolic, Lipid & Glycemic Panel",
    subtitle: "Elevated LDL-C, borderline HbA1c, low Vitamin D",
    patientContext: {
      age: "44",
      sex: "Male",
      fastingStatus: "Fasting (12 hrs)",
      symptoms:
        "Routine annual physical, mild afternoon fatigue, family history of hyperlipidemia",
    },
    rawText: `COMPREHENSIVE METABOLIC, LIPID & ENDOCRINE PANEL
Specimen Collected: 2026-11-28 08:15 | Fasting: Yes

METABOLIC & GLYCEMIC
Glucose, Fasting: 108 mg/dL (Ref: 70 - 99 mg/dL) [HIGH]
Hemoglobin A1c (HbA1c): 5.9 % (Ref: 4.8 - 5.6 %) [HIGH]
Insulin, Fasting: 14.2 uIU/mL (Ref: 2.6 - 24.9 uIU/mL)

LIPID PANEL
Total Cholesterol: 234 mg/dL (Ref: < 200 mg/dL) [HIGH]
Triglycerides: 178 mg/dL (Ref: < 150 mg/dL) [HIGH]
HDL Cholesterol: 41 mg/dL (Ref: > 40 mg/dL)
LDL Cholesterol (Calculated): 157 mg/dL (Ref: < 100 mg/dL) [HIGH]

RENAL & ELECTROLYTES
Creatinine: 0.96 mg/dL (Ref: 0.76 - 1.27 mg/dL)
eGFR (CKD-EPI): 94 mL/min/1.73m2 (Ref: >= 60 mL/min/1.73m2)
Sodium: 140 mmol/L (Ref: 135 - 145 mmol/L)
Potassium: 4.3 mmol/L (Ref: 3.5 - 5.1 mmol/L)

HEPATIC & VITAMINS
AST (SGOT): 31 U/L (Ref: 10 - 40 U/L)
ALT (SGPT): 48 U/L (Ref: 7 - 45 U/L) [HIGH]
25-Hydroxy Vitamin D: 21 ng/mL (Ref: 30 - 100 ng/mL) [LOW]`,
  },
  {
    id: "cbc-iron-anemia",
    title: "CBC & Iron Deficiency Workup",
    subtitle: "Microcytic anemia with depleted ferritin stores",
    patientContext: {
      age: "31",
      sex: "Female",
      fastingStatus: "Non-fasting",
      symptoms:
        "Progressive exertional fatigue, cold hands, mild dyspnea on stairs over 8 weeks",
    },
    rawText: `COMPLETE BLOOD COUNT (CBC) & IRON STUDIES
Specimen Collected: 2026-12-01 09:40

HEMATOLOGY (CBC)
White Blood Cell Count (WBC): 6.1 x10^3/uL (Ref: 3.4 - 10.8 x10^3/uL)
Red Blood Cell Count (RBC): 3.82 x10^6/uL (Ref: 3.80 - 5.10 x10^6/uL)
Hemoglobin: 10.1 g/dL (Ref: 11.6 - 15.0 g/dL) [LOW]
Hematocrit: 32.4 % (Ref: 34.0 - 46.0 %) [LOW]
MCV: 74 fL (Ref: 79 - 97 fL) [LOW]
MCH: 24.8 pg (Ref: 26.6 - 33.0 pg) [LOW]
RDW-CV: 16.4 % (Ref: 11.7 - 15.4 %) [HIGH]
Platelets: 392 x10^3/uL (Ref: 150 - 450 x10^3/uL)

IRON & VITAMIN STUDIES
Ferritin: 8 ng/mL (Ref: 15 - 150 ng/mL) [LOW]
Serum Iron: 31 ug/dL (Ref: 37 - 145 ug/dL) [LOW]
TIBC (Total Iron Binding Capacity): 442 ug/dL (Ref: 250 - 400 ug/dL) [HIGH]
Transferrin Saturation: 7 % (Ref: 15 - 50 %) [LOW]
Vitamin B12: 490 pg/mL (Ref: 232 - 1245 pg/mL)
Folate: 12.4 ng/mL (Ref: > 3.0 ng/mL)`,
  },
  {
    id: "thyroid-panel",
    title: "Thyroid & Metabolic Evaluation",
    subtitle: "Elevated TSH with low-normal Free T4",
    patientContext: {
      age: "38",
      sex: "Female",
      fastingStatus: "Fasting (10 hrs)",
      symptoms:
        "Unexplained 4 kg weight gain over 4 months, dry skin, morning sluggishness",
    },
    rawText: `THYROID CASCADE & METABOLIC SCREEN
Specimen Collected: 2026-12-02 07:50

THYROID FUNCTION
TSH (Thyroid Stimulating Hormone): 8.64 mIU/L (Ref: 0.45 - 4.50 mIU/L) [HIGH]
Free T4 (Thyroxine): 0.78 ng/dL (Ref: 0.82 - 1.77 ng/dL) [LOW]
Free T3 (Triiodothyronine): 2.6 pg/mL (Ref: 2.0 - 4.4 pg/mL)
Thyroid Peroxidase (TPO) Ab: 184 IU/mL (Ref: < 35 IU/mL) [HIGH]

ADDITIONAL MARKERS
Total Cholesterol: 218 mg/dL (Ref: < 200 mg/dL) [HIGH]
Prolactin: 19.5 ng/mL (Ref: 4.8 - 23.3 ng/mL)
hs-CRP: 1.4 mg/L (Ref: < 3.0 mg/L)`,
  },
];

export const SAMPLE_IMAGING_PRESETS: SampleImagingPreset[] = [
  {
    id: "brain-mri-flair",
    modality: "mri",
    title: "Brain MRI (Axial T2/FLAIR)",
    subtitle: "Frontal white matter hyperintense focus evaluation",
    imageUrl: "/src/assets/images/sample_brain_mri_1796569775063.jpg",
    imageName: "brain_mri_t2_flair.jpg",
    patientContext: {
      age: "36",
      sex: "Female",
      fastingStatus: "",
      anatomicalRegion: "Brain / Intracranial",
      contrastProtocol: "Without IV Contrast (T1, T2, FLAIR, DWI)",
      symptoms:
        "Intermittent frontal headaches and 2-week episode of visual blurriness",
    },
    reportText: `EXAM: MRI BRAIN WITHOUT INTRAVENOUS CONTRAST
DATE: 2026-12-03
TECHNIQUE: Multiplanar multisequence MRI of the brain including axial T2-FLAIR and DWI.
FINDINGS:
- Punctate 5 mm T2/FLAIR hyperintense focus in the right anterior frontal subcortical white matter and smaller punctate focus in the right posterior periventricular region.
- No acute restricted diffusion on DWI to suggest acute territorial infarction.
- Ventricles and cortical sulci are symmetric and normal in caliber for age.
- No midline shift, mass effect, or extra-axial fluid collection.
- Posterior fossa, brainstem, and cerebellar hemispheres appear unremarkable.`,
  },
  {
    id: "chest-ct-thorax",
    modality: "ct",
    title: "Chest CT (Axial Lung Window)",
    subtitle: "Right lower lobe ground-glass opacity workup",
    imageUrl: "/src/assets/images/sample_chest_ct_1796569774009.jpg",
    imageName: "chest_ct_lung_window.jpg",
    patientContext: {
      age: "54",
      sex: "Male",
      fastingStatus: "",
      anatomicalRegion: "Thorax / Chest",
      contrastProtocol: "Non-Contrast High-Resolution Lung Window",
      symptoms:
        "Persistent dry cough and low-grade fever (37.9°C) for 10 days after viral URI",
    },
    reportText: `EXAM: CT CHEST WITHOUT CONTRAST
DATE: 2026-12-04
TECHNIQUE: Helical axial CT of the thorax reconstructed in lung and mediastinal windows.
FINDINGS:
- Patchy peripheral ground-glass opacity in the superior segment of the right lower lobe with mild interlobular septal thickening.
- Left lung parenchyma is clear without consolidation or discrete pulmonary nodule.
- Central tracheobronchial tree is patent to the subsegmental level.
- No pleural effusion or pneumothorax.
- Heart size is normal; no pericardial effusion. Thoracic vertebral body alignment is intact.`,
  },
  {
    id: "chest-xray-pa",
    modality: "xray",
    title: "Chest X-Ray (PA Radiograph)",
    subtitle: "Right mid-lower lung zone focal airspace opacity",
    imageUrl: "/src/assets/images/sample_chest_xray_1796569775346.jpg",
    imageName: "chest_xray_pa_view.jpg",
    patientContext: {
      age: "48",
      sex: "Female",
      fastingStatus: "",
      anatomicalRegion: "Chest / Cardiopulmonary",
      contrastProtocol: "PA Frontal Upright Radiograph",
      symptoms:
        "Productive cough, pleuritic right chest discomfort, malaise for 5 days",
    },
    reportText: `EXAM: CHEST RADIOGRAPH (PA VIEW)
DATE: 2026-12-05
TECHNIQUE: Upright posteroanterior frontal chest radiograph.
FINDINGS:
- Ill-defined patchy airspace opacity in the right mid-to-lower lung zone.
- Left lung field is well-aerated and clear.
- Cardiomediastinal silhouette is within normal limits for size and contour.
- Bilateral costophrenic angles are sharp without obvious pleural effusion.
- Visualized osseous structures including clavicles and ribs show no acute fracture.`,
  },
];
