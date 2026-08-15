'use client';

import { FormEvent, useEffect, useMemo, useState } from 'react';
import DoctorCard from '@/components/DoctorCard';
import { apiFetch } from '@/lib/api';
import type { Doctor, Pagination, PaginatedResponse } from '@/lib/types';

export default function DoctorsPage() {
  const [doctors, setDoctors] = useState<Doctor[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState('');
  const [specialty, setSpecialty] = useState('');
  const [appliedQuery, setAppliedQuery] = useState('');
  const [appliedSpecialty, setAppliedSpecialty] = useState('');
  const [specialties, setSpecialties] = useState<string[]>([]);
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState<Pagination | null>(null);
  const [error, setError] = useState('');
  const [retryKey, setRetryKey] = useState(0);
  const [showSuggestions, setShowSuggestions] = useState(false);

  const suggestions = useMemo(() => {
    const typed = query.trim().toLocaleLowerCase();
    const matches = new Map<string, { label: string; value: string }>();

    doctors.forEach((doctor) => {
      if (!typed || doctor.name.toLocaleLowerCase().includes(typed)) {
        matches.set(doctor.name, { label: doctor.name, value: doctor.name });
      }
    });

    return [...matches.values()].slice(0, 6);
  }, [doctors, query]);

  useEffect(() => {
    const loadDoctors = async () => {
      setLoading(true);
      setError('');
      try {
        const params = new URLSearchParams({ page: String(page), limit: '12' });
        if (appliedQuery.trim()) params.set('query', appliedQuery.trim());
        if (appliedSpecialty.trim()) params.set('specialty', appliedSpecialty.trim());
        const endpoint = appliedQuery.trim() ? '/doctors/search' : '/doctors';
        const response = await apiFetch<PaginatedResponse<Doctor>>(`${endpoint}?${params.toString()}`);
        setDoctors(response.data);
        setPagination(response.pagination);
      } catch (err) {
        setDoctors([]);
        setPagination(null);
        setError(err instanceof TypeError
          ? 'Cannot reach the doctor service. Start the backend at http://localhost:5000 and try again.'
          : err instanceof Error ? err.message : 'Unable to load doctors.');
      } finally {
        setLoading(false);
      }
    };

    loadDoctors();
  }, [page, appliedQuery, appliedSpecialty, retryKey]);

  useEffect(() => {
    const loadSpecialties = async () => {
      try {
        const firstPage = await apiFetch<PaginatedResponse<Doctor>>('/doctors?page=1&limit=50');
        const remainingPages = Array.from(
          { length: Math.max(0, firstPage.pagination.totalPages - 1) },
          (_, index) => apiFetch<PaginatedResponse<Doctor>>(`/doctors?page=${index + 2}&limit=50`),
        );
        const pages = await Promise.all(remainingPages);
        const allDoctors = [firstPage, ...pages].flatMap((response) => response.data);
        setSpecialties([...new Set(allDoctors.map((doctor) => doctor.specialty).filter(Boolean))].sort());
      } catch {
        setSpecialties([]);
      }
    };

    loadSpecialties();
  }, [retryKey]);

  const handleSearch = (event: FormEvent) => {
    event.preventDefault();
    setPage(1);
    setAppliedQuery(query);
    setAppliedSpecialty(specialty);
    setShowSuggestions(false);
  };

  const chooseSuggestion = (value: string) => {
    setQuery(value);
    setPage(1);
    setAppliedQuery(value);
    setAppliedSpecialty(specialty);
    setShowSuggestions(false);
  };

  return (
    <main className="page-shell">
      <div className="mb-8">
        <p className="section-label">Find care</p>
        <h1 className="text-3xl font-bold text-slate-900">Our doctors</h1>
      </div>

      <form onSubmit={handleSearch} className="mb-6 grid gap-3 rounded-2xl border border-slate-200 bg-white p-4 md:grid-cols-[1fr_0.7fr_auto]">
        <div className="relative">
          <label htmlFor="doctor-search" className="mb-1.5">Search doctors</label>
          <input
            id="doctor-search"
            value={query}
            onChange={(event) => { setQuery(event.target.value); setShowSuggestions(true); }}
            onFocus={() => setShowSuggestions(true)}
            onBlur={() => window.setTimeout(() => setShowSuggestions(false), 150)}
            placeholder="Try “cardiologist”, “Dr. Rahman”, or a hospital"
            autoComplete="off"
          />
          {showSuggestions && suggestions.length > 0 && (
            <div className="absolute z-10 mt-2 w-full overflow-hidden rounded-xl border border-slate-200 bg-white py-1 shadow-lg">
              <p className="px-3 py-2 text-xs font-semibold uppercase tracking-wide text-slate-500">Doctor suggestions</p>
              {suggestions.map((suggestion) => (
                <button
                  key={suggestion.value}
                  type="button"
                  onClick={() => chooseSuggestion(suggestion.value)}
                  className="w-full px-3 py-2 text-left text-sm text-slate-700 hover:bg-sky-50"
                >
                  {suggestion.label}
                </button>
              ))}
            </div>
          )}
        </div>
        <label htmlFor="specialty-filter">
          Specialty filter
          <select id="specialty-filter" value={specialty} onChange={(event) => setSpecialty(event.target.value)}>
            <option value="">All specialties</option>
            {specialties.map((option) => <option key={option} value={option}>{option}</option>)}
          </select>
        </label>
        <button type="submit" className="primary-btn">Search</button>
      </form>

      {loading ? (
        <div className="text-slate-600">Loading doctors...</div>
      ) : error ? (
        <div className="error-box flex flex-wrap items-center justify-between gap-3">
          <span>{error}</span>
          <button type="button" onClick={() => setRetryKey((current) => current + 1)} className="font-semibold underline">Try again</button>
        </div>
      ) : doctors.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-slate-600">No doctors match your search.</div>
      ) : (
        <>
          <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
            {doctors.map((doctor) => <DoctorCard key={doctor.id} doctor={doctor} />)}
          </div>
          {pagination && pagination.totalPages > 1 && (
            <div className="mt-8 flex items-center justify-center gap-4">
              <button type="button" className="secondary-btn" disabled={!pagination.hasPreviousPage} onClick={() => setPage((current) => current - 1)}>Previous</button>
              <span className="text-sm text-slate-600">Page {pagination.page} of {pagination.totalPages}</span>
              <button type="button" className="secondary-btn" disabled={!pagination.hasNextPage} onClick={() => setPage((current) => current + 1)}>Next</button>
            </div>
          )}
        </>
      )}
    </main>
  );
}
