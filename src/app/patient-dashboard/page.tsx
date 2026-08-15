'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { apiFetch } from '@/lib/api';
import { getStoredUser } from '@/lib/auth';
import { formatBDDate, formatBDPhone } from '@/lib/bangladesh';
import type { Appointment, MedicalRecord, Prescription } from '@/lib/types';

type PatientDashboard = {
  patient: {
    id: string;
    name: string;
    email: string;
    phone?: string | null;
  };
  records: MedicalRecord[];
  prescriptions: Prescription[];
  appointments: Appointment[];
  totalRecords: number;
  totalPrescriptions: number;
  totalAppointments: number;
};

export default function PatientDashboardPage() {
  const [data, setData] = useState<PatientDashboard | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const user = getStoredUser();
    if (!user) {
      setLoading(false);
      return;
    }

    const load = async () => {
      try {
        const response = await apiFetch<PatientDashboard>(`/medical-records/patient/${user.id}/dashboard`);
        setData(response);
      } catch {
        setData(null);
      } finally {
        setLoading(false);
      }
    };

    load();
  }, []);

  if (loading) return <main className="page-shell">Loading your health dashboard...</main>;
  if (!data) return <main className="page-shell">Patient dashboard unavailable.</main>;

  return (
    <main className="page-shell space-y-8">
      <div className="mb-8">
        <p className="section-label">Patient dashboard</p>
        <h1 className="text-3xl font-bold text-slate-900">Hello, {data.patient.name}</h1>
      </div>

      <div className="grid gap-4 md:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-sm text-slate-500">Records</p>
          <p className="mt-2 text-3xl font-bold">{data.totalRecords}</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-sm text-slate-500">Prescriptions</p>
          <p className="mt-2 text-3xl font-bold">{data.totalPrescriptions}</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-sm text-slate-500">Appointments</p>
          <p className="mt-2 text-3xl font-bold">{data.totalAppointments}</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-sm text-slate-500">Phone</p>
          <p className="mt-2 text-base font-semibold">{formatBDPhone(data.patient.phone)}</p>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-xl font-semibold text-slate-900">Recent medical records</h2>
            <Link href="/medical-records" className="text-sm font-semibold text-sky-700">View all</Link>
          </div>

          <div className="space-y-3">
            {data.records.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-4 text-slate-600">
                No medical records yet.
              </div>
            ) : (
              data.records.slice(0, 3).map((record) => (
                <div key={record.id} className="rounded-2xl border border-slate-200 p-4">
                  <div className="flex items-center justify-between gap-4">
                    <div>
                      <p className="font-semibold text-slate-900">{record.diagnosis}</p>
                      <p className="text-sm text-slate-600">Dr. {record.doctor?.name}</p>
                    </div>
                    <span className="text-xs text-slate-500">{formatBDDate(record.createdAt || new Date())}</span>
                  </div>
                </div>
              ))
            )}
          </div>
        </section>

        <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-xl font-semibold text-slate-900">Recent prescriptions</h2>
            <Link href="/prescriptions" className="text-sm font-semibold text-sky-700">View all</Link>
          </div>

          <div className="space-y-3">
            {data.prescriptions.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-4 text-slate-600">
                No prescriptions yet.
              </div>
            ) : (
              data.prescriptions.slice(0, 3).map((prescription) => (
                <div key={prescription.id} className="rounded-2xl border border-slate-200 p-4">
                  <div className="flex items-center justify-between gap-4">
                    <div>
                      <p className="font-semibold text-slate-900">{prescription.diagnosis}</p>
                      <p className="text-sm text-slate-600">{prescription.doctor?.name}</p>
                    </div>
                    <span className="text-xs text-slate-500">{formatBDDate(prescription.createdAt || new Date())}</span>
                  </div>
                </div>
              ))
            )}
          </div>
        </section>
      </div>
    </main>
  );
}
