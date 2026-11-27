import { createElement, useRef } from 'react';
import { motion } from 'framer-motion';

export function curvePath(start, end) {
  const controlY = start.y + (end.y - start.y) * 0.58;
  return `M ${start.x} ${start.y} C ${start.x} ${controlY}, ${end.x} ${controlY}, ${end.x} ${end.y}`;
}

export function pointAlongCurve(start, end, progress) {
  const controlY = start.y + (end.y - start.y) * 0.58;
  const inverse = 1 - progress;
  return {
    x: inverse ** 3 * start.x + 3 * inverse ** 2 * progress * start.x
      + 3 * inverse * progress ** 2 * end.x + progress ** 3 * end.x,
    y: inverse ** 3 * start.y + 3 * inverse ** 2 * progress * controlY
      + 3 * inverse * progress ** 2 * controlY + progress ** 3 * end.y,
  };
}

export function pointInDiagram(element, diagram, xRatio, y) {
  const bounds = element.getBoundingClientRect();
  const diagramBounds = diagram.getBoundingClientRect();
  return {
    x: bounds.left - diagramBounds.left + bounds.width * xRatio,
    y: y === 'top'
      ? bounds.top - diagramBounds.top
      : bounds.bottom - diagramBounds.top,
  };
}

export function ConnectorPath({
  d,
  color,
  delay = 0,
  duration = 1.2,
  entered,
  width = 2,
  reducedMotion = false,
}) {
  if (reducedMotion) {
    return createElement('path', {
      d,
      fill: 'none',
      stroke: color,
      strokeWidth: width,
      strokeLinecap: 'round',
    });
  }

  return createElement(motion.path, {
    d,
    fill: 'none',
    stroke: color,
    strokeWidth: width,
    strokeLinecap: 'round',
    initial: { pathLength: 0 },
    animate: { pathLength: entered ? 1 : 0 },
    transition: { pathLength: { duration, delay, ease: 'easeInOut' } },
  });
}

export function PathMover({
  d,
  color,
  active,
  duration = 3,
  delay = 0,
  offset = 0,
  onArrive,
  children,
}) {
  const arrived = useRef(false);
  const start = offset < 0 ? '100%' : '0%';
  const end = offset < 0 ? '0%' : '100%';

  return createElement(motion.g, {
    style: {
      offsetPath: `path("${d}")`,
      offsetDistance: start,
      offsetRotate: 'auto',
      offsetAnchor: 'center',
    },
    animate: active ? { offsetDistance: [start, end] } : { offsetDistance: start },
    transition: {
      offsetDistance: {
        duration,
        delay,
        repeat: active ? Infinity : 0,
        ease: 'linear',
      },
    },
    onUpdate: (latest) => {
      if (!active || !onArrive) return;
      const distance = parseFloat(String(latest.offsetDistance));
      if (distance >= 99.5 && !arrived.current) {
        arrived.current = true;
        onArrive();
      } else if (distance < 10) {
        arrived.current = false;
      }
    },
  }, children || createElement('circle', { r: 2.5, fill: color }));
}

export function MobileConnector({ d, colors, active, entered, onArrive, reducedMotion }) {
  const stops = colors.map((color, index) => (
    createElement('stop', {
      key: color,
      offset: `${(index / (colors.length - 1)) * 100}%`,
      stopColor: color,
    })
  ));

  return createElement('g', { className: 'md:hidden' },
    createElement('defs', null,
      createElement('linearGradient', { id: 'mobile-energy-gradient', x1: 0, y1: 0, x2: 0, y2: 1 }, stops)),
    createElement(ConnectorPath, {
      d,
      color: 'url(#mobile-energy-gradient)',
      delay: 0,
      entered,
      duration: 1.2,
      width: 2.5,
      reducedMotion,
    }),
    active && [0, 1, 2, 3].map((particle) => createElement(PathMover, {
      key: particle,
      d,
      color: colors[particle],
      active,
      duration: 2.8,
      delay: particle * 0.55,
      onArrive: () => onArrive?.(colors[particle]),
    }, createElement('circle', { r: 2.2, fill: colors[particle] }))));
}
