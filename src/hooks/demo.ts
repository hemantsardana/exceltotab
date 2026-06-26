import { useCallback, useEffect, useRef, useState } from "react";
import { useDemoStore } from "@/store/demo";

/**
 * A self-contained fake progress bar: `play(durationMs, onDone)` animates
 * `progress` 0→1 over `durationMs` (via requestAnimationFrame) and then calls
 * `onDone`. Used to make demo-mode steps look like they're processing live.
 */
export function useFakeProgress() {
  const [progress, setProgress] = useState(0);
  const [playing, setPlaying] = useState(false);
  const raf = useRef<number | undefined>(undefined);

  useEffect(() => () => {
    if (raf.current) cancelAnimationFrame(raf.current);
  }, []);

  const play = useCallback((durationMs: number, onDone?: () => void) => {
    setPlaying(true);
    setProgress(0);
    const start = performance.now();
    const tick = () => {
      const t = Math.min(1, (performance.now() - start) / durationMs);
      setProgress(t);
      if (t < 1) {
        raf.current = requestAnimationFrame(tick);
      } else {
        setPlaying(false);
        onDone?.();
      }
    };
    raf.current = requestAnimationFrame(tick);
  }, []);

  return { progress, playing, play };
}

/**
 * Drives one step's demo behaviour. When demo mode is on and the step already
 * has data (a history workbook), `trigger()` plays a fake progress bar for
 * `durationMs` and then reveals the stored result; otherwise it runs the real
 * action. `revealed` gates the results UI, `playing`/`progress` drive the bar.
 */
export function useDemoStep(
  workbookId: number,
  step: string,
  opts: { hasData: boolean; durationMs: number; realRun: () => void },
) {
  const enabled = useDemoStore((s) => s.enabled);
  const played = useDemoStore((s) => !!s.played[`${workbookId}:${step}`]);
  const markPlayed = useDemoStore((s) => s.markPlayed);
  const key = `${workbookId}:${step}`;
  const { progress, playing, play } = useFakeProgress();

  const demoReplay = enabled && opts.hasData;
  const revealed = !demoReplay || played;

  const realRun = opts.realRun;
  const durationMs = opts.durationMs;

  const trigger = useCallback(() => {
    if (!(enabled && opts.hasData)) {
      realRun();
      return;
    }
    play(durationMs, () => markPlayed(key));
  }, [enabled, opts.hasData, realRun, durationMs, play, markPlayed, key]);

  return { demoReplay, revealed, playing, progress, trigger };
}
