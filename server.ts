import "dotenv/config";
import express from "express";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { GoogleGenAI, Type, ThinkingLevel } from "@google/genai";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const MODEL_NAME = "gemini-4-hydrogen";

function createAiClient() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error(
      "GEMINI_API_KEY is not configured. Please check your environment secrets."
    );
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        "User-Agent": "aistudio-build",
      },
    },
  });
}

function formatGeminiError(err: unknown): { status: number; message: string } {
  const raw = err instanceof Error ? err.message : String(err);
  if (raw.includes("API_KEY_INVALID") || raw.includes("PERMISSION_DENIED")) {
    return {
      status: 403,
      message:
        "Gemini API key was rejected or not configured. Please verify your API key in Settings > Secrets.",
    };
  }
  if (raw.includes("RESOURCE_EXHAUSTED") || raw.includes("429")) {
    return {
      status: 429,
      message:
        "API rate limit or quota exceeded. Please wait a moment and try again, or check your quota in Settings > Secrets.",
    };
  }
  if (raw.includes("GEMINI_API_KEY is not configured")) {
    return {
      status: 500,
      message:
        "GEMINI_API_KEY is missing on the server. Please configure it in Settings > Secrets.",
    };
  }
  return {
    status: 500,
    message: raw || "Failed to analyze diagnostic study.",
  };
}

const DIAGNOSIS_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    reportTitle: {
      type: Type.STRING,
      description:
        "Concise clinical title of the lab report (e.g., Comprehensive Metabolic & Lipid Panel).",
    },
    specimenDate: {
      type: Type.STRING,
      description:
        "Collection or report date if present in the report, otherwise 'Not specified'.",
    },
    patientContextSummary: {
      type: Type.STRING,
      description:
        "Short summary of patient demographics and clinical context considered.",
    },
    urgencyLevel: {
      type: Type.STRING,
      description:
        "Must be one of: 'Routine', 'Follow-Up Recommended', 'Prompt Medical Attention'.",
    },
    urgencyReason: {
      type: Type.STRING,
      description:
        "One crisp clinical sentence explaining why this urgency tier applies.",
    },
    clinicalSummary: {
      type: Type.STRING,
      description:
        "Clear, evidence-grounded synthesis of the lab results in 3-4 sentences suitable for both clinician review and informed patient understanding.",
    },
    keyPatterns: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description:
        "3 to 5 concise clinical pattern observations linking related biomarkers.",
    },
    biomarkers: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          name: {
            type: Type.STRING,
            description: "Standardized biomarker test name.",
          },
          abbreviation: {
            type: Type.STRING,
            description:
              "Short lab code or abbreviation if standard (e.g., HbA1c, TSH, ALT).",
          },
          category: {
            type: Type.STRING,
            description:
              "Organ or lab panel category (e.g., Hematology, Metabolic, Lipids, Liver, Kidney, Thyroid, Electrolytes, Vitamins & Iron, Inflammation).",
          },
          value: {
            type: Type.STRING,
            description: "Reported value exactly as measured (string).",
          },
          numericValue: {
            type: Type.NUMBER,
            description:
              "Parsed numeric value when applicable, or null if qualitative.",
          },
          unit: {
            type: Type.STRING,
            description: "Measurement unit (e.g., mg/dL, g/dL, U/L, mIU/L, %).",
          },
          referenceRange: {
            type: Type.STRING,
            description:
              "Reference interval string (e.g., '70 - 99 mg/dL' or '< 100 mg/dL').",
          },
          referenceLow: {
            type: Type.NUMBER,
            description: "Numeric lower bound of normal range if defined, else null.",
          },
          referenceHigh: {
            type: Type.NUMBER,
            description: "Numeric upper bound of normal range if defined, else null.",
          },
          status: {
            type: Type.STRING,
            description:
              "Must be exactly one of: 'Normal', 'Low', 'High', 'Critical'.",
          },
          interpretation: {
            type: Type.STRING,
            description:
              "Concise 1-2 sentence clinical interpretation of this specific analyte in context.",
          },
        },
        required: [
          "name",
          "category",
          "value",
          "unit",
          "referenceRange",
          "status",
          "interpretation",
        ],
      },
      description: "All extracted biomarkers from the lab report.",
    },
    differentialConsiderations: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          condition: {
            type: Type.STRING,
            description:
              "Potential condition, physiologic state, or clinical pattern.",
          },
          likelihood: {
            type: Type.STRING,
            description:
              "Must be one of: 'Primary Consideration', 'Secondary Consideration', 'Rule Out'.",
          },
          supportingMarkers: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
            description: "Specific biomarker names supporting this consideration.",
          },
          clinicalRationale: {
            type: Type.STRING,
            description:
              "2-3 sentence pathophysiological explanation connecting the lab values to this consideration.",
          },
        },
        required: [
          "condition",
          "likelihood",
          "supportingMarkers",
          "clinicalRationale",
        ],
      },
      description:
        "Ranked differential diagnostic considerations grounded strictly in the provided biomarkers and context.",
    },
    recommendedConfirmatoryTests: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description:
        "Follow-up laboratory or clinical evaluations a physician might order to confirm or clarify findings.",
    },
    physicianQuestions: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description:
        "4 to 5 specific, high-value questions the patient can bring to their medical appointment.",
    },
    actionableGuidance: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description:
        "Evidence-based next steps, monitoring notes, or lifestyle factors relevant to the results.",
    },
    medicalDisclaimer: {
      type: Type.STRING,
      description:
        "Brief clinical safety disclaimer clarifying this is AI decision support and not a substitute for licensed physician diagnosis.",
    },
  },
  required: [
    "reportTitle",
    "specimenDate",
    "patientContextSummary",
    "urgencyLevel",
    "urgencyReason",
    "clinicalSummary",
    "keyPatterns",
    "biomarkers",
    "differentialConsiderations",
    "recommendedConfirmatoryTests",
    "physicianQuestions",
    "actionableGuidance",
    "medicalDisclaimer",
  ],
};

const IMAGING_DIAGNOSIS_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    studyTitle: {
      type: Type.STRING,
      description:
        "Concise radiology study title (e.g., Brain MRI Without Contrast — Axial T2/FLAIR, Chest PA Radiograph).",
    },
    modality: {
      type: Type.STRING,
      description: "Modality label (e.g., MRI, CT, X-Ray).",
    },
    anatomicalRegion: {
      type: Type.STRING,
      description:
        "Anatomical region examined (e.g., Brain / Intracranial, Thorax / Chest, Spine, Abdomen / Pelvis, Musculoskeletal).",
    },
    studyDate: {
      type: Type.STRING,
      description:
        "Study date if mentioned in the report, otherwise 'Not specified'.",
    },
    techniqueSummary: {
      type: Type.STRING,
      description:
        "Brief imaging protocol / projection / contrast summary observed or stated.",
    },
    patientContextSummary: {
      type: Type.STRING,
      description: "Summary of patient demographics and clinical indication.",
    },
    urgencyLevel: {
      type: Type.STRING,
      description:
        "Must be one of: 'Routine', 'Follow-Up Recommended', 'Prompt Medical Attention'.",
    },
    urgencyReason: {
      type: Type.STRING,
      description:
        "One crisp clinical sentence explaining why this urgency level applies.",
    },
    impressionSummary: {
      type: Type.STRING,
      description:
        "Radiologist-style clinical impression synthesizing key visual and/or report findings in 3-4 clear sentences.",
    },
    keyObservations: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: "3 to 5 high-signal radiologic pattern takeaways.",
    },
    findings: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          structure: {
            type: Type.STRING,
            description:
              "Anatomical structure evaluated (e.g., Right Lower Lobe Parenchyma, Periventricular White Matter, Mediastinum & Heart).",
          },
          anatomicalZone: {
            type: Type.STRING,
            description:
              "Spatial zone or compartment (e.g., Right Lung Base, Frontal White Matter, Pleural Space).",
          },
          observation: {
            type: Type.STRING,
            description:
              "Exact visual or textual radiologic observation (attenuation, signal intensity, opacity, alignment, symmetry).",
          },
          measurement: {
            type: Type.STRING,
            description:
              "Measured dimension or qualitative extent if applicable (e.g., '6 mm focus', 'Unremarkable').",
          },
          severity: {
            type: Type.STRING,
            description:
              "Must be exactly one of: 'Normal', 'Mild', 'Abnormal', 'Urgent'.",
          },
          clinicalSignificance: {
            type: Type.STRING,
            description:
              "Concise 1-2 sentence explanation of what this finding means clinically.",
          },
        },
        required: [
          "structure",
          "anatomicalZone",
          "observation",
          "severity",
          "clinicalSignificance",
        ],
      },
      description:
        "Systematic anatomical checklist of normal and abnormal findings across visible or reported structures.",
    },
    differentialConsiderations: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          condition: {
            type: Type.STRING,
            description: "Potential diagnostic consideration.",
          },
          likelihood: {
            type: Type.STRING,
            description:
              "Must be one of: 'Primary Consideration', 'Secondary Consideration', 'Rule Out'.",
          },
          supportingMarkers: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
            description:
              "Key imaging features or clinical signs supporting this consideration.",
          },
          clinicalRationale: {
            type: Type.STRING,
            description:
              "2-3 sentence radiologic-clinical rationale linking the scan features to this condition.",
          },
        },
        required: [
          "condition",
          "likelihood",
          "supportingMarkers",
          "clinicalRationale",
        ],
      },
    },
    recommendedFollowUp: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description:
        "Recommended follow-up imaging, clinical correlation, or interval reassessment.",
    },
    correlativeLabsSuggested: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description:
        "Laboratory tests (e.g., CBC, CRP, D-dimer, autoimmune panel) that would correlate usefully with these imaging findings.",
    },
    physicianQuestions: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description:
        "4 to 5 targeted questions for the patient to review with their ordering physician or radiologist.",
    },
    medicalDisclaimer: {
      type: Type.STRING,
      description:
        "Clear clinical safety disclaimer clarifying AI imaging review is decision support and does not replace formal board-certified radiologist interpretation.",
    },
  },
  required: [
    "studyTitle",
    "modality",
    "anatomicalRegion",
    "studyDate",
    "techniqueSummary",
    "patientContextSummary",
    "urgencyLevel",
    "urgencyReason",
    "impressionSummary",
    "keyObservations",
    "findings",
    "differentialConsiderations",
    "recommendedFollowUp",
    "correlativeLabsSuggested",
    "physicianQuestions",
    "medicalDisclaimer",
  ],
};

async function startServer() {
  const app = express();
  app.use(express.json({ limit: "25mb" }));

  app.get("/api/health", (_req, res) => {
    res.json({ status: "ok" });
  });

  app.post("/api/analyze-lab", async (req, res) => {
    try {
      const {
        rawText,
        manualRows,
        patientContext,
        file,
      }: {
        rawText?: string;
        manualRows?: Array<{
          name: string;
          value: string;
          unit?: string;
          referenceLow?: string;
          referenceHigh?: string;
        }>;
        patientContext?: {
          age?: string;
          sex?: string;
          symptoms?: string;
          fastingStatus?: string;
        };
        file?: {
          name?: string;
          mimeType?: string;
          base64Data?: string;
        };
      } = req.body ?? {};

      const hasFile = Boolean(file?.base64Data && file?.mimeType);
      const hasText = Boolean(rawText && rawText.trim().length > 0);
      const validManualRows = (manualRows ?? []).filter(
        (r) => r.name?.trim() && r.value?.trim()
      );
      const hasManual = validManualRows.length > 0;

      if (!hasFile && !hasText && !hasManual) {
        return res.status(400).json({
          error:
            "Please upload a lab report file, paste report text, or enter at least one biomarker value.",
        });
      }

      const ai = createAiClient();

      const contextLines: string[] = [];
      if (patientContext?.age) contextLines.push(`Age: ${patientContext.age}`);
      if (patientContext?.sex)
        contextLines.push(`Biological Sex: ${patientContext.sex}`);
      if (patientContext?.fastingStatus)
        contextLines.push(`Fasting Status: ${patientContext.fastingStatus}`);
      if (patientContext?.symptoms)
        contextLines.push(`Symptoms / Clinical Notes: ${patientContext.symptoms}`);

      const promptSegments: string[] = [
        "Analyze the attached or provided clinical laboratory report thoroughly.",
      ];

      if (contextLines.length > 0) {
        promptSegments.push(`Patient Context:\n${contextLines.join("\n")}`);
      }

      if (hasText) {
        promptSegments.push(`Raw Lab Report Text:\n${rawText!.trim()}`);
      }

      if (hasManual) {
        const formattedRows = validManualRows
          .map((r) => {
            const range =
              r.referenceLow || r.referenceHigh
                ? ` (Ref: ${r.referenceLow || "?"} - ${r.referenceHigh || "?"})`
                : "";
            return `- ${r.name}: ${r.value} ${r.unit || ""}${range}`.trim();
          })
          .join("\n");
        promptSegments.push(`Manually Entered Biomarkers:\n${formattedRows}`);
      }

      if (hasFile) {
        promptSegments.push(
          `Attached Document: ${file?.name || "lab_report"} (${file?.mimeType}). Extract every visible biomarker, numeric value, unit, reference range, and flag from the document.`
        );
      }

      const parts: Array<
        { text: string } | { inlineData: { mimeType: string; data: string } }
      > = [];

      if (hasFile && file?.base64Data && file?.mimeType) {
        parts.push({
          inlineData: {
            mimeType: file.mimeType,
            data: file.base64Data,
          },
        });
      }

      parts.push({ text: promptSegments.join("\n\n") });

      const systemInstruction = `You are a board-certified clinical pathologist and internal medicine diagnostic decision-support specialist.
Your task is to accurately parse laboratory reports (from images, PDFs, raw text, or manual biomarker tables) and synthesize a rigorous, structured clinical interpretation.

Guidelines:
1. Extract ALL biomarkers present in the source with exact measured values, units, and reference intervals.
2. When referenceLow / referenceHigh are provided or standard adult clinical intervals apply (e.g., "< 100" -> referenceLow: 0, referenceHigh: 100; "> 60" -> referenceLow: 60, referenceHigh: null), populate numericValue, referenceLow, and referenceHigh accurately so range bars render cleanly. Use null when a bound does not apply.
3. Classify each biomarker status strictly as 'Normal', 'Low', 'High', or 'Critical'.
4. Set urgencyLevel strictly to 'Routine', 'Follow-Up Recommended', or 'Prompt Medical Attention'.
5. Formulate differentialConsiderations strictly grounded in the observed biomarker patterns and patient context—never fabricate values not present in the input.`;

      const response = await ai.models.generateContent({
        model: MODEL_NAME,
        contents: { parts },
        config: {
          systemInstruction,
          responseMimeType: "application/json",
          responseSchema: DIAGNOSIS_SCHEMA,
          thinkingConfig: {
            thinkingLevel: ThinkingLevel.MEDIUM,
          },
        },
      });

      const rawJson = response.text?.trim();
      if (!rawJson) {
        throw new Error("Model returned an empty response.");
      }

      const parsed = JSON.parse(rawJson);
      return res.json({ diagnosis: parsed });
    } catch (err) {
      console.error("Lab analysis error:", err);
      const formatted = formatGeminiError(err);
      return res.status(formatted.status).json({ error: formatted.message });
    }
  });

  app.post("/api/analyze-imaging", async (req, res) => {
    try {
      const {
        modality,
        reportText,
        patientContext,
        file,
      }: {
        modality?: "mri" | "ct" | "xray";
        reportText?: string;
        patientContext?: {
          age?: string;
          sex?: string;
          symptoms?: string;
          anatomicalRegion?: string;
          contrastProtocol?: string;
        };
        file?: {
          name?: string;
          mimeType?: string;
          base64Data?: string;
        };
      } = req.body ?? {};

      const hasFile = Boolean(file?.base64Data && file?.mimeType);
      const hasText = Boolean(reportText && reportText.trim().length > 0);

      if (!hasFile && !hasText) {
        return res.status(400).json({
          error:
            "Please upload an imaging scan (MRI, CT, or X-Ray) or paste a radiology report.",
        });
      }

      const modalityLabel =
        modality === "mri"
          ? "MRI Scan"
          : modality === "ct"
          ? "CT Scan"
          : "X-Ray Radiograph";

      const ai = createAiClient();

      const contextLines: string[] = [`Requested Modality: ${modalityLabel}`];
      if (patientContext?.anatomicalRegion)
        contextLines.push(`Anatomical Region: ${patientContext.anatomicalRegion}`);
      if (patientContext?.contrastProtocol)
        contextLines.push(`Contrast / View Protocol: ${patientContext.contrastProtocol}`);
      if (patientContext?.age) contextLines.push(`Age: ${patientContext.age}`);
      if (patientContext?.sex)
        contextLines.push(`Biological Sex: ${patientContext.sex}`);
      if (patientContext?.symptoms)
        contextLines.push(`Clinical Indication / Symptoms: ${patientContext.symptoms}`);

      const promptSegments: string[] = [
        `Perform a systematic radiologic and diagnostic evaluation of this ${modalityLabel} study.`,
        `Study Context:\n${contextLines.join("\n")}`,
      ];

      if (hasText) {
        promptSegments.push(
          `Radiology Report / Clinical Notes:\n${reportText!.trim()}`
        );
      }

      if (hasFile) {
        promptSegments.push(
          `Attached Medical Image / Document: ${file?.name || "scan_image"} (${file?.mimeType}). Carefully inspect all visible anatomical structures, densities/intensities, symmetry, focal opacities, lesions, effusions, or structural abnormalities.`
        );
      }

      const parts: Array<
        { text: string } | { inlineData: { mimeType: string; data: string } }
      > = [];

      if (hasFile && file?.base64Data && file?.mimeType) {
        parts.push({
          inlineData: {
            mimeType: file.mimeType,
            data: file.base64Data,
          },
        });
      }

      parts.push({ text: promptSegments.join("\n\n") });

      const systemInstruction = `You are a board-certified diagnostic radiologist specializing in MRI, CT, and plain-film radiography interpretation.
Analyze the provided medical image and/or radiology report systematically by anatomical compartment.

Guidelines:
1. Evaluate both normal baseline structures (to document pertinent negatives) and any focal, diffuse, or incidental abnormalities.
2. For MRI, describe T1/T2/FLAIR signal characteristics, ventricles/sulci, parenchyma, and midline alignment when applicable.
3. For CT, describe attenuation patterns (ground-glass opacity, consolidation, calcification, effusion), vascular/airway patency, and osseous structures.
4. For X-Ray, evaluate lung fields, costophrenic angles, cardiomediastinal silhouette, hila, soft tissues, and bony thorax/skeleton.
5. Classify each finding severity strictly as 'Normal', 'Mild', 'Abnormal', or 'Urgent'.
6. Classify urgencyLevel strictly as 'Routine', 'Follow-Up Recommended', or 'Prompt Medical Attention'.
7. Suggest practical correlative laboratory tests (correlativeLabsSuggested) that bridge radiology and lab diagnostics for the patient dashboard.`;

      const response = await ai.models.generateContent({
        model: MODEL_NAME,
        contents: { parts },
        config: {
          systemInstruction,
          responseMimeType: "application/json",
          responseSchema: IMAGING_DIAGNOSIS_SCHEMA,
          thinkingConfig: {
            thinkingLevel: ThinkingLevel.MEDIUM,
          },
        },
      });

      const rawJson = response.text?.trim();
      if (!rawJson) {
        throw new Error("Model returned an empty response.");
      }

      const parsed = JSON.parse(rawJson);
      return res.json({ diagnosis: parsed });
    } catch (err) {
      console.error("Imaging analysis error:", err);
      const formatted = formatGeminiError(err);
      return res.status(formatted.status).json({ error: formatted.message });
    }
  });

  app.post("/api/ask-lab", async (req, res) => {
    try {
      const {
        question,
        report,
        studyKind,
        history,
      }: {
        question?: string;
        report?: unknown;
        studyKind?: "lab" | "imaging";
        history?: Array<{ role: "user" | "assistant"; content: string }>;
      } = req.body ?? {};

      if (!question?.trim()) {
        return res.status(400).json({ error: "Please enter a question." });
      }
      if (!report) {
        return res
          .status(400)
          .json({ error: "No active diagnostic study found for context." });
      }

      const ai = createAiClient();

      const historyText = (history ?? [])
        .slice(-8)
        .map(
          (m) =>
            `${m.role === "user" ? "Patient/Clinician" : "Specialist"}: ${m.content}`
        )
        .join("\n");

      const studyLabel =
        studyKind === "imaging"
          ? "Active Radiology / Imaging Study JSON"
          : "Active Lab Diagnosis JSON";

      const prompt = `${studyLabel}:
${JSON.stringify(report)}

${historyText ? `Prior Conversation:\n${historyText}\n\n` : ""}Question: ${question.trim()}`;

      const systemInstruction =
        studyKind === "imaging"
          ? "You are a diagnostic radiologist answering follow-up questions strictly grounded in the active MRI, CT, or X-Ray study JSON. Reference exact anatomical findings, observations, and correlative recommendations from the study. Keep answers clear, structured, and clinically responsible."
          : "You are a clinical laboratory medicine specialist answering follow-up questions strictly grounded in the active lab report JSON. Reference exact biomarker values and units from the report. Keep answers clear, concise, structured, and clinically responsible.";

      const response = await ai.models.generateContent({
        model: MODEL_NAME,
        contents: prompt,
        config: {
          systemInstruction,
          thinkingConfig: {
            thinkingLevel: ThinkingLevel.LOW,
          },
        },
      });

      const answer = response.text?.trim();
      if (!answer) {
        throw new Error("Empty answer received from model.");
      }

      return res.json({ answer });
    } catch (err) {
      console.error("Follow-up Q&A error:", err);
      const formatted = formatGeminiError(err);
      return res.status(formatted.status).json({ error: formatted.message });
    }
  });

  if (process.env.NODE_ENV !== "production") {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, "dist");
    if (fs.existsSync(distPath)) {
      app.use(express.static(distPath));
      app.get("*", (_req, res) => {
        res.sendFile(path.join(distPath, "index.html"));
      });
    }
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`ClarityLab server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error("Failed to start server:", err);
  process.exit(1);
});
