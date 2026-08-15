import Link from 'next/link';
import { API_ORIGIN } from '@/lib/api';
import { formatBDT } from '@/lib/bangladesh';
import type { Doctor } from '@/lib/types';

export default function DoctorCard({ doctor }: { doctor: Doctor }) {
  return (
    <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
      <div className="mb-4 flex items-center justify-between gap-3">
        {doctor.profileImageUrl ? (
          <img src={`${API_ORIGIN}${doctor.profileImageUrl}`} alt={`Dr. ${doctor.name}`} className="h-12 w-12 rounded-full object-cover" />
        ) : (
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-sky-100 text-lg font-bold text-sky-700">
            {doctor.name.charAt(0)}
          </div>
        )}
        <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${doctor.isAvailable ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-200 text-slate-700'}`}>
          {doctor.isAvailable ? 'Available' : 'Busy'}
        </span>
      </div>

      <div className="space-y-2 text-sm text-slate-600">
        <h3 className="text-xl font-semibold text-slate-900">{doctor.name}</h3>
        <p className="font-medium text-sky-700">{doctor.specialty}</p>
        <p>{doctor.hospital}</p>
        <p>{doctor.experience} years experience</p>
        <p className="text-base font-semibold text-slate-900">{formatBDT(doctor.fee)}</p>
      </div>

      <div className="mt-5">
        <Link href={`/doctors/${doctor.id}`} className="inline-flex rounded-full border border-sky-600 px-4 py-2 text-sm font-medium text-sky-700 hover:bg-sky-50">
          View profile
        </Link>
      </div>
    </article>
  );
}
