import { motion } from 'framer-motion';
import { ConnectorPath, PathMover, pointAlongCurve } from './utils';

export default function WindConnector({ d, start, end, color, entered, active, delay, onArrive, reducedMotion }) {
  return (
    <g>
      <ConnectorPath d={d} color={color} entered={entered} delay={delay} width={1} reducedMotion={reducedMotion} />
      {[{ y: -6, opacity: 0.5 }, { y: 0, opacity: 0.8 }, { y: 6, opacity: 0.5 }].map(({ y, opacity }) => (
        <motion.path
          key={y}
          d={d}
          transform={`translate(0 ${y})`}
          fill="none"
          stroke={color}
          strokeWidth="1.5"
          strokeDasharray="17 12"
          strokeLinecap="round"
          opacity={opacity}
          initial={reducedMotion ? false : { pathLength: 0 }}
          animate={{ pathLength: reducedMotion ? 1 : entered ? 1 : 0, strokeDashoffset: active ? [0, -58] : 0 }}
          transition={{
            pathLength: { duration: reducedMotion ? 0 : 1.2, delay, ease: 'easeInOut' },
            strokeDashoffset: { duration: 1.4, repeat: active ? Infinity : 0, ease: 'linear' },
          }}
        />
      ))}
      {active && [0, 1, 2, 3, 4].map((leaf) => (
        <PathMover key={leaf} d={d} color={color} active={active} duration={3.1} delay={leaf * 0.42} onArrive={onArrive}>
          <motion.path
            d="M 0 0 C 3 -5 9 -5 12 0 C 8 5 3 5 0 0 Z"
            fill={color}
            stroke="#e0f2fe"
            strokeWidth="0.6"
            animate={{ scaleX: [1, -0.75, 1], rotate: [0, 18, 0] }}
            transition={{ duration: 1.4, repeat: Infinity, ease: 'easeInOut' }}
          />
        </PathMover>
      ))}
      {[0, 1].map((curl) => (
        (() => {
          const point = pointAlongCurve(start, end, curl ? 0.68 : 0.38);
          return (
            <motion.path
              key={curl}
              d={curl === 0 ? 'M 0 0 C 8 -8 16 8 8 8 C 3 8 4 2 8 3' : 'M 0 0 C -8 -7 -14 7 -6 8 C -1 8 -2 2 -6 3'}
              transform={`translate(${point.x} ${point.y})`}
              fill="none"
              stroke={color}
              strokeWidth="1.4"
              initial={{ opacity: 0 }}
              animate={active ? { opacity: [0, 0.7, 0], scale: [0.8, 1.1, 0.8] } : { opacity: 0 }}
              transition={{ duration: 2.8, delay: curl * 1.1, repeat: active ? Infinity : 0 }}
            />
          );
        })()
      ))}
    </g>
  );
}
