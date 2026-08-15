'use client';

import { useEffect, useState } from 'react';
import { apiFetch } from '@/lib/api';
import { getStoredUser } from '@/lib/auth';
import { formatBDDate, formatBDT } from '@/lib/bangladesh';
import type { AvailabilitySlot, Doctor } from '@/lib/types';

type DashboardResponse = {
  doctor: Doctor;
  summary: {
    totalAppointments: number;
    totalAvailability: number;
    upcomingAppointments: number;
  };
};

const initialForm = {
  date: '',
  startTime: '09:00',
  endTime: '10:00',
};

export default function DoctorDashboardPage() {
  const [data, setData] = useState<DashboardResponse | null>(null);
  const [availability, setAvailability] = useState<AvailabilitySlot[]>([]);
  const [form, setForm] = useState(initialForm);
  const [scheduleFilter, setScheduleFilter] = useState<'ALL' | 'OPEN' | 'BOOKED'>('ALL');
  const [showProfileForm, setShowProfileForm] = useState(false);
  const [profileForm, setProfileForm] = useState({ specialty: '', hospital: '', fee: '', experience: '', bio: '', qualification: '', clinicAddress: '', consultationMode: '' });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  useEffect(() => {
    const user = getStoredUser();
    if (!user) {
      setLoading(false);
      return;
    }

    const load = async () => {
      try {
        const doctorData = await apiFetch<DashboardResponse>('/doctors/me');
        setData(doctorData);

        const slots = await apiFetch<AvailabilitySlot[]>(`/availability/doctor/${doctorData.doctor.id}`);
        setAvailability(slots);
        setProfileForm({ specialty: doctorData.doctor.specialty, hospital: doctorData.doctor.hospital, fee: String(doctorData.doctor.fee), experience: String(doctorData.doctor.experience), bio: doctorData.doctor.bio || '', qualification: doctorData.doctor.qualification || '', clinicAddress: doctorData.doctor.clinicAddress || '', consultationMode: doctorData.doctor.consultationMode || '' });
      } catch {
        setData(null);
      } finally {
        setLoading(false);
      }
    };

    load();
  }, []);

  const handleCreateSlot = async () => {
    if (!data?.doctor.id) return;
    if (!form.date) {
      setError('Choose a date for this availability slot.');
      return;
    }
    if (form.date < new Date().toISOString().slice(0, 10)) {
      setError('Availability cannot be added for a past date.');
      return;
    }
    if (form.startTime >= form.endTime) {
      setError('End time must be after start time.');
      return;
    }
    setSaving(true);
    setError('');
    setMessage('');

    try {
      await apiFetch('/availability', {
        method: 'POST',
        body: JSON.stringify({
          doctorId: data.doctor.id,
          ...form,
        }),
      });

      const slots = await apiFetch<AvailabilitySlot[]>(`/availability/doctor/${data.doctor.id}`);
      setAvailability(slots);
      setForm(initialForm);
      setMessage('Availability slot added successfully.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to add availability.');
    } finally {
      setSaving(false);
    }
  };

  const handleSaveProfile = async () => {
    if (!data) return;
    setSaving(true);
    setError('');
    setMessage('');
    try {
      const response = await apiFetch<{ doctor: Doctor }>(`/doctors/${data.doctor.id}`, {
        method: 'PUT',
        body: JSON.stringify({
          specialty: profileForm.specialty.trim(),
          hospital: profileForm.hospital.trim(),
          fee: Number(profileForm.fee),
          experience: Number(profileForm.experience),
          bio: profileForm.bio.trim() || undefined,
          qualification: profileForm.qualification.trim() || undefined,
          clinicAddress: profileForm.clinicAddress.trim() || undefined,
          consultationMode: profileForm.consultationMode.trim() || undefined,
        }),
      });
      setData((current) => current ? { ...current, doctor: response.doctor } : current);
      setShowProfileForm(false);
      setMessage('Profile details updated successfully.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update profile.');
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <main className="page-shell">Loading dashboard...</main>;
  if (!data) return <main className="page-shell">Doctor account not available.</main>;

  const visibleAvailability = availability.filter((slot) => scheduleFilter === 'ALL' || (scheduleFilter === 'BOOKED' ? slot.isBooked : !slot.isBooked));

  return (
    <main className="page-shell space-y-8">
      <div className="mb-8">
        <p className="section-label">Doctor dashboard</p>
        <h1 className="text-3xl font-bold text-slate-900">Welcome, {data.doctor.name}</h1>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <div className="rounded-2xl bg-white p-5 shadow-sm border border-slate-200">
          <p className="text-sm text-slate-500">Total appointments</p>
          <p className="mt-2 text-3xl font-bold text-slate-900">{data.summary.totalAppointments}</p>
        </div>
        <div className="rounded-2xl bg-white p-5 shadow-sm border border-slate-200">
          <p className="text-sm text-slate-500">Available slots</p>
          <p className="mt-2 text-3xl font-bold text-slate-900">{data.summary.totalAvailability}</p>
        </div>
        <div className="rounded-2xl bg-white p-5 shadow-sm border border-slate-200">
          <p className="text-sm text-slate-500">Upcoming</p>
          <p className="mt-2 text-3xl font-bold text-slate-900">{data.summary.upcomingAppointments}</p>
        </div>
      </div>

      <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <p className="section-label">My profile</p>
            <h2 className="text-xl font-semibold text-slate-900">{data.doctor.specialty}</h2>
            <p className="mt-1 text-slate-600">{data.doctor.hospital} · {formatBDT(data.doctor.fee)} · {data.doctor.experience} years experience</p>
          </div>
          <button type="button" onClick={() => setShowProfileForm((current) => !current)} className="secondary-btn">
            {showProfileForm ? 'Close editor' : 'Edit profile'}
          </button>
        </div>

        {showProfileForm && (
          <div className="mt-6 grid gap-4 md:grid-cols-2">
            <label>Specialty<input value={profileForm.specialty} onChange={(event) => setProfileForm({ ...profileForm, specialty: event.target.value })} /></label>
            <label>Hospital<input value={profileForm.hospital} onChange={(event) => setProfileForm({ ...profileForm, hospital: event.target.value })} /></label>
            <label>Consultation fee (BDT)<input type="number" min="1" value={profileForm.fee} onChange={(event) => setProfileForm({ ...profileForm, fee: event.target.value })} /></label>
            <label>Experience (years)<input type="number" min="0" value={profileForm.experience} onChange={(event) => setProfileForm({ ...profileForm, experience: event.target.value })} /></label>
            <label>Qualification<input value={profileForm.qualification} onChange={(event) => setProfileForm({ ...profileForm, qualification: event.target.value })} placeholder="e.g. MBBS, FCPS" /></label>
            <label>Consultation mode<input value={profileForm.consultationMode} onChange={(event) => setProfileForm({ ...profileForm, consultationMode: event.target.value })} placeholder="In-person, online, or both" /></label>
            <label className="md:col-span-2">Clinic address<input value={profileForm.clinicAddress} onChange={(event) => setProfileForm({ ...profileForm, clinicAddress: event.target.value })} /></label>
            <label className="md:col-span-2">Professional bio<textarea rows={3} value={profileForm.bio} onChange={(event) => setProfileForm({ ...profileForm, bio: event.target.value })} /></label>
            <button type="button" onClick={handleSaveProfile} disabled={saving} className="primary-btn md:col-span-2">{saving ? 'Saving...' : 'Save profile'}</button>
          </div>
        )}
      </section>

      <div className="grid gap-6 lg:grid-cols-[0.9fr_1.1fr]">
        <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="mb-5 text-xl font-semibold text-slate-900">Add new availability</h2>

          <div className="space-y-4">
            <label>
              Date
              <input
                type="date"
                min={new Date().toISOString().slice(0, 10)}
                value={form.date}
                onChange={(e) => setForm({ ...form, date: e.target.value })}
              />
            </label>

            <div className="grid gap-4 md:grid-cols-2">
              <label>
                Start time
                <input
                  type="time"
                  value={form.startTime}
                  onChange={(e) => setForm({ ...form, startTime: e.target.value })}
                />
              </label>

              <label>
                End time
                <input
                  type="time"
                  value={form.endTime}
                  onChange={(e) => setForm({ ...form, endTime: e.target.value })}
                />
              </label>
            </div>

            {error && <div className="error-box">{error}</div>}
            {message && <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-700">{message}</div>}

            <button type="button" onClick={handleCreateSlot} disabled={saving} className="primary-btn w-full">
              {saving ? 'Saving...' : 'Create slot'}
            </button>
          </div>
        </div>

        <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-xl font-semibold text-slate-900">My schedule</h2>
            <div className="flex rounded-full bg-slate-100 p-1 text-xs font-semibold">
              {(['ALL', 'OPEN', 'BOOKED'] as const).map((filter) => (
                <button key={filter} type="button" onClick={() => setScheduleFilter(filter)} className={`rounded-full px-3 py-1.5 ${scheduleFilter === filter ? 'bg-white text-sky-700 shadow-sm' : 'text-slate-500'}`}>
                  {filter[0] + filter.slice(1).toLowerCase()}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-3">
            {visibleAvailability.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-5 text-slate-600">
                {availability.length === 0 ? 'No availability created yet.' : `No ${scheduleFilter.toLowerCase()} slots.`}
              </div>
            ) : (
              visibleAvailability.map((slot) => (
                <div key={slot.id} className="flex items-center justify-between rounded-2xl border border-slate-200 p-4">
                  <div>
                    <p className="font-semibold text-slate-900">{formatBDDate(slot.date)}</p>
                    <p className="text-sm text-slate-600">{slot.startTime} - {slot.endTime}</p>
                  </div>
                  <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${slot.isBooked ? 'bg-amber-100 text-amber-700' : 'bg-emerald-100 text-emerald-700'}`}>
                    {slot.isBooked ? 'Booked' : 'Open'}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </main>
  );
}
