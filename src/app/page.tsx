import Link from 'next/link';

export default function HomePage() {
  return (
    <main className="page-shell">
      <section className="hero-panel">
        <div className="flex flex-col justify-center gap-6">
          <span className="section-label">Healthcare made simple</span>
          <h1 className="max-w-xl text-4xl font-bold tracking-tight sm:text-5xl">
            Book trusted doctors for your next consultation.
          </h1>
          <p className="max-w-xl text-base text-sky-50/90 sm:text-lg">
            Find experienced specialists in Bangladesh, compare hospitals, and schedule appointments with a secure, patient-friendly booking experience.
          </p>

          <div className="flex flex-wrap gap-4">
            <Link href="/doctors" className="primary-btn bg-white text-sky-700 hover:bg-sky-50">
              Find Doctors
            </Link>
            <Link href="/register" className="secondary-btn border-white bg-transparent text-white hover:bg-white/10 hover:text-white">
              Create Account
            </Link>
          </div>

          <div className="flex flex-wrap gap-3 pt-2 text-sm text-sky-50/90">
            <span className="rounded-full border border-white/30 bg-white/10 px-3 py-1">Consultation in BD</span>
            <span className="rounded-full border border-white/30 bg-white/10 px-3 py-1">BDT pricing</span>
            <span className="rounded-full border border-white/30 bg-white/10 px-3 py-1">Health records</span>
          </div>
        </div>

        <div className="grid gap-4 rounded-2xl bg-white/10 p-5 backdrop-blur-sm">
          <div className="rounded-2xl bg-white p-5 text-slate-900 shadow-sm">
            <div className="text-3xl font-bold text-sky-700">10k+</div>
            <div className="text-sm text-slate-600">patient visits</div>
          </div>
          <div className="rounded-2xl bg-white p-5 text-slate-900 shadow-sm">
            <div className="text-3xl font-bold text-sky-700">200+</div>
            <div className="text-sm text-slate-600">verified doctors</div>
          </div>
          <div className="rounded-2xl bg-white p-5 text-slate-900 shadow-sm">
            <div className="text-3xl font-bold text-sky-700">24/7</div>
            <div className="text-sm text-slate-600">booking support</div>
          </div>
        </div>
      </section>
    </main>
  );
}
