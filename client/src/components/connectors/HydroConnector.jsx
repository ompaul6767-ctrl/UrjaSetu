import { motion } from 'framer-motion';
import { ConnectorPath, PathMover } from './utils';

export default function HydroConnector({ d, end, color, entered, active, delay, onArrive, reducedMotion }) {
  const id = `hydro-stream-${Math.round(end.x)}-${Math.round(end.y)}`;

  return (
    <g>
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity="0.55" />
          <stop offset="100%" stopColor={color} />
        </linearGradient>
      </defs>
      <ConnectorPath d={d} color={`url(#${id})`} entered={entered} delay={delay} width={3} reducedMotion={reducedMotion} />
      <motion.path
        d={d}
        fill="none"
        stroke={color}
        strokeWidth="1.2"
        strokeDasharray="5 13"
        strokeLinecap="round"
        opacity="0.7"
        initial={reducedMotion ? false : { pathLength: 0 }}
        animate={{ pathLength: reducedMotion ? 1 : entered ? 1 : 0, strokeDashoffset: active ? [0, -54] : 0 }}
        transition={{
          pathLength: { duration: reducedMotion ? 0 : 1.2, delay, ease: 'easeInOut' },
          strokeDashoffset: { duration: 0.7, repeat: active ? Infinity : 0, ease: 'linear' },
        }}
      />
      {active && [0, 1, 2, 3, 4, 5].map((drop) => (
        <PathMover key={`drop-${drop}`} d={d} color={color} active={active} duration={2.5} delay={drop * 0.34} onArrive={onArrive}>
          <path d="M 0 -4 C 4 1 4 4 0 5 C -4 4 -4 1 0 -4 Z" fill={color} stroke={color} strokeWidth="0.6" />
        </PathMover>
      ))}
      {active && [0, 1, 2, 3, 4].map((bubble) => (
        <PathMover key={`bubble-${bubble}`} d={d} color="#cffafe" active={active} duration={3.2} delay={bubble * 0.47} onArrive={onArrive}>
          <motion.circle
            r={bubble % 2 ? 1.8 : 2.5}
            fill="none"
            stroke={color}
            strokeWidth="1"
            animate={{ y: [0, -3, 0, 3, 0] }}
            transition={{ duration: 1.2, repeat: Infinity, ease: 'easeInOut' }}
          />
        </PathMover>
      ))}
      <motion.circle
        cx={end.x}
        cy={end.y}
        r="2"
        fill="none"
        stroke={color}
        strokeWidth="1.5"
        animate={active ? { scale: [0, 2], opacity: [0.5, 0] } : { scale: 0, opacity: 0 }}
        transition={{ duration: 1.4, repeat: active ? Infinity : 0, ease: 'easeOut' }}
      />
    </g>
  );
}
