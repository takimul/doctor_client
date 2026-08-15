'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { clearStoredAuth, getStoredUser } from '@/lib/auth';
import type { User } from '@/lib/types';

export default function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);

  useEffect(() => {
    setUser(getStoredUser());
  }, [pathname]);

  const handleLogout = () => {
    clearStoredAuth();
    setUser(null);
    router.push('/');
  };

  return (
    <header className="border-b border-slate-200 bg-white/80 backdrop-blur-sm">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-4 sm:px-6 lg:px-8">
        <Link href="/" className="text-xl font-bold tracking-tight text-sky-700">
          BookMyDoctor
        </Link>

        <nav className="hidden items-center gap-6 text-sm font-medium text-slate-700 md:flex">
          <Link href="/" className={pathname === '/' ? 'text-sky-700' : ''}>Home</Link>
          <Link href="/doctors" className={pathname.startsWith('/doctors') ? 'text-sky-700' : ''}>Doctors</Link>
          {user?.role === 'PATIENT' && (
            <>
              <Link href="/appointments" className={pathname === '/appointments' ? 'text-sky-700' : ''}>Appointments</Link>
              <Link href="/patient-dashboard" className={pathname === '/patient-dashboard' ? 'text-sky-700' : ''}>Health</Link>
              <Link href="/medical-records" className={pathname === '/medical-records' ? 'text-sky-700' : ''}>Records</Link>
              <Link href="/prescriptions" className={pathname === '/prescriptions' ? 'text-sky-700' : ''}>Prescriptions</Link>
            </>
          )}
          {user?.role === 'DOCTOR' && <Link href="/doctor-dashboard" className={pathname === '/doctor-dashboard' ? 'text-sky-700' : ''}>Dashboard</Link>}
          {user?.role === 'ADMIN' && <Link href="/admin" className={pathname === '/admin' ? 'text-sky-700' : ''}>Admin</Link>}
        </nav>

        <div className="flex items-center gap-3">
          {!user ? (
            <>
              <Link href="/login" className="rounded-full border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:border-sky-600 hover:text-sky-700">Login</Link>
              <Link href="/register" className="rounded-full bg-sky-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-sky-700">Register</Link>
            </>
          ) : (
            <>
              <span className="rounded-full bg-slate-100 px-3 py-1 text-sm font-medium text-slate-700">{user.name}</span>
              <button onClick={handleLogout} className="rounded-full border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:border-slate-400">Logout</button>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
