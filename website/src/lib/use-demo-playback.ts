import { useEffect, useState } from 'react';
import { routines } from './demo-recipes';

export type PlaybackStatus = 'idle' | 'running' | 'paused' | 'complete' | 'cancelled';

export function useDemoPlayback(initial = 0) {
  const [choice, setChoice] = useState(initial);
  const [step, setStep] = useState(-1);
  const [status, setStatus] = useState<PlaybackStatus>('idle');
  const recipe = routines[choice];
  useEffect(() => {
    if (status !== 'running') return;
    const timer = setTimeout(() => {
      const next = step + 1;
      setStep(next);
      if (next >= recipe.steps.length - 1) setStatus('complete');
    }, 850);
    return () => clearTimeout(timer);
  }, [status, step, choice, recipe.steps.length]);
  const select = (next: number) => { setChoice(next); setStep(-1); setStatus('idle'); };
  const run = (next = choice) => { setChoice(next); setStep(-1); setStatus('running'); };
  const reset = () => { setStep(-1); setStatus('idle'); };
  return { choice, recipe, step, status, select, run, reset,
    pause: () => setStatus('paused'), resume: () => setStatus('running'),
    cancel: () => setStatus('cancelled'), progress: Math.max(0, (step + 1) / recipe.steps.length * 100) };
}
