import { motion } from 'framer-motion';
import { ConnectorPath, PathMover, pointAlongCurve } from './utils';

export default function SolarConnector({ d, start, end, color, entered, active, delay, onArrive, reducedMotion }) {
  const id = `solar-glow-${Math.round(start.x)}-${Math.round(start.y)}`;

  return (
    <g>
      <defs>
        <linearGradient id={`${id}-beam`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={color} />
          <stop offset="100%" stopColor={color} stopOpacity="0.18" />
        </linearGradient>
        <filter id={`${id}-blur`} x="-40%" y="-40%" width="180%" height="180%">
          <feGaussianBlur stdDeviation="3" />
        </filter>
      </defs>
      <motion.path
        d={d}
        fill="none"
        stroke={color}
        strokeWidth="8"
        opacity="0.38"
        filter={`url(#${id}-blur)`}
        initial={reducedMotion ? false : { pathLength: 0 }}
        animate={{ pathLength: reducedMotion ? 1 : entered ? 1 : 0 }}
        transition={{ pathLength: { duration: reducedMotion ? 0 : 1.2, delay, ease: 'easeInOut' } }}
      />
      <ConnectorPath d={d} color={`url(#${id}-beam)`} entered={entered} delay={delay} width={4} reducedMotion={reducedMotion} />
      {active && [0, 1, 2, 3, 4, 5].map((particle) => (
        <PathMover key={particle} d={d} color={color} active={active} duration={1.8} delay={particle * 0.3} onArrive={onArrive}>
          <circle r="2" fill={color} filter={`url(#${id}-blur)`} />
        </PathMover>
      ))}
      {[0, 1, 2, 3].map((sparkle) => {
        const point = pointAlongCurve(start, end, 0.2 + sparkle * 0.19);
        const x = point.x + (sparkle % 2 ? 10 : -10);
        const y = point.y - 9;
        return (
          <motion.path
            key={sparkle}
            d={`M ${x} ${y - 4} L ${x + 1} ${y - 1} L ${x + 4} ${y} L ${x + 1} ${y + 1} L ${x} ${y + 4} L ${x - 1} ${y + 1} L ${x - 4} ${y} L ${x - 1} ${y - 1} Z`}
            fill={color}
            initial={reducedMotion ? false : { opacity: 0.25, scale: 0.65 }}
            animate={reducedMotion ? { opacity: 0.55, scale: 1 } : active ? { opacity: [0.2, 0.9, 0.2], scale: [0.65, 1, 0.65] } : { opacity: 0.55, scale: 1 }}
            transition={reducedMotion ? { duration: 0 } : { duration: 1.8, delay: sparkle * 0.28, repeat: active ? Infinity : 0 }}
          />
        );
      })}
      <g transform={`translate(${start.x} ${start.y + 6})`}>
        <circle r="5" fill="#020617" stroke={color} strokeWidth="1.5" />
        <motion.g
          transformOrigin="0px 0px"
          animate={active ? { rotate: 360 } : { rotate: 0 }}
          transition={{ duration: 12, repeat: active ? Infinity : 0, ease: 'linear' }}
          stroke={color}
          strokeWidth="1.5"
          strokeLinecap="round"
        >
          {[0, 60, 120].map((angle) => (
            <path key={angle} transform={`rotate(${angle})`} d="M 0 -8 V -6" />
          ))}
          {[0, 60, 120].map((angle) => (
            <path key={`opposite-${angle}`} transform={`rotate(${angle + 180})`} d="M 0 -8 V -6" />
          ))}
        </motion.g>
      </g>
    </g>
  );
}
