import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';

const randomBetween = (min, max) => min + Math.random() * (max - min);

function Leaf({ color = '#65a30d' }) {
  return <svg viewBox="0 0 32 32" width="100%" height="100%"><path d="M27 4C14 4 5 9 5 19c0 5 4 9 9 9C24 28 28 17 27 4Z" fill={color} /><path d="M7 27 23 9" stroke="#dcfce7" strokeWidth="1.2" /></svg>;
}

function Bud({ color }) {
  return <svg viewBox="0 0 32 32" width="100%" height="100%"><g fill={color}>{[0, 72, 144, 216, 288].map((angle) => <ellipse key={angle} cx="16" cy="8" rx="4" ry="6" transform={`rotate(${angle} 16 16)`} />)}</g><circle cx="16" cy="16" r="3" fill="#fde68a" /></svg>;
}

function createParticles(emberCount, seedCount) {
  return {
    embers: Array.from({ length: emberCount }, (_, id) => ({
      id, left: `${randomBetween(4, 96)}%`, top: `${randomBetween(45, 98)}%`, size: randomBetween(3, 8),
      drift: randomBetween(18, 60), rise: randomBetween(65, 190), delay: randomBetween(0, 0.5), duration: randomBetween(1.6, 2.2),
      color: Math.random() > 0.5 ? '#fb923c' : '#fbbf24',
    })),
    seeds: Array.from({ length: seedCount }, (_, id) => ({
      id, left: `${randomBetween(5, 95)}%`, top: `${randomBetween(5, 42)}%`, size: randomBetween(5, 10),
      drift: randomBetween(-25, 25), fall: randomBetween(65, 145), delay: randomBetween(0.3, 0.5), duration: randomBetween(1.8, 2.3),
      color: Math.random() > 0.5 ? '#a16207' : '#d4a373',
    })),
  };
}

const LEAVES = [
  { x: '5%', y: '76%', rotate: -25 }, { x: '12%', y: '60%', rotate: 35 },
  { x: '6%', y: '42%', rotate: -40 }, { x: '14%', y: '24%', rotate: 30 },
  { x: '89%', y: '72%', rotate: 25 }, { x: '82%', y: '54%', rotate: -35 },
  { x: '90%', y: '35%', rotate: 40 }, { x: '82%', y: '17%', rotate: -30 },
];

export default function BiomassReveal({ children, direction, started, forced, done, reduceMotion, onFinish }) {
  const reverse = direction === 'rtl';
  const [particles, setParticles] = useState({ embers: [], seeds: [] });
  const visible = forced || done;

  useEffect(() => {
    if (reduceMotion) return undefined;
    const small = window.matchMedia('(max-width: 639px)').matches;
    setParticles(createParticles(small ? 12 : 24, small ? 4 : 8));
    return undefined;
  }, [reduceMotion]);

  useEffect(() => {
    if (!started || reduceMotion || visible) return undefined;
    const timer = window.setTimeout(onFinish, 2800);
    return () => window.clearTimeout(timer);
  }, [onFinish, reduceMotion, started, visible]);

  const cardAnimate = reduceMotion && started
    ? { opacity: 1, x: 0, filter: 'none', scaleY: 1, clipPath: 'none', transition: { duration: 0.45, ease: 'easeOut' } }
    : visible
      ? { opacity: 1, x: 0, filter: 'none', scaleY: 1, clipPath: 'none' }
      : started
        ? { opacity: 1, x: 0, filter: 'blur(0px)', scaleY: 1, clipPath: 'inset(0% 0 0 0)', transition: { duration: 1.8, ease: 'easeOut' } }
        : { opacity: 0, x: reverse ? 16 : -16, filter: 'blur(6px)', scaleY: 0.85, clipPath: 'inset(100% 0 0 0)', transformOrigin: 'bottom center' };

  return (
    <div className="relative overflow-x-clip">
      <motion.div initial={false} animate={cardAnimate} className="relative z-10" style={{ transformOrigin: 'bottom center' }}>
        {children}
      </motion.div>

      {started && !visible && !reduceMotion && (
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-20 overflow-hidden">
          <motion.div
            className="absolute inset-0"
            style={{ background: 'radial-gradient(ellipse at 50% 100%, #f59e0b35, transparent 70%)' }}
            initial={{ opacity: 0, y: 40 }}
            animate={{ opacity: [0, 0.75, 0], y: [40, 0, -10] }}
            transition={{ duration: 2.8, ease: 'easeOut' }}
          />
          <svg className="absolute inset-0 h-full w-full" viewBox="0 0 100 400" preserveAspectRatio="none">
            {[
              'M8 405 C18 330 4 270 18 215 S12 95 28 8',
              'M14 405 C4 320 24 265 11 205 S24 90 18 20',
              'M92 405 C80 330 97 250 83 180 S92 78 72 10',
              'M86 405 C98 320 75 260 91 190 S74 90 82 22',
            ].map((path, index) => (
              <motion.path
                key={path}
                d={path}
                fill="none"
                stroke={index % 2 ? '#84cc16' : '#22c55e'}
                strokeWidth="1.2"
                strokeLinecap="round"
                initial={{ pathLength: 0, opacity: 0 }}
                animate={{ pathLength: [0, 1], opacity: [0, 0.9, 0.8] }}
                transition={{ duration: 1.4, delay: index * 0.08, ease: 'easeOut' }}
              />
            ))}
          </svg>
          {LEAVES.map((leaf, index) => (
            <motion.span
              key={`leaf-${index}`}
              className="absolute h-5 w-5 will-change-transform"
              style={{ left: leaf.x, top: leaf.y, transformOrigin: index % 2 ? '0% 100%' : '100% 100%' }}
              initial={{ opacity: 0, scale: 0, rotate: leaf.rotate - 35 }}
              animate={{ opacity: 1, scale: 1, rotate: [leaf.rotate, leaf.rotate + 5, leaf.rotate - 4, leaf.rotate] }}
              transition={{ opacity: { delay: 0.5 + index * 0.12 }, scale: { type: 'spring', stiffness: 260, damping: 12, delay: 0.5 + index * 0.12 }, rotate: { delay: 1.9, duration: 0.8 } }}
            >
              <Leaf color={index % 3 === 0 ? '#84cc16' : '#4ade80'} />
            </motion.span>
          ))}
          {[0, 1, 2].map((index) => (
            <motion.span key={`bud-${index}`} className="absolute h-5 w-5" style={{ left: index === 1 ? '80%' : `${8 + index * 4}%`, top: `${7 + index * 4}%` }} initial={{ scale: 0, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: 'spring', delay: 1.3 + index * 0.16 }}>
              <Bud color={index % 2 ? '#f9a8d4' : '#fde68a'} />
            </motion.span>
          ))}
          {particles.embers.map((ember) => (
            <motion.span
              key={`ember-${ember.id}`}
              className="absolute rounded-full will-change-transform"
              style={{ left: ember.left, top: ember.top, width: ember.size, height: ember.size, backgroundColor: ember.color, boxShadow: `0 0 12px ${ember.color}` }}
              initial={{ opacity: 0, scale: 1 }}
              animate={{ opacity: [0, 0.95, 0], scale: [1, 0.7, 0.1], y: -ember.rise, x: [0, ember.drift, -ember.drift / 2] }}
              transition={{ duration: ember.duration, delay: ember.delay, ease: 'easeOut' }}
            />
          ))}
          {particles.seeds.map((seed) => (
            <motion.span
              key={`seed-${seed.id}`}
              className="absolute rounded-full will-change-transform"
              style={{ left: seed.left, top: seed.top, width: seed.size * 1.7, height: seed.size, backgroundColor: seed.color }}
              initial={{ opacity: 0, rotate: 0 }}
              animate={{ opacity: [0, 0.85, 0], rotate: 360, y: seed.fall, x: seed.drift }}
              transition={{ duration: seed.duration, delay: seed.delay, ease: 'easeInOut' }}
            />
          ))}
        </div>
      )}
    </div>
  );
}
