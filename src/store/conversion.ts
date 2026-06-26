import { create } from "zustand";
import type { AIAnalysis, ConversionPlan, ObjectMapping } from "@/types";

interface PerWorkbook {
  mappings?: ObjectMapping[];
  analysis?: AIAnalysis;
  plan?: ConversionPlan;
}

interface ConversionState {
  byWorkbook: Record<number, PerWorkbook>;
  setMappings: (id: number, mappings: ObjectMapping[]) => void;
  setAnalysis: (id: number, analysis: AIAnalysis) => void;
  setPlan: (id: number, plan: ConversionPlan) => void;
  get: (id: number) => PerWorkbook;
}

export const useConversionStore = create<ConversionState>((set, getState) => ({
  byWorkbook: {},
  setMappings: (id, mappings) =>
    set((s) => ({ byWorkbook: { ...s.byWorkbook, [id]: { ...s.byWorkbook[id], mappings } } })),
  setAnalysis: (id, analysis) =>
    set((s) => ({ byWorkbook: { ...s.byWorkbook, [id]: { ...s.byWorkbook[id], analysis } } })),
  setPlan: (id, plan) =>
    set((s) => ({ byWorkbook: { ...s.byWorkbook, [id]: { ...s.byWorkbook[id], plan } } })),
  get: (id) => getState().byWorkbook[id] ?? {},
}));
