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
  const wasInViewRef = useRef(false);
  const inView = useInView(containerRef, { amount: 0.35 });
  const inResetZone = useInView(containerRef, { amount: 0, margin: '-10% 0px' });
  const reduceMotion = useReducedMotion();
  const reduceMotionRef = useRef(reduceMotion);
  const [playKey, setPlayKey] = useState(0);
  const [started, setStarted] = useState(false);
  const [done, setDone] = useState(false);
  const Reveal = REVEALS[type];

  if (!Reveal) throw new Error(`Unknown renewable reveal type: ${type}`);

  const finish = useCallback(() => {
    window.clearTimeout(startTimerRef.current);
    window.clearTimeout(fallbackTimerRef.current);
    setDone(true);
  }, []);

  useEffect(() => {
    reduceMotionRef.current = reduceMotion;
  }, [reduceMotion]);

  useEffect(() => {
    if (inView && !wasInViewRef.current) {
      setPlayKey((key) => key + 1);
      setStarted(false);
      setDone(false);
      startTimerRef.current = window.setTimeout(() => {
        setStarted(true);
        if (reduceMotionRef.current) setDone(true);
      }, reduceMotionRef.current ? 0 : 300);
    }
    wasInViewRef.current = inView;

    return () => {
      window.clearTimeout(startTimerRef.current);
    };
  }, [inView]);

  useEffect(() => {
    if (!inResetZone) {
      window.clearTimeout(startTimerRef.current);
      window.clearTimeout(fallbackTimerRef.current);
      setStarted(false);
      setDone(false);
    }
  }, [inResetZone]);

  useEffect(() => {
    if (!inView || playKey === 0 || done) return undefined;

    fallbackTimerRef.current = window.setTimeout(() => {
      if (inView) {
        setStarted(true);
        setDone(true);
      }
    }, 4500);

    return () => window.clearTimeout(fallbackTimerRef.current);
  }, [done, inView, playKey]);

  return (
    <div ref={containerRef} className="relative isolate overflow-x-clip" style={{ perspective: '900px' }}>
      <Reveal
        key={playKey}
        direction={direction}
        started={started}
        done={done}
        playKey={playKey}
        reduceMotion={reduceMotion}
        onFinish={finish}
      >
        {children}
      </Reveal>
    </div>
  );
}
