'use client';

import { useEffect, useState } from 'react';
import { apiFetch } from '@/lib/api';
import { getStoredUser } from '@/lib/auth';
import { formatBDDate } from '@/lib/bangladesh';
import type { Appointment } from '@/lib/types';

export default function AppointmentsPage() {
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  useEffect(() => {
    const user = getStoredUser();
    if (!user) {
      setLoading(false);
      return;
    }

    const load = async () => {
      try {
        const data = await apiFetch<Appointment[]>(`/appointments/patient/${user.id}`);
        setAppointments(data);
      } catch (err) {
        setAppointments([]);
        setError(err instanceof Error ? err.message : 'Unable to load appointments.');
      } finally {
        setLoading(false);
      }
    };

    load();
  }, []);

  const cancelAppointment = async (appointmentId: string) => {
    setUpdatingId(appointmentId);
    setError('');
    try {
      const response = await apiFetch<{ appointment: Appointment }>(`/appointments/${appointmentId}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status: 'CANCELLED' }),
      });
      setAppointments((current) => current.map((appointment) => appointment.id === appointmentId ? response.appointment : appointment));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to cancel appointment.');
    } finally {
      setUpdatingId(null);
    }
  };

  return (
    <main className="page-shell">
      <div className="mb-8">
        <p className="section-label">Appointments</p>
        <h1 className="text-3xl font-bold text-slate-900">My schedule</h1>
      </div>

      {loading ? (
        <div className="text-slate-600">Loading appointments...</div>
      ) : error ? (
        <div className="error-box">{error}</div>
      ) : appointments.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-slate-600">
          No appointments booked yet.
        </div>
      ) : (
        <div className="space-y-4">
          {appointments.map((appointment) => (
            <article key={appointment.id} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
                <div>
                  <h2 className="text-xl font-semibold text-slate-900">{appointment.doctor?.name}</h2>
                  <p className="text-slate-600">{appointment.doctor?.specialty}</p>
                </div>
                <span className="inline-flex rounded-full bg-sky-100 px-3 py-1 text-sm font-semibold text-sky-700">
                  {appointment.status}
                </span>
              </div>

              <div className="mt-4 grid gap-4 md:grid-cols-3">
                <div>
                  <p className="text-sm text-slate-500">Date</p>
                  <p className="font-medium">{formatBDDate(appointment.appointmentDate)}</p>
                </div>
                <div>
                  <p className="text-sm text-slate-500">Reason</p>
                  <p className="font-medium">{appointment.reason}</p>
                </div>
                <div>
                  <p className="text-sm text-slate-500">Hospital</p>
                  <p className="font-medium">{appointment.doctor?.hospital}</p>
                </div>
              </div>
              {['PENDING', 'CONFIRMED'].includes(appointment.status) && (
                <button type="button" disabled={updatingId === appointment.id} onClick={() => cancelAppointment(appointment.id)} className="mt-4 text-sm font-semibold text-red-600 hover:text-red-700">
                  {updatingId === appointment.id ? 'Cancelling...' : 'Cancel appointment'}
                </button>
              )}
            </article>
          ))}
        </div>
      )}
    </main>
  );
}
