import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion, useInView, useReducedMotion } from 'framer-motion';
import {
  Activity,
  ArrowRight,
  BrainCircuit,
  ChartNoAxesCombined,
  Droplets,
  Leaf,
  LineChart,
  Network,
  Sun,
  Wind,
} from 'lucide-react';
import { SOURCE_META } from '../utils/energyTheme';
import RevealWrapper from './reveals/RevealWrapper';
import BiomassConnector from './connectors/BiomassConnector';
import HydroConnector from './connectors/HydroConnector';
import { curvePath, MobileConnector, pointInDiagram } from './connectors/utils';
import SolarConnector from './connectors/SolarConnector';
import WindConnector from './connectors/WindConnector';

const SOURCES = [
  {
    number: '01',
    type: 'solar',
    reveal: 'solar',
    title: 'Solar Energy',
    tagline: 'Harnessing the Power of the Sun',
    image: '/images/solar.jpeg',
    alt: 'Solar panels representing renewable solar energy',
    icon: Sun,
    paragraph:
      'Solar energy transforms abundant sunlight into clean electricity using advanced photovoltaic technology. It offers an excellent opportunity to generate sustainable power while reducing dependence on conventional energy sources. With smart monitoring, regular panel maintenance, weather-based forecasting, and performance analysis, solar installations can achieve better energy utilization and improved operational efficiency. Intelligent monitoring helps users understand generation patterns and make the most of available sunlight.',
    tags: ['Smart Monitoring', 'Weather Forecasting', 'Performance Analysis'],
  },
  {
    number: '02',
    type: 'wind',
    reveal: 'wind',
    title: 'Wind Energy',
    tagline: 'Turning Nature into Power',
    image: '/images/wind.jpeg',
    alt: 'Wind turbines representing renewable wind energy',
    icon: Wind,
    paragraph:
      'Wind energy captures the natural movement of air and converts it into electricity through modern wind turbines. It is a valuable renewable resource that contributes to cleaner electricity generation. By using advanced monitoring technologies, wind speed analysis, predictive maintenance, and performance tracking, wind energy systems can operate more efficiently. Continuous data monitoring also helps operators understand changing wind conditions, improve turbine performance, and optimize energy production.',
    tags: ['Wind Speed Analysis', 'Predictive Maintenance', 'Performance Tracking'],
  },
  {
    number: '03',
    type: 'hydro',
    reveal: 'hydro',
    title: 'Hydro Energy',
    tagline: 'Generating Power from Flowing Water',
    image: '/images/hydro.jpeg',
    alt: 'Hydroelectric flow representing renewable hydro energy',
    icon: Droplets,
    paragraph:
      'Hydroelectric energy uses the natural movement of water to generate electricity through turbines and generators. It plays an important role in renewable energy production because of its ability to provide consistent and controllable power under suitable water conditions. Modern water-level monitoring, reservoir management, turbine performance analysis, and intelligent operational planning can improve the efficiency of hydroelectric facilities. These technologies support responsible water-resource utilization and sustainable electricity generation.',
    tags: ['Water-Level Monitoring', 'Reservoir Management', 'Turbine Analysis'],
  },
  {
    number: '04',
    type: 'biomass',
    reveal: 'biomass',
    title: 'Biomass Energy',
    tagline: 'Transforming Organic Waste into Energy',
    image: '/images/biomass.jpeg',
    alt: 'Organic biomass resources representing renewable biomass energy',
    icon: Leaf,
    paragraph:
      'Biomass energy converts organic materials such as agricultural residues, wood waste, and biodegradable matter into useful electricity and heat. It creates an opportunity to transform organic waste into valuable energy while supporting resource efficiency and sustainable waste management. With improved fuel-quality monitoring, efficient storage, resource management, and advanced conversion technologies, biomass facilities can enhance their operational performance. Smart monitoring of fuel consumption and electricity generation helps ensure better utilization of available biomass resources.',
    tags: ['Fuel Monitoring', 'Resource Management', 'Efficient Conversion'],
  },
];

const FEATURES = [
  { label: 'Live Generation', icon: Activity },
  { label: 'Compare Sources', icon: ChartNoAxesCombined },
  { label: 'Historical Performance', icon: LineChart },
  { label: 'AI Insights', icon: BrainCircuit },
];

function SourceRow({ source, index }) {
  const [imageFailed, setImageFailed] = useState(false);
  const reduceMotion = useReducedMotion();
  const meta = SOURCE_META[source.type];
  const Icon = source.icon;

  return (
    <motion.article
      whileHover={reduceMotion ? undefined : { y: -4, boxShadow: `0 24px 70px ${meta.color}26` }}
      className={`group grid items-stretch overflow-hidden rounded-3xl border border-slate-800/80 bg-slate-900/65 backdrop-blur-sm lg:grid-cols-2 ${
        index % 2 === 1 ? 'lg:[&>.source-image]:order-2' : ''
      }`}
    >
      <div className="source-image relative min-h-[280px] overflow-hidden sm:min-h-[340px] lg:min-h-[390px]">
        {!imageFailed ? (
          <>
            <img
              src={source.image}
              alt={source.alt}
              loading="lazy"
              onError={() => setImageFailed(true)}
              className="h-full w-full object-cover transition-transform duration-[1800ms] ease-out group-hover:scale-105"
            />
            <div
              className="absolute inset-0"
              style={{ background: `linear-gradient(135deg, ${meta.color}52 0%, transparent 70%)` }}
            />
          </>
        ) : (
          <div
            className="flex h-full min-h-[280px] items-center justify-center sm:min-h-[340px] lg:min-h-[390px]"
            style={{ background: `linear-gradient(135deg, ${meta.color}55, #020617 78%)` }}
          >
            <Icon className="h-24 w-24 text-white/80" aria-hidden="true" />
          </div>
        )}
        <div className="absolute left-5 top-5 flex h-14 w-14 items-center justify-center rounded-2xl border border-white/20 bg-slate-950/70 text-white shadow-xl backdrop-blur-md">
          <Icon className="h-7 w-7" style={{ color: meta.color }} aria-hidden="true" />
        </div>
        <span className="absolute bottom-5 right-5 font-mono text-5xl font-black text-white/15">
          {source.number}
        </span>
      </div>

      <motion.div
        initial={reduceMotion ? false : 'hidden'}
        whileInView="visible"
        viewport={{ amount: 0.3 }}
        variants={{ hidden: {}, visible: { transition: { staggerChildren: 0.08 } } }}
        className="flex flex-col justify-center p-6 sm:p-8 lg:p-10"
      >
        {['number', 'title', 'tagline', 'paragraph', 'tags'].map((part) => (
          <motion.div
            key={part}
            variants={{
              hidden: { opacity: 0, y: 16 },
              visible: { opacity: 1, y: 0, transition: { duration: 0.45 } },
            }}
          >
            {part === 'number' && (
              <span className="font-mono text-xs font-bold tracking-[0.3em]" style={{ color: meta.color }}>
                {source.number} / {meta.label.toUpperCase()}
              </span>
            )}
            {part === 'title' && <h3 className="mt-3 text-2xl font-bold text-white sm:text-3xl">{source.title}</h3>}
            {part === 'tagline' && <p className="mt-2 text-sm font-semibold" style={{ color: meta.color }}>{source.tagline}</p>}
            {part === 'paragraph' && <p className="mt-4 text-sm leading-7 text-slate-400">{source.paragraph}</p>}
            {part === 'tags' && (
              <div className="mt-5 flex flex-wrap gap-2">
                {source.tags.map((tag) => (
                  <motion.span
                    key={tag}
                    whileHover={reduceMotion ? undefined : { y: -3 }}
                    className="rounded-full border px-3 py-1.5 text-[11px] font-medium text-slate-300"
                    style={{ borderColor: `${meta.color}55`, backgroundColor: `${meta.color}12` }}
                  >
                    {tag}
                  </motion.span>
                ))}
              </div>
            )}
          </motion.div>
        ))}
      </motion.div>
    </motion.article>
  );
}

export default function RenewableShowcase() {
  const reduceMotion = useReducedMotion();
  const diagramRef = useRef(null);
  const sourceGridRef = useRef(null);
  const sourceCardRefs = useRef([]);
  const hubRef = useRef(null);
  const pulseTimeoutRef = useRef(null);
  const pulseIdRef = useRef(0);
  const diagramWasInViewRef = useRef(false);
  const [connectorLayout, setConnectorLayout] = useState({ width: 0, height: 0, paths: [], mobilePath: null });
  const [connectorPlayKey, setConnectorPlayKey] = useState(0);
  const [diagramEntered, setDiagramEntered] = useState(false);
  const [isDesktop, setIsDesktop] = useState(false);
  const [hubPulse, setHubPulse] = useState(null);
  const inView = useInView(diagramRef, { amount: 0.3 });
  const outOfResetZone = !useInView(diagramRef, { amount: 0, margin: '-10% 0px' });
  const active = inView && !reduceMotion;

  useEffect(() => {
    if (inView && !diagramWasInViewRef.current) {
      setConnectorPlayKey((key) => key + 1);
      setDiagramEntered(true);
    }
    diagramWasInViewRef.current = inView;
  }, [inView]);

  useEffect(() => {
    if (outOfResetZone) setDiagramEntered(false);
  }, [outOfResetZone]);

  useLayoutEffect(() => {
    const diagram = diagramRef.current;
    if (!diagram) return undefined;

    const measure = () => {
      const sourceGrid = sourceGridRef.current;
      const hub = hubRef.current;
      if (!sourceGrid || !hub || sourceCardRefs.current.some((card) => !card)) return;

      const diagramBounds = diagram.getBoundingClientRect();
      setIsDesktop(window.matchMedia('(min-width: 768px)').matches);
      const paths = SOURCES.map((_, index) => {
        const start = pointInDiagram(sourceCardRefs.current[index], diagram, 0.5, 'bottom');
        const end = pointInDiagram(hub, diagram, 0.2 + index * 0.2, 'top');
        return { d: curvePath(start, end), start, end };
      });
      const mobileStart = pointInDiagram(sourceGrid, diagram, 0.5, 'bottom');
      const mobileEnd = pointInDiagram(hub, diagram, 0.5, 'top');

      setConnectorLayout({
        width: diagramBounds.width,
        height: diagramBounds.height,
        paths,
        mobilePath: { d: curvePath(mobileStart, mobileEnd), start: mobileStart, end: mobileEnd },
      });
    };

    const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(measure);
    [diagram, sourceGridRef.current, hubRef.current, ...sourceCardRefs.current].forEach((element) => {
      if (element) observer?.observe(element);
    });
    window.addEventListener('resize', measure);
    measure();

    return () => {
      observer?.disconnect();
      window.removeEventListener('resize', measure);
    };
  }, []);

  useEffect(() => () => clearTimeout(pulseTimeoutRef.current), []);

  const pulseHub = (color) => {
    setHubPulse({ color, id: pulseIdRef.current + 1 });
    pulseIdRef.current += 1;
    clearTimeout(pulseTimeoutRef.current);
    pulseTimeoutRef.current = setTimeout(() => setHubPulse(null), 400);
  };
  const desktopActive = active && isDesktop;
  const mobileActive = active && !isDesktop;

  return (
    <section aria-labelledby="renewable-showcase-heading" className="mt-24 overflow-x-clip sm:mt-28">
      <motion.header
        initial={reduceMotion ? false : { opacity: 0, y: 24 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.3 }}
        className="mx-auto max-w-4xl text-center"
      >
        <span className="inline-flex rounded-full border border-emerald-500/25 bg-emerald-500/10 px-3.5 py-1.5 text-xs font-semibold uppercase tracking-[0.22em] text-emerald-300">
          Renewable Energy
        </span>
        <h2 id="renewable-showcase-heading" className="mt-5 text-3xl font-extrabold tracking-tight text-white sm:text-5xl">
          Powering a{' '}
          <motion.span
            animate={reduceMotion ? undefined : { backgroundPosition: ['0% 50%', '100% 50%', '0% 50%'] }}
            transition={{ duration: 6, repeat: Infinity, ease: 'linear' }}
            className="bg-clip-text text-transparent"
            style={{
              backgroundImage: 'linear-gradient(90deg, #34d399, #22d3ee, #fbbf24, #34d399)',
              backgroundSize: '220% 100%',
            }}
          >
            Sustainable Future
          </motion.span>{' '}
          with Renewable Energy
        </h2>
        <p className="mx-auto mt-6 max-w-3xl text-sm leading-7 text-slate-400 sm:text-base">
          Renewable energy is transforming the way the world produces and consumes electricity. Solar, wind, hydro, and biomass energy offer sustainable alternatives to conventional sources while supporting environmental protection and long-term energy security. With continuous technological advancements and intelligent monitoring systems, these sources can deliver cleaner, smarter, and more reliable power for future generations.
        </p>
      </motion.header>

      <div className="relative mt-12 space-y-6 overflow-x-clip sm:mt-16 sm:space-y-8">
        <div className="absolute bottom-16 left-1/2 top-16 hidden w-px -translate-x-1/2 bg-gradient-to-b from-amber-400/60 via-cyan-400/50 to-violet-400/60 lg:block" aria-hidden="true">
          {[16, 38, 62, 84].map((top) => (
            <span key={top} className="absolute h-2.5 w-2.5 -translate-x-1/2 rounded-full border-2 border-slate-950 bg-emerald-400 shadow-[0_0_18px_#34d399]" style={{ left: '50%', top: `${top}%` }} />
          ))}
        </div>
        {SOURCES.map((source, index) => (
          <RevealWrapper
            key={source.type}
            type={source.reveal}
            direction={index % 2 === 0 ? 'ltr' : 'rtl'}
          >
            <SourceRow source={source} index={index} />
          </RevealWrapper>
        ))}
      </div>

      <motion.div
        initial={reduceMotion ? false : { opacity: 0, y: 28 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.25 }}
        className="mt-20 rounded-3xl border border-slate-800/80 bg-slate-900/70 p-6 backdrop-blur-sm sm:p-10"
      >
        <div className="mx-auto max-w-3xl text-center">
          <span className="font-mono text-xs font-bold tracking-[0.25em] text-emerald-300">THE URJASETU BRIDGE</span>
          <h2 className="mt-3 text-2xl font-bold text-white sm:text-4xl">How UrjaSetu Connects Renewable Energy</h2>
          <p className="mt-5 text-sm leading-7 text-slate-400">
            UrjaSetu brings solar, wind, hydro, and biomass energy sources together through a unified intelligent monitoring platform. By integrating generation data into one centralized dashboard, it provides a clear picture of overall renewable energy production. Users can monitor generation, compare energy sources, analyze historical performance, and gain valuable insights into energy availability. Through centralized data management and intelligent analytics, UrjaSetu aims to make renewable energy monitoring more accessible, efficient, and informative.
          </p>
        </div>

        <div ref={diagramRef} className="relative mt-8">
          <div ref={sourceGridRef} className="relative z-10 grid grid-cols-2 gap-3 md:grid-cols-4">
            {SOURCES.map((source) => {
              const Icon = source.icon;
              const meta = SOURCE_META[source.type];
              return (
                <div
                  key={source.type}
                  ref={(element) => {
                    sourceCardRefs.current[SOURCES.indexOf(source)] = element;
                  }}
                  className="flex flex-col items-center gap-2 rounded-2xl border border-slate-800 bg-slate-950/70 p-4"
                >
                  <div className="flex h-12 w-12 items-center justify-center rounded-xl" style={{ backgroundColor: `${meta.color}18`, color: meta.color }}>
                    <Icon className="h-6 w-6" />
                  </div>
                  <span className="text-xs font-semibold text-slate-300">{meta.label}</span>
                </div>
              );
            })}
          </div>

          {connectorLayout.paths.length > 0 && connectorLayout.mobilePath && (
            <svg
              key={connectorPlayKey}
              aria-hidden="true"
              viewBox={`0 0 ${connectorLayout.width} ${connectorLayout.height}`}
              preserveAspectRatio="none"
              className="pointer-events-none absolute inset-0 z-0 h-full w-full overflow-visible"
            >
              {isDesktop && (
                <g className="hidden md:block">
                  {SOURCES.map((source, index) => {
                    const Connector = [
                      SolarConnector,
                      WindConnector,
                      HydroConnector,
                      BiomassConnector,
                    ][index];
                    const path = connectorLayout.paths[index];
                    return (
                      <Connector
                        key={source.type}
                        d={path.d}
                        start={path.start}
                        end={path.end}
                        color={SOURCE_META[source.type].color}
                        entered={diagramEntered}
                        active={desktopActive}
                        delay={index * 0.25}
                        reducedMotion={reduceMotion}
                        onArrive={() => pulseHub(SOURCE_META[source.type].color)}
                      />
                    );
                  })}
                </g>
              )}
              <MobileConnector
                d={connectorLayout.mobilePath.d}
                colors={SOURCES.map((source) => SOURCE_META[source.type].color)}
                active={mobileActive}
                entered={diagramEntered}
                reducedMotion={reduceMotion}
                onArrive={pulseHub}
              />
            </svg>
          )}

          <div className="mx-auto mt-6 max-w-md md:mt-40">
            <motion.div
              ref={hubRef}
              className="relative z-10 rounded-2xl border bg-slate-950 px-5 py-5 text-center"
              style={{ borderColor: 'rgba(52,211,153,0.3)', boxShadow: '0 0 45px rgba(16,185,129,0.12)' }}
            >
              {hubPulse && (
                <motion.span
                  key={hubPulse.id}
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 rounded-2xl border"
                  style={{ borderColor: `${hubPulse.color}99`, boxShadow: `0 0 24px ${hubPulse.color}55` }}
                  initial={{ opacity: 0, scale: 0.98 }}
                  animate={{ opacity: [0, 0.85, 0], scale: [0.98, 1, 1.02] }}
                  transition={{ duration: 0.4, ease: 'easeInOut' }}
                />
              )}
              <Network className="mx-auto h-7 w-7 text-emerald-400" aria-hidden="true" />
              <p className="mt-2 text-lg font-bold text-white">UrjaSetu</p>
              <p className="mt-1 text-xs text-slate-400">Unified Dashboard</p>
            </motion.div>
          </div>
        </div>

        <div className="mt-7 flex flex-wrap justify-center gap-2.5">
          {FEATURES.map(({ label, icon: Icon }) => (
            <div key={label} className="flex items-center gap-2 rounded-full border border-slate-700 bg-slate-950/60 px-3 py-2 text-xs font-medium text-slate-300">
              <Icon className="h-4 w-4 text-emerald-400" aria-hidden="true" />
              {label}
            </div>
          ))}
        </div>

        <div className="mt-8 text-center">
          <Link
            to="/login"
            className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-emerald-600/25 transition hover:bg-emerald-500"
          >
            Open Dashboard
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      </motion.div>
    </section>
  );
}
