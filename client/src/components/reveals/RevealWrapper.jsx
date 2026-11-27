import { useCallback, useEffect, useRef, useState } from 'react';
import { useInView, useReducedMotion } from 'framer-motion';
import BiomassReveal from './BiomassReveal';
import HydroReveal from './HydroReveal';
import SolarReveal from './SolarReveal';
import WindReveal from './WindReveal';

const REVEALS = {
  solar: SolarReveal,
  wind: WindReveal,
  hydro: HydroReveal,
  biomass: BiomassReveal,
};

export default function RevealWrapper({ type, direction = 'ltr', children }) {
  const containerRef = useRef(null);
  const startTimerRef = useRef(null);
  const fallbackTimerRef = useRef(null);
  const inView = useInView(containerRef, { once: true, amount: 0.35 });
  const reduceMotion = useReducedMotion();
  const [started, setStarted] = useState(false);
  const [forced, setForced] = useState(false);
  const [done, setDone] = useState(false);
  const Reveal = REVEALS[type];

  if (!Reveal) throw new Error(`Unknown renewable reveal type: ${type}`);

  const finish = useCallback(() => {
    window.clearTimeout(startTimerRef.current);
    window.clearTimeout(fallbackTimerRef.current);
    setDone(true);
  }, []);

  useEffect(() => {
    if (!inView) return undefined;

    startTimerRef.current = window.setTimeout(() => setStarted(true), reduceMotion ? 0 : 1500);
    if (!reduceMotion) {
      fallbackTimerRef.current = window.setTimeout(() => {
        setStarted(true);
        setForced(true);
        setDone(true);
      }, 4500);
    }

    return () => {
      window.clearTimeout(startTimerRef.current);
      window.clearTimeout(fallbackTimerRef.current);
    };
  }, [inView, reduceMotion]);

  return (
    <div ref={containerRef} className="relative isolate overflow-x-clip" style={{ perspective: '900px' }}>
      <Reveal
        direction={direction}
        started={started}
        forced={forced}
        done={done}
        reduceMotion={reduceMotion}
        onFinish={finish}
      >
        {children}
      </Reveal>
    </div>
  );
}
