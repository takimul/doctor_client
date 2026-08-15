'use client';

import { useEffect, useState } from 'react';
import { apiFetch, apiUrl } from '@/lib/api';
import { getStoredToken, getStoredUser } from '@/lib/auth';
import { formatBDDate } from '@/lib/bangladesh';
import type { Prescription } from '@/lib/types';

export default function PrescriptionsPage() {
  const [prescriptions, setPrescriptions] = useState<Prescription[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [printingId, setPrintingId] = useState<string | null>(null);

  useEffect(() => {
    const user = getStoredUser();
    if (!user) {
      setLoading(false);
      return;
    }

    const load = async () => {
      try {
        const data = await apiFetch<Prescription[]>(`/prescriptions/patient/${user.id}`);
        setPrescriptions(data);
      } catch (err) {
        setPrescriptions([]);
        setError(err instanceof Error ? err.message : 'Unable to load prescriptions.');
      } finally {
        setLoading(false);
      }
    };

    load();
  }, []);

  const printPrescription = async (prescription: Prescription) => {
    const token = getStoredToken();
    if (!token) {
      setError('Please login to download a prescription.');
      return;
    }

    setPrintingId(prescription.id);
    setError('');
    try {
      const response = await fetch(apiUrl(`/prescriptions/${prescription.id}/print`), {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      });

      if (!response.ok) {
        throw new Error('Unable to prepare prescription PDF.');
      }

      const url = URL.createObjectURL(await response.blob());
      const link = document.createElement('a');
      link.href = url;
      link.download = `prescription-${prescription.id}.pdf`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to prepare prescription PDF.');
    } finally {
      setPrintingId(null);
    }
  };

  return (
    <main className="page-shell">
      <div className="mb-8">
        <p className="section-label">Prescriptions</p>
        <h1 className="text-3xl font-bold text-slate-900">Your medicines</h1>
      </div>

      {loading ? (
        <div className="text-slate-600">Loading prescriptions...</div>
      ) : error ? (
        <div className="error-box">{error}</div>
      ) : prescriptions.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-slate-600">
          No prescriptions found.
        </div>
      ) : (
        <div className="space-y-4">
          {prescriptions.map((prescription) => (
            <article key={prescription.id} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
                <div>
                  <h2 className="text-xl font-semibold text-slate-900">{prescription.diagnosis}</h2>
                  <p className="text-slate-600">Dr. {prescription.doctor?.name}</p>
                </div>
                <span className="text-sm text-slate-500">{formatBDDate(prescription.createdAt || new Date())}</span>
              </div>

              <div className="mt-4 grid gap-4 md:grid-cols-2">
                <div>
                  <p className="text-sm text-slate-500">Medicines</p>
                  <p className="font-medium whitespace-pre-line">{prescription.medicines}</p>
                </div>
                <div>
                  <p className="text-sm text-slate-500">Instructions</p>
                  <p className="font-medium whitespace-pre-line">{prescription.instructions}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => printPrescription(prescription)}
                disabled={printingId === prescription.id}
                className="mt-5 text-sm font-semibold text-sky-700 hover:text-sky-800 disabled:cursor-not-allowed disabled:text-slate-400"
              >
                {printingId === prescription.id ? 'Preparing download...' : 'Download PDF'}
              </button>
            </article>
          ))}
        </div>
      )}
    </main>
  );
}
