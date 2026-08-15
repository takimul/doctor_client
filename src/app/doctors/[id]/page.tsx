'use client';

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { API_ORIGIN, apiFetch } from '@/lib/api';
import { getStoredUser, getStoredToken } from '@/lib/auth';
import { formatBDT, formatBDDate, formatBDPhone, isValidBDPhone } from '@/lib/bangladesh';
import type { AvailabilitySlot, Doctor } from '@/lib/types';

export default function DoctorProfilePage() {
  const { id } = useParams();
  const [doctor, setDoctor] = useState<Doctor | null>(null);
  const [slots, setSlots] = useState<AvailabilitySlot[]>([]);
  const [selectedSlot, setSelectedSlot] = useState<string>('');
  const [reason, setReason] = useState('');
  const [guest, setGuest] = useState({ name: '', phone: '' });
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!id) return;

    const loadProfile = async () => {
      try {
        const response = await apiFetch<{ doctor: Doctor; availability: AvailabilitySlot[] }>(`/doctors/public/${id}`);
        setDoctor(response.doctor);
        setSlots(response.availability || []);
      } catch {
        setError('Doctor profile unavailable');
      } finally {
        setLoading(false);
      }
    };

    loadProfile();
  }, [id]);

  const handleBooking = async () => {
    const user = getStoredUser();
    const token = getStoredToken();

    if (!selectedSlot || !reason.trim()) {
      setError('Please choose an available slot and provide a reason.');
      return;
    }

    try {
      const isSignedIn = Boolean(user && token);
      if (!isSignedIn && (!guest.name.trim() || !isValidBDPhone(guest.phone))) {
        setError('Enter your name and a valid Bangladeshi phone number to book as a guest.');
        return;
      }

      await apiFetch(isSignedIn ? '/appointments' : '/appointments/guest-book', {
        method: 'POST',
        body: JSON.stringify(isSignedIn ? {
          doctorId: doctor?.id,
          availabilityId: selectedSlot,
          patientId: user.id,
          reason: reason.trim(),
        } : {
          doctorId: doctor?.id,
          availabilityId: selectedSlot,
          name: guest.name.trim(),
          phone: guest.phone.trim(),
          reason: reason.trim(),
        }),
      });

      setMessage('Appointment booked successfully.');
      setError('');
      setReason('');
      setSelectedSlot('');
      setSlots((current) => current.map((slot) => slot.id === selectedSlot ? { ...slot, isBooked: true } : slot));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Appointment booking failed');
    }
  };

  if (loading) return <main className="page-shell">Loading doctor profile...</main>;
  if (!doctor) return <main className="page-shell">Doctor not found.</main>;

  return (
    <main className="page-shell">
      <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm md:p-8">
        <div className="mb-6 flex items-center justify-between gap-4">
          <div>
            <p className="section-label">Doctor profile</p>
            <h1 className="text-3xl font-bold text-slate-900">{doctor.name}</h1>
          </div>
          <Link href="/doctors" className="secondary-btn">Back to doctors</Link>
        </div>

        <div className="grid gap-8 lg:grid-cols-[1.3fr_0.7fr]">
          <div className="space-y-5">
            <div className="flex items-center gap-4">
              {doctor.profileImageUrl ? (
                <img src={`${API_ORIGIN}${doctor.profileImageUrl}`} alt={`Dr. ${doctor.name}`} className="h-16 w-16 rounded-full object-cover" />
              ) : (
                <div className="flex h-16 w-16 items-center justify-center rounded-full bg-sky-100 text-2xl font-bold text-sky-700">
                  {doctor.name.charAt(0)}
                </div>
              )}
              <div>
                <p className="text-lg font-semibold text-sky-700">{doctor.specialty}</p>
                <p className="text-slate-600">{doctor.hospital}</p>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="rounded-2xl bg-slate-50 p-4">
                <p className="text-sm text-slate-500">Experience</p>
                <p className="text-xl font-semibold">{doctor.experience} years</p>
              </div>
              <div className="rounded-2xl bg-slate-50 p-4">
                <p className="text-sm text-slate-500">Consultation fee</p>
                <p className="text-xl font-semibold">{formatBDT(doctor.fee)}</p>
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
              <p className="text-sm text-slate-500">Phone</p>
              <p className="mt-1 font-medium text-slate-800">{formatBDPhone(doctor.phone)}</p>
            </div>

            <div>
              <h2 className="mb-2 text-xl font-semibold">About</h2>
              <p className="text-slate-600">{doctor.bio || 'No bio provided yet.'}</p>
            </div>

            <div>
              <h2 className="mb-2 text-xl font-semibold">Qualification</h2>
              <p className="text-slate-600">{doctor.qualification || 'Not listed'}</p>
            </div>

            {(doctor.clinicAddress || doctor.consultationMode || doctor.clinicImageUrl) && (
              <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                {doctor.clinicImageUrl && (
                  <img src={`${API_ORIGIN}${doctor.clinicImageUrl}`} alt={`${doctor.hospital} clinic`} className="mb-4 h-44 w-full rounded-xl object-cover" />
                )}
                <h2 className="text-xl font-semibold">Consultation details</h2>
                {doctor.clinicAddress && <p className="mt-2 text-slate-600">{doctor.clinicAddress}</p>}
                {doctor.consultationMode && <p className="mt-1 text-sm font-medium text-sky-700">{doctor.consultationMode}</p>}
              </div>
            )}
          </div>

          <div className="rounded-2xl border border-slate-200 bg-slate-50 p-5">
            <h2 className="mb-4 text-xl font-semibold">Book appointment</h2>

            <div className="space-y-4">
              {!getStoredToken() && (
                <div className="grid gap-4 rounded-2xl border border-slate-200 bg-white p-4 sm:grid-cols-2">
                  <label>
                    Your name
                    <input value={guest.name} onChange={(event) => setGuest({ ...guest, name: event.target.value })} placeholder="Full name" />
                  </label>
                  <label>
                    Mobile number
                    <input value={guest.phone} onChange={(event) => setGuest({ ...guest, phone: event.target.value })} placeholder="01XXXXXXXXX" inputMode="tel" />
                  </label>
                  <p className="sm:col-span-2 text-sm text-slate-500">Booking as a guest creates a patient profile using this phone number.</p>
                </div>
              )}
              <label>
                Select slot
                <select value={selectedSlot} onChange={(e) => setSelectedSlot(e.target.value)}>
                  <option value="">Choose a time slot</option>
                  {slots.filter((slot) => !slot.isBooked).map((slot) => (
                    <option key={slot.id} value={slot.id}>
                      {formatBDDate(slot.date)} • {slot.startTime} - {slot.endTime}
                    </option>
                  ))}
                </select>
              </label>

              <label>
                Reason for visit
                <textarea rows={4} value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Describe your symptoms or goal for the consultation" />
              </label>

              {error && <div className="error-box">{error}</div>}
              {message && <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-700">{message}</div>}

              <button type="button" onClick={handleBooking} className="primary-btn w-full">
                Confirm booking
              </button>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
