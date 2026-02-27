import type {
  Appointment,
  Patient,
  PastNote,
  APIPatient,
  APIPatientDetail,
  APIDocument,
  APIAppointment,
  CreateSoapNotePayload,
} from './types';
import {
  apiPatientToViewPatient,
  apiDocumentToViewNote,
  apiAppointmentToViewAppointment,
} from './types';

const RAW_USE_MOCK = process.env.NEXT_PUBLIC_USE_MOCK_DATA;
const API_BASE = process.env.NEXT_PUBLIC_API_BASE_URL || '';
const USE_MOCK = RAW_USE_MOCK === 'true' || API_BASE === '';

// =============================================================================
// MOCK DATA — moved from App.tsx so components can still work without a backend
// =============================================================================

const MOCK_APPOINTMENTS: Appointment[] = [
  { id: '1', patientName: 'Elena Rodriguez', time: '09:00 AM', date: '2026-02-26', type: 'Follow-up' },
  { id: '2', patientName: 'Marcus Chen', time: '10:30 AM', date: '2026-02-26', type: 'New Patient' },
  { id: '3', patientName: 'Sarah Jenkins', time: '11:15 AM', date: '2026-02-26', type: 'Follow-up' },
  { id: '4', patientName: 'Robert Wilson', time: '01:45 PM', date: '2026-02-26', type: 'Follow-up' },
  { id: '5', patientName: 'David Kim', time: '02:00 PM', date: '2026-02-26', type: 'Re-evaluation' },
  { id: '6', patientName: 'Amanda Foster', time: '03:30 PM', date: '2026-02-26', type: 'Discharge' },
  { id: '7', patientName: 'Jennifer Lopez', time: '08:00 AM', date: '2026-02-26', type: 'New Patient' },
  { id: '8', patientName: 'Michael Brown', time: '09:30 AM', date: '2026-02-26', type: 'Re-evaluation' },
  { id: '9', patientName: 'Patricia Davis', time: '11:00 AM', date: '2026-02-26', type: 'Discharge' },
  { id: '10', patientName: 'Thomas Anderson', time: '12:30 PM', date: '2026-02-26', type: 'Follow-up' },
  { id: '11', patientName: 'Elena Rodriguez', time: '02:00 PM', date: '2026-02-27', type: 'Follow-up' },
  { id: '12', patientName: 'Marcus Chen', time: '09:00 AM', date: '2026-02-27', type: 'New Patient' },
  { id: '13', patientName: 'Sarah Jenkins', time: '10:30 AM', date: '2026-02-27', type: 'Follow-up' },
  { id: '14', patientName: 'Robert Wilson', time: '11:15 AM', date: '2026-02-27', type: 'Re-evaluation' },
  { id: '15', patientName: 'David Kim', time: '12:45 PM', date: '2026-02-27', type: 'Follow-up' },
  { id: '16', patientName: 'Amanda Foster', time: '01:30 PM', date: '2026-02-27', type: 'Discharge' },
  { id: '17', patientName: 'Jennifer Lopez', time: '03:00 PM', date: '2026-02-27', type: 'Follow-up' },
  { id: '18', patientName: 'Michael Brown', time: '09:30 AM', date: '2026-02-28', type: 'Follow-up' },
  { id: 'tmp-1', patientName: 'Temp Initial Eval', time: '10:00 AM', date: '2026-02-27', type: 'New Patient' },
  { id: 'tmp-2', patientName: 'Temp Daily Note', time: '02:30 PM', date: '2026-02-27', type: 'Follow-up' },
];

// Temporary patients for SOAP review (safe to remove later)
const TEMP_PATIENTS: Patient[] = [
  { id: 'temp-initial-eval', name: 'Temp Initial Eval', age: 35, lastVisit: '2026-02-27', status: 'Pending Evaluation', case: 'TMP-IE', insurance: 'Temporary', diagnosis: 'Review Initial Eval' },
  { id: 'temp-daily-note', name: 'Temp Daily Note', age: 42, lastVisit: '2026-02-27', status: 'Active', case: 'TMP-DN', insurance: 'Temporary', diagnosis: 'Review Daily Note' },
];

const MOCK_PATIENTS: Patient[] = [
  { id: 'p1', name: 'Elena Rodriguez', age: 34, lastVisit: '2026-02-20', status: 'Active', case: 'C-8821', insurance: 'Blue Cross Blue Shield', diagnosis: 'Lumbar Radiculopathy' },
  { id: 'p2', name: 'Marcus Chen', age: 28, lastVisit: '2026-02-25', status: 'Pending Evaluation', case: 'C-9012', insurance: 'Aetna PPO', diagnosis: 'ACL Post-Op' },
  { id: 'p3', name: 'Sarah Jenkins', age: 45, lastVisit: '2026-02-15', status: 'Active', case: 'C-7732', insurance: 'UnitedHealthcare', diagnosis: 'Cervical Strain' },
  { id: 'p4', name: 'Robert Wilson', age: 52, lastVisit: '2026-02-22', status: 'Active', case: 'C-7543', insurance: 'Cigna', diagnosis: 'Rotator Cuff Tear' },
  { id: 'p5', name: 'David Kim', age: 39, lastVisit: '2026-02-18', status: 'Active', case: 'C-8190', insurance: 'Kaiser', diagnosis: 'Lumbar Stenosis' },
  { id: 'p6', name: 'Amanda Foster', age: 31, lastVisit: '2026-02-10', status: 'Active', case: 'C-6632', insurance: 'Humana', diagnosis: 'Ankle Sprain' },
  { id: 'p7', name: 'Jennifer Lopez', age: 41, lastVisit: '2026-02-26', status: 'Pending Evaluation', case: 'C-9015', insurance: 'Blue Cross', diagnosis: 'Lower Back Pain' },
  { id: 'p8', name: 'Michael Brown', age: 58, lastVisit: '2026-02-12', status: 'Active', case: 'C-7012', insurance: 'Medicare', diagnosis: 'Knee Osteoarthritis' },
  { id: 'p9', name: 'Patricia Davis', age: 47, lastVisit: '2026-02-05', status: 'Active', case: 'C-5821', insurance: 'UnitedHealthcare', diagnosis: 'Post-Surgical Rehab' },
  { id: 'p10', name: 'Thomas Anderson', age: 36, lastVisit: '2026-02-24', status: 'Active', case: 'C-8845', insurance: 'Aetna', diagnosis: 'Shoulder Impingement' },
];

// =============================================================================
// API SERVICE FUNCTIONS
// =============================================================================

/**
 * Fetch appointments for a given date (YYYY-MM-DD) or all appointments.
 * TODO: Replace with real /api/appointments endpoint when backend adds it.
 */
export async function getAppointments(date?: string): Promise<Appointment[]> {
  if (USE_MOCK) {
    if (date) return MOCK_APPOINTMENTS.filter((a) => a.date === date);
    return MOCK_APPOINTMENTS;
  }

  // No /api/appointments endpoint yet — fall back to mock data
  // TODO: Replace with real /api/appointments endpoint when backend adds it
  if (date) return MOCK_APPOINTMENTS.filter((a) => a.date === date);
  return MOCK_APPOINTMENTS;
}

/** Fetch all patients */
export async function getPatients(): Promise<Patient[]> {
  if (USE_MOCK) return [...TEMP_PATIENTS, ...MOCK_PATIENTS];

  try {
    // #region agent log
    fetch('http://127.0.0.1:7244/ingest/c5c2c8e7-9677-493b-923e-52929f1b1e52',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'src/api.ts:84',message:'getPatients start',data:{RAW_USE_MOCK,USE_MOCK,API_BASE,href:typeof window!=='undefined'?window.location.href:null},timestamp:Date.now(),runId:'pre-fix',hypothesisId:'H5'})}).catch(()=>{});
    // #endregion agent log
    const res = await fetch(`${API_BASE}/api/patients`);
    // #region agent log
    fetch('http://127.0.0.1:7244/ingest/c5c2c8e7-9677-493b-923e-52929f1b1e52',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'src/api.ts:85',message:'getPatients response',data:{status:res.status,ok:res.ok},timestamp:Date.now(),runId:'pre-fix',hypothesisId:'H2'})}).catch(()=>{});
    // #endregion agent log
    const json = await res.json();
    const apiPatients: APIPatient[] = json.patients ?? [];
    if (apiPatients.length === 0) return TEMP_PATIENTS;
    return apiPatients.map((p) => apiPatientToViewPatient(p));
  } catch (err) {
    // #region agent log
    fetch('http://127.0.0.1:7244/ingest/c5c2c8e7-9677-493b-923e-52929f1b1e52',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'src/api.ts:91',message:'getPatients error',data:{message:err instanceof Error?err.message:String(err),name:err instanceof Error?err.name:null,online:typeof navigator!=='undefined'?navigator.onLine:null,apiBase:API_BASE},timestamp:Date.now(),runId:'pre-fix',hypothesisId:'H6'})}).catch(()=>{});
    // #endregion agent log
    console.error('getPatients failed:', err);
    return TEMP_PATIENTS;
  }
}

/** Fetch a single patient by ID */
export async function getPatientById(id: string | number): Promise<Patient | null> {
  if (USE_MOCK) {
    return [...TEMP_PATIENTS, ...MOCK_PATIENTS].find((p) => p.id === String(id)) ?? null;
  }

  try {
    const numericId = typeof id === 'string' ? parseInt(id, 10) : id;
    const res = await fetch(`${API_BASE}/api/patients/${numericId}`);
    const json: APIPatientDetail = await res.json();
    return apiPatientToViewPatient(json.patient, {
      intakeForm: json.intakeForm,
      soapNotes: json.soapNotes,
    });
  } catch (err) {
    console.error('getPatientById failed:', err);
    return TEMP_PATIENTS.find((p) => p.id === String(id)) ?? null;
  }
}

/** Fetch the full patient detail (includes intake, conditions, medications, notes metadata) */
export async function getPatientDetail(id: string | number): Promise<APIPatientDetail | null> {
  if (USE_MOCK) return null;

  try {
    const numericId = typeof id === 'string' ? parseInt(id, 10) : id;
    const res = await fetch(`${API_BASE}/api/patients/${numericId}`);
    return await res.json();
  } catch (err) {
    console.error('getPatientDetail failed:', err);
    return null;
  }
}

/** Fetch notes metadata for a patient */
export async function getNotesForPatient(patientId: string | number): Promise<PastNote[]> {
  if (USE_MOCK) return [];

  try {
    const numericId = typeof patientId === 'string' ? parseInt(patientId, 10) : patientId;
    const res = await fetch(`${API_BASE}/api/patients/${numericId}`);
    const json: APIPatientDetail = await res.json();
    return (json.soapNotes ?? []).map((n) => ({
      ...apiDocumentToViewNote(n),
      patientId: String(numericId),
    }));
  } catch (err) {
    console.error('getNotesForPatient failed:', err);
    return [];
  }
}

/** Create a new SOAP note / document */
export async function createSoapNote(data: CreateSoapNotePayload): Promise<APIDocument | null> {
  if (USE_MOCK) return null;

  try {
    const res = await fetch(`${API_BASE}/api/soap-notes`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    const json = await res.json();
    return json.note ?? null;
  } catch (err) {
    console.error('createSoapNote failed:', err);
    return null;
  }
}

/** Update an existing SOAP note / document */
export async function updateSoapNote(
  id: number,
  data: Partial<CreateSoapNotePayload>,
): Promise<APIDocument | null> {
  if (USE_MOCK) return null;

  try {
    const res = await fetch(`${API_BASE}/api/soap-notes/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    const json = await res.json();
    return json.note ?? null;
  } catch (err) {
    console.error('updateSoapNote failed:', err);
    return null;
  }
}

/** Get a single SOAP note with full content */
export async function getSoapNote(id: number): Promise<APIDocument | null> {
  if (USE_MOCK) return null;

  try {
    const res = await fetch(`${API_BASE}/api/soap-notes/${id}`);
    const json = await res.json();
    return json.note ?? null;
  } catch (err) {
    console.error('getSoapNote failed:', err);
    return null;
  }
}

/** Pre-fill subjective data from patient intake */
export async function prefillFromIntake(patientId: number): Promise<unknown> {
  if (USE_MOCK) return null;

  try {
    const res = await fetch(`${API_BASE}/api/soap-notes/prefill`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ patientId }),
    });
    const json = await res.json();
    return json.data ?? null;
  } catch (err) {
    console.error('prefillFromIntake failed:', err);
    return null;
  }
}
