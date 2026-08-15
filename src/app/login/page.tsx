'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { FormEvent, useState } from 'react';
import { apiFetch } from '@/lib/api';
import { setStoredAuth } from '@/lib/auth';

export default function LoginPage() {
  const router = useRouter();
  const [form, setForm] = useState({ email: '', password: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setLoading(true);
    setError('');

    try {
      const response = await apiFetch<{ token: string; user: { id: string; name: string; email: string; role: string } }>('/auth/login', {
        method: 'POST',
        body: JSON.stringify({
          email: form.email.trim().toLowerCase(),
          password: form.password,
        }),
      });

      setStoredAuth(response.token, response.user);

      if (response.user.role === 'ADMIN') router.push('/admin');
      else if (response.user.role === 'DOCTOR') router.push('/doctor-dashboard');
      else router.push('/appointments');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong');
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="page-shell">
      <div className="form-card">
        <div className="mb-6 text-center">
          <p className="section-label">Welcome back</p>
          <h1 className="text-3xl font-bold text-slate-900">Login to your account</h1>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          <label>
            Email
            <input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} required />
          </label>

          <label>
            Password
            <input type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} required />
          </label>

          {error && <div className="error-box">{error}</div>}

          <button type="submit" disabled={loading} className="primary-btn w-full">
            {loading ? 'Logging in...' : 'Login'}
          </button>
        </form>

        <p className="mt-5 text-center text-sm text-slate-600">
          Don&apos;t have an account?{' '}
          <Link href="/register" className="font-semibold text-sky-700">Register</Link>
        </p>
      </div>
    </main>
  );
}
