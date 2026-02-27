// =============================================================================
// FRONTEND VIEW MODELS — existing shapes used by all UI components
// =============================================================================

export type Appointment = {
  id: string;
  patientName: string;
  time: string;
  date: string;
  type: 'New Patient' | 'Follow-up' | 'Re-evaluation' | 'Discharge';
};

export type Patient = {
  id: string;
  name: string;
  age: number;
  lastVisit: string;
  status: 'Active' | 'Pending Evaluation';
  case?: string;
  insurance?: string;
  diagnosis?: string;
};

export type PastNote = {
  id: string;
  patientId: string;
  documentType: string;
  entryDate: string;
  status: string;
  createdBy: string | null;
  createdAt: string;
};

export type ViewState = 'dashboard' | 'patients' | 'soap' | 'profile';
export type DashboardMode = 'list' | 'calendar';
export type CalendarView = 'day' | 'week' | 'month';
export type NoteType = 'Daily Note' | 'Initial Eval' | 'Re-eval' | 'Discharge';

// =============================================================================
// API TYPES — match the real Therapeia backend (Next.js on Fly.io / Neon PG 17)
// =============================================================================

/** Patient shape returned by GET /api/patients (camelCase response) */
export interface APIPatient {
  id: number;
  firstName: string;
  lastName: string;
  email: string | null;
  phone: string | null;
  dateOfBirth: string | null;
  createdAt: string;
  updatedAt: string;
}

/** Document row from the documents table; content fields present on individual fetch */
export interface APIDocument {
  id: number;
  patient_id: number;
  document_type: string;
  entry_date: string | null;
  status: string;
  time_in: string | null;
  time_out: string | null;
  created_by: string | null;
  created_at: string;
  subjective?: Record<string, unknown>;
  objective?: Record<string, unknown>;
  assessment?: Record<string, unknown>;
  plan?: Record<string, unknown>;
  billing?: Record<string, unknown>;
  vitals?: Record<string, unknown>;
}

/** Shape returned by GET /api/patients/[id] */
export interface APIPatientDetail {
  patient: APIPatient;
  intakeForm: Record<string, unknown> | null;
  conditions: Array<{ id: number; patient_id: number; condition: string }>;
  medications: Array<{
    id: number;
    patient_id: number;
    medication_name: string;
    dosage: string;
    frequency: string;
  }>;
  soapNotes: Array<{
    id: number;
    documentType: string;
    entryDate: string;
    status: string;
    timeIn: string | null;
    timeOut: string | null;
    createdBy: string | null;
    createdAt: string;
  }>;
}

/** Row from the appointments table (snake_case) */
export interface APIAppointment {
  id: number;
  patient_id: number;
  appointment_date: string;
  appointment_time: string;
  type: string;
  status: string;
}

// =============================================================================
// Request body for POST /api/soap-notes (snake_case as required by the API)
// =============================================================================

export interface CreateSoapNotePayload {
  patient_id: number;
  document_type: string;
  entry_date?: string;
  status?: string;
  subjective?: object;
  objective?: object;
  assessment?: object;
  plan?: object;
  billing?: object;
  vitals?: object;
  time_in?: string;
  time_out?: string;
}

// =============================================================================
// MAPPER FUNCTIONS — convert API shapes to view models so UI stays unchanged
// =============================================================================

/**
 * Convert an API patient to the view model Patient shape used by all components.
 * Optionally accepts soapNotes to derive lastVisit and status.
 */
export function apiPatientToViewPatient(
  api: APIPatient,
  extras?: {
    intakeForm?: Record<string, unknown> | null;
    soapNotes?: APIPatientDetail['soapNotes'];
  },
): Patient {
  const intake = extras?.intakeForm as Record<string, unknown> | null | undefined;
  const insuranceInfo = intake?.insurance_info as Record<string, string> | undefined;
  const intakeClinical = intake?.intake_clinical as Record<string, string> | undefined;

  const notes = extras?.soapNotes ?? [];
  const latestNote = notes.length > 0
    ? notes.reduce((a, b) => (a.entryDate > b.entryDate ? a : b))
    : null;

  const hasEval = notes.some(
    (n) => n.documentType === 'PT Initial Evaluation' && n.status === 'draft',
  );

  return {
    id: String(api.id),
    name: `${api.firstName} ${api.lastName}`,
    age: api.dateOfBirth ? calculateAge(api.dateOfBirth) : 0,
    lastVisit: latestNote?.entryDate?.slice(0, 10) ?? api.updatedAt?.slice(0, 10) ?? '',
    status: hasEval ? 'Pending Evaluation' : 'Active',
    case: (insuranceInfo?.caseNumber as string) ?? undefined,
    insurance: (insuranceInfo?.provider as string) ?? undefined,
    diagnosis: (intakeClinical?.diagnosis as string) ?? undefined,
  };
}

/** Convert a soapNotes metadata entry from the patient detail endpoint into a PastNote */
export function apiDocumentToViewNote(
  doc: APIPatientDetail['soapNotes'][0],
): PastNote {
  return {
    id: String(doc.id),
    patientId: '', // filled in by the caller
    documentType: doc.documentType,
    entryDate: doc.entryDate?.slice(0, 10) ?? '',
    status: doc.status,
    createdBy: doc.createdBy,
    createdAt: doc.createdAt,
  };
}

/**
 * Convert an API appointment row + patient name into the view model Appointment.
 * appointment_time comes as "HH:MM:SS" from PG; we format to "HH:MM AM/PM".
 */
export function apiAppointmentToViewAppointment(
  apt: APIAppointment,
  patientName: string,
): Appointment {
  return {
    id: String(apt.id),
    patientName,
    time: formatTime24to12(apt.appointment_time),
    date: apt.appointment_date,
    type: apt.type as Appointment['type'],
  };
}

// =============================================================================
// Helpers
// =============================================================================

function calculateAge(dob: string): number {
  const birth = new Date(dob);
  const now = new Date();
  let age = now.getFullYear() - birth.getFullYear();
  const m = now.getMonth() - birth.getMonth();
  if (m < 0 || (m === 0 && now.getDate() < birth.getDate())) age--;
  return age;
}

function formatTime24to12(time24: string): string {
  const [hStr, mStr] = time24.split(':');
  let h = parseInt(hStr, 10);
  const m = mStr ?? '00';
  const ampm = h >= 12 ? 'PM' : 'AM';
  if (h === 0) h = 12;
  else if (h > 12) h -= 12;
  return `${String(h).padStart(2, '0')}:${m} ${ampm}`;
}
