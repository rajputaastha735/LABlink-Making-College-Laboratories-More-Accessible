// client/src/pages/UtilisationOptimiserPage.jsx
import React, { useState, useEffect, useCallback } from 'react';
import { api } from '../api/apiClient.js';

export function UtilisationOptimiserPage({ currentUser, onRoleSwitch, onNotify }) {
  const [metrics, setMetrics] = useState(null);
  const [simulation, setSimulation] = useState(null);
  const [loading, setLoading] = useState(false);
  const [simLoading, setSimLoading] = useState(false);
  const [error, setError] = useState('');

  const fetchMetrics = useCallback(async () => {
    if (currentUser.role !== 'admin') return;
    try {
      setLoading(true);
      setError('');
      const data = await api.getUtilisationMetrics();
      setMetrics(data);
    } catch (err) {
      setError(err.message || 'Failed to fetch laboratory utilisation metrics.');
      onNotify({ type: 'error', message: err.message });
    } finally {
      setLoading(false);
    }
  }, [currentUser.role, onNotify]);

  const runSimulation = useCallback(async () => {
    try {
      setSimLoading(true);
      const simData = await api.getSimulation();
      setSimulation(simData);
      onNotify({
        type: 'success',
        message: `Simulation computed: ConflictResolver serves ${simData.comparison.servedImprovement > 0 ? '+' : ''}${simData.comparison.servedImprovement} additional researchers.`
      });
    } catch (err) {
      onNotify({ type: 'error', message: `Simulation run failed: ${err.message}` });
    } finally {
      setSimLoading(false);
    }
  }, [onNotify]);

  useEffect(() => {
    fetchMetrics();
    runSimulation();
  }, [fetchMetrics, runSimulation]);

  if (currentUser.role !== 'admin') {
    return (
      <section aria-labelledby="optimiser-heading">
        <div className="page-header">
          <h1 id="optimiser-heading" className="page-title">Utilisation Optimiser</h1>
          <p className="page-subtitle">Centralized laboratory capacity planning and inter-departmental resource balancing.</p>
        </div>

        <div className="card" style={{ textAlign: 'center', padding: '3rem' }}>
          <span style={{ fontSize: '2.5rem' }} role="img" aria-label="Lock">🔒</span>
          <h2 style={{ fontSize: '1.25rem', fontWeight: 700, margin: '1rem 0 0.5rem', color: '#0f172a' }}>
            Administrator Access Required
          </h2>
          <p style={{ color: '#475569', maxWidth: '480px', margin: '0 auto 1.5rem', lineHeight: '1.5' }}>
            The Utilisation Optimiser view contains institution-wide analytics and capacity balancing controls reserved for Central Lab Administrators.
          </p>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => onRoleSwitch('admin')}
          >
            Switch to Admin Role
          </button>
        </div>
      </section>
    );
  }

  return (
    <section aria-labelledby="optimiser-heading">
      <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h1 id="optimiser-heading" className="page-title">Utilisation Optimiser & Simulation</h1>
          <p className="page-subtitle">
            Empirical scheduling simulation, capacity utilisation analytics, and inter-departmental load balancing.
          </p>
        </div>

        <button
          type="button"
          className="btn btn-primary"
          onClick={runSimulation}
          disabled={simLoading}
        >
          {simLoading ? 'Running Simulation...' : '▶ Re-run Allocation Simulation'}
        </button>
      </div>

      {loading ? (
        <div style={{ textAlign: 'center', padding: '3rem', color: '#64748b' }} aria-live="polite">
          Calculating laboratory utilisation metrics...
        </div>
      ) : error ? (
        <div className="alert alert-error" role="alert">
          ⚠ {error}
        </div>
      ) : metrics ? (
        <div>
          {/* Top KPI Metrics Cards */}
          <div className="metrics-kpi-grid">
            <div className="kpi-card">
              <div className="kpi-title">Avg Campus Utilisation</div>
              <div className="kpi-value">{metrics.overview.averageCampusUtilisation}%</div>
              <div className="kpi-subtext">Across 5 academic departments</div>
            </div>

            <div className="kpi-card" style={{ borderLeftColor: '#059669' }}>
              <div className="kpi-title">Total Equipment Units</div>
              <div className="kpi-value">{metrics.overview.totalEquipmentCount}</div>
              <div className="kpi-subtext">Active campus lab instruments</div>
            </div>

            <div className="kpi-card" style={{ borderLeftColor: '#d97706' }}>
              <div className="kpi-title">Confirmed Slot Hours</div>
              <div className="kpi-value">{metrics.overview.totalActiveBookings} hrs</div>
              <div className="kpi-subtext">Active bookings this cycle</div>
            </div>

            <div className="kpi-card" style={{ borderLeftColor: '#dc2626' }}>
              <div className="kpi-title">Underused Instruments</div>
              <div className="kpi-value">{metrics.overview.underusedCount}</div>
              <div className="kpi-subtext">&lt; 25% capacity threshold</div>
            </div>
          </div>

          {/* SIMULATION BEFORE/AFTER COMPARISON TABLE */}
          {simulation && (
            <div className="card" style={{ marginBottom: '1.5rem', backgroundColor: '#fcfcfd', border: '2px solid #3b82f6' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem', flexWrap: 'wrap', gap: '0.5rem' }}>
                <div>
                  <h2 style={{ fontSize: '1.2rem', fontWeight: 700, color: '#0f172a' }}>
                    Empirical Policy Simulation: First-Come-First-Served vs. ConflictResolver
                  </h2>
                  <p style={{ fontSize: '0.85rem', color: '#475569' }}>
                    Computed across {simulation.totalRequestsEvaluated} pending access requests. All metrics are computed directly from allocation outcomes.
                  </p>
                </div>
                <span className="status-badge available" style={{ fontSize: '0.8rem' }}>
                  ✓ 100% Data-Computed
                </span>
              </div>

              <div className="data-table-container">
                <table className="data-table" aria-label="Before and After Scheduling Simulation Comparison">
                  <thead>
                    <tr>
                      <th scope="col">Performance Metric</th>
                      <th scope="col" style={{ color: '#475569' }}>Model 1: Naive FCFS</th>
                      <th scope="col" style={{ color: '#1d4ed8' }}>Model 2: ConflictResolver</th>
                      <th scope="col" style={{ color: '#047857' }}>Net Optimization Gain</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <th scope="row" style={{ textAlign: 'left', fontWeight: 600 }}>Researchers Served</th>
                      <td>{simulation.fcfsResults.requestsServed} of {simulation.totalRequestsEvaluated} ({simulation.fcfsResults.requestsServedPercent}%)</td>
                      <td><strong>{simulation.conflictResolverResults.requestsServed} of {simulation.totalRequestsEvaluated} ({simulation.conflictResolverResults.requestsServedPercent}%)</strong></td>
                      <td style={{ color: '#047857', fontWeight: 700 }}>
                        +{simulation.comparison.servedImprovement} researchers (+{simulation.comparison.servedPercentDelta}%)
                      </td>
                    </tr>
                    <tr>
                      <th scope="row" style={{ textAlign: 'left', fontWeight: 600 }}>Deadlines Met</th>
                      <td>{simulation.fcfsResults.deadlinesMet} of {simulation.fcfsResults.requestsServed} ({simulation.fcfsResults.deadlinesMetPercent}%)</td>
                      <td><strong>{simulation.conflictResolverResults.deadlinesMet} of {simulation.conflictResolverResults.requestsServed} ({simulation.conflictResolverResults.deadlinesMetPercent}%)</strong></td>
                      <td style={{ color: '#047857', fontWeight: 700 }}>
                        +{simulation.comparison.deadlinesMetImprovement} projects (+{simulation.comparison.deadlinesMetPercentDelta}%)
                      </td>
                    </tr>
                    <tr>
                      <th scope="row" style={{ textAlign: 'left', fontWeight: 600 }}>Average Waiting Time</th>
                      <td>{simulation.fcfsResults.averageWaitDays} days</td>
                      <td><strong>{simulation.conflictResolverResults.averageWaitDays} days</strong></td>
                      <td style={{ color: '#047857', fontWeight: 700 }}>
                        {simulation.comparison.waitDaysSaved > 0 ? `-${simulation.comparison.waitDaysSaved} days faster` : `${simulation.comparison.waitDaysSaved} days`}
                      </td>
                    </tr>
                    <tr>
                      <th scope="row" style={{ textAlign: 'left', fontWeight: 600 }}>Laboratory Utilisation Rate</th>
                      <td>{simulation.fcfsResults.utilisationPercent}%</td>
                      <td><strong>{simulation.conflictResolverResults.utilisationPercent}%</strong></td>
                      <td style={{ color: '#047857', fontWeight: 700 }}>
                        +{simulation.comparison.utilisationGainPercent}% throughput
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Department Utilisation & Recommendations Grid */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(360px, 1fr))', gap: '1.5rem', marginBottom: '1.5rem' }}>
            {/* Department Breakdown Bar Chart */}
            <div className="card">
              <h2 style={{ fontSize: '1.15rem', fontWeight: 700, marginBottom: '1rem', color: '#0f172a' }}>
                Department Laboratory Utilisation
              </h2>
              <p style={{ fontSize: '0.85rem', color: '#64748b', marginBottom: '1.25rem' }}>
                Percentage of operational slot capacity actively booked by students & faculty.
              </p>

              <div>
                {metrics.departmentMetrics.map((dept) => (
                  <div key={dept.department} className="dept-progress-item">
                    <div className="dept-progress-header">
                      <span><strong>{dept.department}</strong> ({dept.totalItems} items, {dept.totalUnits} units)</span>
                      <span><strong>{dept.utilisationRate}%</strong> ({dept.totalBookedHours}/{dept.totalCapacity} hrs)</span>
                    </div>
                    <div
                      className="progress-track"
                      role="progressbar"
                      aria-valuenow={dept.utilisationRate}
                      aria-valuemin="0"
                      aria-valuemax="100"
                      aria-label={`${dept.department} utilisation: ${dept.utilisationRate}%`}
                    >
                      <div
                        className="progress-fill"
                        style={{
                          width: `${Math.max(4, dept.utilisationRate)}%`,
                          backgroundColor:
                            dept.utilisationRate >= 50
                              ? '#059669'
                              : dept.utilisationRate >= 25
                              ? '#1d4ed8'
                              : '#d97706'
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* AI / Heuristic Optimisation Insights */}
            <div className="card">
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.5rem' }}>
                <span style={{ fontSize: '1.3rem' }} aria-hidden="true">💡</span>
                <h2 style={{ fontSize: '1.15rem', fontWeight: 700, color: '#0f172a' }}>
                  Resource Optimisation Insights
                </h2>
              </div>
              <p style={{ fontSize: '0.85rem', color: '#64748b', marginBottom: '1rem' }}>
                Actionable recommendations to maximize laboratory throughput and eliminate bottlenecks.
              </p>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                {metrics.recommendations?.map((rec) => (
                  <div
                    key={rec.id}
                    style={{
                      padding: '0.75rem',
                      borderRadius: '4px',
                      backgroundColor: '#f8fafc',
                      border: '1px solid #e2e8f0',
                      borderLeft: `4px solid ${
                        rec.impact === 'Critical'
                          ? '#dc2626'
                          : rec.impact === 'High'
                          ? '#d97706'
                          : '#0284c7'
                      }`
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.25rem' }}>
                      <strong style={{ fontSize: '0.9rem', color: '#0f172a' }}>{rec.title}</strong>
                      <span
                        className="status-badge"
                        style={{
                          fontSize: '0.7rem',
                          padding: '0.1rem 0.4rem',
                          backgroundColor: rec.impact === 'Critical' ? '#fef2f2' : rec.impact === 'High' ? '#fffbeb' : '#f0f9ff',
                          color: rec.impact === 'Critical' ? '#991b1b' : rec.impact === 'High' ? '#92400e' : '#075985',
                          borderColor: rec.impact === 'Critical' ? '#fca5a5' : rec.impact === 'High' ? '#fcd34d' : '#bae6fd'
                        }}
                      >
                        {rec.impact} Impact
                      </span>
                    </div>
                    <p style={{ fontSize: '0.85rem', color: '#334155', lineHeight: '1.4' }}>
                      {rec.description}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Underused Equipment Table */}
          <div className="card">
            <h2 style={{ fontSize: '1.15rem', fontWeight: 700, marginBottom: '0.5rem', color: '#0f172a' }}>
              Underused Laboratory Equipment (&lt; 25% Utilisation)
            </h2>
            <p style={{ fontSize: '0.85rem', color: '#64748b', marginBottom: '1rem' }}>
              Instruments currently running below capacity. Targeted for cross-departmental scheduling and student project prompts.
            </p>

            {metrics.underusedEquipment.length === 0 ? (
              <p style={{ color: '#059669', fontWeight: 600 }}>
                ✓ Excellent! All operational equipment items are performing above the 25% utilisation baseline.
              </p>
            ) : (
              <div className="data-table-container">
                <table className="data-table" aria-label="Underused Laboratory Equipment">
                  <thead>
                    <tr>
                      <th scope="col">Instrument Name</th>
                      <th scope="col">Department</th>
                      <th scope="col">Laboratory Location</th>
                      <th scope="col">Capacity (Hrs/Wk)</th>
                      <th scope="col">Booked Hours</th>
                      <th scope="col">Utilisation</th>
                      <th scope="col">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {metrics.underusedEquipment.map((eq) => (
                      <tr key={eq.id}>
                        <td><strong>{eq.name}</strong></td>
                        <td><span className="dept-tag">{eq.department}</span></td>
                        <td>{eq.lab}</td>
                        <td>{eq.unitCapacity} hrs</td>
                        <td>{eq.bookedHours} hrs</td>
                        <td>
                          <span style={{ fontWeight: 700, color: eq.utilisationRate === 0 ? '#b91c1c' : '#b45309' }}>
                            {eq.utilisationRate}%
                          </span>
                        </td>
                        <td>
                          <span className={`status-badge ${eq.status === 'Available' ? 'available' : 'in-use'}`}>
                            {eq.status}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      ) : null}
    </section>
  );
}
