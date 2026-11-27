import { useCallback, useEffect, useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import {
  Activity,
  AlertTriangle,
  CloudRain,
  Gauge,
  Leaf,
  Loader2,
  Plus,
  RefreshCw,
  RotateCcw,
  Scale,
  Server,
  Wind,
  ZapOff,
} from 'lucide-react';
import api from '../api/axios';
import Alert from '../components/Alert';
import AlertsCopilotPanel from '../components/AlertsCopilotPanel';
import EnergyMixPanel from '../components/EnergyMixPanel';
import GenerationChart from '../components/GenerationChart';
import ManualReadingModal from '../components/ManualReadingModal';
import PlantCard from '../components/PlantCard';
import PlantModal from '../components/PlantModal';
import KpiCard from '../components/dashboard/KpiCard';
import { useToast } from '../components/Toast';
import { useAuth } from '../context/AuthContext';

export default function Dashboard() {
  const { setGridStatus } = useOutletContext();
  const { user } = useAuth();
  const { showToast } = useToast();

  const [overview, setOverview] = useState(null);
  const [alerts, setAlerts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busyAction, setBusyAction] = useState('');
  const [autoPoll, setAutoPoll] = useState(true);
  const [error, setError] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingPlant, setEditingPlant] = useState(null);
  const [manualPlant, setManualPlant] = useState(null);

  const canManagePlants = user?.role === 'manager' || user?.role === 'admin';

  const fetchDashboardData = useCallback(async ({ silent = false } = {}) => {
    if (!silent) setLoading(true);
    try {
      const [overviewRes, alertsRes] = await Promise.all([
        api.get('/telemetry/overview'),
        api.get('/alerts'),
      ]);
      setOverview(overviewRes.data);
      setAlerts(alertsRes.data.alerts || []);
      setError('');
    } catch (err) {
      if (!silent) {
        setError(
          err.response?.data?.message || 'Unable to load grid telemetry.'
        );
      }
    } finally {
      if (!silent) setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchDashboardData();
  }, [fetchDashboardData]);

  // Optional 15-second live polling
  useEffect(() => {
    if (!autoPoll) return undefined;
    const timer = setInterval(async () => {
      try {
        const { data } = await api.post('/telemetry/refresh');
        setOverview(data);
        const alertsRes = await api.get('/alerts');
        setAlerts(alertsRes.data.alerts || []);
      } catch {
        // Silent background poll skip
      }
    }, 15000);
    return () => clearInterval(timer);
  }, [autoPoll]);

  const handleRefreshLive = async () => {
    setBusyAction('refresh');
    try {
      const [refreshRes, alertsRes] = await Promise.all([
        api.post('/telemetry/refresh'),
        api.get('/alerts'),
      ]);
      setOverview(refreshRes.data);
      setAlerts(alertsRes.data.alerts || []);
      showToast({
        variant: 'success',
        title: 'Live Telemetry Pulled',
        message: `Updated ${refreshRes.data.refresh?.refreshedCount || 0} units via ${
          refreshRes.data.refresh?.weatherProvider || 'weather API'
        }.`,
      });
    } catch (err) {
      showToast({
        variant: 'error',
        title: 'Refresh failed',
        message: err.response?.data?.message || 'Could not refresh telemetry.',
      });
    } finally {
      setBusyAction('');
    }
  };

  const handleSimulate = async (scenario, label) => {
    setBusyAction(scenario);
    try {
      const [simRes, alertsRes] = await Promise.all([
        api.post('/telemetry/simulate', { scenario }),
        api.get('/alerts'),
      ]);
      setOverview(simRes.data);
      setAlerts(alertsRes.data.alerts || []);
      showToast({
        variant: scenario === 'restore_normal' ? 'success' : 'info',
        title: label,
        message: simRes.data.simulation?.message || 'Scenario executed.',
      });
    } catch (err) {
      showToast({
        variant: 'error',
        title: 'Simulation failed',
        message: err.response?.data?.message || 'Could not run simulation.',
      });
    } finally {
      setBusyAction('');
    }
  };

  const handleSavePlant = async (payload, plantId) => {
    if (plantId) {
      await api.patch(`/plants/${plantId}`, payload);
      showToast({
        variant: 'success',
        title: 'Plant updated',
        message: `${payload.name} updated.`,
      });
    } else {
      await api.post('/plants', payload);
      showToast({
        variant: 'success',
        title: 'Plant added',
        message: `${payload.name} added to live grid.`,
      });
    }
    await fetchDashboardData({ silent: true });
  };

  const handleManualSubmit = async (payload) => {
    const { data } = await api.post('/telemetry/manual', payload);
    setOverview(data);
    const alertsRes = await api.get('/alerts');
    setAlerts(alertsRes.data.alerts || []);
    showToast({
      variant: 'success',
      title: 'Manual Override Active',
      message: data.message || 'Auto-sync paused for 10 minutes.',
    });
  };

  const handleResumeSync = async (plant) => {
    try {
      const { data } = await api.post('/telemetry/refresh', {
        forceSync: true,
        sourceId: plant.id,
      });
      setOverview(data);
      const alertsRes = await api.get('/alerts');
      setAlerts(alertsRes.data.alerts || []);
      showToast({
        variant: 'info',
        title: 'Auto-Sync Resumed',
        message: `${plant.name} synced with live weather feed.`,
      });
    } catch (err) {
      showToast({
        variant: 'error',
        title: 'Sync failed',
        message: err.response?.data?.message || 'Could not resume auto-sync.',
      });
    }
  };

  const kpis = overview?.kpis || {
    totalOutputMW: 0,
    totalCapacityMW: 0,
    capacityUtilizationPercent: 0,
    fleetEfficiencyPercent: 0,
    activeSourcesOnline: 0,
    totalSources: 0,
    activeAlertsCount: 0,
    estimatedCO2SavedTonsDay: 0,
    gridFrequencyHz: 50.0,
    demandMW: 0,
    netBalanceMW: 0,
    balanceStatus: 'Balanced',
    reserveMarginPercent: 0,
  };

  useEffect(() => {
    if (!overview) return;
    setGridStatus({
      frequencyHz: kpis.gridFrequencyHz,
      lastSync: new Date(),
    });
  }, [kpis.gridFrequencyHz, overview, setGridStatus]);

  const alertSeverities = alerts.map((alert) => alert.severity);
  const balanceTone =
    kpis.balanceStatus === 'Deficit'
      ? 'danger'
      : kpis.balanceStatus === 'Surplus'
      ? 'info'
      : 'good';

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-2xl font-bold tracking-tight text-white">
              Renewable Grid Control Room
            </h1>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/15 px-2.5 py-0.5 font-mono text-xs text-emerald-300">
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-400" />
              {kpis.gridFrequencyHz} Hz
            </span>
          </div>
          <p className="mt-1 text-sm text-slate-400">
            Consolidated multi-source visibility across Solar, Wind, Hydro, Biomass & Geothermal assets
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <label className="flex cursor-pointer items-center gap-2 rounded-xl border border-slate-800 bg-slate-900 px-3 py-2 text-xs font-medium text-slate-300">
            <input
              type="checkbox"
              checked={autoPoll}
              onChange={(e) => setAutoPoll(e.target.checked)}
              className="h-3.5 w-3.5 rounded border-slate-700 bg-slate-950 text-emerald-500"
            />
            <span>15s Auto-Poll</span>
          </label>

          {canManagePlants && (
            <button
              type="button"
              onClick={() => {
                setEditingPlant(null);
                setModalOpen(true);
              }}
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-emerald-500"
            >
              <Plus className="h-4 w-4" />
              <span>Add Plant Unit</span>
            </button>
          )}
        </div>
      </div>

      {/* Judge Demo Control Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-800/90 bg-slate-900/70 px-4 py-3">
        <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
          Live Operations & Scenario Simulator
        </span>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={Boolean(busyAction)}
            onClick={handleRefreshLive}
            className="inline-flex items-center gap-1.5 rounded-xl border border-cyan-500/30 bg-cyan-500/15 px-3 py-1.5 text-xs font-semibold text-cyan-200 transition hover:bg-cyan-500/25 disabled:opacity-50"
          >
            {busyAction === 'refresh' ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <RefreshCw className="h-3.5 w-3.5" />
            )}
            <span>Refresh Live Data</span>
          </button>

          <button
            type="button"
            disabled={Boolean(busyAction)}
            onClick={() =>
              handleSimulate('cloud_cover_drop', 'Cloud Cover Simulated')
            }
            className="inline-flex items-center gap-1.5 rounded-xl border border-amber-500/30 bg-amber-500/15 px-3 py-1.5 text-xs font-semibold text-amber-200 transition hover:bg-amber-500/25 disabled:opacity-50"
          >
            <CloudRain className="h-3.5 w-3.5" />
            <span>Simulate Cloud Cover</span>
          </button>

          <button
            type="button"
            disabled={Boolean(busyAction)}
            onClick={() => handleSimulate('wind_surge', 'Wind Surge Simulated')}
            className="inline-flex items-center gap-1.5 rounded-xl border border-violet-500/30 bg-violet-500/15 px-3 py-1.5 text-xs font-semibold text-violet-200 transition hover:bg-violet-500/25 disabled:opacity-50"
          >
            <Wind className="h-3.5 w-3.5" />
            <span>Wind Surge</span>
          </button>

          <button
            type="button"
            disabled={Boolean(busyAction)}
            onClick={() =>
              handleSimulate('inverter_fault', 'Inverter Fault Simulated')
            }
            className="inline-flex items-center gap-1.5 rounded-xl border border-rose-500/30 bg-rose-500/15 px-3 py-1.5 text-xs font-semibold text-rose-200 transition hover:bg-rose-500/25 disabled:opacity-50"
          >
            <ZapOff className="h-3.5 w-3.5" />
            <span>Simulate Inverter Fault</span>
          </button>

          <button
            type="button"
            disabled={Boolean(busyAction)}
            onClick={() =>
              handleSimulate('restore_normal', 'Normal Operation Restored')
            }
            className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-500/30 bg-emerald-500/15 px-3 py-1.5 text-xs font-semibold text-emerald-200 transition hover:bg-emerald-500/25 disabled:opacity-50"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Restore Normal</span>
          </button>
        </div>
      </div>

      <Alert variant="error" message={error} onDismiss={() => setError('')} />

      <div className="grid items-stretch grid-cols-2 gap-3 max-[379px]:grid-cols-1 sm:gap-4 md:grid-cols-3 xl:grid-cols-6">
        <KpiCard
          label="Total Live Output"
          value={kpis.totalOutputMW}
          unit="MW"
          icon={Activity}
          tone="good"
          chip={`${kpis.capacityUtilizationPercent}% cap`}
          chipTone="good"
          subtext={`of ${kpis.totalCapacityMW} MW rated`}
          progress={{ value: kpis.capacityUtilizationPercent }}
          loading={loading && !overview}
        />
        <KpiCard
          label="Grid Balance"
          value={`${kpis.netBalanceMW >= 0 ? '+' : ''}${kpis.netBalanceMW}`}
          unit="MW"
          icon={Scale}
          tone={balanceTone}
          chip={kpis.balanceStatus}
          chipTone={balanceTone}
          subtext={`Demand: ${kpis.demandMW} MW`}
          progress={{
            type: 'balance',
            value: kpis.netBalanceMW,
            reference: kpis.demandMW,
          }}
          loading={loading && !overview}
        />
        <KpiCard
          label="Fleet Efficiency"
          value={kpis.fleetEfficiencyPercent}
          unit="%"
          icon={Gauge}
          tone={kpis.fleetEfficiencyPercent >= 75 ? 'good' : 'warning'}
          chip={kpis.fleetEfficiencyPercent >= 75 ? 'Nominal' : 'Degraded'}
          chipTone={kpis.fleetEfficiencyPercent >= 75 ? 'info' : 'warning'}
          subtext="Avg active conversion"
          progress={{ value: kpis.fleetEfficiencyPercent }}
          loading={loading && !overview}
        />
        <KpiCard
          label="Sources Online"
          value={`${kpis.activeSourcesOnline} / ${kpis.totalSources}`}
          icon={Server}
          tone={kpis.activeSourcesOnline === kpis.totalSources ? 'good' : 'danger'}
          chip={
            kpis.activeSourcesOnline === kpis.totalSources
              ? 'All Healthy'
              : 'Attention'
          }
          chipTone={kpis.activeSourcesOnline === kpis.totalSources ? 'good' : 'danger'}
          subtext="Synchronized units"
          progress={{
            value:
              kpis.totalSources > 0
                ? (kpis.activeSourcesOnline / kpis.totalSources) * 100
                : 0,
          }}
          loading={loading && !overview}
        />
        <KpiCard
          label="Active Alerts"
          value={kpis.activeAlertsCount}
          icon={AlertTriangle}
          tone={kpis.activeAlertsCount === 0 ? 'good' : 'warning'}
          chip={kpis.activeAlertsCount === 0 ? 'Clear' : 'Action Req'}
          chipTone={kpis.activeAlertsCount === 0 ? 'good' : 'warning'}
          subtext="Open anomalies"
          progress={{ type: 'dots', dots: alertSeverities }}
          loading={loading && !overview}
        />
        <KpiCard
          label="Est. CO₂ Offset"
          value={kpis.estimatedCO2SavedTonsDay}
          unit="t"
          icon={Leaf}
          tone="good"
          chip="Clean Dispatch"
          chipTone="good"
          subtext="Metric tons / day"
          loading={loading && !overview}
        />
      </div>

      {loading && !overview ? (
        <div className="flex items-center justify-center rounded-2xl border border-slate-800 bg-slate-900/50 py-20 text-slate-300">
          <Loader2 className="mr-3 h-5 w-5 animate-spin text-emerald-400" />
          <span className="text-sm">Loading live grid telemetry...</span>
        </div>
      ) : (
        <>
          {/* Unified Generation Chart + Energy Mix Donut */}
          <div className="grid gap-6 lg:grid-cols-12">
            <div className="lg:col-span-8">
              <GenerationChart
                timeSeries={overview?.timeSeries || []}
                energyMix={overview?.energyMix || []}
              />
            </div>
            <div className="lg:col-span-4">
              <EnergyMixPanel
                energyMix={overview?.energyMix || []}
                plants={overview?.plants || []}
              />
            </div>
          </div>

          {/* Live Plant Cards Grid */}
          <section className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-lg font-semibold text-white">
                  Generating Stations ({overview?.plants?.length || 0})
                </h2>
                <p className="text-xs text-slate-400">
                  Real-time output, weather context, and health status per unit
                </p>
              </div>
              {!canManagePlants && (
                <span className="rounded-lg border border-slate-800 bg-slate-900 px-2.5 py-1 text-[11px] text-slate-400">
                  View-only role ({user?.role}) • Sign in as Manager to add/edit units
                </span>
              )}
            </div>

            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              {(overview?.plants || []).map((plant) => (
                <PlantCard
                  key={plant.id}
                  plant={plant}
                  canEdit={canManagePlants}
                  onEdit={(target) => {
                    setEditingPlant(target);
                    setModalOpen(true);
                  }}
                  onManualLog={(target) => setManualPlant(target)}
                  onResumeSync={handleResumeSync}
                />
              ))}
            </div>
          </section>

          {/* Alerts & Gemini AI Grid Copilot */}
          <AlertsCopilotPanel
            alerts={alerts}
            onAlertsUpdated={() => fetchDashboardData({ silent: true })}
          />
        </>
      )}

      <PlantModal
        isOpen={modalOpen}
        plant={editingPlant}
        onClose={() => setModalOpen(false)}
        onSave={handleSavePlant}
      />

      <ManualReadingModal
        isOpen={Boolean(manualPlant)}
        plant={manualPlant}
        onClose={() => setManualPlant(null)}
        onSubmit={handleManualSubmit}
      />
    </div>
  );
}
