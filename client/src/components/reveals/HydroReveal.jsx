import { useEffect, useState } from 'react';
import { animate, motion, useMotionValue, useTransform } from 'framer-motion';

const randomBetween = (min, max) => min + Math.random() * (max - min);
const waveSvg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 200" preserveAspectRatio="none"><path fill="white" d="M0 104 Q12 92 25 103 T50 100 T75 104 T100 98 V200 H0Z"/></svg>';
const waveMask = `url("data:image/svg+xml,${encodeURIComponent(waveSvg)}")`;

function Droplet() {
  return <svg viewBox="0 0 24 30" width="100%" height="100%"><path d="M12 1C9 7 3 14 3 19a9 9 0 0 0 18 0c0-5-6-12-9-18Z" fill="currentColor" /></svg>;
}

function createParticles(dropCount, bubbleCount) {
  return {
    drops: Array.from({ length: dropCount }, (_, id) => ({
      id, left: `${randomBetween(8, 92)}%`, top: `${randomBetween(64, 96)}%`, size: randomBetween(7, 17),
      x: randomBetween(-100, 100), rise: randomBetween(35, 100), delay: randomBetween(0, 0.6), duration: randomBetween(1.2, 1.9),
    })),
    bubbles: Array.from({ length: bubbleCount }, (_, id) => ({
      id, left: `${randomBetween(5, 95)}%`, top: `${randomBetween(70, 98)}%`, size: randomBetween(5, 13),
      rise: randomBetween(55, 180), drift: randomBetween(-18, 18), delay: randomBetween(0.1, 0.8), duration: randomBetween(1.4, 2),
    })),
  };
}

export default function HydroReveal({ children, direction, started, forced, done, reduceMotion, onFinish }) {
  const reverse = direction === 'rtl';
  const waterProgress = useMotionValue(0);
  const maskPosition = useTransform(waterProgress, (value) => `${value}%`);
  const [particles, setParticles] = useState({ drops: [], bubbles: [] });
  const visible = forced || done;

  useEffect(() => {
    if (reduceMotion) return undefined;
    const small = window.matchMedia('(max-width: 639px)').matches;
    setParticles(createParticles(small ? 11 : 22, small ? 5 : 9));
    return undefined;
  }, [reduceMotion]);

  useEffect(() => {
    if (!started || reduceMotion || visible) return undefined;
    const maskAnimation = animate(waterProgress, 120, { duration: 2.4, ease: 'easeOut' });
    const timer = window.setTimeout(onFinish, 2800);
    return () => {
      maskAnimation.stop();
      window.clearTimeout(timer);
    };
  }, [onFinish, reduceMotion, started, visible, waterProgress]);

  const cardAnimate = reduceMotion && started
    ? { opacity: 1, x: 0, filter: 'none', skewX: 0, transition: { duration: 0.45, ease: 'easeOut' } }
    : visible
      ? { opacity: 1, x: 0, filter: 'none', skewX: 0 }
      : started
        ? { opacity: 1, x: 0, filter: ['blur(8px)', 'blur(0px)'], skewX: [2, 0], transition: { duration: 1.8, ease: 'easeOut' } }
        : { opacity: 0, x: reverse ? 16 : -16, filter: 'blur(8px)', skewX: 2 };

  return (
    <div className="relative overflow-x-clip">
      <motion.div
        initial={false}
        animate={cardAnimate}
        className="relative z-10"
        style={{
          maskImage: visible || reduceMotion ? 'none' : waveMask,
          WebkitMaskImage: visible || reduceMotion ? 'none' : waveMask,
          maskSize: '100% 200%',
          WebkitMaskSize: '100% 200%',
          maskRepeat: 'no-repeat',
          WebkitMaskRepeat: 'no-repeat',
          '--water-position': maskPosition,
          maskPosition: '0% var(--water-position)',
          WebkitMaskPosition: '0% var(--water-position)',
        }}
      >
        {children}
      </motion.div>

      {started && !visible && !reduceMotion && (
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-20 overflow-hidden">
          {[0, 1, 2].map((index) => (
            <motion.svg
              key={`wave-${index}`}
              viewBox="0 0 1600 300"
              preserveAspectRatio="none"
              className="absolute bottom-0 h-3/4 w-[200%]"
              style={{ opacity: [0.58, 0.38, 0.25][index] }}
              initial={{ y: '100%' }}
              animate={{ y: ['100%', '-20%', '100%'] }}
              transition={{ duration: 2.55, delay: index * 0.08, ease: 'easeInOut' }}
            >
              <motion.g animate={{ x: ['0%', '-50%'] }} transition={{ duration: 3.2, repeat: Infinity, ease: 'linear' }}>
                <path d="M0 135 Q100 85 200 135 T400 135 T600 135 T800 135 T1000 135 T1200 135 T1400 135 T1600 135 V300 H0Z" fill={index === 0 ? '#38bdf8' : index === 1 ? '#22d3ee' : '#0ea5e9'} />
              </motion.g>
            </motion.svg>
          ))}
          {particles.drops.map((drop) => (
            <motion.span
              key={`drop-${drop.id}`}
              className="absolute text-cyan-100 will-change-transform"
              style={{ left: drop.left, top: drop.top, width: drop.size, height: drop.size * 1.25 }}
              initial={{ opacity: 0, scale: 0.3 }}
              animate={{ opacity: [0, 0.85, 0], scale: [0.3, 1, 0.5], x: [0, drop.x], y: [0, -drop.rise, 8] }}
              transition={{ duration: drop.duration, delay: drop.delay, ease: 'easeOut' }}
            >
              <Droplet />
            </motion.span>
          ))}
          {particles.bubbles.map((bubble) => (
            <motion.span
              key={`bubble-${bubble.id}`}
              className="absolute rounded-full border border-cyan-100/70 bg-cyan-200/20 will-change-transform"
              style={{ left: bubble.left, top: bubble.top, width: bubble.size, height: bubble.size }}
              initial={{ opacity: 0, y: 0 }}
              animate={{ opacity: [0, 0.65, 0], y: -bubble.rise, x: [0, bubble.drift, -bubble.drift / 2] }}
              transition={{ duration: bubble.duration, delay: bubble.delay, ease: 'easeOut' }}
            />
          ))}
          {[0, 1, 2].map((index) => (
            <motion.span
              key={`ripple-${index}`}
              className="absolute h-10 w-10 rounded-full border border-cyan-100/80"
              style={{ top: '9%', left: reverse ? '56%' : '10%' }}
              initial={{ opacity: 0, scale: 0 }}
              animate={{ opacity: [0, 0.5, 0], scale: [0, 2.5, 2.5] }}
              transition={{ duration: 0.8, delay: 1.7 + index * 0.08, ease: 'easeOut' }}
            />
          ))}
          <motion.span
            className="absolute inset-y-0 left-0 w-1/4 bg-gradient-to-r from-transparent via-white/20 to-transparent"
            initial={{ x: '-120%' }}
            animate={{ x: '520%' }}
            transition={{ duration: 1.1, delay: 1.55, ease: 'easeInOut' }}
          />
        </div>
      )}
    </div>
  );
}
