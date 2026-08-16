"use client";

import { useEffect, useMemo, useState } from "react";
import { API_ORIGIN, apiFetch, apiUrl } from "@/lib/api";
import { getStoredToken, getStoredUser } from "@/lib/auth";
import { formatBDDate, formatBDT } from "@/lib/bangladesh";
import type { AvailabilitySlot, Doctor } from "@/lib/types";

type DashboardResponse = {
  doctor: Doctor;
  summary: {
    doctorId?: string;
    totalAppointments: number;
    totalAvailability: number;
    upcomingAppointments: number;
  };
};

type Appointment = {
  id: string;
  doctorId: string;
  patientId: string;
  availabilityId?: string | null;
  appointmentDate: string;
  reason: string;
  status: "PENDING" | "CONFIRMED" | "CANCELLED" | "COMPLETED";
  doctor?: Doctor;
  patient?: {
    id: string;
    name: string;
    email?: string;
    phone?: string | null;
  };
  availability?: AvailabilitySlot | null;
};

type PatientRecord = {
  id: string;
  patientId: string;
  doctorId: string;
  patientPhone: string;
  diagnosis: string;
  testsTaken: string;
  notes: string;
  reportUrl?: string;
  reportName?: string;
  createdAt: string;
  doctor?: Doctor;
};

type PatientPrescription = {
  id: string;
  patientId: string;
  doctorId: string;
  diagnosis: string;
  medicines: string;
  instructions: string;
  createdAt: string;
  doctor?: Doctor;
};

type PatientSummary = {
  patient: {
    id: string;
    name: string;
    email?: string;
    phone?: string | null;
  };
  records: PatientRecord[];
  prescriptions: PatientPrescription[];
  appointments: Appointment[];
  totalRecords: number;
  totalPrescriptions: number;
  totalAppointments: number;
};

const initialForm = {
  date: "",
  startTime: "09:00",
  endTime: "10:00",
};

const initialMedicalRecordForm = {
  diagnosis: "",
  testsTaken: "",
  notes: "",
};

const initialPrescriptionForm = {
  diagnosis: "",
  medicines: "",
  instructions: "",
};

function getFileExtension(url: string) {
  const cleanUrl = url.split("?")[0].split("#")[0];
  const fileName = cleanUrl.split("/").pop() || "";

  return fileName.split(".").pop()?.toLowerCase() || "";
}

function getReportUrl(reportUrl?: string | null) {
  if (!reportUrl) return "";

  if (reportUrl.startsWith("http://") || reportUrl.startsWith("https://")) {
    return reportUrl;
  }

  return `${API_ORIGIN}${
    reportUrl.startsWith("/") ? reportUrl : `/${reportUrl}`
  }`;
}

function formatTime(time: string) {
  if (!time) return "";

  const [hours, minutes] = time.split(":").map(Number);

  const date = new Date();

  date.setHours(hours);
  date.setMinutes(minutes);

  return date.toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
  });
}

function formatScheduleDate(dateValue: string | Date) {
  const date = new Date(dateValue);

  return date.toLocaleDateString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function isImageFile(url: string) {
  return ["jpg", "jpeg", "png", "gif", "webp", "bmp"].includes(
    getFileExtension(url),
  );
}

function isPdfFile(url: string) {
  return getFileExtension(url) === "pdf";
}

function isBrowserPreviewable(url: string) {
  return isPdfFile(url) || isImageFile(url);
}

export default function DoctorDashboardPage() {
  const [data, setData] = useState<DashboardResponse | null>(null);

  const [availability, setAvailability] = useState<AvailabilitySlot[]>([]);

  const [appointments, setAppointments] = useState<Appointment[]>([]);

  const [selectedReport, setSelectedReport] = useState<{
    url: string;
    name?: string;
  } | null>(null);

  const [form, setForm] = useState(initialForm);

  const [scheduleFilter, setScheduleFilter] = useState<
    "ALL" | "OPEN" | "BOOKED"
  >("ALL");

  const [appointmentFilter, setAppointmentFilter] = useState<
    "ALL" | "PENDING" | "CONFIRMED" | "COMPLETED" | "CANCELLED"
  >("ALL");

  const [showProfileForm, setShowProfileForm] = useState(false);

  const [profileForm, setProfileForm] = useState({
    specialty: "",
    hospital: "",
    fee: "",
    experience: "",
    bio: "",
    qualification: "",
    clinicAddress: "",
    consultationMode: "",
  });

  const [selectedAppointment, setSelectedAppointment] =
    useState<Appointment | null>(null);

  const [patientSummary, setPatientSummary] = useState<PatientSummary | null>(
    null,
  );

  const [showPatientPanel, setShowPatientPanel] = useState(false);

  const [medicalRecordForm, setMedicalRecordForm] = useState(
    initialMedicalRecordForm,
  );

  const [prescriptionForm, setPrescriptionForm] = useState(
    initialPrescriptionForm,
  );

  const [reportFile, setReportFile] = useState<File | null>(null);

  const [showMedicalRecordForm, setShowMedicalRecordForm] = useState(false);

  const [showPrescriptionForm, setShowPrescriptionForm] = useState(false);

  const [loading, setLoading] = useState(true);

  const [saving, setSaving] = useState(false);

  const [actionLoading, setActionLoading] = useState("");

  const [error, setError] = useState("");

  const [message, setMessage] = useState("");

  /**
   * -------------------------------------------------------
   * LOAD DASHBOARD
   * -------------------------------------------------------
   */
  useEffect(() => {
    const user = getStoredUser();

    if (!user) {
      setError("Doctor information not found. Please login again.");
      setLoading(false);
      return;
    }

    const load = async () => {
      try {
        setError("");

        /**
         * IMPORTANT:
         *
         * /doctors/me identifies the doctor from the
         * authenticated user's email.
         *
         * Do NOT use user.id here because that is the
         * User table ID, not the Doctor table ID.
         */
        const doctorData = await apiFetch<DashboardResponse>("/doctors/me");

        setData(doctorData);

        /**
         * ---------------------------------------------------
         * LOAD AVAILABILITY
         * ---------------------------------------------------
         */
        const slots = await apiFetch<AvailabilitySlot[]>(
          `/availability/doctor/${doctorData.doctor.id}`,
        );

        setAvailability(slots);

        /**
         * ---------------------------------------------------
         * LOAD APPOINTMENTS
         * ---------------------------------------------------
         */
        try {
          const doctorAppointments = await apiFetch<Appointment[]>(
            `/appointments/doctor/${doctorData.doctor.id}`,
          );

          setAppointments(doctorAppointments);

          setData((current) =>
            current
              ? {
                  ...current,
                  summary: {
                    ...current.summary,
                    totalAppointments: doctorAppointments.length,
                    upcomingAppointments: doctorAppointments.filter(
                      (appointment) =>
                        (appointment.status === "PENDING" ||
                          appointment.status === "CONFIRMED") &&
                        new Date(appointment.appointmentDate) >= new Date(),
                    ).length,
                  },
                }
              : current,
          );
        } catch (appointmentError) {
          console.error(
            "Could not load doctor appointments:",
            appointmentError,
          );
        }

        /**
         * ---------------------------------------------------
         * PROFILE FORM
         * ---------------------------------------------------
         */
        setProfileForm({
          specialty: doctorData.doctor.specialty || "",
          hospital: doctorData.doctor.hospital || "",
          fee: String(doctorData.doctor.fee || ""),
          experience: String(doctorData.doctor.experience || ""),
          bio: doctorData.doctor.bio || "",
          qualification: doctorData.doctor.qualification || "",
          clinicAddress: doctorData.doctor.clinicAddress || "",
          consultationMode: doctorData.doctor.consultationMode || "",
        });
      } catch (err) {
        console.error("Doctor dashboard error:", err);

        setData(null);

        setError(
          err instanceof Error ? err.message : "Unable to load doctor account.",
        );
      } finally {
        setLoading(false);
      }
    };

    load();
  }, []);

  /**
   * -------------------------------------------------------
   * REFRESH APPOINTMENTS
   * -------------------------------------------------------
   */
  const refreshAppointments = async () => {
    if (!data?.doctor.id) return;

    try {
      const doctorAppointments = await apiFetch<Appointment[]>(
        `/appointments/doctor/${data.doctor.id}`,
      );

      setAppointments(doctorAppointments);

      setData((current) =>
        current
          ? {
              ...current,
              summary: {
                ...current.summary,
                totalAppointments: doctorAppointments.length,
                upcomingAppointments: doctorAppointments.filter(
                  (appointment) =>
                    (appointment.status === "PENDING" ||
                      appointment.status === "CONFIRMED") &&
                    new Date(appointment.appointmentDate) >= new Date(),
                ).length,
              },
            }
          : current,
      );
    } catch (err) {
      console.error("Unable to refresh appointments:", err);
    }
  };

  /**
   * -------------------------------------------------------
   * CREATE AVAILABILITY
   * -------------------------------------------------------
   */
  const handleCreateSlot = async () => {
    if (!data?.doctor.id) return;

    if (!form.date) {
      setError("Choose a date for this availability slot.");
      return;
    }

    if (form.date < new Date().toISOString().slice(0, 10)) {
      setError("Availability cannot be added for a past date.");
      return;
    }

    if (form.startTime >= form.endTime) {
      setError("End time must be after start time.");
      return;
    }

    setSaving(true);
    setError("");
    setMessage("");

    try {
      await apiFetch("/availability", {
        method: "POST",
        body: JSON.stringify({
          doctorId: data.doctor.id,
          ...form,
          isBooked: false,
        }),
      });

      const slots = await apiFetch<AvailabilitySlot[]>(
        `/availability/doctor/${data.doctor.id}`,
      );

      setAvailability(slots);

      setData((current) =>
        current
          ? {
              ...current,
              summary: {
                ...current.summary,
                totalAvailability: slots.length,
              },
            }
          : current,
      );

      setForm(initialForm);

      setMessage("Availability slot added successfully.");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to add availability.",
      );
    } finally {
      setSaving(false);
    }
  };

  /**
   * -------------------------------------------------------
   * SAVE PROFILE
   * -------------------------------------------------------
   */
  const handleSaveProfile = async () => {
    if (!data) return;

    setSaving(true);
    setError("");
    setMessage("");

    try {
      const response = await apiFetch<{ doctor: Doctor }>(
        `/doctors/${data.doctor.id}`,
        {
          method: "PUT",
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
        },
      );

      setData((current) =>
        current
          ? {
              ...current,
              doctor: response.doctor,
            }
          : current,
      );

      setShowProfileForm(false);

      setMessage("Profile details updated successfully.");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to update profile.",
      );
    } finally {
      setSaving(false);
    }
  };

  /**
   * -------------------------------------------------------
   * UPDATE APPOINTMENT STATUS
   * -------------------------------------------------------
   */
  const handleAppointmentStatus = async (
    appointmentId: string,
    status: "CONFIRMED" | "CANCELLED" | "COMPLETED",
  ) => {
    setActionLoading(`appointment-${appointmentId}`);
    setError("");
    setMessage("");

    try {
      await apiFetch(`/appointments/${appointmentId}/status`, {
        method: "PATCH",
        body: JSON.stringify({
          status,
        }),
      });

      await refreshAppointments();

      if (selectedAppointment?.id === appointmentId) {
        setSelectedAppointment((current) =>
          current
            ? {
                ...current,
                status,
              }
            : current,
        );
      }

      setMessage(`Appointment marked as ${status.toLowerCase()}.`);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to update appointment.",
      );
    } finally {
      setActionLoading("");
    }
  };

  /**
   * -------------------------------------------------------
   * LOAD PATIENT
   * -------------------------------------------------------
   */
  const handleViewPatient = async (appointment: Appointment) => {
    if (!appointment.patientId) return;

    setSelectedAppointment(appointment);
    setShowPatientPanel(true);
    setPatientSummary(null);
    setError("");
    setMessage("");

    setMedicalRecordForm(initialMedicalRecordForm);
    setPrescriptionForm(initialPrescriptionForm);
    setReportFile(null);

    setActionLoading(`patient-${appointment.patientId}`);

    try {
      const patient = appointment.patient;

      if (!patient?.phone) {
        /**
         * We still attempt to load through patient ID if
         * phone is unavailable.
         */
        const summary = await apiFetch<PatientSummary>(
          `/medical-records/patient/${appointment.patientId}/summary`,
        );

        setPatientSummary(summary);
      } else {
        const summary = await apiFetch<PatientSummary>(
          `/medical-records/phone/${encodeURIComponent(
            patient.phone,
          )}/doctor-summary`,
        );

        setPatientSummary(summary);
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to load patient history.",
      );
    } finally {
      setActionLoading("");
    }
  };

  /**
   * -------------------------------------------------------
   * CREATE MEDICAL RECORD
   * -------------------------------------------------------
   */
  const handleCreateMedicalRecord = async () => {
    if (!data?.doctor.id || !selectedAppointment) return;

    const patient = selectedAppointment.patient;

    if (!patient?.id) {
      setError("Patient information is missing.");
      return;
    }

    if (!patient.phone) {
      setError("Patient phone number is required.");
      return;
    }

    if (medicalRecordForm.diagnosis.trim().length < 3) {
      setError("Please enter a valid diagnosis.");
      return;
    }

    setSaving(true);
    setError("");
    setMessage("");

    try {
      await apiFetch("/medical-records", {
        method: "POST",
        body: JSON.stringify({
          patientId: patient.id,
          doctorId: data.doctor.id,
          patientPhone: patient.phone,
          diagnosis: medicalRecordForm.diagnosis.trim(),
          testsTaken: medicalRecordForm.testsTaken.trim(),
          notes: medicalRecordForm.notes.trim(),
          reportUrl: "",
          reportName: "",
        }),
      });

      setMedicalRecordForm(initialMedicalRecordForm);
      setShowMedicalRecordForm(false);

      setMessage("Medical record created successfully.");

      await reloadPatientSummary(patient);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to create medical record.",
      );
    } finally {
      setSaving(false);
    }
  };

  /**
   * -------------------------------------------------------
   * UPLOAD REPORT
   * -------------------------------------------------------
   */
  const handleUploadReport = async () => {
    if (!data?.doctor.id || !selectedAppointment) return;

    const patient = selectedAppointment.patient;

    if (!patient?.id) {
      setError("Patient information is missing.");
      return;
    }

    if (!patient.phone) {
      setError("Patient phone number is required.");
      return;
    }

    if (!reportFile) {
      setError("Please select a report file.");
      return;
    }

    if (!medicalRecordForm.diagnosis.trim()) {
      setError("Please enter a diagnosis before uploading the report.");
      return;
    }

    setSaving(true);
    setError("");
    setMessage("");

    try {
      const formData = new FormData();

      formData.append("patientId", patient.id);
      formData.append("doctorId", data.doctor.id);
      formData.append("patientPhone", patient.phone);
      formData.append("diagnosis", medicalRecordForm.diagnosis.trim());
      formData.append("testsTaken", medicalRecordForm.testsTaken.trim());
      formData.append("notes", medicalRecordForm.notes.trim());
      formData.append("reportFile", reportFile);

      const token = getStoredToken();

      const response = await fetch(apiUrl("/medical-records/upload-report"), {
        method: "POST",
        headers: token
          ? {
              Authorization: `Bearer ${token}`,
            }
          : undefined,
        body: formData,
      });

      const result = await response.json().catch(() => null);

      if (!response.ok) {
        throw new Error(
          typeof result?.message === "string"
            ? result.message
            : "Unable to upload report.",
        );
      }

      setReportFile(null);

      setMessage("Report uploaded successfully.");

      await reloadPatientSummary(patient);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to upload report.");
    } finally {
      setSaving(false);
    }
  };

  /**
   * -------------------------------------------------------
   * CREATE PRESCRIPTION
   * -------------------------------------------------------
   */
  const handleCreatePrescription = async () => {
    if (!data?.doctor.id || !selectedAppointment) return;

    const patient = selectedAppointment.patient;

    if (!patient?.id) {
      setError("Patient information is missing.");
      return;
    }

    if (prescriptionForm.diagnosis.trim().length < 3) {
      setError("Please enter a valid diagnosis.");
      return;
    }

    if (prescriptionForm.medicines.trim().length < 3) {
      setError("Please enter the medicines.");
      return;
    }

    if (prescriptionForm.instructions.trim().length < 3) {
      setError("Please enter the instructions.");
      return;
    }

    setSaving(true);
    setError("");
    setMessage("");

    try {
      await apiFetch<{
        message: string;
        prescription: PatientPrescription;
      }>("/prescriptions", {
        method: "POST",
        body: JSON.stringify({
          patientId: patient.id,
          doctorId: data.doctor.id,
          diagnosis: prescriptionForm.diagnosis.trim(),
          medicines: prescriptionForm.medicines.trim(),
          instructions: prescriptionForm.instructions.trim(),
        }),
      });

      setPrescriptionForm(initialPrescriptionForm);
      setShowPrescriptionForm(false);

      setMessage("Prescription created successfully.");

      await reloadPatientSummary(patient);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to create prescription.",
      );
    } finally {
      setSaving(false);
    }
  };

  /**
   * -------------------------------------------------------
   * PRINT PRESCRIPTION
   * -------------------------------------------------------
   */
  const handlePrintPrescription = async (prescriptionId: string) => {
    setActionLoading(`print-${prescriptionId}`);
    setError("");
    setMessage("");

    try {
      const token = getStoredToken();

      const response = await fetch(
        apiUrl(`/prescriptions/${prescriptionId}/print`),
        {
          method: "POST",
          headers: token
            ? {
                Authorization: `Bearer ${token}`,
              }
            : undefined,
        },
      );

      if (!response.ok) {
        const result = await response.json().catch(() => null);

        throw new Error(
          typeof result?.message === "string"
            ? result.message
            : "Unable to generate prescription PDF.",
        );
      }

      const blob = await response.blob();

      const url = window.URL.createObjectURL(blob);

      const link = document.createElement("a");

      link.href = url;

      link.download = `prescription-${prescriptionId}.pdf`;

      document.body.appendChild(link);

      link.click();

      link.remove();

      window.URL.revokeObjectURL(url);

      setMessage("Prescription PDF downloaded.");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to print prescription.",
      );
    } finally {
      setActionLoading("");
    }
  };

  /**
   * -------------------------------------------------------
   * RELOAD PATIENT SUMMARY
   * -------------------------------------------------------
   */
  const reloadPatientSummary = async (patient: {
    id: string;
    phone?: string | null;
  }) => {
    try {
      let summary: PatientSummary;

      if (patient.phone) {
        summary = await apiFetch<PatientSummary>(
          `/medical-records/phone/${encodeURIComponent(
            patient.phone,
          )}/doctor-summary`,
        );
      } else {
        summary = await apiFetch<PatientSummary>(
          `/medical-records/patient/${patient.id}/summary`,
        );
      }

      setPatientSummary(summary);
    } catch (err) {
      console.error("Unable to reload patient summary:", err);
    }
  };

  /**
   * -------------------------------------------------------
   * CLOSE PATIENT PANEL
   * -------------------------------------------------------
   */
  const closePatientPanel = () => {
    setShowPatientPanel(false);
    setSelectedAppointment(null);
    setPatientSummary(null);
    setMedicalRecordForm(initialMedicalRecordForm);
    setPrescriptionForm(initialPrescriptionForm);
    setReportFile(null);
    setShowMedicalRecordForm(false);
    setShowPrescriptionForm(false);
  };

  /**
   * -------------------------------------------------------
   * FILTER AVAILABILITY
   * -------------------------------------------------------
   */
  const visibleAvailability = useMemo(() => {
    return availability.filter(
      (slot) =>
        scheduleFilter === "ALL" ||
        (scheduleFilter === "BOOKED" ? slot.isBooked : !slot.isBooked),
    );
  }, [availability, scheduleFilter]);

  /**
   * -------------------------------------------------------
   * FILTER APPOINTMENTS
   * -------------------------------------------------------
   */
  const visibleAppointments = useMemo(() => {
    return appointments
      .filter(
        (appointment) =>
          appointmentFilter === "ALL" ||
          appointment.status === appointmentFilter,
      )
      .sort(
        (a, b) =>
          new Date(a.appointmentDate).getTime() -
          new Date(b.appointmentDate).getTime(),
      );
  }, [appointments, appointmentFilter]);

  /**
   * -------------------------------------------------------
   * TODAY'S APPOINTMENTS
   * -------------------------------------------------------
   */
  const todayAppointments = useMemo(() => {
    const today = new Date();

    return appointments
      .filter((appointment) => {
        const date = new Date(appointment.appointmentDate);

        return (
          date.getFullYear() === today.getFullYear() &&
          date.getMonth() === today.getMonth() &&
          date.getDate() === today.getDate() &&
          appointment.status !== "CANCELLED"
        );
      })
      .sort(
        (a, b) =>
          new Date(a.appointmentDate).getTime() -
          new Date(b.appointmentDate).getTime(),
      );
  }, [appointments]);

  /**
   * -------------------------------------------------------
   * LOADING
   * -------------------------------------------------------
   */
  if (loading) {
    return (
      <main className="page-shell">
        <div className="rounded-3xl border border-slate-200 bg-white p-8 shadow-sm">
          Loading doctor dashboard...
        </div>
      </main>
    );
  }

  /**
   * -------------------------------------------------------
   * NO DATA
   * -------------------------------------------------------
   */
  if (!data) {
    return (
      <main className="page-shell">
        <div className="rounded-3xl border border-red-200 bg-red-50 p-8">
          <h1 className="text-xl font-bold text-red-800">
            Doctor account not available
          </h1>

          <p className="mt-2 text-sm text-red-700">
            {error || "Unable to load your doctor account. Please login again."}
          </p>
        </div>
      </main>
    );
  }

  return (
    <main className="page-shell space-y-8">
      {/* =====================================================
          HEADER
      ====================================================== */}
      <div>
        <p className="section-label">Doctor dashboard</p>

        <div className="mt-2 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="text-3xl font-bold text-slate-900">
              Welcome, Dr. {data.doctor.name}
            </h1>

            <p className="mt-1 text-slate-600">
              Manage your appointments, patients, availability and
              consultations.
            </p>
          </div>

          <div className="rounded-full bg-emerald-50 px-4 py-2 text-sm font-semibold text-emerald-700">
            {data.doctor.isAvailable
              ? "Currently available"
              : "Currently unavailable"}
          </div>
        </div>
      </div>

      {/* =====================================================
          GLOBAL MESSAGES
      ====================================================== */}
      {error && <div className="error-box">{error}</div>}

      {message && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
          {message}
        </div>
      )}

      {/* =====================================================
          STATISTICS
      ====================================================== */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-sm text-slate-500">Total appointments</p>

          <p className="mt-2 text-3xl font-bold text-slate-900">
            {data.summary.totalAppointments}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-sm text-slate-500">Upcoming appointments</p>

          <p className="mt-2 text-3xl font-bold text-sky-700">
            {data.summary.upcomingAppointments}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-sm text-slate-500">Available slots</p>

          <p className="mt-2 text-3xl font-bold text-emerald-700">
            {data.summary.totalAvailability}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-sm text-slate-500">Today's patients</p>

          <p className="mt-2 text-3xl font-bold text-violet-700">
            {todayAppointments.length}
          </p>
        </div>
      </div>

      {/* =====================================================
          TODAY'S APPOINTMENTS
      ====================================================== */}
      <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="mb-5">
          <p className="section-label">Today</p>

          <h2 className="text-xl font-semibold text-slate-900">
            Today&apos;s appointments
          </h2>
        </div>

        {todayAppointments.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-6 text-center text-slate-500">
            No appointments scheduled for today.
          </div>
        ) : (
          <div className="space-y-3">
            {todayAppointments.map((appointment) => (
              <AppointmentCard
                key={appointment.id}
                appointment={appointment}
                actionLoading={actionLoading}
                onViewPatient={handleViewPatient}
                onStatusChange={handleAppointmentStatus}
              />
            ))}
          </div>
        )}
      </section>

      {/* =====================================================
          ALL APPOINTMENTS
      ====================================================== */}
      <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="mb-5 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="section-label">Appointments</p>

            <h2 className="text-xl font-semibold text-slate-900">
              All appointments
            </h2>
          </div>

          <div className="flex flex-wrap rounded-full bg-slate-100 p-1 text-xs font-semibold">
            {(
              ["ALL", "PENDING", "CONFIRMED", "COMPLETED", "CANCELLED"] as const
            ).map((filter) => (
              <button
                key={filter}
                type="button"
                onClick={() => setAppointmentFilter(filter)}
                className={`rounded-full px-3 py-1.5 ${
                  appointmentFilter === filter
                    ? "bg-white text-sky-700 shadow-sm"
                    : "text-slate-500"
                }`}
              >
                {filter === "ALL"
                  ? "All"
                  : filter.charAt(0) + filter.slice(1).toLowerCase()}
              </button>
            ))}
          </div>
        </div>

        {visibleAppointments.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-6 text-center text-slate-500">
            No appointments found.
          </div>
        ) : (
          <div className="space-y-3">
            {visibleAppointments.map((appointment) => (
              <AppointmentCard
                key={appointment.id}
                appointment={appointment}
                actionLoading={actionLoading}
                onViewPatient={handleViewPatient}
                onStatusChange={handleAppointmentStatus}
              />
            ))}
          </div>
        )}
      </section>

      {/* =====================================================
          PROFILE
      ====================================================== */}
      <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <p className="section-label">My profile</p>

            <h2 className="text-xl font-semibold text-slate-900">
              {data.doctor.specialty || "Specialty not set"}
            </h2>

            <p className="mt-1 text-slate-600">
              {data.doctor.hospital || "Hospital not set"} ·{" "}
              {formatBDT(data.doctor.fee)} · {data.doctor.experience || 0} years
              experience
            </p>

            {data.doctor.qualification && (
              <p className="mt-1 text-sm text-slate-500">
                {data.doctor.qualification}
              </p>
            )}
          </div>

          <button
            type="button"
            onClick={() => setShowProfileForm((current) => !current)}
            className="secondary-btn"
          >
            {showProfileForm ? "Close editor" : "Edit profile"}
          </button>
        </div>

        {showProfileForm && (
          <div className="mt-6 grid gap-4 md:grid-cols-2">
            <label>
              Specialty
              <input
                value={profileForm.specialty}
                onChange={(event) =>
                  setProfileForm({
                    ...profileForm,
                    specialty: event.target.value,
                  })
                }
              />
            </label>

            <label>
              Hospital
              <input
                value={profileForm.hospital}
                onChange={(event) =>
                  setProfileForm({
                    ...profileForm,
                    hospital: event.target.value,
                  })
                }
              />
            </label>

            <label>
              Consultation fee (BDT)
              <input
                type="number"
                min="1"
                value={profileForm.fee}
                onChange={(event) =>
                  setProfileForm({
                    ...profileForm,
                    fee: event.target.value,
                  })
                }
              />
            </label>

            <label>
              Experience (years)
              <input
                type="number"
                min="0"
                value={profileForm.experience}
                onChange={(event) =>
                  setProfileForm({
                    ...profileForm,
                    experience: event.target.value,
                  })
                }
              />
            </label>

            <label>
              Qualification
              <input
                value={profileForm.qualification}
                onChange={(event) =>
                  setProfileForm({
                    ...profileForm,
                    qualification: event.target.value,
                  })
                }
                placeholder="e.g. MBBS, FCPS"
              />
            </label>

            <label>
              Consultation mode
              <input
                value={profileForm.consultationMode}
                onChange={(event) =>
                  setProfileForm({
                    ...profileForm,
                    consultationMode: event.target.value,
                  })
                }
                placeholder="In-person, online, or both"
              />
            </label>

            <label className="md:col-span-2">
              Clinic address
              <input
                value={profileForm.clinicAddress}
                onChange={(event) =>
                  setProfileForm({
                    ...profileForm,
                    clinicAddress: event.target.value,
                  })
                }
              />
            </label>

            <label className="md:col-span-2">
              Professional bio
              <textarea
                rows={4}
                value={profileForm.bio}
                onChange={(event) =>
                  setProfileForm({
                    ...profileForm,
                    bio: event.target.value,
                  })
                }
              />
            </label>

            <button
              type="button"
              onClick={handleSaveProfile}
              disabled={saving}
              className="primary-btn md:col-span-2"
            >
              {saving ? "Saving..." : "Save profile"}
            </button>
          </div>
        )}
      </section>

      {/* =====================================================
    AVAILABILITY
====================================================== */}
      <section className="grid gap-6 lg:grid-cols-[0.85fr_1.15fr]">
        {/* ===================================================
      ADD AVAILABILITY
  ==================================================== */}
        <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
          {/* Header */}
          <div className="border-b border-slate-100 px-6 py-5">
            <div className="flex items-start gap-3">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-sky-50 text-xl">
                🗓️
              </div>

              <div>
                <h2 className="text-lg font-bold text-slate-900">
                  Add availability
                </h2>

                <p className="mt-1 text-sm leading-5 text-slate-500">
                  Choose when patients can book appointments with you.
                </p>
              </div>
            </div>
          </div>

          {/* Form */}
          <div className="space-y-5 p-6">
            {/* DATE */}
            <div>
              <label className="mb-2 block text-sm font-semibold text-slate-700">
                Available on
              </label>

              <input
                type="date"
                min={new Date().toISOString().slice(0, 10)}
                value={form.date}
                onChange={(e) =>
                  setForm({
                    ...form,
                    date: e.target.value,
                  })
                }
                className="h-12 w-full rounded-xl border border-slate-200 bg-white px-4 text-sm font-medium text-slate-800 outline-none transition focus:border-sky-500 focus:ring-4 focus:ring-sky-50"
              />

              {/* Quick date buttons */}
              <div className="mt-2 flex gap-2">
                <button
                  type="button"
                  onClick={() => {
                    const today = new Date();

                    const date = today.toISOString().split("T")[0];

                    setForm({
                      ...form,
                      date,
                    });
                  }}
                  className="rounded-lg bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-600 transition hover:bg-sky-50 hover:text-sky-700"
                >
                  Today
                </button>

                <button
                  type="button"
                  onClick={() => {
                    const tomorrow = new Date();

                    tomorrow.setDate(tomorrow.getDate() + 1);

                    const date = tomorrow.toISOString().split("T")[0];

                    setForm({
                      ...form,
                      date,
                    });
                  }}
                  className="rounded-lg bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-600 transition hover:bg-sky-50 hover:text-sky-700"
                >
                  Tomorrow
                </button>
              </div>
            </div>

            {/* TIME */}
            <div>
              <label className="mb-2 block text-sm font-semibold text-slate-700">
                Appointment hours
              </label>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <p className="mb-1.5 text-xs text-slate-500">From</p>

                  <input
                    type="time"
                    value={form.startTime}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        startTime: e.target.value,
                      })
                    }
                    className="h-12 w-full rounded-xl border border-slate-200 bg-white px-4 text-sm font-medium text-slate-800 outline-none transition focus:border-sky-500 focus:ring-4 focus:ring-sky-50"
                  />
                </div>

                <div>
                  <p className="mb-1.5 text-xs text-slate-500">To</p>

                  <input
                    type="time"
                    value={form.endTime}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        endTime: e.target.value,
                      })
                    }
                    className="h-12 w-full rounded-xl border border-slate-200 bg-white px-4 text-sm font-medium text-slate-800 outline-none transition focus:border-sky-500 focus:ring-4 focus:ring-sky-50"
                  />
                </div>
              </div>
            </div>

            {/* DURATION HELP */}
            <div>
              <div className="mb-2 flex items-center justify-between">
                <label className="text-sm font-semibold text-slate-700">
                  Quick duration
                </label>

                <span className="text-xs text-slate-400">Optional</span>
              </div>

              <div className="grid grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    if (!form.startTime) return;

                    const [hours, minutes] = form.startTime
                      .split(":")
                      .map(Number);

                    const end = new Date();

                    end.setHours(hours);
                    end.setMinutes(minutes + 30);

                    const endTime = `${String(end.getHours()).padStart(
                      2,
                      "0",
                    )}:${String(end.getMinutes()).padStart(2, "0")}`;

                    setForm({
                      ...form,
                      endTime,
                    });
                  }}
                  className="rounded-xl border border-slate-200 px-3 py-2.5 text-xs font-semibold text-slate-600 transition hover:border-sky-300 hover:bg-sky-50 hover:text-sky-700"
                >
                  30 min
                </button>

                <button
                  type="button"
                  onClick={() => {
                    if (!form.startTime) return;

                    const [hours, minutes] = form.startTime
                      .split(":")
                      .map(Number);

                    const end = new Date();

                    end.setHours(hours + 1);
                    end.setMinutes(minutes);

                    const endTime = `${String(end.getHours()).padStart(
                      2,
                      "0",
                    )}:${String(end.getMinutes()).padStart(2, "0")}`;

                    setForm({
                      ...form,
                      endTime,
                    });
                  }}
                  className="rounded-xl border border-slate-200 px-3 py-2.5 text-xs font-semibold text-slate-600 transition hover:border-sky-300 hover:bg-sky-50 hover:text-sky-700"
                >
                  1 hour
                </button>

                <button
                  type="button"
                  onClick={() => {
                    if (!form.startTime) return;

                    const [hours, minutes] = form.startTime
                      .split(":")
                      .map(Number);

                    const end = new Date();

                    end.setHours(hours + 2);
                    end.setMinutes(minutes);

                    const endTime = `${String(end.getHours()).padStart(
                      2,
                      "0",
                    )}:${String(end.getMinutes()).padStart(2, "0")}`;

                    setForm({
                      ...form,
                      endTime,
                    });
                  }}
                  className="rounded-xl border border-slate-200 px-3 py-2.5 text-xs font-semibold text-slate-600 transition hover:border-sky-300 hover:bg-sky-50 hover:text-sky-700"
                >
                  2 hours
                </button>
              </div>
            </div>

            {/* PREVIEW */}
            {form.date && (
              <div className="rounded-2xl border border-sky-100 bg-sky-50 p-4">
                <p className="text-xs font-semibold uppercase tracking-wide text-sky-600">
                  Preview
                </p>

                <div className="mt-2 flex items-center justify-between gap-3">
                  <div>
                    <p className="font-semibold text-slate-900">
                      {new Date(`${form.date}T00:00:00`).toLocaleDateString(
                        "en-US",
                        {
                          weekday: "short",
                          month: "short",
                          day: "numeric",
                        },
                      )}
                    </p>

                    <p className="mt-0.5 text-sm text-slate-500">
                      {formatTime(form.startTime)} – {formatTime(form.endTime)}
                    </p>
                  </div>

                  <div className="flex h-9 w-9 items-center justify-center rounded-full bg-white shadow-sm">
                    ✓
                  </div>
                </div>
              </div>
            )}

            {/* CREATE */}
            <button
              type="button"
              onClick={handleCreateSlot}
              disabled={saving}
              className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-sky-600 text-sm font-bold text-white shadow-sm transition hover:bg-sky-700 hover:shadow-md disabled:cursor-not-allowed disabled:opacity-60"
            >
              <span className="text-lg">+</span>

              {saving ? "Adding availability..." : "Add availability"}
            </button>
          </div>
        </div>

        {/* ===================================================
      EXISTING AVAILABILITY
  ==================================================== */}
        <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
          {/* Header */}
          <div className="border-b border-slate-100 px-6 py-5">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-start gap-3">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-emerald-50 text-xl">
                  ⏰
                </div>

                <div>
                  <h2 className="text-lg font-bold text-slate-900">
                    Your availability
                  </h2>

                  <p className="mt-1 text-sm text-slate-500">
                    Times when patients can book you.
                  </p>
                </div>
              </div>

              {/* FILTER */}
              <div className="flex rounded-xl bg-slate-100 p-1">
                {(["ALL", "OPEN", "BOOKED"] as const).map((filter) => (
                  <button
                    key={filter}
                    type="button"
                    onClick={() => setScheduleFilter(filter)}
                    className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                      scheduleFilter === filter
                        ? "bg-white text-sky-700 shadow-sm"
                        : "text-slate-500 hover:text-slate-700"
                    }`}
                  >
                    {filter === "ALL"
                      ? "All"
                      : filter === "OPEN"
                        ? "Open"
                        : "Booked"}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* SLOTS */}
          <div className="max-h-[500px] overflow-y-auto p-6">
            {visibleAvailability.length === 0 ? (
              <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-200 bg-slate-50 px-6 py-12 text-center">
                <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-white text-2xl shadow-sm">
                  🗓️
                </div>

                <h3 className="mt-4 font-semibold text-slate-800">
                  No availability yet
                </h3>

                <p className="mt-1 max-w-xs text-sm text-slate-500">
                  Add a date and time on the left so patients know when they can
                  book an appointment.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {visibleAvailability.map((slot) => (
                  <div
                    key={slot.id}
                    className="group rounded-2xl border border-slate-200 bg-white p-4 transition hover:border-sky-200 hover:shadow-sm"
                  >
                    <div className="flex items-center justify-between gap-4">
                      {/* DATE/TIME */}
                      <div className="flex min-w-0 items-center gap-3">
                        <div
                          className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${
                            slot.isBooked ? "bg-amber-50" : "bg-emerald-50"
                          }`}
                        >
                          <span className="text-lg">
                            {slot.isBooked ? "🔒" : "✓"}
                          </span>
                        </div>

                        <div className="min-w-0">
                          <p className="font-semibold text-slate-900">
                            {formatScheduleDate(slot.date)}
                          </p>

                          <p className="mt-0.5 text-sm text-slate-500">
                            {formatTime(slot.startTime)}{" "}
                            <span className="mx-1 text-slate-300">→</span>{" "}
                            {formatTime(slot.endTime)}
                          </p>
                        </div>
                      </div>

                      {/* STATUS */}
                      <span
                        className={`shrink-0 rounded-full px-3 py-1.5 text-xs font-bold ${
                          slot.isBooked
                            ? "bg-amber-50 text-amber-700"
                            : "bg-emerald-50 text-emerald-700"
                        }`}
                      >
                        {slot.isBooked ? "Booked" : "Open"}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* =====================================================
          PATIENT CONSULTATION PANEL
      ====================================================== */}
      {showPatientPanel && selectedAppointment && (
        <section className="rounded-3xl border border-sky-200 bg-white p-6 shadow-sm">
          <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <p className="section-label">Consultation</p>

              <h2 className="text-2xl font-bold text-slate-900">
                {selectedAppointment.patient?.name || "Patient"}
              </h2>

              <div className="mt-2 space-y-1 text-sm text-slate-600">
                <p>
                  Phone: {selectedAppointment.patient?.phone || "Not available"}
                </p>

                <p>
                  Email: {selectedAppointment.patient?.email || "Not available"}
                </p>

                <p>
                  Appointment:{" "}
                  {new Date(selectedAppointment.appointmentDate).toLocaleString(
                    "en-BD",
                  )}
                </p>

                <p>Reason: {selectedAppointment.reason}</p>
              </div>
            </div>

            <button
              type="button"
              onClick={closePatientPanel}
              className="secondary-btn"
            >
              Close
            </button>
          </div>

          {/* ---------------------------------------------
              PATIENT SUMMARY
          ---------------------------------------------- */}
          {actionLoading.startsWith("patient-") && !patientSummary ? (
            <div className="rounded-2xl bg-slate-50 p-6 text-center text-slate-500">
              Loading patient history...
            </div>
          ) : (
            <>
              {/* PATIENT STATS */}
              <div className="mb-6 grid gap-4 sm:grid-cols-3">
                <div className="rounded-2xl bg-slate-50 p-4">
                  <p className="text-sm text-slate-500">Medical records</p>

                  <p className="mt-1 text-2xl font-bold">
                    {patientSummary?.totalRecords ?? 0}
                  </p>
                </div>

                <div className="rounded-2xl bg-slate-50 p-4">
                  <p className="text-sm text-slate-500">Prescriptions</p>

                  <p className="mt-1 text-2xl font-bold">
                    {patientSummary?.totalPrescriptions ?? 0}
                  </p>
                </div>

                <div className="rounded-2xl bg-slate-50 p-4">
                  <p className="text-sm text-slate-500">Appointments</p>

                  <p className="mt-1 text-2xl font-bold">
                    {patientSummary?.totalAppointments ?? 0}
                  </p>
                </div>
              </div>

              {/* -------------------------------------------
                  MEDICAL HISTORY
              -------------------------------------------- */}
              <div className="mb-6">
                <div className="mb-4 flex items-center justify-between">
                  <div>
                    <p className="section-label">Medical history</p>

                    <h3 className="text-lg font-semibold text-slate-900">
                      Previous records
                    </h3>
                  </div>

                  <button
                    type="button"
                    onClick={() =>
                      setShowMedicalRecordForm((current) => !current)
                    }
                    className="primary-btn"
                  >
                    {showMedicalRecordForm ? "Close" : "Add medical record"}
                  </button>
                </div>

                {showMedicalRecordForm && (
                  <div className="mb-5 rounded-2xl border border-slate-200 bg-slate-50 p-5">
                    <div className="space-y-4">
                      <label>
                        Diagnosis
                        <input
                          value={medicalRecordForm.diagnosis}
                          onChange={(e) =>
                            setMedicalRecordForm({
                              ...medicalRecordForm,
                              diagnosis: e.target.value,
                            })
                          }
                          placeholder="Enter diagnosis"
                        />
                      </label>

                      <label>
                        Tests taken
                        <textarea
                          rows={3}
                          value={medicalRecordForm.testsTaken}
                          onChange={(e) =>
                            setMedicalRecordForm({
                              ...medicalRecordForm,
                              testsTaken: e.target.value,
                            })
                          }
                          placeholder="Blood test, X-ray, MRI..."
                        />
                      </label>

                      <label>
                        Notes
                        <textarea
                          rows={4}
                          value={medicalRecordForm.notes}
                          onChange={(e) =>
                            setMedicalRecordForm({
                              ...medicalRecordForm,
                              notes: e.target.value,
                            })
                          }
                          placeholder="Consultation notes..."
                        />
                      </label>

                      <button
                        type="button"
                        onClick={handleCreateMedicalRecord}
                        disabled={saving}
                        className="primary-btn"
                      >
                        {saving ? "Saving..." : "Save medical record"}
                      </button>
                    </div>
                  </div>
                )}

                {!patientSummary?.records?.length ? (
                  <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-5 text-slate-500">
                    No previous medical records found.
                  </div>
                ) : (
                  <div className="space-y-3">
                    {patientSummary.records.map((record) => (
                      <div
                        key={record.id}
                        className="rounded-2xl border border-slate-200 p-4"
                      >
                        <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                          <div>
                            <p className="font-semibold text-slate-900">
                              {record.diagnosis}
                            </p>

                            {record.testsTaken && (
                              <p className="mt-1 text-sm text-slate-600">
                                <strong>Tests:</strong> {record.testsTaken}
                              </p>
                            )}

                            {record.notes && (
                              <p className="mt-1 text-sm text-slate-600">
                                <strong>Notes:</strong> {record.notes}
                              </p>
                            )}
                          </div>

                          <span className="text-xs text-slate-400">
                            {new Date(record.createdAt).toLocaleDateString(
                              "en-BD",
                            )}
                          </span>
                        </div>

                        {record.reportUrl && (
                          <button
                            type="button"
                            onClick={() =>
                              setSelectedReport({
                                url: getReportUrl(record.reportUrl),
                                name: record.reportName,
                              })
                            }
                            className="mt-3 text-sm font-semibold text-sky-700 hover:underline"
                          >
                            View report
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* -------------------------------------------
                  REPORT UPLOAD
              -------------------------------------------- */}
              <div className="mb-6 rounded-2xl border border-slate-200 p-5">
                <p className="section-label">Patient reports</p>

                <h3 className="mb-4 text-lg font-semibold text-slate-900">
                  Upload medical report
                </h3>

                <div className="grid gap-4">
                  <label>
                    Diagnosis
                    <input
                      value={medicalRecordForm.diagnosis}
                      onChange={(e) =>
                        setMedicalRecordForm({
                          ...medicalRecordForm,
                          diagnosis: e.target.value,
                        })
                      }
                      placeholder="Diagnosis related to report"
                    />
                  </label>

                  <label>
                    Tests taken
                    <textarea
                      rows={2}
                      value={medicalRecordForm.testsTaken}
                      onChange={(e) =>
                        setMedicalRecordForm({
                          ...medicalRecordForm,
                          testsTaken: e.target.value,
                        })
                      }
                    />
                  </label>

                  <label>
                    Notes
                    <textarea
                      rows={2}
                      value={medicalRecordForm.notes}
                      onChange={(e) =>
                        setMedicalRecordForm({
                          ...medicalRecordForm,
                          notes: e.target.value,
                        })
                      }
                    />
                  </label>

                  <input
                    type="file"
                    onChange={(e) => setReportFile(e.target.files?.[0] || null)}
                    className="block w-full text-sm"
                  />

                  {reportFile && (
                    <p className="text-sm text-slate-500">
                      Selected: {reportFile.name}
                    </p>
                  )}

                  <button
                    type="button"
                    onClick={handleUploadReport}
                    disabled={saving}
                    className="primary-btn"
                  >
                    {saving ? "Uploading..." : "Upload report"}
                  </button>
                </div>
              </div>

              {/* -------------------------------------------
                  PRESCRIPTIONS
              -------------------------------------------- */}
              <div className="rounded-2xl border border-slate-200 p-5">
                <div className="mb-4 flex items-center justify-between">
                  <div>
                    <p className="section-label">Prescription</p>

                    <h3 className="text-lg font-semibold text-slate-900">
                      Patient prescriptions
                    </h3>
                  </div>

                  <button
                    type="button"
                    onClick={() =>
                      setShowPrescriptionForm((current) => !current)
                    }
                    className="primary-btn"
                  >
                    {showPrescriptionForm ? "Close" : "Create prescription"}
                  </button>
                </div>

                {showPrescriptionForm && (
                  <div className="mb-5 rounded-2xl bg-slate-50 p-5">
                    <div className="space-y-4">
                      <label>
                        Diagnosis
                        <input
                          value={prescriptionForm.diagnosis}
                          onChange={(e) =>
                            setPrescriptionForm({
                              ...prescriptionForm,
                              diagnosis: e.target.value,
                            })
                          }
                          placeholder="Diagnosis"
                        />
                      </label>

                      <label>
                        Medicines
                        <textarea
                          rows={5}
                          value={prescriptionForm.medicines}
                          onChange={(e) =>
                            setPrescriptionForm({
                              ...prescriptionForm,
                              medicines: e.target.value,
                            })
                          }
                          placeholder={`Medicine name - dosage - frequency - duration`}
                        />
                      </label>

                      <label>
                        Instructions
                        <textarea
                          rows={4}
                          value={prescriptionForm.instructions}
                          onChange={(e) =>
                            setPrescriptionForm({
                              ...prescriptionForm,
                              instructions: e.target.value,
                            })
                          }
                          placeholder="How and when the patient should take the medicine..."
                        />
                      </label>

                      <button
                        type="button"
                        onClick={handleCreatePrescription}
                        disabled={saving}
                        className="primary-btn"
                      >
                        {saving ? "Creating..." : "Create prescription"}
                      </button>
                    </div>
                  </div>
                )}

                {!patientSummary?.prescriptions?.length ? (
                  <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-5 text-slate-500">
                    No prescriptions found.
                  </div>
                ) : (
                  <div className="space-y-3">
                    {patientSummary.prescriptions.map((prescription) => (
                      <div
                        key={prescription.id}
                        className="rounded-2xl border border-slate-200 p-4"
                      >
                        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                          <div>
                            <p className="font-semibold text-slate-900">
                              {prescription.diagnosis}
                            </p>

                            <p className="mt-2 whitespace-pre-line text-sm text-slate-600">
                              <strong>Medicines:</strong>{" "}
                              {prescription.medicines}
                            </p>

                            <p className="mt-2 whitespace-pre-line text-sm text-slate-600">
                              <strong>Instructions:</strong>{" "}
                              {prescription.instructions}
                            </p>
                          </div>

                          <button
                            type="button"
                            onClick={() =>
                              handlePrintPrescription(prescription.id)
                            }
                            disabled={
                              actionLoading === `print-${prescription.id}`
                            }
                            className="secondary-btn whitespace-nowrap"
                          >
                            {actionLoading === `print-${prescription.id}`
                              ? "Generating..."
                              : "Print PDF"}
                          </button>
                        </div>

                        <p className="mt-3 text-xs text-slate-400">
                          {new Date(prescription.createdAt).toLocaleDateString(
                            "en-BD",
                          )}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </>
          )}
        </section>
      )}

      {selectedReport && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 p-4"
          onClick={() => setSelectedReport(null)}
        >
          <div
            className="relative flex h-[90vh] w-full max-w-6xl flex-col overflow-hidden rounded-3xl bg-white shadow-2xl"
            onClick={(event) => event.stopPropagation()}
          >
            {/* HEADER */}
            <div className="flex shrink-0 items-center justify-between border-b border-slate-200 px-5 py-4">
              <div className="min-w-0">
                <h2 className="text-lg font-semibold text-slate-900">
                  Medical Report
                </h2>

                {selectedReport.name && (
                  <p className="truncate text-sm text-slate-500">
                    {selectedReport.name}
                  </p>
                )}
              </div>

              <div className="flex items-center gap-2">
                {/* DOWNLOAD */}
                <a
                  href={selectedReport.url}
                  download={selectedReport.name || true}
                  target="_blank"
                  rel="noreferrer"
                  className="rounded-xl bg-sky-600 px-4 py-2 text-sm font-semibold text-white hover:bg-sky-700"
                >
                  Download
                </a>

                {/* CLOSE */}
                <button
                  type="button"
                  onClick={() => setSelectedReport(null)}
                  className="flex h-9 w-9 items-center justify-center rounded-full bg-slate-100 text-xl text-slate-600 hover:bg-slate-200"
                  aria-label="Close report"
                >
                  ×
                </button>
              </div>
            </div>

            {/* CONTENT */}
            <div className="min-h-0 flex-1 bg-slate-100 p-3">
              {isPdfFile(selectedReport.url) ? (
                /* PDF */
                <iframe
                  src={selectedReport.url}
                  title={selectedReport.name || "Medical report"}
                  className="h-full w-full rounded-xl border border-slate-200 bg-white"
                />
              ) : isImageFile(selectedReport.url) ? (
                /* IMAGE */
                <div className="flex h-full items-center justify-center overflow-auto rounded-xl bg-slate-200 p-6">
                  <img
                    src={selectedReport.url}
                    alt={selectedReport.name || "Medical report"}
                    className="max-h-full max-w-full rounded-lg object-contain shadow-lg"
                  />
                </div>
              ) : (
                /* UNSUPPORTED DOCUMENT */
                <div className="flex h-full flex-col items-center justify-center rounded-xl bg-white p-8 text-center">
                  <div className="mb-5 flex h-20 w-20 items-center justify-center rounded-2xl bg-slate-100 text-4xl">
                    📄
                  </div>

                  <h3 className="text-xl font-semibold text-slate-900">
                    Preview not available
                  </h3>

                  <p className="mt-2 max-w-md text-sm text-slate-500">
                    This file type cannot be displayed directly in the browser.
                    Download the report to open it on your device.
                  </p>

                  {selectedReport.name && (
                    <p className="mt-3 max-w-md truncate text-sm font-medium text-slate-700">
                      {selectedReport.name}
                    </p>
                  )}

                  <a
                    href={selectedReport.url}
                    download={selectedReport.name || true}
                    target="_blank"
                    rel="noreferrer"
                    className="mt-5 rounded-xl bg-sky-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-sky-700"
                  >
                    Download report
                  </a>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </main>
  );
}

/**
 * =========================================================
 * APPOINTMENT CARD
 * =========================================================
 */

function AppointmentCard({
  appointment,
  actionLoading,
  onViewPatient,
  onStatusChange,
}: {
  appointment: Appointment;
  actionLoading: string;
  onViewPatient: (appointment: Appointment) => void;
  onStatusChange: (
    appointmentId: string,
    status: "CONFIRMED" | "CANCELLED" | "COMPLETED",
  ) => void;
}) {
  const patientName = appointment.patient?.name || "Unknown patient";

  const statusClasses = {
    PENDING: "bg-amber-100 text-amber-700",
    CONFIRMED: "bg-sky-100 text-sky-700",
    COMPLETED: "bg-emerald-100 text-emerald-700",
    CANCELLED: "bg-red-100 text-red-700",
  };

  const isActionLoading = actionLoading === `appointment-${appointment.id}`;

  return (
    <div className="rounded-2xl border border-slate-200 p-4 transition hover:border-sky-200 hover:shadow-sm">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <p className="font-semibold text-slate-900">{patientName}</p>

            <span
              className={`rounded-full px-2.5 py-1 text-xs font-semibold ${statusClasses[appointment.status]}`}
            >
              {appointment.status}
            </span>
          </div>

          <p className="mt-1 text-sm text-slate-600">
            {new Date(appointment.appointmentDate).toLocaleString("en-BD")}
          </p>

          <p className="mt-1 text-sm text-slate-600">
            <strong>Reason:</strong> {appointment.reason || "Not specified"}
          </p>

          {appointment.patient?.phone && (
            <p className="mt-1 text-sm text-slate-500">
              Phone: {appointment.patient.phone}
            </p>
          )}
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => onViewPatient(appointment)}
            className="secondary-btn"
          >
            View patient
          </button>

          {appointment.status === "PENDING" && (
            <>
              <button
                type="button"
                disabled={isActionLoading}
                onClick={() => onStatusChange(appointment.id, "CONFIRMED")}
                className="rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
              >
                {isActionLoading ? "Updating..." : "Confirm"}
              </button>

              <button
                type="button"
                disabled={isActionLoading}
                onClick={() => onStatusChange(appointment.id, "CANCELLED")}
                className="rounded-xl bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-50"
              >
                Cancel
              </button>
            </>
          )}

          {appointment.status === "CONFIRMED" && (
            <>
              <button
                type="button"
                disabled={isActionLoading}
                onClick={() => onStatusChange(appointment.id, "COMPLETED")}
                className="rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
              >
                {isActionLoading ? "Updating..." : "Complete"}
              </button>

              <button
                type="button"
                disabled={isActionLoading}
                onClick={() => onStatusChange(appointment.id, "CANCELLED")}
                className="rounded-xl bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-50"
              >
                Cancel
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
