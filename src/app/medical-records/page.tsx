'use client';

import { useEffect, useState } from 'react';
import { API_ORIGIN, apiFetch } from '@/lib/api';
import { getStoredUser } from '@/lib/auth';
import { formatBDDate } from '@/lib/bangladesh';
import type { MedicalRecord } from '@/lib/types';

export default function MedicalRecordsPage() {
  const [records, setRecords] = useState<MedicalRecord[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const user = getStoredUser();
    if (!user) {
      setLoading(false);
      return;
    }

    const load = async () => {
      try {
        const data = await apiFetch<MedicalRecord[]>(`/medical-records/patient/${user.id}`);
        setRecords(data);
      } catch {
        setRecords([]);
      } finally {
        setLoading(false);
      }
    };

    load();
  }, []);

  return (
    <main className="page-shell">
      <div className="mb-8">
        <p className="section-label">Medical records</p>
        <h1 className="text-3xl font-bold text-slate-900">Your health history</h1>
      </div>

      {loading ? (
        <div className="text-slate-600">Loading records...</div>
      ) : records.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-slate-600">
          No medical records found.
        </div>
      ) : (
        <div className="space-y-4">
          {records.map((record) => (
            <article key={record.id} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
                <div>
                  <h2 className="text-xl font-semibold text-slate-900">{record.diagnosis}</h2>
                  <p className="text-slate-600">Dr. {record.doctor?.name}</p>
                </div>
                <span className="text-sm text-slate-500">{formatBDDate(record.createdAt || new Date())}</span>
              </div>

              <div className="mt-4 grid gap-4 md:grid-cols-2">
                <div>
                  <p className="text-sm text-slate-500">Tests taken</p>
                  <p className="font-medium">{record.testsTaken || 'No tests recorded'}</p>
                </div>
                <div>
                  <p className="text-sm text-slate-500">Notes</p>
                  <p className="font-medium">{record.notes || 'No notes recorded'}</p>
                </div>
              </div>

              {record.reportUrl && (
                <a href={`${API_ORIGIN}${record.reportUrl}`} target="_blank" rel="noreferrer" className="mt-4 inline-block text-sm font-semibold text-sky-700">
                  View report
                </a>
              )}
            </article>
          ))}
        </div>
      )}
    </main>
  );
}
