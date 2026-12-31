import React, { useMemo, useState } from 'react';
import {
  Wrench,
  ShieldCheck,
  CheckCircle2,
  Award,
  ArrowRight,
  RotateCcw,
  ClipboardList,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import AppShell from '../components/AppShell';
import EmptyState from '../components/EmptyState';
import StatusBadge from '../components/StatusBadge';
import Modal from '../components/Modal';

export default function TechnicianDashboard() {
  const {
    data,
    currentUser,
    selectedBooking,
    setSelectedBookingId,
    pendingQACount,
    toggleTechTask,
    moveBookingToInProgress,
    moveBookingToQA,
    updateQACheckpoint,
    updateQANotes,
    approveAndReleaseQA,
    returnQAForRework,
  } = useApp();

  const [activeTab, setActiveTab] = useState('jobs'); // 'jobs' | 'qa'
  const [scope, setScope] = useState('mine'); // 'mine' | 'all'
  const [statusFilter, setStatusFilter] = useState('All');
  const [detailBookingId, setDetailBookingId] = useState(null);

  const techName = currentUser.name;

  const scopedBookings = useMemo(() => {
    const base =
      scope === 'mine'
        ? data.bookings.filter((b) => b.technicianId === currentUser.id)
        : data.bookings;
    if (statusFilter === 'All') return base;
    return base.filter((b) => b.status === statusFilter);
  }, [data.bookings, scope, currentUser.id, statusFilter]);

  const activeJobsCount = data.bookings.filter(
    (b) => b.status === 'Assigned' || b.status === 'In Progress'
  ).length;
  const completedCount = data.bookings.filter((b) => b.status === 'Completed').length;
  const avgReadiness = data.bookings.length
    ? Math.round(
        data.bookings.reduce((sum, b) => {
          const passed = b.qaChecks.filter((c) => c.status === 'Pass').length;
          return sum + (passed / b.qaChecks.length) * 100;
        }, 0) / data.bookings.length
      )
    : 0;

  const detailBooking = useMemo(
    () => data.bookings.find((b) => b.id === detailBookingId) || null,
    [data.bookings, detailBookingId]
  );

  /** Why the selected vehicle cannot be released yet. Empty when it can. */
  const getReleaseHint = (b) => {
    if (b.status === 'Completed') return 'This vehicle is already released.';
    if (b.status !== 'QA Review') return 'Move the job to QA Review first.';
    if (b.techTasks.some((t) => !t.done)) return 'Finish all bay tasks first.';
    if (b.qaChecks.some((c) => c.status !== 'Pass')) return 'Pass all 10 checks to release the vehicle.';
    return '';
  };
  const releaseHint = selectedBooking ? getReleaseHint(selectedBooking) : '';

  const openQAFor = (bookingId) => {
    setSelectedBookingId(bookingId);
    setActiveTab('qa');
  };

  return (
    <AppShell
      title="Technician Dashboard"
      subtitle={`Assigned service jobs & integrated 10-point QA sign-off · ${techName}`}
    >
      {/* Top Summary Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 mb-5">
        <div className="bg-white border border-neutral-200 rounded-2xl p-4 shadow-card flex items-center justify-between">
          <div>
            <div className="text-xs font-semibold text-ink-muted">Active Bay Jobs</div>
            <div className="font-display text-2xl font-extrabold text-ink mt-0.5">
              {activeJobsCount}
            </div>
          </div>
          <span className="w-9 h-9 rounded-xl bg-brand-100 text-brand-600 flex items-center justify-center">
            <Wrench className="w-4 h-4" />
          </span>
        </div>

        <div className="bg-white border border-neutral-200 rounded-2xl p-4 shadow-card flex items-center justify-between">
          <div>
            <div className="text-xs font-semibold text-ink-muted">Vehicles in QA Review</div>
            <div className="font-display text-2xl font-extrabold text-ink mt-0.5">
              {pendingQACount}
            </div>
          </div>
          <span className="w-9 h-9 rounded-xl bg-[#F3E8FF] text-[#7C3AED] flex items-center justify-center">
            <ShieldCheck className="w-4 h-4" />
          </span>
        </div>

        <div className="bg-white border border-neutral-200 rounded-2xl p-4 shadow-card flex items-center justify-between">
          <div>
            <div className="text-xs font-semibold text-ink-muted">Completed &amp; Released</div>
            <div className="font-display text-2xl font-extrabold text-ink mt-0.5">
              {completedCount}
            </div>
          </div>
          <span className="w-9 h-9 rounded-xl bg-[#EAF7F0] text-[#147048] flex items-center justify-center">
            <CheckCircle2 className="w-4 h-4" />
          </span>
        </div>

        <div className="bg-white border border-neutral-200 rounded-2xl p-4 shadow-card flex items-center justify-between">
          <div>
            <div className="text-xs font-semibold text-ink-muted">Avg QA Readiness</div>
            <div className="font-display text-2xl font-extrabold text-ink font-mono mt-0.5">
              {avgReadiness}%
            </div>
          </div>
          <span className="w-9 h-9 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
            <Award className="w-4 h-4" />
          </span>
        </div>
      </div>

      {/* Unified Role Toolbar: Jobs Tab vs Merged 10-Point QA Inspection Tab */}
      <div className="flex items-center justify-between gap-3 flex-wrap mb-5">
        <div className="inline-flex items-center p-1 rounded-xl bg-neutral-200/80 gap-1">
          <button
            type="button"
            onClick={() => setActiveTab('jobs')}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold transition ${
              activeTab === 'jobs'
                ? 'bg-white text-ink shadow-xs'
                : 'text-neutral-600 hover:text-ink'
            }`}
          >
            <Wrench className="w-3.5 h-3.5" />
            Service Jobs &amp; Bay Checklist
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('qa')}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold transition ${
              activeTab === 'qa'
                ? 'bg-white text-ink shadow-xs'
                : 'text-neutral-600 hover:text-ink'
            }`}
          >
            <ShieldCheck className="w-3.5 h-3.5" />
            10-Point QA Sign-Off
            {pendingQACount > 0 && (
              <span className="px-1.5 py-0.5 rounded-full bg-brand-600 text-white text-[10px] font-bold">
                {pendingQACount}
              </span>
            )}
          </button>
        </div>

        {activeTab === 'jobs' ? (
          <div className="flex items-center gap-2 flex-wrap">
            {/* Scope Toggle: Assigned to Me (default matches V2 Page 4) vs All Bays */}
            <div className="inline-flex rounded-xl border border-neutral-200 bg-white p-0.5 text-xs">
              <button
                type="button"
                onClick={() => setScope('mine')}
                className={`px-3 py-1.5 rounded-lg font-semibold transition ${
                  scope === 'mine' ? 'bg-brand-100 text-brand-600' : 'text-neutral-600'
                }`}
              >
                My Jobs ({techName.split(' ')[0]})
              </button>
              <button
                type="button"
                onClick={() => setScope('all')}
                className={`px-3 py-1.5 rounded-lg font-semibold transition ${
                  scope === 'all' ? 'bg-brand-100 text-brand-600' : 'text-neutral-600'
                }`}
              >
                All Bay Jobs ({data.bookings.length})
              </button>
            </div>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-3 py-1.5 rounded-xl border border-neutral-200 bg-white text-xs font-semibold text-ink focus:outline-none focus:border-brand-600"
            >
              {['All', 'Pending', 'Assigned', 'In Progress', 'QA Review', 'Completed'].map((st) => (
                <option key={st} value={st}>
                  Status: {st}
                </option>
              ))}
            </select>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setActiveTab('jobs')}
            className="px-3.5 py-2 rounded-xl border border-neutral-200 bg-white hover:bg-neutral-50 text-xs font-semibold text-ink transition"
          >
            ← Back to Service Jobs
          </button>
        )}
      </div>

      {/* TAB 1: SERVICE JOBS (Matches V2 Page 4 cards + expandable 6-point checklist) */}
      {activeTab === 'jobs' && (
        <>
          {scopedBookings.length === 0 ? (
            <div className="bg-white border border-dashed border-neutral-300 rounded-2xl p-10 text-center">
              <div className="font-bold text-ink mb-1">No matching service jobs</div>
              <p className="text-xs text-ink-muted mb-4">
                Try switching to &ldquo;All Bay Jobs&rdquo; or resetting the status filter.
              </p>
              <button
                type="button"
                onClick={() => {
                  setScope('all');
                  setStatusFilter('All');
                }}
                className="px-4 py-2 rounded-xl bg-brand-600 text-white text-xs font-semibold"
              >
                Show All Bay Jobs
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              {scopedBookings.map((b) => {
                const doneCount = b.techTasks.filter((t) => t.done).length;
                const totalTasks = b.techTasks.length;
                const taskPct = Math.round((doneCount / totalTasks) * 100);
                const qaPassed = b.qaChecks.filter((c) => c.status === 'Pass').length;

                return (
                  <article
                    key={b.id}
                    className="bg-white border border-neutral-200 rounded-2xl p-5 shadow-card flex flex-col justify-between gap-4"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <div className="flex items-center gap-2 flex-wrap">
                            <h3 className="text-base font-bold text-ink">{b.vehicleName}</h3>
                            <span className="font-mono text-xs font-bold text-brand-600">
                              {b.id}
                            </span>
                          </div>
                          <div className="text-xs text-ink-muted mt-1">
                            {b.serviceName} · {b.bay} ·{' '}
                            <span className="font-mono">{b.date}</span>
                          </div>
                          <div className="text-xs text-ink-muted mt-1">
                            Technician: <strong className="text-ink">{b.technician}</strong>
                          </div>
                        </div>
                        <StatusBadge status={b.status} />
                      </div>

                      <div className="mt-3 p-3 rounded-xl bg-surface-warm border border-brand-100 text-xs text-ink-secondary">
                        <strong>Notes:</strong> {b.notes || 'None'}
                      </div>

                      {/* Bay Task Progress */}
                      <div className="mt-4">
                        <div className="flex justify-between text-xs font-semibold mb-1.5">
                          <span className="text-ink-muted">6-Point Bay Diagnostic Checklist</span>
                          <span className="font-mono text-ink">
                            {doneCount}/{totalTasks} done ({taskPct}%)
                          </span>
                        </div>
                        <div className="w-full h-2 rounded-full bg-neutral-100 overflow-hidden mb-3">
                          <div
                            className={`h-full rounded-full transition-all ${
                              taskPct === 100 ? 'bg-[#147048]' : 'bg-brand-600'
                            }`}
                            style={{ width: `${taskPct}%` }}
                          />
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          {b.techTasks.map((task, idx) => (
                            <button
                              key={task.label}
                              type="button"
                              onClick={() => toggleTechTask(b, idx)}
                              className={`flex items-center justify-between gap-2 px-3 py-2 rounded-xl border text-xs font-semibold text-left transition ${
                                task.done
                                  ? 'bg-[#EAF7F0] border-[#C6EBD7] text-[#147048]'
                                  : 'bg-neutral-50 border-neutral-200 text-ink-secondary hover:border-brand-300'
                              }`}
                            >
                              <span className="truncate">{task.label}</span>
                              <span
                                className={`px-2 py-0.5 rounded-full text-[10px] font-bold shrink-0 ${
                                  task.done
                                    ? 'bg-[#147048] text-white'
                                    : 'bg-neutral-200 text-neutral-600'
                                }`}
                              >
                                {task.done ? '✓ Done' : 'Todo'}
                              </span>
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>

                    {/* Action Bar matching V2 Page 4 */}
                    <div className="flex items-center gap-2.5 pt-2 border-t border-neutral-100 flex-wrap">
                      {b.status === 'Pending' ? (
                        <span className="flex-1 py-2.5 px-4 rounded-xl bg-neutral-100 text-neutral-600 text-xs font-semibold text-center">
                          Waiting for the admin to choose a technician
                        </span>
                      ) : b.status === 'Assigned' ? (
                        <button
                          type="button"
                          onClick={() => moveBookingToInProgress(b.id)}
                          className="flex-1 py-2.5 px-4 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-xs font-semibold shadow-brand transition inline-flex items-center justify-center gap-1.5"
                        >
                          Move to In Progress
                          <ArrowRight className="w-3.5 h-3.5" />
                        </button>
                      ) : b.status === 'In Progress' ? (
                        <button
                          type="button"
                          onClick={() => {
                            moveBookingToQA(b);
                            setActiveTab('qa');
                          }}
                          className="flex-1 py-2.5 px-4 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-xs font-semibold shadow-brand transition inline-flex items-center justify-center gap-1.5"
                        >
                          Move to QA Review
                          <ArrowRight className="w-3.5 h-3.5" />
                        </button>
                      ) : b.status === 'QA Review' ? (
                        <button
                          type="button"
                          onClick={() => openQAFor(b.id)}
                          className="flex-1 py-2.5 px-4 rounded-xl bg-brand-100 hover:bg-brand-200 text-brand-700 text-xs font-semibold transition inline-flex items-center justify-center gap-1.5"
                        >
                          Continue 10-Point QA ({qaPassed}/{b.qaChecks.length})
                          <ArrowRight className="w-3.5 h-3.5" />
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => openQAFor(b.id)}
                          className="flex-1 py-2.5 px-4 rounded-xl border border-neutral-200 hover:bg-neutral-50 text-ink text-xs font-semibold transition"
                        >
                          View QA Sign-Off Report
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => setDetailBookingId(b.id)}
                        className="py-2.5 px-4 rounded-xl border border-neutral-200 hover:bg-neutral-50 text-ink-secondary text-xs font-semibold transition inline-flex items-center gap-1.5"
                      >
                        <ClipboardList className="w-3.5 h-3.5" />
                        Job details
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </>
      )}

      {/* TAB 2: INTEGRATED 10-POINT QA INSPECTION & SIGN-OFF */}
      {activeTab === 'qa' && !selectedBooking && (
        <EmptyState title="No jobs yet" message="Bookings will show here when customers make them." />
      )}
      {activeTab === 'qa' && selectedBooking && (
        <div className="space-y-5">
          {/* Booking Switcher Bar */}
          <div className="flex items-center justify-between gap-3 flex-wrap">
            <div className="flex items-center gap-2.5 flex-wrap">
              <label className="text-xs font-semibold text-ink-muted">Inspecting Booking:</label>
              <select
                value={selectedBooking.id}
                onChange={(e) => setSelectedBookingId(e.target.value)}
                className="px-3 py-2 rounded-xl border border-neutral-200 bg-white text-xs font-semibold text-ink focus:outline-none focus:border-brand-600"
              >
                {data.bookings.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.id} — {item.vehicleName} ({item.status})
                  </option>
                ))}
              </select>
            </div>
            <StatusBadge status={selectedBooking.status} />
          </div>

          <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
            {/* Left Stack: 6-Point Bay Strip + 10-Point QA Checklist */}
            <div className="xl:col-span-8 space-y-5">
              {/* Bay Checklist Strip */}
              <div className="bg-white border border-neutral-200 rounded-2xl shadow-card overflow-hidden">
                <div className="px-5 py-3.5 border-b border-neutral-100 flex items-center justify-between">
                  <div>
                    <h3 className="text-sm font-bold text-ink">Bay Service Checklist (6-Point)</h3>
                    <p className="text-xs text-ink-muted">
                      Verify all bay items are complete before final release
                    </p>
                  </div>
                  <span className="font-mono text-xs font-bold text-brand-600">
                    {selectedBooking.techTasks.filter((t) => t.done).length}/
                    {selectedBooking.techTasks.length} Done
                  </span>
                </div>
                <div className="p-4 grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  {selectedBooking.techTasks.map((task, idx) => (
                    <button
                      key={task.label}
                      type="button"
                      onClick={() => toggleTechTask(selectedBooking, idx)}
                      className={`px-3 py-2 rounded-xl border text-xs font-semibold flex items-center justify-between gap-2 transition ${
                        task.done
                          ? 'bg-[#EAF7F0] border-[#C6EBD7] text-[#147048]'
                          : 'bg-neutral-50 border-neutral-200 text-ink-secondary hover:border-brand-300'
                      }`}
                    >
                      <span className="truncate">{task.label}</span>
                      <span>{task.done ? '✓' : '·'}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* 10-Point QA Checklist */}
              <div className="bg-white border border-neutral-200 rounded-2xl shadow-card overflow-hidden">
                <div className="px-5 py-4 border-b border-neutral-100">
                  <h3 className="text-base font-bold text-ink">
                    10-Point QA Inspection Checklist
                  </h3>
                  <p className="text-xs text-ink-muted mt-0.5">
                    {selectedBooking.id} — {selectedBooking.vehicleName} · Select Pass, Pending, or
                    Flag
                  </p>
                </div>

                <div className="divide-y divide-neutral-100">
                  {selectedBooking.qaChecks.map((cp) => (
                    <div
                      key={cp.id}
                      className="px-5 py-3 flex items-center justify-between gap-3 flex-wrap"
                    >
                      <div className="flex items-center gap-3 text-sm font-medium text-ink">
                        <span className="w-6 h-6 rounded-lg bg-neutral-100 text-neutral-600 text-xs font-bold flex items-center justify-center shrink-0">
                          {cp.id}
                        </span>
                        <span>{cp.label}</span>
                      </div>

                      <div className="inline-flex p-0.5 rounded-lg bg-neutral-100 gap-0.5">
                        {['Pass', 'Pending', 'Flag'].map((st) => {
                          const active = cp.status === st;
                          const activeCls =
                            st === 'Pass'
                              ? 'bg-[#147048] text-white'
                              : st === 'Pending'
                                ? 'bg-amber-500 text-white'
                                : 'bg-red-600 text-white';
                          return (
                            <button
                              key={st}
                              type="button"
                              onClick={() => updateQACheckpoint(selectedBooking, cp.id, st)}
                              disabled={selectedBooking.status !== 'QA Review'}
                              className={`px-2.5 py-1 rounded-md text-xs font-semibold transition disabled:cursor-not-allowed disabled:opacity-60 ${
                                active ? activeCls : 'text-neutral-600 hover:text-ink'
                              }`}
                            >
                              {st}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Right Summary & Sign-Off Controls */}
            <aside className="xl:col-span-4 xl:sticky xl:top-[96px] bg-white border border-neutral-200 rounded-2xl shadow-card overflow-hidden">
              <div className="px-5 py-4 border-b border-neutral-100">
                <h3 className="text-base font-bold text-ink">Inspection Summary</h3>
              </div>

              <div className="p-5 space-y-4">
                {(() => {
                  const passed = selectedBooking.qaChecks.filter((c) => c.status === 'Pass').length;
                  const flagged = selectedBooking.qaChecks.filter(
                    (c) => c.status === 'Flag'
                  ).length;
                  const score = Math.round((passed / selectedBooking.qaChecks.length) * 100);
                  return (
                    <div className="p-4 rounded-xl bg-surface-warm border border-brand-100 text-center">
                      <div className="text-[11px] font-bold uppercase tracking-wider text-ink-muted">
                        QA Readiness Score
                      </div>
                      <div className="font-display font-mono text-4xl font-extrabold text-ink my-1">
                        {score}%
                      </div>
                      <div className="text-xs text-ink-muted mb-3">
                        {passed} of {selectedBooking.qaChecks.length} checkpoints passed
                        {flagged > 0 && (
                          <span className="text-red-600 font-bold"> · {flagged} flagged</span>
                        )}
                      </div>
                      <div className="w-full h-2 rounded-full bg-neutral-200 overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all ${
                            score === 100 ? 'bg-[#147048]' : 'bg-brand-600'
                          }`}
                          style={{ width: `${score}%` }}
                        />
                      </div>
                    </div>
                  );
                })()}

                <div className="space-y-2 text-xs">
                  <div className="flex justify-between gap-2">
                    <span className="text-ink-muted">Vehicle</span>
                    <span className="font-semibold text-ink text-right">
                      {selectedBooking.vehicleName} ({selectedBooking.plate})
                    </span>
                  </div>
                  <div className="flex justify-between gap-2">
                    <span className="text-ink-muted">Service</span>
                    <span className="font-semibold text-ink text-right">
                      {selectedBooking.serviceName}
                    </span>
                  </div>
                  <div className="flex justify-between gap-2">
                    <span className="text-ink-muted">Assigned Tech / QA</span>
                    <span className="font-semibold text-ink">{selectedBooking.technician}</span>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-ink mb-1.5">
                    Technician &amp; QA Remarks
                  </label>
                  <textarea
                    rows={3}
                    maxLength={1000}
                    value={selectedBooking.inspectorNotes}
                    onChange={(e) => updateQANotes(selectedBooking, e.target.value)}
                    placeholder="Add diagnostic findings or release notes..."
                    className="w-full px-3 py-2 rounded-xl border border-neutral-300 text-xs focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-600"
                  />
                </div>

                <div className="space-y-2.5 pt-1">
                  <button
                    type="button"
                    onClick={() => approveAndReleaseQA(selectedBooking.id)}
                    disabled={Boolean(releaseHint)}
                    className="w-full py-2.5 rounded-xl bg-[#147048] hover:bg-[#0f5c3a] text-white text-xs font-semibold transition flex items-center justify-center gap-1.5 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    Approve &amp; Release Vehicle
                  </button>
                  {releaseHint && (
                    <p className="text-xs text-ink-muted text-center">{releaseHint}</p>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      returnQAForRework(selectedBooking);
                      setActiveTab('jobs');
                    }}
                    className="w-full py-2.5 rounded-xl border border-red-200 hover:bg-red-50 text-red-600 text-xs font-semibold transition flex items-center justify-center gap-1.5"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    Return to In Progress
                  </button>
                </div>
              </div>
            </aside>
          </div>
        </div>
      )}

      {/* Job Details Modal */}
      <Modal
        open={Boolean(detailBooking)}
        onClose={() => setDetailBookingId(null)}
        title={detailBooking ? `${detailBooking.id} — ${detailBooking.vehicleName}` : ''}
        subtitle={
          detailBooking
            ? `${detailBooking.serviceName} · ${detailBooking.bay} · ${detailBooking.date} ${detailBooking.time}`
            : ''
        }
      >
        {detailBooking && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-ink-muted">
                Customer: <strong className="text-ink">{detailBooking.customerName}</strong>
              </span>
              <StatusBadge status={detailBooking.status} />
            </div>

            <div className="p-3.5 rounded-xl bg-surface-warm border border-brand-100 text-xs text-ink-secondary">
              <strong>Customer &amp; Bay Notes:</strong> {detailBooking.notes || 'None'}
            </div>

            <div>
              <div className="text-xs font-bold text-ink mb-2">6-Point Bay Diagnostic Tasks</div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {detailBooking.techTasks.map((t, idx) => (
                  <button
                    key={t.label}
                    type="button"
                    onClick={() => toggleTechTask(detailBooking, idx)}
                    className={`px-3 py-2 rounded-xl border text-xs font-semibold flex items-center justify-between ${
                      t.done
                        ? 'bg-[#EAF7F0] border-[#C6EBD7] text-[#147048]'
                        : 'bg-neutral-50 border-neutral-200 text-ink-secondary'
                    }`}
                  >
                    <span>{t.label}</span>
                    <span>{t.done ? '✓ Done' : 'Todo'}</span>
                  </button>
                ))}
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-neutral-100">
              <button
                type="button"
                onClick={() => setDetailBookingId(null)}
                className="px-4 py-2 rounded-xl border border-neutral-200 text-xs font-semibold text-ink"
              >
                Close
              </button>
              <button
                type="button"
                onClick={() => {
                  const id = detailBooking.id;
                  setDetailBookingId(null);
                  openQAFor(id);
                }}
                className="px-4 py-2 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-xs font-semibold shadow-brand"
              >
                Open 10-Point QA Sign-Off →
              </button>
            </div>
          </div>
        )}
      </Modal>
    </AppShell>
  );
}
