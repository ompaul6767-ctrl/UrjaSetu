import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  animate,
  motion,
  useInView,
  useMotionValue,
  useReducedMotion,
  useTransform,
} from 'framer-motion';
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
import usePublicSummary from '../hooks/usePublicSummary';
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

function LoadingLine({ className }) {
  return <span className={`block rounded bg-white/10 motion-safe:animate-pulse ${className}`} />;
}

function LiveSourceData({ source, cardRef, summary, updatedAt, loading, error, now }) {
  const meta = SOURCE_META[source.type];
  const data = summary?.sources?.[source.type];
  const reduceMotion = useReducedMotion();
  const output = Number(data?.outputMW) || 0;
  const count = useMotionValue(output);
  const displayOutput = useTransform(count, (value) => value.toFixed(1));
  const previousOutput = useRef(output);
  const hasData = Boolean(summary && data);
  const capacity = Number(data?.capacityMW) || 0;
  const progress = capacity > 0 ? Math.min(100, Math.max(0, (output / capacity) * 100)) : 0;
  const ageSeconds = updatedAt ? Math.max(0, (now - new Date(updatedAt).getTime()) / 1000) : Infinity;
  const fresh = hasData && Number.isFinite(ageSeconds) && ageSeconds < 30;
  const status = data?.status || 'Offline';

  useEffect(() => {
    if (!hasData) return undefined;
    if (reduceMotion) {
      count.set(output);
      previousOutput.current = output;
      return undefined;
    }
    if (previousOutput.current !== output) {
      const controls = animate(count, output, { duration: 0.65, ease: 'easeOut' });
      previousOutput.current = output;
      return () => controls.stop();
    }
    count.set(output);
    previousOutput.current = output;
    return undefined;
  }, [count, hasData, output, reduceMotion]);

  const statusClass = status === 'Online'
    ? 'border-emerald-500/25 bg-emerald-500/10 text-emerald-300'
    : status === 'Degraded'
    ? 'border-amber-500/30 bg-amber-500/10 text-amber-300'
    : 'border-rose-500/30 bg-rose-500/10 text-rose-300';
  const label = hasData
    ? `${meta.label}: ${output.toFixed(1)} megawatts, ${Math.round(Number(data.efficiencyPct) || 0)} percent efficiency, ${status}`
    : `${meta.label}: live data unavailable`;

  return (
    <article
      ref={cardRef}
      aria-label={label}
      aria-busy={loading && !summary}
      className="relative flex min-h-40 flex-col items-center gap-2 rounded-2xl border border-slate-800 bg-slate-950/70 p-3 sm:min-h-44 sm:p-4"
    >
      <div
        className="flex h-11 w-11 items-center justify-center rounded-xl"
        style={{ backgroundColor: `${meta.color}18`, color: meta.color }}
      >
        <source.icon className="h-5 w-5" aria-hidden="true" />
      </div>
      <div className="flex items-center gap-2">
        <span className="text-xs font-semibold text-slate-300">{meta.label}</span>
        <span
          className={`h-1.5 w-1.5 rounded-full ${
            fresh && !reduceMotion ? 'animate-pulse bg-emerald-400' : fresh ? 'bg-emerald-400' : 'bg-slate-600'
          }`}
          aria-label={fresh ? 'Fresh data' : 'Data is not fresh'}
        />
      </div>

      <div className="flex min-h-7 items-baseline justify-center gap-1 whitespace-nowrap">
        {loading && !summary ? (
          <LoadingLine className="h-6 w-24" />
        ) : hasData ? (
          <>
            <motion.span className="whitespace-nowrap text-[clamp(1.1rem,1.8vw,1.5rem)] font-semibold leading-none tabular-nums text-white">
              {displayOutput}
            </motion.span>
            <span className="whitespace-nowrap text-xs text-slate-400">MW</span>
          </>
        ) : (
          <span className="whitespace-nowrap text-[clamp(1.1rem,1.8vw,1.5rem)] font-semibold leading-none tabular-nums text-slate-500">--</span>
        )}
      </div>

      <div className="h-1 w-full overflow-hidden rounded-full bg-white/10" aria-hidden="true">
        {loading && !summary ? (
          <LoadingLine className="h-full w-2/3" />
        ) : (
          <motion.div
            className={`h-full rounded-full ${meta.barClass}`}
            initial={false}
            animate={{ width: `${hasData ? progress : 0}%` }}
            transition={{ duration: reduceMotion ? 0 : 0.6, ease: 'easeOut' }}
          />
        )}
      </div>

      <div className="mt-auto flex w-full min-w-0 items-center justify-between gap-1">
        {loading && !summary ? (
          <>
            <LoadingLine className="h-3 w-12" />
            <LoadingLine className="h-5 w-16 rounded-full" />
          </>
        ) : hasData ? (
          <>
            <span className="whitespace-nowrap text-[10px] text-slate-400">
              Eff {Math.round(Number(data.efficiencyPct) || 0)}%
            </span>
            <span className={`inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full border px-1.5 py-0.5 text-[9px] font-medium ${statusClass}`}>
              <span className="h-1 w-1 rounded-full bg-current" aria-hidden="true" />
              {status}
            </span>
          </>
        ) : (
          <span className="mx-auto whitespace-nowrap text-[10px] text-slate-500">
            {error ? 'Live data unavailable' : 'Waiting for live data'}
          </span>
        )}
      </div>
    </article>
  );
}

function formatUpdatedAt(updatedAt, now) {
  if (!updatedAt) return '--';
  const seconds = Math.max(0, Math.floor((now - new Date(updatedAt).getTime()) / 1000));
  if (!Number.isFinite(seconds)) return '--';
  if (seconds < 60) return `${seconds}s ago`;
  if (seconds < 3600) return `${Math.floor(seconds / 60)}m ago`;
  return `${Math.floor(seconds / 3600)}h ago`;
}

function LiveHub({ summary, loading, error, now, pulse, reduceMotion }) {
  const totals = summary?.totals;
  const output = Number(totals?.outputMW) || 0;
  const capacity = Number(totals?.capacityMW) || 0;
  const utilization = capacity > 0 ? Math.min(100, Math.max(0, (output / capacity) * 100)) : 0;
  const balance = Number(totals?.balanceMW) || 0;
  const dataSource = summary?.dataSource === 'open-meteo'
    ? 'Open-Meteo + physics model'
    : 'Simulated fallback';
  const showSkeleton = loading && !summary;

  return (
    <div
      className="relative z-10 w-full min-w-0 rounded-2xl border border-emerald-400/30 bg-slate-950 px-4 py-4 text-center shadow-[0_0_45px_rgba(16,185,129,0.12)] sm:px-5 md:min-w-[320px] md:max-w-md"
    >
      {pulse && !reduceMotion && (
        <motion.span
          key={pulse.id}
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 rounded-2xl border"
          style={{ borderColor: `${pulse.color}99`, boxShadow: `0 0 24px ${pulse.color}55` }}
          initial={{ opacity: 0 }}
          animate={{ opacity: [0, 0.8, 0] }}
          transition={{ duration: 0.65, ease: 'easeInOut' }}
        />
      )}
      <Network className="mx-auto h-6 w-6 text-emerald-400" aria-hidden="true" />
      <p className="mt-1 text-lg font-bold text-white">UrjaSetu</p>
      <p className="text-xs text-slate-400">Unified Grid</p>

      <div className="mt-4">
        {showSkeleton ? (
          <LoadingLine className="mx-auto h-8 w-40" />
        ) : totals ? (
          <p aria-live="polite" aria-atomic="true" className="whitespace-nowrap text-[clamp(1.5rem,3vw,2.1rem)] font-semibold leading-none tabular-nums text-white">
            {output.toFixed(1)} MW
          </p>
        ) : (
          <p aria-live="polite" className="whitespace-nowrap text-[clamp(1.5rem,3vw,2.1rem)] font-semibold leading-none tabular-nums text-slate-500">-- MW</p>
        )}
        <p className="mt-2 whitespace-nowrap text-xs text-slate-400">
          {showSkeleton
            ? 'Loading grid totals...'
            : totals
            ? `of ${capacity.toFixed(1)} MW capacity`
            : 'of -- MW capacity'}
        </p>
        <div className="mx-auto mt-3 h-1.5 max-w-sm overflow-hidden rounded-full bg-white/10" aria-hidden="true">
          {showSkeleton ? (
            <LoadingLine className="h-full w-2/3" />
          ) : (
            <motion.div
              className="h-full rounded-full bg-gradient-to-r from-emerald-400 to-cyan-400"
              initial={false}
              animate={{ width: `${utilization}%` }}
              transition={{ duration: reduceMotion ? 0 : 0.65, ease: 'easeOut' }}
            />
          )}
        </div>
      </div>

      <div className="mt-4 grid grid-cols-2 gap-2 text-left">
        {[
          ['Demand', totals ? `${Number(totals.demandMW).toFixed(1)} MW` : '-- MW', 'text-white'],
          ['Balance', totals ? `${balance >= 0 ? '+' : ''}${balance.toFixed(1)} MW` : '-- MW', balance >= 0 ? 'text-emerald-300' : 'text-rose-300'],
          ['Fleet efficiency', totals ? `${Number(totals.efficiencyPct).toFixed(1)}%` : '--%', 'text-white'],
          ['Sources online', totals ? `${totals.sourcesOnline}/${totals.sourcesTotal}` : '--/--', 'text-white'],
        ].map(([label, value, tone]) => (
          <div key={label} className="min-w-0 rounded-xl border border-white/[0.07] bg-white/[0.03] p-2 text-left">
            <p className="truncate text-[9px] uppercase tracking-wide text-slate-500">{label}</p>
            {showSkeleton ? (
              <LoadingLine className="mt-1.5 h-4 w-3/4" />
            ) : (
              <p className={`mt-1 whitespace-nowrap text-xs font-semibold tabular-nums ${tone}`}>{value}</p>
            )}
          </div>
        ))}
      </div>

      <div className="mt-3 flex flex-wrap items-center justify-center gap-x-1.5 gap-y-1 text-[9px] text-slate-500">
        <span className="whitespace-nowrap">
          Grid {totals ? `${Number(totals.frequencyHz).toFixed(2)} Hz` : '-- Hz'}
        </span>
        <span aria-hidden="true">-</span>
        <span className="whitespace-nowrap">Updated {formatUpdatedAt(summary?.updatedAt, now)}</span>
        <span className="rounded-full border border-white/10 bg-white/[0.04] px-2 py-0.5 whitespace-nowrap text-slate-400">
          {showSkeleton ? 'Loading source...' : summary ? dataSource : 'Live data unavailable'}
        </span>
      </div>
      {!summary && error && (
        <p className="mt-2 text-[10px] text-slate-500">Live data unavailable</p>
      )}
    </div>
  );
}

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
  const previousOutputsRef = useRef(null);
  const [connectorLayout, setConnectorLayout] = useState({ width: 0, height: 0, paths: [], mobilePath: null });
  const [connectorPlayKey, setConnectorPlayKey] = useState(0);
  const [diagramEntered, setDiagramEntered] = useState(false);
  const [isDesktop, setIsDesktop] = useState(false);
  const [hubPulse, setHubPulse] = useState(null);
  const [connectorPulses, setConnectorPulses] = useState([]);
  const [documentVisible, setDocumentVisible] = useState(
    () => typeof document === 'undefined' || !document.hidden
  );
  const [now, setNow] = useState(Date.now());
  const inView = useInView(diagramRef, { amount: 0.3 });
  const outOfResetZone = !useInView(diagramRef, { amount: 0, margin: '-10% 0px' });
  const { data: summary, loading: summaryLoading, error: summaryError, updatedAt } =
    usePublicSummary();
  const active = inView && documentVisible && !reduceMotion;

  useEffect(() => {
    const updateVisibility = () => setDocumentVisible(!document.hidden);
    document.addEventListener('visibilitychange', updateVisibility);
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => {
      document.removeEventListener('visibilitychange', updateVisibility);
      window.clearInterval(timer);
    };
  }, []);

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

  useEffect(() => {
    if (!summary) return;
    const outputs = Object.fromEntries(
      SOURCES.map((source) => [source.type, Number(summary.sources?.[source.type]?.outputMW) || 0])
    );
    if (previousOutputsRef.current && !reduceMotion) {
      const changed = SOURCES.filter(
        (source) => previousOutputsRef.current[source.type] !== outputs[source.type]
      );
      if (changed.length > 0) {
        const pulses = changed.map((source) => ({
          type: source.type,
          color: SOURCE_META[source.type].color,
          id: ++pulseIdRef.current,
        }));
        setConnectorPulses(pulses);
        setHubPulse(pulses[pulses.length - 1]);
        clearTimeout(pulseTimeoutRef.current);
        pulseTimeoutRef.current = setTimeout(() => {
          setConnectorPulses([]);
          setHubPulse(null);
        }, 900);
      }
    }
    previousOutputsRef.current = outputs;
  }, [reduceMotion, summary]);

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
              return (
                <LiveSourceData
                  key={source.type}
                  cardRef={(element) => {
                    sourceCardRefs.current[SOURCES.indexOf(source)] = element;
                  }}
                  source={source}
                  summary={summary}
                  updatedAt={updatedAt}
                  loading={summaryLoading}
                  error={summaryError}
                  now={now}
                />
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
                      />
                    );
                  })}
                </g>
              )}
              {connectorPulses.map((pulse) => {
                const sourceIndex = SOURCES.findIndex((source) => source.type === pulse.type);
                const path = isDesktop
                  ? connectorLayout.paths[sourceIndex]
                  : connectorLayout.mobilePath;
                if (!path) return null;
                return (
                  <motion.circle
                    key={pulse.id}
                    aria-hidden="true"
                    r="3"
                    fill={pulse.color}
                    style={{
                      offsetPath: `path("${path.d}")`,
                      offsetDistance: '0%',
                      offsetAnchor: 'center',
                      filter: `drop-shadow(0 0 5px ${pulse.color})`,
                    }}
                    initial={{ opacity: 1 }}
                    animate={{ offsetDistance: '100%', opacity: 0 }}
                    transition={{ duration: 0.85, ease: 'linear' }}
                  />
                );
              })}
              <MobileConnector
                d={connectorLayout.mobilePath.d}
                colors={SOURCES.map((source) => SOURCE_META[source.type].color)}
                active={mobileActive}
                entered={diagramEntered}
                reducedMotion={reduceMotion}
              />
            </svg>
          )}

          <div ref={hubRef} className="relative z-10 mx-auto mt-6 flex w-full max-w-md justify-center md:mt-40">
            <LiveHub
              summary={summary}
              loading={summaryLoading}
              error={summaryError}
              now={now}
              pulse={hubPulse}
              reduceMotion={reduceMotion}
            />
          </div>
        </div>
        <p className="mt-5 text-center text-xs text-slate-400">
          Live estimates from weather data and a physics model. Not SCADA telemetry.
        </p>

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
