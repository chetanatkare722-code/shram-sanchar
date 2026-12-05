import { CheckCircle2, Clock, Image as ImageIcon, MapPin } from 'lucide-react';
import { useState } from 'react';
import { DEMO_ADMIN_CHECKINS, DEMO_ADMIN_COMPLAINTS } from '../data/helpContent';
import { CheckInRecord, ComplaintPriority, ComplaintRecord } from '../types';
import { PriorityLabel } from './ComplaintScreen';

interface AdminScreenProps {
  deviceCheckIns: CheckInRecord[];
  deviceComplaints: ComplaintRecord[];
}

const PRIORITY_RANK: Record<ComplaintPriority, number> = {
  Critical: 0,
  High: 1,
  Normal: 2,
};

export function AdminScreen({
  deviceCheckIns,
  deviceComplaints,
}: AdminScreenProps) {
  const [priorityFilter, setPriorityFilter] = useState<'All' | ComplaintPriority>('All');

  const allCheckIns = [...deviceCheckIns, ...DEMO_ADMIN_CHECKINS];
  const allComplaints = [...deviceComplaints, ...DEMO_ADMIN_COMPLAINTS].sort(
    (a, b) => PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority]
  );

  const criticalCount = allComplaints.filter((c) => c.priority === 'Critical').length;
  const highCount = allComplaints.filter((c) => c.priority === 'High').length;

  const filteredComplaints =
    priorityFilter === 'All'
      ? allComplaints
      : allComplaints.filter((c) => c.priority === priorityFilter);

  return (
    <div className="space-y-6">
      {/* Demo Mode Notice */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900">
            Admin Overview
          </h1>
          <p className="text-sm text-slate-600 mt-0.5">
            Demo mode · Shows sample data combined with entries saved on this phone.
          </p>
        </div>
      </div>

      {/* Top Metrics Row */}
      <section className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <p className="text-sm font-semibold text-slate-600">Total Check-ins</p>
          <p className="text-3xl font-bold font-mono tabular-nums text-slate-950 mt-1">
            {allCheckIns.length}
          </p>
          <p className="text-xs text-slate-500 mt-1 tabular-nums">
            {deviceCheckIns.length} from this phone · {DEMO_ADMIN_CHECKINS.length} demo
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <p className="text-sm font-semibold text-slate-600">Total Complaints</p>
          <p className="text-3xl font-bold font-mono tabular-nums text-slate-950 mt-1">
            {allComplaints.length}
          </p>
          <p className="text-xs text-slate-500 mt-1 tabular-nums">
            {deviceComplaints.length} from this phone · {DEMO_ADMIN_COMPLAINTS.length} demo
          </p>
        </div>

        <div className="rounded-2xl border border-red-200 bg-red-50 p-5">
          <p className="text-sm font-semibold text-red-900">Urgent Cases</p>
          <p className="text-3xl font-bold font-mono tabular-nums text-red-950 mt-1">
            {criticalCount + highCount}
          </p>
          <p className="text-xs text-red-800 mt-1 tabular-nums">
            {criticalCount} Critical · {highCount} High priority
          </p>
        </div>
      </section>

      {/* Main Content Split on Desktop */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Complaint Priority List */}
        <section className="lg:col-span-7 rounded-3xl border border-slate-200 bg-white p-5 space-y-4 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-lg font-bold text-slate-900">
              Complaint Priority List
            </h2>

            <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-xl">
              {(['All', 'Critical', 'High', 'Normal'] as const).map((level) => (
                <button
                  key={level}
                  type="button"
                  onClick={() => setPriorityFilter(level)}
                  className={`min-h-[36px] px-3 py-1 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                    priorityFilter === level
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {level}
                </button>
              ))}
            </div>
          </div>

          <div className="divide-y divide-slate-100">
            {filteredComplaints.length === 0 ? (
              <p className="py-6 text-sm text-slate-600 text-center">
                No complaints in this priority level.
              </p>
            ) : (
              filteredComplaints.map((item) => (
                <article key={item.id} className="py-4 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <PriorityLabel priority={item.priority} />
                      <span aria-hidden="true" className="text-slate-400">·</span>
                      <span className="font-mono text-sm font-bold text-slate-900">
                        {item.ticketNumber}
                      </span>
                      <span aria-hidden="true" className="text-slate-400">·</span>
                      <span className="text-sm font-medium text-slate-700">
                        {item.category}
                      </span>
                    </div>

                    <span className="text-xs text-slate-500">
                      {item.isDemoSample ? 'Demo sample' : 'This phone'}
                    </span>
                  </div>

                  <p className="text-sm text-slate-800 leading-relaxed">{item.text}</p>

                  <div className="flex flex-wrap items-center gap-3 text-xs text-slate-600">
                    <span>{item.nextStep}</span>
                    {item.approxLocation && (
                      <span className="inline-flex items-center gap-1 font-mono">
                        <MapPin className="w-3.5 h-3.5" />
                        {item.approxLocation.label}
                      </span>
                    )}
                    {item.photoDataUrl && (
                      <span className="inline-flex items-center gap-1">
                        <ImageIcon className="w-3.5 h-3.5" />
                        Photo attached
                      </span>
                    )}
                    <span className="inline-flex items-center gap-1">
                      {item.syncStatus === 'pending' ? (
                        <>
                          <Clock className="w-3.5 h-3.5 text-amber-700" />
                          Pending sync
                        </>
                      ) : (
                        <>
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700" />
                          Synced
                        </>
                      )}
                    </span>
                  </div>
                </article>
              ))
            )}
          </div>
        </section>

        {/* Recent Travel Check-ins */}
        <section className="lg:col-span-5 rounded-3xl border border-slate-200 bg-white p-5 space-y-4 shadow-sm">
          <h2 className="text-lg font-bold text-slate-900">Recent Check-ins</h2>

          <div className="divide-y divide-slate-100">
            {allCheckIns.map((ci) => (
              <div key={ci.id} className="py-3.5 space-y-1">
                <p className="text-base font-semibold text-slate-900">
                  {ci.currentPlace} &rarr; {ci.destinationPlace}
                </p>
                <p className="text-xs text-slate-600">
                  {ci.workType} · {new Date(ci.createdAt).toLocaleDateString()}
                  {ci.approxLocation ? ` · ${ci.approxLocation.label}` : ''}
                </p>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
