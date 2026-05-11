export interface Clinic {
  id?: string;
  name: string;
  address?: string;
  phone?: string;
  email?: string;
  ownerUid: string;
}

export interface WorkingHours {
  day: string;
  startTime: string;
  endTime: string;
  enabled: boolean;
}

export interface Doctor {
  id?: string;
  name: string;
  specialization: string;
  email: string;
  phone?: string;
  bio?: string;
  photoURL?: string;
  availability?: string; // Keeping for backward compatibility or general notes
  workingHours?: WorkingHours[];
  clinicId: string;
}

export interface PatientReport {
  id: string;
  type: 'prescription' | 'xray' | 'report' | 'other';
  date: string;
  imageUrl: string;
  notes?: string;
}

export interface Patient {
  id?: string;
  name: string;
  email: string;
  phone: string;
  dob: string;
  clinicId: string;
  reports?: PatientReport[];
}

export interface Appointment {
  id?: string;
  patientId: string;
  doctorId: string;
  clinicId: string;
  dateTime: string;
  status: 'pending' | 'confirmed' | 'cancelled';
  reason: string;
}

export interface Billing {
  id?: string;
  patientId: string;
  clinicId: string;
  amount: number;
  date: string;
  status: 'paid' | 'unpaid';
  description: string;
}

export interface ChatMessage {
  role: 'user' | 'model';
  text: string;
}
