import { create } from "zustand";

/**
 * Demo mode: when enabled, opening an already-converted (history) workbook
 * re-shows the fresh-upload CTA buttons and plays a short fake progress bar on
 * each step before revealing the already-computed results — so a pre-run file
 * can be demoed as if it were running live (without the slow real processing).
 *
 * `played` tracks, per `${workbookId}:${step}`, whether the fake run has been
 * played (and the result revealed) this session. Toggling demo mode ON resets
 * it so every step replays fresh.
 *
 * In this STATIC build demo mode is ON by default: there is no live backend, so
 * every wizard step replays the bundled `sales_dashboard.xlsx` results.
 */
interface DemoState {
  enabled: boolean;
  toggle: () => void;
  played: Record<string, boolean>;
  markPlayed: (key: string) => void;
}

export const useDemoStore = create<DemoState>((set) => ({
  enabled: true,
  toggle: () =>
    set((s) => ({ enabled: !s.enabled, played: s.enabled ? s.played : {} })),
  played: {},
  markPlayed: (key) => set((s) => ({ played: { ...s.played, [key]: true } })),
}));
