import { useCallback, useEffect, useMemo, useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import {
  Activity,
  Edit3,
  Gauge,
  Loader2,
  Plus,
  RefreshCw,
  Scale,
  SlidersHorizontal,
  Trash2,
} from 'lucide-react';
import api from '../api/axios';
import AlertsCopilotPanel from '../components/AlertsCopilotPanel';
import ManualReadingModal from '../components/ManualReadingModal';
import PlantModal from '../components/PlantModal';
import StatCard from '../components/StatCard';
import { useToast } from '../components/Toast';
import { useAuth } from '../context/AuthContext';
import { SOURCE_META, STATUS_META } from '../utils/energyTheme';

export default function Workspace() {
  const { setGridStatus } = useOutletContext();
  const { user } = useAuth();
  const { showToast } = useToast();
  const canManagePlants = user?.role === 'manager' || user?.role === 'admin';

  const [overview, setOverview] = useState(null);
  const [alerts, setAlerts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingPlant, setEditingPlant] = useState(null);
  const [manualPlant, setManualPlant] = useState(null);

  const loadWorkspaceData = useCallback(async () => {
    setLoading(true);
    try {
      const [overviewRes, alertsRes] = await Promise.all([
        api.get('/telemetry/overview'),
        api.get('/alerts'),
      ]);
      setOverview(overviewRes.data);
      setAlerts(alertsRes.data.alerts || []);
    } catch (err) {
      showToast({
        variant: 'error',
        title: 'Load failed',
        message: err.response?.data?.message || 'Failed to load fleet & grid data.',
      });
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    loadWorkspaceData();
  }, [loadWorkspaceData]);

  const plants = overview?.plants || [];
  const kpis = overview?.kpis || {
    totalOutputMW: 0,
    totalCapacityMW: 0,
    demandMW: 0,
    netBalanceMW: 0,
    balanceStatus: 'Balanced',
    reserveMarginPercent: 0,
    fleetEfficiencyPercent: 0,
    gridFrequencyHz: 50.0,
  };

  useEffect(() => {
    if (!overview) return;
    setGridStatus({
      frequencyHz: kpis.gridFrequencyHz,
      lastSync: new Date(),
    });
  }, [kpis.gridFrequencyHz, overview, setGridStatus]);

  const sourceBreakdown = useMemo(() => {
    const groups = {};
    for (const plant of plants) {
      if (!groups[plant.type]) {
        groups[plant.type] = {
          type: plant.type,
          units: 0,
          ratedMW: 0,
          outputMW: 0,
          effSum: 0,
        };
      }
      groups[plant.type].units += 1;
      groups[plant.type].ratedMW += plant.ratedCapacityMW || 0;
      groups[plant.type].outputMW += plant.currentOutputMW || 0;
      groups[plant.type].effSum += plant.efficiencyPercent || 0;
    }

    return Object.values(groups).map((g) => ({
      ...g,
      ratedMW: Math.round(g.ratedMW * 100) / 100,
      outputMW: Math.round(g.outputMW * 100) / 100,
      capacityFactor:
        g.ratedMW > 0 ? Math.round((g.outputMW / g.ratedMW) * 100) : 0,
      avgEfficiency: g.units > 0 ? Math.round(g.effSum / g.units) : 0,
    }));
  }, [plants]);

  const handleSavePlant = async (payload, plantId) => {
    if (plantId) {
      await api.patch(`/plants/${plantId}`, payload);
      showToast({
        variant: 'success',
        title: 'Unit updated',
        message: `${payload.name} saved.`,
      });
    } else {
      await api.post('/plants', payload);
      showToast({
        variant: 'success',
        title: 'Unit created',
        message: `${payload.name} added to grid.`,
      });
    }
    await loadWorkspaceData();
  };

  const handleDeletePlant = async (plant) => {
    try {
      await api.delete(`/plants/${plant.id}`);
      showToast({
        variant: 'info',
        title: 'Unit removed',
        message: `${plant.name} decommissioned.`,
      });
      await loadWorkspaceData();
    } catch (err) {
      showToast({
        variant: 'error',
        title: 'Delete failed',
        message: err.response?.data?.message || 'Permission denied.',
      });
    }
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

  return (
    <div className="space-y-8">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white">
            Fleet Registry & Grid Balance
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Source-wise capacity breakdown, supply vs demand balance, and AI Grid Dispatch Copilot.
          </p>
        </div>

        {canManagePlants && (
          <button
            type="button"
            onClick={() => {
              setEditingPlant(null);
              setModalOpen(true);
            }}
            className="inline-flex items-center gap-2 self-start rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-500"
          >
            <Plus className="h-4 w-4" />
            <span>Add Plant Unit</span>
          </button>
        )}
      </div>

      {/* Grid Balance KPIs */}
      <div
        id="fleet-grid-balance"
        className="grid scroll-mt-20 gap-4 sm:grid-cols-2 lg:grid-cols-4"
      >
        <StatCard
          title="Total Supply vs Load"
          value={`${kpis.totalOutputMW} MW`}
          subtitle={`Regional demand: ${kpis.demandMW} MW`}
          icon={Activity}
          badge={`${kpis.gridFrequencyHz} Hz`}
          badgeTone="info"
        />
        <StatCard
          title="Net Grid Balance"
          value={`${kpis.netBalanceMW >= 0 ? '+' : ''}${kpis.netBalanceMW} MW`}
          subtitle={`Reserve margin: ${kpis.reserveMarginPercent}%`}
          icon={Scale}
          badge={kpis.balanceStatus}
          badgeTone={
            kpis.balanceStatus === 'Deficit'
              ? 'danger'
              : kpis.balanceStatus === 'Surplus'
              ? 'info'
              : 'success'
          }
        />
        <StatCard
          title="Fleet Efficiency"
          value={`${kpis.fleetEfficiencyPercent}%`}
          subtitle="Active generating units"
          icon={Gauge}
          badge={kpis.fleetEfficiencyPercent >= 75 ? 'Healthy' : 'Monitor'}
          badgeTone={kpis.fleetEfficiencyPercent >= 75 ? 'success' : 'warning'}
        />
        <StatCard
          title="Installed Capacity"
          value={`${kpis.totalCapacityMW} MW`}
          subtitle={`Across ${plants.length} stations`}
          icon={Activity}
          badge="Active Fleet"
          badgeTone="neutral"
        />
      </div>

      {/* Source-wise Capacity & Efficiency Matrix */}
      <section className="rounded-2xl border border-slate-800/80 bg-slate-900/60 p-5">
        <h2 className="text-base font-semibold text-white">
          Source-Wise Output & Capacity Factor
        </h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {sourceBreakdown.map((item) => {
            const meta = SOURCE_META[item.type] || SOURCE_META.solar;
            const Icon = meta.icon;
            return (
              <div
                key={item.type}
                className="rounded-xl border border-slate-800 bg-slate-950/70 p-4"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Icon className={`h-4 w-4 ${meta.iconClass}`} />
                    <span className="text-sm font-semibold text-white">
                      {meta.label}
                    </span>
                  </div>
                  <span className="text-xs text-slate-400">
                    {item.units} unit{item.units > 1 ? 's' : ''}
                  </span>
                </div>

                <div className="mt-3 flex items-baseline justify-between">
                  <span className="font-mono text-lg font-bold text-white">
                    {item.outputMW} MW
                  </span>
                  <span className="font-mono text-xs text-slate-400">
                    / {item.ratedMW} MW ({item.capacityFactor}%)
                  </span>
                </div>

                <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
                  <div
                    className={`h-full rounded-full ${meta.barClass}`}
                    style={{ width: `${Math.min(100, item.capacityFactor)}%` }}
                  />
                </div>

                <p className="mt-2 text-xs text-slate-400">
                  Avg Efficiency:{' '}
                  <span className="font-mono text-slate-200">
                    {item.avgEfficiency}%
                  </span>
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Fleet Table */}
      <section className="overflow-hidden rounded-2xl border border-slate-800/80 bg-slate-900/60">
        <div className="border-b border-slate-800/80 px-5 py-4">
          <h2 className="text-base font-semibold text-white">
            Registered Generation Units
          </h2>
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-12 text-sm text-slate-400">
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            Loading fleet...
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-800 bg-slate-950/60 text-xs uppercase text-slate-400">
                <tr>
                  <th className="px-5 py-3">Unit Name</th>
                  <th className="px-4 py-3">Source</th>
                  <th className="px-4 py-3">Location</th>
                  <th className="px-4 py-3">Output / Rated</th>
                  <th className="px-4 py-3">Utilization</th>
                  <th className="px-4 py-3">Origin</th>
                  <th className="px-4 py-3">Status</th>
                  {canManagePlants && (
                    <th className="px-5 py-3 text-right">Actions</th>
                  )}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70">
                {plants.map((plant) => {
                  const sMeta = SOURCE_META[plant.type] || SOURCE_META.solar;
                  const stMeta = STATUS_META[plant.status] || STATUS_META.optimal;
                  const isManual = plant.lastReadingSource === 'manual_entry';
                  const originLabel =
                    plant.lastReadingSource === 'manual_entry'
                      ? 'Manual Override'
                      : plant.lastReadingSource === 'simulated'
                      ? 'Simulated'
                      : 'Weather API';
                  return (
                    <tr key={plant.id} className="hover:bg-slate-900/80">
                      <td className="px-5 py-3.5 font-medium text-white">
                        {plant.name}
                      </td>
                      <td className="px-4 py-3.5">
                        <span
                          className={`rounded-full border px-2.5 py-0.5 text-xs font-medium ${sMeta.badgeClass}`}
                        >
                          {sMeta.label}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 text-xs text-slate-400">
                        {plant.location?.city}, {plant.location?.state}
                      </td>
                      <td className="px-4 py-3.5 font-mono text-xs text-slate-200">
                        {plant.currentOutputMW} / {plant.ratedCapacityMW} MW
                      </td>
                      <td className="px-4 py-3.5 font-mono text-xs text-slate-300">
                        {plant.efficiencyPercent}%
                      </td>
                      <td className="px-4 py-3.5 text-xs text-slate-300">
                        {originLabel}
                      </td>
                      <td className="px-4 py-3.5">
                        <span
                          className={`rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${stMeta.className}`}
                        >
                          {stMeta.label}
                        </span>
                      </td>
                      {canManagePlants && (
                        <td className="px-5 py-3.5 text-right">
                          <div className="inline-flex gap-2">
                            <button
                              type="button"
                              onClick={() => setManualPlant(plant)}
                              className="rounded-lg border border-amber-500/30 p-1.5 text-amber-300 hover:bg-amber-500/15"
                              title="Log manual reading"
                            >
                              <SlidersHorizontal className="h-3.5 w-3.5" />
                            </button>
                            {isManual && (
                              <button
                                type="button"
                                onClick={() => handleResumeSync(plant)}
                                className="rounded-lg border border-cyan-500/30 p-1.5 text-cyan-300 hover:bg-cyan-500/15"
                                title="Resume Auto-Sync"
                              >
                                <RefreshCw className="h-3.5 w-3.5" />
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => {
                                setEditingPlant(plant);
                                setModalOpen(true);
                              }}
                              className="rounded-lg border border-slate-700 p-1.5 text-slate-300 hover:bg-slate-800 hover:text-white"
                              title="Edit unit"
                            >
                              <Edit3 className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeletePlant(plant)}
                              className="rounded-lg border border-rose-500/30 p-1.5 text-rose-300 hover:bg-rose-500/15"
                              title="Delete unit"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </td>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Live Alerts & AI Grid Operations Copilot */}
      <AlertsCopilotPanel
        alerts={alerts}
        onAlertsUpdated={loadWorkspaceData}
      />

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
