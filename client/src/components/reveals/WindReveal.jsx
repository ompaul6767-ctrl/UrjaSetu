import { useEffect, useMemo } from 'react';
import { animate, motion, useMotionValue, useTransform } from 'framer-motion';

const PATHS = [
  'M -30 38 C 170 8 205 72 410 42 S 700 14 900 48 S 1080 66 1230 28',
  'M -30 74 C 115 42 250 102 430 68 S 720 50 900 82 S 1090 94 1230 62',
  'M -30 112 C 130 82 260 140 470 106 S 720 92 925 122 S 1080 132 1230 96',
  'M -30 148 C 145 116 280 178 470 144 S 740 128 930 160 S 1080 170 1230 132',
  'M -30 184 C 135 154 280 212 470 180 S 730 164 920 196 S 1080 204 1230 170',
  'M -30 220 C 140 190 280 246 470 216 S 730 200 930 230 S 1090 240 1230 206',
  'M -30 256 C 150 224 290 282 480 252 S 740 236 930 266 S 1080 274 1230 242',
];
const randomBetween = (min, max) => min + Math.random() * (max - min);

function Leaf({ color }) {
  return <svg viewBox="0 0 32 32" width="100%" height="100%"><path d="M27 4C14 4 5 9 5 19c0 5 4 9 9 9C24 28 28 17 27 4Z" fill={color} /><path d="M7 27 23 9" stroke="#fff" strokeWidth="1.2" /></svg>;
}
function Flower({ color }) {
  return <svg viewBox="0 0 32 32" width="100%" height="100%"><g fill={color}>{[0, 72, 144, 216, 288].map((angle) => <ellipse key={angle} cx="16" cy="8" rx="4" ry="6" transform={`rotate(${angle} 16 16)`} />)}</g><circle cx="16" cy="16" r="3" fill="#fde68a" /></svg>;
}
function Twig({ color }) {
  return <svg viewBox="0 0 32 32" width="100%" height="100%"><path d="M5 25 27 7M14 18l-2-8m8 1 6 2" fill="none" stroke={color} strokeWidth="2.4" strokeLinecap="round" /></svg>;
}
function Petal({ color }) {
  return <svg viewBox="0 0 32 32" width="100%" height="100%"><path d="M16 3C25 8 28 17 16 29 4 17 7 8 16 3Z" fill={color} /></svg>;
}

function createParticles(count, distance) {
  return Array.from({ length: count }, (_, id) => {
    const type = id >= count - 3 ? 'petal' : Math.random() < 0.4 ? 'leaf' : Math.random() < 0.5 ? 'flower' : 'twig';
    const colors = type === 'leaf' ? ['#65a30d', '#22c55e', '#84cc16', '#f59e0b'] : ['#f9a8d4', '#fff7ed', '#fde68a'];
    return {
      id, type, color: type === 'twig' ? '#a16207' : colors[Math.floor(Math.random() * colors.length)],
      top: `${randomBetween(3, 97)}%`, size: randomBetween(10, 34), depth: randomBetween(0.25, 1),
      duration: randomBetween(1.6, 2.8), delay: id >= count - 4 ? randomBetween(0.1, 0.2) : randomBetween(0, 0.1),
      spin: (Math.random() < 0.5 ? -1 : 1) * randomBetween(360, 1080), distance,
    };
  });
}

export default function WindReveal({ children, direction, started, done, playKey, reduceMotion, onFinish }) {
  const reverse = direction === 'rtl';
  const progress = useMotionValue(0);
  const progressVariable = useTransform(progress, (value) => `${value}%`);
  const { particles, distance } = useMemo(() => {
    if (reduceMotion) return { particles: [], distance: 0 };
    const width = typeof document === 'undefined' ? 0 : document.documentElement.clientWidth;
    const small = typeof window !== 'undefined' && window.matchMedia('(max-width: 639px)').matches;
    return {
      particles: createParticles(small ? 11 : 24, width),
      distance: width,
    };
  }, [playKey, reduceMotion]);
  const visible = done;

  useEffect(() => {
    if (!started || reduceMotion || visible) return undefined;
    const animation = animate(progress, 130, { duration: 1.4, ease: 'easeOut' });
    const timer = window.setTimeout(onFinish, 3000);
    return () => {
      animation.stop();
      window.clearTimeout(timer);
    };
  }, [onFinish, progress, reduceMotion, started, visible]);

  const cardAnimate = reduceMotion && started
    ? { opacity: 1, x: 0, filter: 'none', transition: { duration: 0.45, ease: 'easeOut' } }
    : visible
      ? { opacity: 1, x: 0, filter: 'none', rotate: 0 }
      : started
        ? { opacity: 1, x: 0, filter: 'blur(0px)', rotate: [1.2, -0.8, 0.4, 0], transition: { duration: 1.4, rotate: { delay: 1.4, duration: 0.8 } } }
        : { opacity: 0, x: reverse ? 60 : -60, filter: 'blur(10px)' };
  const maskImage = visible || reduceMotion
    ? 'none'
    : `linear-gradient(to ${reverse ? 'left' : 'right'}, #000 calc(var(--reveal) - 25%), transparent var(--reveal))`;

  return (
    <div className="relative overflow-x-clip">
      <motion.div
        initial={false}
        animate={cardAnimate}
        className="relative z-10"
        style={{ '--reveal': progressVariable, maskImage, WebkitMaskImage: maskImage, transformOrigin: reverse ? 'left center' : 'right center' }}
      >
        {children}
      </motion.div>
      {started && !visible && !reduceMotion && (
        <>
          <motion.div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-0"
            style={{ background: `radial-gradient(ellipse at ${reverse ? 'right' : 'left'} center, #06b6d420, transparent 70%)` }}
            animate={{ opacity: [0, 0.55, 0] }}
            transition={{ duration: 1.4 }}
          />
          <svg aria-hidden="true" viewBox="0 0 1200 300" preserveAspectRatio="none" className="pointer-events-none absolute inset-0 z-20 h-full w-full" style={{ transform: reverse ? 'scaleX(-1)' : undefined }}>
            {PATHS.map((path, index) => (
              <motion.path key={path} d={path} fill="none" stroke="#a5f3fc" strokeWidth={index % 3 === 0 ? 2 : 1.2} strokeLinecap="round" initial={{ pathLength: 0, opacity: 0 }} animate={{ pathLength: [0, 1], pathOffset: [0, 1], opacity: [0, 0.15 + (index % 4) * 0.08, 0] }} transition={{ duration: 1.1, delay: index * 0.05, ease: 'easeOut' }} />
            ))}
          </svg>
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-30 overflow-hidden">
            {particles.map((particle) => (
              <motion.div
                key={particle.id}
                className="absolute will-change-transform"
                style={{ top: particle.top, left: reverse ? undefined : -particle.size, right: reverse ? -particle.size : undefined, width: particle.size, height: particle.size, opacity: particle.depth * 0.8, filter: particle.depth < 0.45 ? 'blur(1px)' : 'blur(0px)', transformStyle: 'preserve-3d' }}
                initial={{ x: 0, y: 0, rotate: 0, rotateY: 0 }}
                animate={{ x: reverse ? -(distance + particle.size * 2) : distance + particle.size * 2, y: [0, -40, 20, -30, 10], rotate: particle.spin, ...(particle.type !== 'twig' ? { rotateY: [0, 180, -150, 0], scaleX: [1, -0.3, 0.8, 1] } : {}) }}
                transition={{ duration: particle.duration, delay: particle.delay, ease: 'linear', y: { duration: particle.duration, ease: 'easeInOut' }, rotateY: { duration: particle.duration }, scaleX: { duration: particle.duration } }}
              >
                {particle.type === 'leaf' ? <Leaf color={particle.color} /> : particle.type === 'twig' ? <Twig color={particle.color} /> : particle.type === 'petal' ? <Petal color={particle.color} /> : <Flower color={particle.color} />}
              </motion.div>
            ))}
            {[0, 1, 2].map((index) => (
              <motion.div key={`tail-${index}`} className="absolute will-change-transform" style={{ top: `${46 + index * 4}%`, left: reverse ? '8%' : '84%', width: 15 + index * 3, height: 15 + index * 3 }} initial={{ opacity: 0, y: 0 }} animate={{ opacity: [0, 0.75, 0], y: [0, 0, 48], rotate: [0, 100] }}               transition={{ duration: 0.8, delay: 2 + index * 0.06 }}>
                <Petal color={['#f9a8d4', '#fff7ed', '#fde68a'][index]} />
              </motion.div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
