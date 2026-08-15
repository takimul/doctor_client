export type Role = 'PATIENT' | 'DOCTOR' | 'ADMIN';

export interface User {
  id: string;
  name: string;
  email: string;
  role: Role;
  phone?: string | null;
}

export interface Doctor {
  id: string;
  name: string;
  specialty: string;
  hospital: string;
  email?: string;
  phone?: string;
  fee: number;
  experience: number;
  bio?: string | null;
  qualification?: string | null;
  clinicAddress?: string | null;
  consultationMode?: string | null;
  profileImageUrl?: string | null;
  clinicImageUrl?: string | null;
  isAvailable?: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface Pagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPreviousPage: boolean;
}

export interface PaginatedResponse<T> {
  data: T[];
  pagination: Pagination;
}

export interface AvailabilitySlot {
  id: string;
  doctorId: string;
  date: string;
  startTime: string;
  endTime: string;
  isBooked: boolean;
}

export interface Appointment {
  id: string;
  doctorId: string;
  patientId: string;
  availabilityId?: string | null;
  appointmentDate: string;
  reason: string;
  status: 'PENDING' | 'CONFIRMED' | 'CANCELLED' | 'COMPLETED';
  doctor?: Doctor;
  patient?: User;
  availability?: AvailabilitySlot;
}

export interface MedicalRecord {
  id: string;
  patientId: string;
  doctorId: string;
  patientPhone: string;
  diagnosis: string;
  testsTaken?: string | null;
  notes?: string | null;
  reportUrl?: string | null;
  reportName?: string | null;
  doctor?: Doctor;
  patient?: User;
  createdAt?: string;
}

export interface Prescription {
  id: string;
  patientId: string;
  doctorId: string;
  diagnosis: string;
  medicines: string;
  instructions: string;
  doctor?: Doctor;
  patient?: User;
  createdAt?: string;
}
