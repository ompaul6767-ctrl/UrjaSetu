import { motion } from 'framer-motion';
import { ConnectorPath, PathMover } from './utils';

export default function BiomassConnector({ d, color, entered, active, delay, onArrive, reducedMotion }) {
  const leaves = [16, 29, 42, 55, 68, 81].map((position, index) => (
    <motion.g
      key={position}
      style={{ offsetPath: `path("${d}")`, offsetDistance: `${position}%`, offsetAnchor: 'center' }}
      initial={reducedMotion ? false : { scale: 0 }}
      animate={reducedMotion ? { scale: 1 } : entered ? { scale: 1 } : { scale: 0 }}
      transition={reducedMotion ? { duration: 0 } : { type: 'spring', stiffness: 280, damping: 14, delay: delay + position / 100 * 1.8 }}
    >
      <path
        d={`M 0 0 C ${index % 2 ? -3 : 3} -5 ${index % 2 ? -9 : 9} -5 ${index % 2 ? -10 : 10} 0 C ${index % 2 ? -7 : 7} 5 ${index % 2 ? -2 : 2} 4 0 0 Z`}
        fill={color}
        stroke="#f5d0fe"
        strokeWidth="0.6"
      />
    </motion.g>
  ));

  return (
    <g>
      <ConnectorPath d={d} color={color} entered={entered} delay={delay} duration={1.8} width={3} reducedMotion={reducedMotion} />
      {leaves}
      {[24, 50, 76].map((position, index) => (
        <motion.g
          key={position}
          style={{ offsetPath: `path("${d}")`, offsetDistance: `${position}%`, offsetAnchor: 'center' }}
          initial={reducedMotion ? false : { scale: 0, opacity: 0 }}
          animate={reducedMotion ? { scale: 1, opacity: 1 } : entered ? { scale: [0, 1.2, 1], opacity: 1 } : { scale: 0, opacity: 0 }}
          transition={reducedMotion ? { duration: 0 } : { duration: 0.55, delay: delay + position / 100 * 1.8 }}
        >
          <circle r="1.5" fill="#f0abfc" />
          {[0, 90, 180, 270].map((angle) => (
            <circle key={angle} cx={Math.cos((angle * Math.PI) / 180) * 3} cy={Math.sin((angle * Math.PI) / 180) * 3} r="1.5" fill="#f0abfc" />
          ))}
          <circle r="0.8" fill="#fef3c7" />
        </motion.g>
      ))}
      {active && [0, 1, 2, 3, 4, 5, 6].map((ember) => (
        <PathMover key={ember} d={d} color="#fb923c" active={active} duration={3.4} delay={ember * 0.4} onArrive={onArrive}>
          <motion.circle
            cx={ember % 2 ? -4 : 4}
            cy={ember % 2 ? -3 : 3}
            r="1.8"
            fill="#fb923c"
            filter="url(#biomass-ember-glow)"
            animate={{ opacity: [0.25, 1, 0.2], scale: [0.7, 1.2, 0.6] }}
            transition={{ duration: 1.7, repeat: Infinity, ease: 'easeInOut' }}
          />
        </PathMover>
      ))}
      <defs>
        <filter id="biomass-ember-glow" x="-100%" y="-100%" width="300%" height="300%">
          <feGaussianBlur stdDeviation="2" />
        </filter>
      </defs>
    </g>
  );
}
