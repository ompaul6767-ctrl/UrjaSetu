import { useEffect, useState } from 'react';
import { animate, motion, useMotionValue, useTransform } from 'framer-motion';

const randomBetween = (min, max) => min + Math.random() * (max - min);

function Sparkle() {
  return <svg viewBox="0 0 12 12" width="100%" height="100%"><path d="M6 0 7.4 4.6 12 6 7.4 7.4 6 12 4.6 7.4 0 6 4.6 4.6Z" fill="currentColor" /></svg>;
}

function createMotes(count) {
  return Array.from({ length: count }, (_, id) => ({
    id,
    left: `${randomBetween(5, 95)}%`,
    top: `${randomBetween(10, 95)}%`,
    size: randomBetween(4, 9),
    drift: randomBetween(25, 100),
    duration: randomBetween(1.6, 2.2),
    delay: randomBetween(0, 0.4),
  }));
}

export default function SolarReveal({ children, direction, started, forced, done, reduceMotion, onFinish }) {
  const reverse = direction === 'rtl';
  const radius = useMotionValue(0);
  const radiusVariable = useTransform(radius, (value) => `${value}%`);
  const [motes, setMotes] = useState([]);
  const visible = forced || done;
  const corner = `${reverse ? '100%' : '0%'} 0%`;

  useEffect(() => {
    if (reduceMotion) return undefined;
    setMotes(createMotes(window.matchMedia('(max-width: 639px)').matches ? 12 : 24));
    return undefined;
  }, [reduceMotion]);

  useEffect(() => {
    if (!started || reduceMotion || visible) return undefined;
    const radiusAnimation = animate(radius, 150, { duration: 2.6, ease: 'easeOut' });
    const timer = window.setTimeout(onFinish, 2800);
    return () => {
      radiusAnimation.stop();
      window.clearTimeout(timer);
    };
  }, [onFinish, radius, reduceMotion, started, visible]);

  const cardAnimate = reduceMotion && started
    ? { opacity: 1, x: 0, filter: 'none', transition: { duration: 0.45, ease: 'easeOut' } }
    : visible
      ? { opacity: 1, x: 0, filter: 'none' }
      : started
        ? { opacity: 1, x: 0, filter: ['brightness(2.2) saturate(1.4) blur(6px)', 'brightness(1) saturate(1) blur(0px)'], transition: { duration: 2.6, ease: 'easeOut' } }
        : { opacity: 0, x: reverse ? 16 : -16, filter: 'brightness(2.2) saturate(1.4) blur(6px)' };
  const maskImage = visible || reduceMotion
    ? 'none'
    : `radial-gradient(circle at ${corner}, #000 var(--sun-radius), transparent calc(var(--sun-radius) + 20%))`;

  return (
    <div className="relative overflow-x-clip">
      <motion.div
        initial={false}
        animate={cardAnimate}
        className="relative z-10"
        style={{ '--sun-radius': radiusVariable, maskImage, WebkitMaskImage: maskImage }}
      >
        {children}
      </motion.div>

      {started && !visible && !reduceMotion && (
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-20 overflow-hidden">
          {[...Array(12)].map((_, index) => (
            <motion.span
              key={`ray-${index}`}
              className="absolute left-0 top-0 h-0.5 w-[58%] origin-left bg-gradient-to-r from-amber-100/80 via-amber-300/30 to-transparent"
              style={{ left: reverse ? undefined : '3%', right: reverse ? '3%' : undefined, top: '8%', transformOrigin: reverse ? '100% 50%' : '0% 50%' }}
              initial={{ opacity: 0, rotate: index * 30 }}
              animate={{ opacity: [0, 0.5, 0], rotate: [index * 30, index * 30 + (reverse ? -12 : 12)] }}
              transition={{ duration: 2.2, delay: index * 0.03, ease: 'easeInOut' }}
            />
          ))}
          <motion.div
            className="absolute -top-20 h-64 w-64 rounded-full"
            style={{
              left: reverse ? undefined : '-5rem',
              right: reverse ? '-5rem' : undefined,
              background: 'radial-gradient(circle, #fef3c7 0%, #fbbf24 38%, #f97316 68%, transparent 76%)',
            }}
            initial={{ opacity: 0, scale: 0.2, y: 45 }}
            animate={{ opacity: [0, 0.95, 0.45], scale: [0.2, 1.15, 1.3], y: [45, 0, -8] }}
            transition={{ duration: 2.6, ease: 'easeOut' }}
          />
          {[0, 1, 2, 3].map((index) => (
            <motion.span
              key={`flare-${index}`}
              className={`absolute ${index === 3 ? 'h-5 w-5' : 'h-3 w-3'} rounded-full bg-amber-100/60 blur-[1px]`}
              style={{ left: reverse ? undefined : `${10 + index * 11}%`, right: reverse ? `${10 + index * 11}%` : undefined, top: `${12 + index * 9}%`, clipPath: index === 3 ? 'polygon(50% 0, 100% 25%, 100% 75%, 50% 100%, 0 75%, 0 25%)' : undefined }}
              initial={{ opacity: 0, x: 0, y: 0, scale: 0.4 }}
              animate={{ opacity: [0, 0.7, 0], x: reverse ? -65 - index * 14 : 65 + index * 14, y: 80 + index * 12, scale: [0.4, 1, 0.7] }}
              transition={{ duration: 2.2, delay: 0.2 + index * 0.05, ease: 'easeOut' }}
            />
          ))}
          {motes.map((mote) => (
            <motion.span
              key={mote.id}
              className="absolute text-amber-200"
              style={{ left: mote.left, top: mote.top, width: mote.size, height: mote.size }}
              initial={{ opacity: 0, scale: 0 }}
              animate={{ opacity: [0, 1, 0], scale: [0, 1, 0.2], y: -mote.drift, x: reverse ? -mote.drift * 0.2 : mote.drift * 0.2 }}
              transition={{ duration: mote.duration, delay: mote.delay, ease: 'easeOut' }}
            >
              <Sparkle />
            </motion.span>
          ))}
          <motion.div
            className="absolute inset-0 rounded-3xl border border-amber-300"
            initial={{ opacity: 0 }}
            animate={{ opacity: [0, 0, 0.65, 0] }}
            transition={{ duration: 2.8, times: [0, 0.78, 0.9, 1] }}
          />
        </div>
      )}
    </div>
  );
}
