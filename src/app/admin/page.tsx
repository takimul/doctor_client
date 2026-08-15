'use client';

import { useEffect, useState } from 'react';
import { apiFetch } from '@/lib/api';
import { formatBDT, formatBDPhone } from '@/lib/bangladesh';

type AdminDashboard = {
  summary: {
    totalDoctors: number;
    totalPatients: number;
    totalAppointments: number;
    pendingAppointments: number;
    confirmedAppointments: number;
    completedAppointments: number;
    cancelledAppointments: number;
  };
};

type DoctorListItem = {
  id: string;
  name: string;
  specialty: string;
  hospital: string;
  phone: string;
  fee: number;
  isAvailable: boolean;
};

export default function AdminPage() {
  const [data, setData] = useState<AdminDashboard | null>(null);
  const [doctors, setDoctors] = useState<DoctorListItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState('');

  const loadData = async () => {
    try {
      const dashboard = await apiFetch<AdminDashboard>('/admin/dashboard');
      const doctorList = await apiFetch<DoctorListItem[]>('/admin/doctors');
      setData(dashboard);
      setDoctors(doctorList);
    } catch {
      setData(null);
      setDoctors([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const toggleAvailability = async (doctorId: string) => {
    try {
      await apiFetch(`/admin/doctors/${doctorId}/toggle-availability`, { method: 'PATCH' });
      setMessage('Doctor availability updated successfully.');
      await loadData();
    } catch (err) {
      setMessage(err instanceof Error ? err.message : 'Update failed');
    }
  };

  if (loading) return <main className="page-shell">Loading admin dashboard...</main>;
  if (!data) return <main className="page-shell">Admin dashboard unavailable.</main>;

  return (
    <main className="page-shell space-y-8">
      <div className="mb-8">
        <p className="section-label">Admin panel</p>
        <h1 className="text-3xl font-bold text-slate-900">Platform overview</h1>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-sm text-slate-500">Doctors</p>
          <p className="mt-2 text-3xl font-bold">{data.summary.totalDoctors}</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-sm text-slate-500">Patients</p>
          <p className="mt-2 text-3xl font-bold">{data.summary.totalPatients}</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-sm text-slate-500">Appointments</p>
          <p className="mt-2 text-3xl font-bold">{data.summary.totalAppointments}</p>
        </div>
      </div>

      {message && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-700">{message}</div>
      )}

      <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="mb-5 text-xl font-semibold text-slate-900">Doctor management</h2>

        <div className="space-y-3">
          {doctors.map((doctor) => (
            <div key={doctor.id} className="flex flex-col gap-3 rounded-2xl border border-slate-200 p-4 md:flex-row md:items-center md:justify-between">
              <div>
                <p className="text-lg font-semibold text-slate-900">{doctor.name}</p>
                <p className="text-sm text-slate-600">{doctor.specialty} • {doctor.hospital}</p>
                <p className="text-sm text-slate-500">{formatBDPhone(doctor.phone)} • {formatBDT(doctor.fee)}</p>
              </div>

              <button
                type="button"
                onClick={() => toggleAvailability(doctor.id)}
                className={`rounded-full px-4 py-2 text-sm font-semibold ${doctor.isAvailable ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-200 text-slate-700'}`}
              >
                {doctor.isAvailable ? 'Set Unavailable' : 'Set Available'}
              </button>
            </div>
          ))}
        </div>
      </div>
    </main>
  );
}
