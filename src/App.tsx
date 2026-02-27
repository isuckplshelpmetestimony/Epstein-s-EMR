'use client';

/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { ReactNode, useState, useMemo, useEffect, useRef } from 'react';
import { fromTemplate, toTemplate } from './adapters/subjectiveTemplateAdapter';
import type { SubjectiveTemplate } from './adapters/subjectiveTemplateAdapter';
import type { Appointment, Patient, ViewState, DashboardMode, CalendarView, NoteType } from './types';
import { getAppointments, getPatients } from './api';
import { 
  LayoutDashboard, 
  Calendar as CalendarIcon, 
  FileText, 
  Settings, 
  Search, 
  Bell, 
  Plus,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  Clock,
  User,
  Users,
  MoreVertical,
  List,
  CalendarDays,
  Mic,
  Trash2,
  Sparkles,
  Check,
  Settings2,
  CopyPlus,
  X
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  format, 
  startOfMonth, 
  endOfMonth, 
  startOfWeek, 
  endOfWeek, 
  eachDayOfInterval, 
  isSameMonth, 
  isSameDay, 
  addMonths, 
  subMonths,
  addWeeks,
  subWeeks,
  addDays,
  subDays,
  startOfDay,
  endOfDay,
  eachHourOfInterval,
  parse,
  isToday
} from 'date-fns';


function getAppointmentActionLabel(type: Appointment['type']): string {
  switch (type) {
    case 'New Patient': return 'View initial evaluation';
    case 'Follow-up': return 'View daily note';
    case 'Re-evaluation': return 'View re-evaluation';
    case 'Discharge': return 'View discharge summary';
  }
}

function getAppointmentActionShortLabel(type: Appointment['type']): string {
  switch (type) {
    case 'New Patient': return 'Init Eval';
    case 'Follow-up': return 'Daily';
    case 'Re-evaluation': return 'Re-eval';
    case 'Discharge': return 'Discharge';
  }
}

function getNoteTypeFromAppointment(type: Appointment['type']): 'Daily Note' | 'Initial Eval' | 'Re-eval' | 'Discharge' {
  switch (type) {
    case 'New Patient': return 'Initial Eval';
    case 'Follow-up': return 'Daily Note';
    case 'Re-evaluation': return 'Re-eval';
    case 'Discharge': return 'Discharge';
  }
}

function appointmentMatchesHour(aptTime: string, slotHour: Date): boolean {
  for (const fmt of ['hh:mm a', 'h:mm a']) {
    try {
      const parsed = parse(aptTime, fmt, new Date());
      if (!isNaN(parsed.getTime())) return parsed.getHours() === slotHour.getHours();
    } catch { /* try next format */ }
  }
  return false;
}

function getAppointmentColorClasses(type: Appointment['type']): { bg: string; bgHover: string; bgMuted: string } {
  switch (type) {
    case 'New Patient': return { bg: 'bg-success', bgHover: 'bg-success/90', bgMuted: 'bg-success/10 text-success' };
    case 'Follow-up': return { bg: 'bg-primary', bgHover: 'bg-primary/90', bgMuted: 'bg-primary/10 text-primary' };
    case 'Re-evaluation': return { bg: 'bg-warning', bgHover: 'bg-warning/90', bgMuted: 'bg-warning/10 text-warning' };
    case 'Discharge': return { bg: 'bg-discharge', bgHover: 'bg-discharge/90', bgMuted: 'bg-discharge/10 text-discharge' };
  }
}


export default function App() {
  const [currentView, setCurrentView] = useState<ViewState>('dashboard');
  const [dashboardMode, setDashboardMode] = useState<DashboardMode>('calendar');
  const [calendarView, setCalendarView] = useState<CalendarView>('month');
  const [currentDate, setCurrentDate] = useState(new Date());
  const [selectedPatient, setSelectedPatient] = useState<Patient | null>(null);
  const [noteType, setNoteType] = useState<NoteType | null>(null);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [patientSearchQuery, setPatientSearchQuery] = useState('');
  const [dashboardSearchQuery, setDashboardSearchQuery] = useState('');

  // Async data state
  const [allPatients, setAllPatients] = useState<Patient[]>([]);
  const [allAppointments, setAllAppointments] = useState<Appointment[]>([]);
  const [dataLoading, setDataLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      setDataLoading(true);
      // #region agent log
      fetch('http://127.0.0.1:7244/ingest/c5c2c8e7-9677-493b-923e-52929f1b1e52',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'src/App.tsx:128',message:'App load start',data:{href:typeof window!=='undefined'?window.location.href:null},timestamp:Date.now(),runId:'pre-fix',hypothesisId:'H4'})}).catch(()=>{});
      // #endregion agent log
      const [patients, appointments] = await Promise.all([
        getPatients(),
        getAppointments(),
      ]);
      if (!cancelled) {
        // #region agent log
        fetch('http://127.0.0.1:7244/ingest/c5c2c8e7-9677-493b-923e-52929f1b1e52',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'src/App.tsx:135',message:'App load done',data:{patientsCount:patients.length,appointmentsCount:appointments.length},timestamp:Date.now(),runId:'pre-fix',hypothesisId:'H4'})}).catch(()=>{});
        // #endregion agent log
        setAllPatients(patients);
        setAllAppointments(appointments);
        setDataLoading(false);
      }
    }
    load();
    return () => { cancelled = true; };
  }, []);

  // Initial Evaluation form state (used when noteType === 'Initial Eval')
  const [chiefComplaint, setChiefComplaint] = useState('');
  const [onsetDate, setOnsetDate] = useState('');
  const [typeOfInjury, setTypeOfInjury] = useState('');
  const [specificInjury, setSpecificInjury] = useState('');
  const [additionalInjuryDetails, setAdditionalInjuryDetails] = useState('');
  const [surgeryDate, setSurgeryDate] = useState('');
  const [surgeryType, setSurgeryType] = useState('');
  const [occupation, setOccupation] = useState('');
  const [treatmentsRelated, setTreatmentsRelated] = useState<Array<{ id: string; treatmentType: string; when: string; duration: string; response: string }>>([]);
  const [medicalConditions, setMedicalConditions] = useState<Array<{ id: string; medicalCondition: string; onset: string; currentStatus: string; precaution: string; contraindication: string }>>([]);
  const [medications, setMedications] = useState<Array<{ id: string; medication: string; dosage: string; frequency: string; routeOfAdministration: string }>>([]);
  const [surgeryHistory, setSurgeryHistory] = useState<Array<{ id: string; surgery: string; date: string; outcome: string; status: string }>>([]);
  const [painAreas, setPainAreas] = useState<Array<{ id: string; area: string; current: string; best: string; worst: string }>>([]);
  const [painDescriptions, setPainDescriptions] = useState<Array<{ id: string; area: string; activityTime: string; symptoms: string; description: string }>>([]);
  const [functionalActivities, setFunctionalActivities] = useState<Array<{ id: string; functionalActivity: string; statusDifficulty: string; assistance: string; patientGoal: boolean; level: string }>>([]);
  const [functionalRestrictions, setFunctionalRestrictions] = useState('');
  const [lastDateWorked, setLastDateWorked] = useState('');
  const [observation, setObservation] = useState('');
  const [rangeOfMotion, setRangeOfMotion] = useState('');
  const [neurologicalTesting, setNeurologicalTesting] = useState('');
  const [functionalTesting, setFunctionalTesting] = useState('');
  const [currentFunctionalLimitations, setCurrentFunctionalLimitations] = useState('');
  const [objectiveTreatments, setObjectiveTreatments] = useState<Array<{ id: string; cptCode: string; description: string; units: number; time?: number }>>([]);
  const [patientResponseToTreatment, setPatientResponseToTreatment] = useState('');
  const [assessmentEntries, setAssessmentEntries] = useState<Array<{ id: string; text: string }>>([]);
  const [problems, setProblems] = useState<Array<{ id: string; icdCode: string; description: string }>>([]);
  const [problemListSearch, setProblemListSearch] = useState('');
  const [problemListComments, setProblemListComments] = useState('');
  const [assessmentEntriesComments, setAssessmentEntriesComments] = useState('');
  const [goals, setGoals] = useState<Array<{ id: string; text: string; type: 'short-term' | 'long-term' }>>([]);
  const [overallAssessment, setOverallAssessment] = useState('');
  const [potentialToReachGoals, setPotentialToReachGoals] = useState('');
  const [treatmentPlan, setTreatmentPlan] = useState('');
  const [frequency, setFrequency] = useState('');
  const [duration, setDuration] = useState('');
  const [recommendPT, setRecommendPT] = useState(true);
  const [otherRecommendations, setOtherRecommendations] = useState<Array<{ id: string; text: string }>>([]);
  const [entryDate, setEntryDate] = useState(new Date());
  const [timeIn, setTimeIn] = useState('');
  const [timeOut, setTimeOut] = useState('');
  const [vitals, setVitals] = useState<{ bloodPressure?: string; heartRate?: number; oxygenSaturation?: number; respiratoryRate?: number; temperature?: number; weight?: number; height?: number }>({});
  const [billingCharges, setBillingCharges] = useState<Array<{ code: string; description: string; units: number; time: number }>>([]);
  // Current Condition expansion
  const [redFlagsPositive, setRedFlagsPositive] = useState(0);
  const [redFlagsTotal, setRedFlagsTotal] = useState(10);
  const [primaryPainLocation, setPrimaryPainLocation] = useState('');
  const [secondaryPainLocations, setSecondaryPainLocations] = useState('');
  const [radiationPattern, setRadiationPattern] = useState('');
  const [currentPainIntensity, setCurrentPainIntensity] = useState<number | ''>('');
  const [worstPainPastWeek, setWorstPainPastWeek] = useState<number | ''>('');
  const [bestPainPastWeek, setBestPainPastWeek] = useState<number | ''>('');
  const [averagePainIntensity, setAveragePainIntensity] = useState<number | ''>('');
  const [progression, setProgression] = useState<'improving' | 'stable' | 'worsening' | ''>('');
  const [previousEpisodes, setPreviousEpisodes] = useState('');
  const [physicianRestrictions, setPhysicianRestrictions] = useState<string[]>([]);
  const [additionalTherapistRestrictions, setAdditionalTherapistRestrictions] = useState('');
  const [diagnosticImagingEntries, setDiagnosticImagingEntries] = useState<Array<{ id: string; type: string; date: string; results: string }>>([]);
  const [surgeryRelatedEntries, setSurgeryRelatedEntries] = useState<Array<{ id: string; type: string; date: string; outcome: string }>>([]);
  // OLD CARTS
  const [painCharacter, setPainCharacter] = useState<string[]>([]);
  const [painFrequency, setPainFrequency] = useState<'constant' | 'intermittent' | ''>('');
  const [pain24hPattern, setPain24hPattern] = useState<string[]>([]);
  const [aggravatingFactors, setAggravatingFactors] = useState<string[]>([]);
  const [relievingFactors, setRelievingFactors] = useState<string[]>([]);
  const [activityDurationBeforeSymptoms, setActivityDurationBeforeSymptoms] = useState('');
  const [symptomDurationOnceTriggered, setSymptomDurationOnceTriggered] = useState('');
  const [durationOfEpisodes, setDurationOfEpisodes] = useState('');
  // Functional limitations (granular)
  const [limitationSitting, setLimitationSitting] = useState('');
  const [limitationStanding, setLimitationStanding] = useState('');
  const [limitationWalking, setLimitationWalking] = useState('');
  const [limitationLifting, setLimitationLifting] = useState('');
  const [limitationStairs, setLimitationStairs] = useState('');
  const [limitationOverhead, setLimitationOverhead] = useState('');
  const [limitationBending, setLimitationBending] = useState('');
  const [limitationSleeping, setLimitationSleeping] = useState('');
  const [limitationDriving, setLimitationDriving] = useState('');
  const [limitationSelfCare, setLimitationSelfCare] = useState('');
  const [limitationHousehold, setLimitationHousehold] = useState('');
  const [limitationWork, setLimitationWork] = useState('');
  const [limitationRecreational, setLimitationRecreational] = useState('');
  // Pain meds, Work, Living, Goals
  const [painMeds, setPainMeds] = useState<Array<{ id: string; medication: string; dosage: string; frequency: string; effectiveness: string }>>([]);
  const [workStatus, setWorkStatus] = useState('');
  const [hoursPerDay, setHoursPerDay] = useState('');
  const [primaryJobDemands, setPrimaryJobDemands] = useState<string[]>([]);
  const [weightLiftedRegularly, setWeightLiftedRegularly] = useState('');
  const [workModifications, setWorkModifications] = useState('');
  const [returnToWorkGoal, setReturnToWorkGoal] = useState('');
  const [workRestrictions, setWorkRestrictions] = useState('');
  const [livingWith, setLivingWith] = useState('');
  const [homeType, setHomeType] = useState('');
  const [stairsInHome, setStairsInHome] = useState('');
  const [bedroomLocation, setBedroomLocation] = useState('');
  const [bathroomLocation, setBathroomLocation] = useState('');
  const [supportSystem, setSupportSystem] = useState('');
  const [assistiveDevices, setAssistiveDevices] = useState<string[]>([]);
  const [barriersToTherapy, setBarriersToTherapy] = useState<string[]>([]);
  const [patientShortTermGoals, setPatientShortTermGoals] = useState('');
  const [patientLongTermGoals, setPatientLongTermGoals] = useState('');
  const [patientTimelineExpectations, setPatientTimelineExpectations] = useState('');
  const [patientMotivationLevel, setPatientMotivationLevel] = useState<number | ''>('');
  const [patientUnderstanding, setPatientUnderstanding] = useState('');
  const [priorPTExperience, setPriorPTExperience] = useState('');
  const [plof, setPlof] = useState('');
  const [depressionScreeningResult, setDepressionScreeningResult] = useState('');
  const [phq2Interest, setPhq2Interest] = useState<number | ''>('');
  const [phq2Hopeless, setPhq2Hopeless] = useState<number | ''>('');
  const [fearAvoidance, setFearAvoidance] = useState('');
  const [specialNeedsWorkLetter, setSpecialNeedsWorkLetter] = useState(false);
  const [specialNeedsAssistiveDevice, setSpecialNeedsAssistiveDevice] = useState(false);
  const [specialNeedsChildcare, setSpecialNeedsChildcare] = useState(false);
  const [specialNeedsFinancial, setSpecialNeedsFinancial] = useState(false);
  const [specialNeedsOther, setSpecialNeedsOther] = useState('');
  const [specialNeedsTimeSensitive, setSpecialNeedsTimeSensitive] = useState('');
  const [specialNeedsExerciseMods, setSpecialNeedsExerciseMods] = useState(false);
  const [specialNeedsTransportation, setSpecialNeedsTransportation] = useState(false);
  const [specialNeedsLanguage, setSpecialNeedsLanguage] = useState(false);
  const [adminNotes, setAdminNotes] = useState('');
  // Screenings
  const [depressionScreened, setDepressionScreened] = useState(false);
  const [depressionBipolar, setDepressionBipolar] = useState(false);
  const [socialDriversScreened, setSocialDriversScreened] = useState(false);
  const [socialDriversFood1, setSocialDriversFood1] = useState(false);
  const [socialDriversFood2, setSocialDriversFood2] = useState(false);
  const [socialDriversHousing, setSocialDriversHousing] = useState('');
  const [socialDriversTransportation, setSocialDriversTransportation] = useState(false);
  const [socialDriversUtilities, setSocialDriversUtilities] = useState(false);
  const [socialDriversSafety, setSocialDriversSafety] = useState('');
  const [elderMaltreatmentScreened, setElderMaltreatmentScreened] = useState(false);
  const [elderMaltreatmentQ1, setElderMaltreatmentQ1] = useState(false);
  const [elderMaltreatmentQ2, setElderMaltreatmentQ2] = useState(false);
  const [elderMaltreatmentQ3, setElderMaltreatmentQ3] = useState(false);
  const [elderMaltreatmentQ4, setElderMaltreatmentQ4] = useState(false);
  const [elderMaltreatmentQ5, setElderMaltreatmentQ5] = useState(false);
  const [depressionScreeningToolDescription, setDepressionScreeningToolDescription] = useState('');
  const [socialDrivers18Plus, setSocialDrivers18Plus] = useState(false);
  const [socialDriversNotDocumented, setSocialDriversNotDocumented] = useState(false);
  const [socialDriversScreeningToolUsed, setSocialDriversScreeningToolUsed] = useState('');
  const [socialDriversResults, setSocialDriversResults] = useState('');
  const [socialDriversComments, setSocialDriversComments] = useState('');
  const [elderMaltreatmentScreeningResults, setElderMaltreatmentScreeningResults] = useState('');
  const [elderMaltreatmentScreeningToolDescription, setElderMaltreatmentScreeningToolDescription] = useState('');
  const [elderMaltreatmentFollowUpPlan, setElderMaltreatmentFollowUpPlan] = useState('');
  const [fallsTwoOrMore, setFallsTwoOrMore] = useState(false);
  const [fallsRiskAssessmentDone, setFallsRiskAssessmentDone] = useState(false);
  const [fallsPOCDone, setFallsPOCDone] = useState(false);
  const [fallsNotes, setFallsNotes] = useState('');
  const [fallsReasonsNotCompleted, setFallsReasonsNotCompleted] = useState<string[]>([]);
  const [urinaryScreeningResults, setUrinaryScreeningResults] = useState('');
  const [urinaryAssessmentNotes, setUrinaryAssessmentNotes] = useState('');
  const [dementiaAssessmentResults, setDementiaAssessmentResults] = useState('');
  const [dementiaAdditionalNotes, setDementiaAdditionalNotes] = useState('');
  const [diabetesAdditionalNotes, setDiabetesAdditionalNotes] = useState('');
  const [painHistoryComments, setPainHistoryComments] = useState('');
  const [functionalStatusComments, setFunctionalStatusComments] = useState('');
  const [bmiHeight, setBmiHeight] = useState('');
  const [bmiWeight, setBmiWeight] = useState('');
  const [urinaryScreened, setUrinaryScreened] = useState(false);
  const [urinaryLeak, setUrinaryLeak] = useState(false);
  const [urinaryUrge, setUrinaryUrge] = useState(false);
  const [urinaryDayFrequency, setUrinaryDayFrequency] = useState('');
  const [urinaryNightFrequency, setUrinaryNightFrequency] = useState('');
  const [dementiaAssessed, setDementiaAssessed] = useState(false);
  const [dementiaMemory, setDementiaMemory] = useState(false);
  const [dementiaWords, setDementiaWords] = useState(false);
  const [dementiaDate, setDementiaDate] = useState('');
  const [dementiaLocation, setDementiaLocation] = useState('');
  const [dementiaDailyTasks, setDementiaDailyTasks] = useState(false);
  const [dementiaSupportPlan, setDementiaSupportPlan] = useState('');
  const [diabetesHas, setDiabetesHas] = useState(false);
  const [diabetesType, setDiabetesType] = useState('');
  const [diabetesStatus, setDiabetesStatus] = useState('');
  const [diabetesOnset, setDiabetesOnset] = useState('');
  const [diabetesMeds, setDiabetesMeds] = useState('');
  // Objective expansions (entries for structured add-from-list UI)
  const [aromEntries, setAromEntries] = useState<Array<{ id: string; motion: string; right: string; rightGrossStrength: string; left: string; leftGrossStrength: string; units: string }>>([]);
  const [aromComments, setAromComments] = useState('');
  const [promEntries, setPromEntries] = useState<Array<{ id: string; motion: string; right: string; rightGrossStrength: string; left: string; leftGrossStrength: string; units: string }>>([]);
  const [promComments, setPromComments] = useState('');
  const [girthEntries, setGirthEntries] = useState<Array<{ id: string; measurement: string; left: string; right: string; units: string }>>([]);
  const [girthComments, setGirthComments] = useState('');
  const [muscleTestingEntries, setMuscleTestingEntries] = useState<Array<{ id: string; muscle: string; rightGrade: string; leftGrade: string; comments: string }>>([]);
  const [specialTestsEntries, setSpecialTestsEntries] = useState<Array<{ id: string; testName: string; rightResult: string; leftResult: string; comments: string }>>([]);
  const [myotomesEntries, setMyotomesEntries] = useState<Array<{ id: string; myotome: string; right: string; left: string; comments: string }>>([]);
  const [dermatomesEntries, setDermatomesEntries] = useState<Array<{ id: string; dermatome: string; right: string; left: string; comments: string }>>([]);
  const [reflexesEntries, setReflexesEntries] = useState<Array<{ id: string; reflexName: string; right: string; left: string; comments: string }>>([]);
  const [functionalScaleType, setFunctionalScaleType] = useState('');
  const [functionalScaleScore, setFunctionalScaleScore] = useState('');
  const [isPhrasesOpen, setIsPhrasesOpen] = useState(false);
  const [activeNavSection, setActiveNavSection] = useState<string>('current-condition');
  const [soapSubpage, setSoapSubpage] = useState<'subjective' | 'objective' | 'billing'>('subjective');

  // Reset Initial Eval form when opening a different patient's Initial Eval
  useEffect(() => {
    if (currentView === 'soap' && noteType === 'Initial Eval' && selectedPatient) {
      setChiefComplaint('');
      setOnsetDate('');
      setTypeOfInjury('');
      setSpecificInjury('');
      setAdditionalInjuryDetails('');
      setSurgeryDate('');
      setSurgeryType('');
      setOccupation('');
      setTreatmentsRelated([]);
      setMedicalConditions([]);
      setMedications([]);
      setSurgeryHistory([]);
      setPainAreas([]);
      setPainDescriptions([]);
      setFunctionalActivities([]);
      setFunctionalRestrictions('');
      setLastDateWorked('');
      setObservation('');
      setRangeOfMotion('');
      setNeurologicalTesting('');
      setFunctionalTesting('');
      setCurrentFunctionalLimitations('');
      setObjectiveTreatments([]);
      setPatientResponseToTreatment('');
      setAssessmentEntries([]);
      setProblems([]);
      setProblemListSearch('');
      setProblemListComments('');
      setAssessmentEntriesComments('');
      setGoals([]);
      setOverallAssessment('');
      setPotentialToReachGoals('');
      setTreatmentPlan('');
      setFrequency('');
      setDuration('');
      setRecommendPT(true);
      setOtherRecommendations([]);
      setEntryDate(new Date());
      setTimeIn('');
      setTimeOut('');
      setVitals({});
      setBillingCharges([]);
      setRedFlagsPositive(0);
      setRedFlagsTotal(10);
      setPrimaryPainLocation('');
      setSecondaryPainLocations('');
      setRadiationPattern('');
      setCurrentPainIntensity('');
      setWorstPainPastWeek('');
      setBestPainPastWeek('');
      setAveragePainIntensity('');
      setProgression('');
      setPreviousEpisodes('');
      setPhysicianRestrictions([]);
      setAdditionalTherapistRestrictions('');
      setDiagnosticImagingEntries([]);
      setSurgeryRelatedEntries([]);
      setPainCharacter([]);
      setPainFrequency('');
      setPain24hPattern([]);
      setAggravatingFactors([]);
      setRelievingFactors([]);
      setActivityDurationBeforeSymptoms('');
      setSymptomDurationOnceTriggered('');
      setDurationOfEpisodes('');
      setLimitationSitting('');
      setLimitationStanding('');
      setLimitationWalking('');
      setLimitationLifting('');
      setLimitationStairs('');
      setLimitationOverhead('');
      setLimitationBending('');
      setLimitationSleeping('');
      setLimitationDriving('');
      setLimitationSelfCare('');
      setLimitationHousehold('');
      setLimitationWork('');
      setLimitationRecreational('');
      setPainMeds([]);
      setWorkStatus('');
      setHoursPerDay('');
      setPrimaryJobDemands([]);
      setWeightLiftedRegularly('');
      setWorkModifications('');
      setReturnToWorkGoal('');
      setWorkRestrictions('');
      setLivingWith('');
      setHomeType('');
      setStairsInHome('');
      setBedroomLocation('');
      setBathroomLocation('');
      setSupportSystem('');
      setAssistiveDevices([]);
      setBarriersToTherapy([]);
      setPatientShortTermGoals('');
      setPatientLongTermGoals('');
      setPatientTimelineExpectations('');
      setPatientMotivationLevel('');
      setPatientUnderstanding('');
      setPriorPTExperience('');
      setPlof('');
      setDepressionScreeningResult('');
      setPhq2Interest('');
      setPhq2Hopeless('');
      setFearAvoidance('');
      setSpecialNeedsWorkLetter(false);
      setSpecialNeedsAssistiveDevice(false);
      setSpecialNeedsChildcare(false);
      setSpecialNeedsFinancial(false);
      setSpecialNeedsOther('');
      setSpecialNeedsTimeSensitive('');
      setSpecialNeedsExerciseMods(false);
      setSpecialNeedsTransportation(false);
      setSpecialNeedsLanguage(false);
      setAdminNotes('');
      setDepressionScreened(false);
      setDepressionBipolar(false);
      setSocialDriversScreened(false);
      setSocialDriversFood1(false);
      setSocialDriversFood2(false);
      setSocialDriversHousing('');
      setSocialDriversTransportation(false);
      setSocialDriversUtilities(false);
      setSocialDriversSafety('');
      setElderMaltreatmentScreened(false);
      setElderMaltreatmentQ1(false);
      setElderMaltreatmentQ2(false);
      setElderMaltreatmentQ3(false);
      setElderMaltreatmentQ4(false);
      setElderMaltreatmentQ5(false);
      setDepressionScreeningToolDescription('');
      setSocialDrivers18Plus(false);
      setSocialDriversNotDocumented(false);
      setSocialDriversScreeningToolUsed('');
      setSocialDriversResults('');
      setSocialDriversComments('');
      setElderMaltreatmentScreeningResults('');
      setElderMaltreatmentScreeningToolDescription('');
      setElderMaltreatmentFollowUpPlan('');
      setFallsTwoOrMore(false);
      setFallsReasonsNotCompleted([]);
      setUrinaryScreeningResults('');
      setUrinaryAssessmentNotes('');
      setDementiaAssessmentResults('');
      setDementiaAdditionalNotes('');
      setDiabetesAdditionalNotes('');
      setPainHistoryComments('');
      setFunctionalStatusComments('');
      setFallsRiskAssessmentDone(false);
      setFallsPOCDone(false);
      setFallsNotes('');
      setBmiHeight('');
      setBmiWeight('');
      setUrinaryScreened(false);
      setUrinaryLeak(false);
      setUrinaryUrge(false);
      setUrinaryDayFrequency('');
      setUrinaryNightFrequency('');
      setDementiaAssessed(false);
      setDementiaMemory(false);
      setDementiaWords(false);
      setDementiaDate('');
      setDementiaLocation('');
      setDementiaDailyTasks(false);
      setDementiaSupportPlan('');
      setDiabetesHas(false);
      setDiabetesType('');
      setDiabetesStatus('');
      setDiabetesOnset('');
      setDiabetesMeds('');
      setAromEntries([]);
      setAromComments('');
      setPromEntries([]);
      setPromComments('');
      setGirthEntries([]);
      setGirthComments('');
      setMuscleTestingEntries([]);
      setSpecialTestsEntries([]);
      setMyotomesEntries([]);
      setDermatomesEntries([]);
      setReflexesEntries([]);
      setFunctionalScaleType('');
      setFunctionalScaleScore('');
    }
  }, [selectedPatient?.id, noteType, currentView]);

  const filteredPatients = useMemo(() => 
    allPatients
      .filter(p => p.name.toLowerCase().includes(patientSearchQuery.toLowerCase()))
      .sort((a, b) => a.name.localeCompare(b.name)),
    [patientSearchQuery, allPatients]
  );

  const dashboardFilteredPatients = useMemo(() =>
    allPatients
      .filter(p => p.name.toLowerCase().includes(dashboardSearchQuery.toLowerCase()))
      .sort((a, b) => a.name.localeCompare(b.name)),
    [dashboardSearchQuery, allPatients]
  );

  const handleOpenNote = (patient: Patient, type: 'Daily Note' | 'Initial Eval' | 'Re-eval' | 'Discharge') => {
    setSelectedPatient(patient);
    setNoteType(type);
    setSoapSubpage('subjective');
    setCurrentView('soap');
  };

  const handleBack = () => {
    setCurrentView('dashboard');
  };

  const toNumberOrEmpty = (value: number | string) => {
    if (value === '') return '';
    const num = typeof value === 'number' ? value : Number(value);
    return Number.isNaN(num) ? '' : num;
  };

  const handleAutoPopulateFromIntake = (template: SubjectiveTemplate) => {
    const s = fromTemplate(template);
    if (s.chiefComplaint !== undefined) setChiefComplaint(s.chiefComplaint);
    if (s.primaryPainLocation !== undefined) setPrimaryPainLocation(s.primaryPainLocation);
    if (s.secondaryPainLocations !== undefined) setSecondaryPainLocations(s.secondaryPainLocations);
    if (s.radiationPattern !== undefined) setRadiationPattern(s.radiationPattern);
    if (s.currentPainIntensity !== undefined) setCurrentPainIntensity(toNumberOrEmpty(s.currentPainIntensity));
    if (s.worstPainPastWeek !== undefined) setWorstPainPastWeek(toNumberOrEmpty(s.worstPainPastWeek));
    if (s.bestPainPastWeek !== undefined) setBestPainPastWeek(toNumberOrEmpty(s.bestPainPastWeek));
    if (s.onsetDate !== undefined) setOnsetDate(s.onsetDate);
    if (s.additionalInjuryDetails !== undefined) setAdditionalInjuryDetails(s.additionalInjuryDetails);
    if (s.progression !== undefined) setProgression(s.progression as typeof progression);
    if (s.aggravatingFactors !== undefined) setAggravatingFactors(s.aggravatingFactors);
    if (s.relievingFactors !== undefined) setRelievingFactors(s.relievingFactors);
    if (s.occupation !== undefined) setOccupation(s.occupation);
    if (s.workStatus !== undefined) setWorkStatus(s.workStatus);
    if (s.symptomCharacter !== undefined) setPainCharacter(s.symptomCharacter);
    if (s.painCharacter !== undefined) setPainCharacter(s.painCharacter);
    if (s.painFrequency !== undefined) setPainFrequency(s.painFrequency as typeof painFrequency);
    if (s.patientShortTermGoals !== undefined) setPatientShortTermGoals(s.patientShortTermGoals);
    if (s.patientLongTermGoals !== undefined) setPatientLongTermGoals(s.patientLongTermGoals);
    if (s.currentPainMedications !== undefined) setPainMeds(s.currentPainMedications.map((m, i) => ({ id: m.id ?? `pm-${i}`, medication: m.medication ?? m.name ?? '', dosage: m.dosage ?? '', frequency: m.frequency ?? '', effectiveness: m.effectiveness ?? '' })));
    if (s.activityDurationBeforeSymptoms !== undefined) setActivityDurationBeforeSymptoms(s.activityDurationBeforeSymptoms);
    if (s.symptomDurationOnceTriggered !== undefined) setSymptomDurationOnceTriggered(s.symptomDurationOnceTriggered);
    if (s.durationOfEpisodes !== undefined) setDurationOfEpisodes(s.durationOfEpisodes);
    if (s.pain24hPattern !== undefined) setPain24hPattern(s.pain24hPattern);
    if (s.limitationSitting !== undefined) setLimitationSitting(s.limitationSitting);
    if (s.limitationStanding !== undefined) setLimitationStanding(s.limitationStanding);
    if (s.limitationWalking !== undefined) setLimitationWalking(s.limitationWalking);
    if (s.limitationLifting !== undefined) setLimitationLifting(s.limitationLifting);
    if (s.limitationHousehold !== undefined) setLimitationHousehold(s.limitationHousehold);
    if (s.limitationWork !== undefined) setLimitationWork(s.limitationWork);
    if (s.limitationRecreational !== undefined) setLimitationRecreational(s.limitationRecreational);
    if (s.plof !== undefined) setPlof(s.plof);
    if (s.functionalRestrictions !== undefined) setFunctionalRestrictions(s.functionalRestrictions);
    if (s.lastDateWorked !== undefined) setLastDateWorked(s.lastDateWorked);
    if (s.functionalActivities !== undefined) setFunctionalActivities(s.functionalActivities.map((a, i) => ({ id: a.id ?? `fa-${i}`, functionalActivity: a.functionalActivity ?? a.activity ?? '', statusDifficulty: a.statusDifficulty ?? a.status ?? a.limitation ?? '', assistance: a.assistance ?? '', patientGoal: a.patientGoal ?? false, level: a.level ?? 'Current' })));
    if (s.functionalStatusComments !== undefined) setFunctionalStatusComments(s.functionalStatusComments);
    if (s.previousEpisodes !== undefined) setPreviousEpisodes(s.previousEpisodes);
    if (s.physicianRestrictions !== undefined) setPhysicianRestrictions(s.physicianRestrictions);
    if (s.additionalTherapistRestrictions !== undefined) setAdditionalTherapistRestrictions(s.additionalTherapistRestrictions);
    if (s.treatmentsRelated !== undefined) setTreatmentsRelated(s.treatmentsRelated.map((t, i) => ({ id: t.id ?? `tr-${i}`, treatmentType: t.treatmentType ?? t.text ?? '', when: t.when ?? '', duration: t.duration ?? '', response: t.response ?? '' })));
    if (s.diagnosticImagingEntries !== undefined) setDiagnosticImagingEntries(s.diagnosticImagingEntries.map((d, i) => ({ id: d.id ?? `di-${i}`, type: d.type ?? '', date: d.date ?? '', results: d.results ?? '' })));
    if (s.surgeryRelatedEntries !== undefined) setSurgeryRelatedEntries(s.surgeryRelatedEntries.map((surg, i) => ({ id: surg.id ?? `sr-${i}`, type: surg.type ?? '', date: surg.date ?? '', outcome: surg.outcome ?? '' })));
    if (s.hoursPerDay !== undefined) setHoursPerDay(s.hoursPerDay);
    if (s.primaryJobDemands !== undefined) setPrimaryJobDemands(s.primaryJobDemands);
    if (s.weightLiftedRegularly !== undefined) setWeightLiftedRegularly(s.weightLiftedRegularly);
    if (s.workModifications !== undefined) setWorkModifications(s.workModifications);
    if (s.returnToWorkGoal !== undefined) setReturnToWorkGoal(s.returnToWorkGoal);
    if (s.workRestrictions !== undefined) setWorkRestrictions(s.workRestrictions);
    if (s.livingWith !== undefined) setLivingWith(s.livingWith);
    if (s.homeType !== undefined) setHomeType(s.homeType);
    if (s.stairsInHome !== undefined) setStairsInHome(s.stairsInHome);
    if (s.bedroomLocation !== undefined) setBedroomLocation(s.bedroomLocation);
    if (s.bathroomLocation !== undefined) setBathroomLocation(s.bathroomLocation);
    if (s.supportSystem !== undefined) setSupportSystem(s.supportSystem);
    if (s.assistiveDevices !== undefined) setAssistiveDevices(s.assistiveDevices);
    if (s.barriersToTherapy !== undefined) setBarriersToTherapy(s.barriersToTherapy);
    if (s.patientTimelineExpectations !== undefined) setPatientTimelineExpectations(s.patientTimelineExpectations);
    if (s.patientMotivationLevel !== undefined) setPatientMotivationLevel(toNumberOrEmpty(s.patientMotivationLevel));
    if (s.patientUnderstanding !== undefined) setPatientUnderstanding(s.patientUnderstanding);
    if (s.priorPTExperience !== undefined) setPriorPTExperience(s.priorPTExperience);
    if (s.specialNeedsWorkLetter !== undefined) setSpecialNeedsWorkLetter(s.specialNeedsWorkLetter);
    if (s.specialNeedsAssistiveDevice !== undefined) setSpecialNeedsAssistiveDevice(s.specialNeedsAssistiveDevice);
    if (s.specialNeedsChildcare !== undefined) setSpecialNeedsChildcare(s.specialNeedsChildcare);
    if (s.specialNeedsFinancial !== undefined) setSpecialNeedsFinancial(s.specialNeedsFinancial);
    if (s.specialNeedsTimeSensitive !== undefined) setSpecialNeedsTimeSensitive(s.specialNeedsTimeSensitive ?? '');
    if (s.specialNeedsExerciseMods !== undefined) setSpecialNeedsExerciseMods(s.specialNeedsExerciseMods);
    if (s.specialNeedsTransportation !== undefined) setSpecialNeedsTransportation(s.specialNeedsTransportation);
    if (s.specialNeedsLanguage !== undefined) setSpecialNeedsLanguage(s.specialNeedsLanguage);
    if (s.specialNeedsOther !== undefined) setSpecialNeedsOther(s.specialNeedsOther);
    if (s.adminNotes !== undefined) setAdminNotes(s.adminNotes);
    if (s.painAreas !== undefined) setPainAreas(s.painAreas.map((p, i) => ({ id: p.id ?? `pa-${i}`, area: p.area ?? '', current: p.current ?? '', best: p.best ?? '', worst: p.worst ?? '' })));
    if (s.painDescriptions !== undefined) setPainDescriptions(s.painDescriptions.map((p, i) => ({ id: p.id ?? `pd-${i}`, area: p.area ?? '', activityTime: p.activityTime ?? '', symptoms: p.symptoms ?? '', description: p.description ?? p.text ?? '' })));
    if (s.painHistoryComments !== undefined) setPainHistoryComments(s.painHistoryComments);
    if (s.surgeryHistory !== undefined) setSurgeryHistory(s.surgeryHistory.map((surg, i) => ({ id: surg.id ?? `surg-${i}`, surgery: surg.surgery ?? surg.type ?? '', date: surg.date ?? '', outcome: surg.outcome ?? '', status: surg.status ?? '' })));
    if (s.medicalConditions !== undefined) setMedicalConditions(s.medicalConditions.map((c, i) => ({ id: c.id ?? `cond-${i}`, medicalCondition: c.medicalCondition ?? c.text ?? '', onset: c.onset ?? '', currentStatus: c.currentStatus ?? '', precaution: c.precaution ?? '', contraindication: c.contraindication ?? '' })));
    if (s.medications !== undefined) setMedications(s.medications.map((m, i) => ({ id: m.id ?? `med-${i}`, medication: m.medication ?? m.text ?? '', dosage: m.dosage ?? '', frequency: m.frequency ?? '', routeOfAdministration: m.routeOfAdministration ?? '' })));
  };

  const handleSaveInitialEval = () => {
    const ui = {
      chiefComplaint,
      primaryPainLocation,
      secondaryPainLocations,
      radiationPattern,
      currentPainIntensity,
      worstPainPastWeek,
      bestPainPastWeek,
      averagePainIntensity,
      onsetDate,
      additionalInjuryDetails,
      progression,
      aggravatingFactors,
      relievingFactors,
      occupation,
      workStatus,
      symptomCharacter: painCharacter,
      painCharacter,
      painFrequency,
      pain24hPattern,
      currentPainMedications: painMeds,
      patientShortTermGoals,
      patientLongTermGoals,
      activityDurationBeforeSymptoms,
      symptomDurationOnceTriggered,
      durationOfEpisodes,
      limitationSitting,
      limitationStanding,
      limitationWalking,
      limitationLifting,
      limitationStairs,
      limitationOverhead,
      limitationBending,
      limitationSleeping,
      limitationDriving,
      limitationSelfCare,
      limitationHousehold,
      limitationWork,
      limitationRecreational,
      plof,
      functionalRestrictions,
      functionalActivities,
      lastDateWorked,
      previousEpisodes,
      physicianRestrictions,
      additionalTherapistRestrictions,
      treatmentsRelated,
      diagnosticImagingEntries,
      surgeryRelatedEntries,
      surgeryDate,
      surgeryType,
      hoursPerDay,
      primaryJobDemands,
      weightLiftedRegularly,
      workModifications,
      returnToWorkGoal,
      workRestrictions,
      livingWith,
      homeType,
      stairsInHome,
      bedroomLocation,
      bathroomLocation,
      supportSystem,
      assistiveDevices,
      barriersToTherapy,
      patientTimelineExpectations,
      patientMotivationLevel,
      patientUnderstanding,
      priorPTExperience,
      specialNeedsWorkLetter,
      specialNeedsAssistiveDevice,
      specialNeedsChildcare,
      specialNeedsFinancial,
      specialNeedsOther,
      specialNeedsTimeSensitive,
      specialNeedsExerciseMods,
      specialNeedsTransportation,
      specialNeedsLanguage,
      adminNotes,
      painAreas,
      painDescriptions,
      painHistoryComments,
      functionalStatusComments,
      surgeryHistory,
      medicalConditions,
      medications,
      screenings: {
        falls: { twoOrMore: fallsTwoOrMore, riskAssessmentDone: fallsRiskAssessmentDone, pocDone: fallsPOCDone, notes: fallsNotes, reasonsNotCompleted: fallsReasonsNotCompleted },
        urinaryIncontinence: { screened: urinaryScreened, leak: urinaryLeak, urge: urinaryUrge, dayFrequency: urinaryDayFrequency, nightFrequency: urinaryNightFrequency, screeningResults: urinaryScreeningResults, assessmentNotes: urinaryAssessmentNotes },
        dementia: { assessed: dementiaAssessed, memory: dementiaMemory, words: dementiaWords, date: dementiaDate, location: dementiaLocation, dailyTasks: dementiaDailyTasks, supportPlan: dementiaSupportPlan, assessmentResults: dementiaAssessmentResults, additionalNotes: dementiaAdditionalNotes },
        diabetes: { has: diabetesHas, type: diabetesType, status: diabetesStatus, onset: diabetesOnset, meds: diabetesMeds, additionalNotes: diabetesAdditionalNotes },
        bmi: { height: bmiHeight, weight: bmiWeight },
      },
    };
    const template = toTemplate(ui);
    const blob = new Blob([JSON.stringify(template, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `initial-eval-${selectedPatient?.name.replace(/\s+/g, '-') ?? 'export'}-${format(new Date(), 'yyyy-MM-dd')}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleViewProfile = (patient: Patient) => {
    setSelectedPatient(patient);
    setCurrentView('profile');
  };

  const handleProfileBack = () => {
    setSelectedPatient(null);
    setCurrentView('dashboard');
  };

  const handleAppointmentClick = (apt: Appointment) => {
    const patient = allPatients.find(p => p.name === apt.patientName) || allPatients[0];
    if (patient) handleOpenNote(patient, getNoteTypeFromAppointment(apt.type));
  };

  const handleViewProfileFromAppointment = (apt: Appointment) => {
    const patient = allPatients.find(p => p.name === apt.patientName) || allPatients[0];
    if (patient) handleViewProfile(patient);
  };

  const todayStr = format(new Date(), 'EEEE, MMMM do, yyyy');

  return (
    <div className="min-h-screen flex bg-page-bg">
      {/* Sidebar */}
      {sidebarOpen ? (
            <aside className="w-64 border-r border-border-base bg-white flex flex-col sticky top-0 h-screen shrink-0 transition-all duration-200">
              <div className="p-6 flex items-center justify-between">
                <div className="flex items-center gap-2 text-primary">
                  <div className="w-8 h-8 bg-primary rounded-lg flex items-center justify-center text-white font-bold">T</div>
                  <span className="text-xl font-bold tracking-tight">Therapeia</span>
                </div>
                <button
                  onClick={() => setSidebarOpen(false)}
                  className="p-2 text-subtext hover:bg-mist hover:text-ink rounded-lg transition-colors"
                  aria-label="Close sidebar"
                >
                  <ChevronLeft size={20} />
                </button>
              </div>

              <nav className="flex-1 px-4 space-y-1">
                <NavItem 
                  icon={<LayoutDashboard size={20} />} 
                  label="Dashboard" 
                  active={currentView === 'dashboard'} 
                  onClick={() => setCurrentView('dashboard')}
                />
                <NavItem 
                  icon={<Users size={20} />} 
                  label="Patients" 
                  active={currentView === 'patients'} 
                  onClick={() => setCurrentView('patients')}
                />
              </nav>

              <div className="p-4 border-t border-border-base">
                <NavItem icon={<Settings size={20} />} label="Settings" />
              </div>
            </aside>
          ) : (
            <aside className="w-14 border-r border-border-base bg-white flex flex-col items-center py-4 sticky top-0 h-screen shrink-0">
              <button
                onClick={() => setSidebarOpen(true)}
                className="p-2 text-subtext hover:bg-mist hover:text-ink rounded-lg transition-colors mb-4"
                aria-label="Open sidebar"
              >
                <ChevronRight size={24} />
              </button>
              <nav className="flex-1 flex flex-col items-center w-full px-2">
                <button
                  onClick={() => setCurrentView('dashboard')}
                  className={`p-2.5 rounded-xl transition-colors w-full flex justify-center ${
                    currentView === 'dashboard' ? 'bg-primary text-white shadow-indigo' : 'text-subtext hover:bg-mist hover:text-ink'
                  }`}
                  aria-label="Dashboard"
                >
                  <LayoutDashboard size={22} />
                </button>
                <button
                  onClick={() => setCurrentView('patients')}
                  className={`p-2.5 rounded-xl transition-colors w-full flex justify-center ${
                    currentView === 'patients' ? 'bg-primary text-white shadow-indigo' : 'text-subtext hover:bg-mist hover:text-ink'
                  }`}
                  aria-label="Patients"
                >
                  <Users size={22} />
                </button>
                <div className="flex-1" />
                <button
                  className="p-2.5 rounded-xl text-subtext hover:bg-mist hover:text-ink transition-colors w-full flex justify-center"
                  aria-label="Settings"
                >
                  <Settings size={22} />
                </button>
              </nav>
            </aside>
          )}

      {/* Main Content */}
      <main className="flex-1 flex flex-col min-w-0">
        {/* Header */}
        <header className="h-16 border-b border-border-base bg-white flex items-center justify-between px-8 sticky top-0 z-10">
            <div className="relative w-96">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-subtext" size={18} />
              <input 
                type="text" 
                placeholder="Search patients, records, or appointments..." 
                className="input-field pl-10 h-10 bg-mist border-none"
              />
            </div>

            <div className="flex items-center gap-4">
              <button className="p-2 text-subtext hover:bg-mist rounded-lg transition-colors relative">
                <Bell size={20} />
                <span className="absolute top-2 right-2 w-2 h-2 bg-error rounded-full border-2 border-white"></span>
              </button>
              <div className="h-8 w-px bg-border-base mx-2"></div>
              <div className="flex items-center gap-3">
                <div className="text-right">
                  <p className="text-sm font-semibold">Dr. Sarah Mitchell</p>
                  <p className="text-xs text-subtext">Clinical Director</p>
                </div>
                <div className="w-10 h-10 rounded-full bg-mist border border-border-base overflow-hidden">
                  <img src="https://picsum.photos/seed/dr-mitchell/100/100" alt="Profile" referrerPolicy="no-referrer" />
                </div>
              </div>
            </div>
          </header>

        <div className="flex-1 overflow-y-auto">
          <AnimatePresence mode="wait">
            {currentView === 'dashboard' && (
              <motion.div 
                key="dashboard"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="p-8 max-w-6xl mx-auto w-full"
              >
                <div className="flex items-end justify-between mb-8">
                  <div>
                    <h1 className="text-2xl font-bold">Good morning, Dr. Mitchell</h1>
                    <p className="text-sm text-subtext">{todayStr}</p>
                  </div>
                  <div className="flex items-center gap-4">
                    <div className="relative w-96">
                      <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-subtext" size={18} />
                      <input 
                        type="text" 
                        placeholder="Search patients by name..." 
                        value={dashboardSearchQuery}
                        onChange={(e) => setDashboardSearchQuery(e.target.value)}
                        className="input-field pl-10 h-10 bg-mist border-none"
                      />
                    </div>
                    <div className="flex bg-mist p-1 rounded-xl border border-border-base">
                    <button 
                      onClick={() => setDashboardMode('calendar')}
                      className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold transition-all ${
                        dashboardMode === 'calendar' 
                          ? 'bg-white text-primary shadow-sm' 
                          : 'text-subtext hover:text-ink'
                      }`}
                    >
                      <CalendarIcon size={18} />
                      Calendar
                    </button>
                    <button 
                      onClick={() => setDashboardMode('list')}
                      className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold transition-all ${
                        dashboardMode === 'list' 
                          ? 'bg-white text-primary shadow-sm' 
                          : 'text-subtext hover:text-ink'
                      }`}
                    >
                      <List size={18} />
                      List
                    </button>
                  </div>
                  </div>
                </div>

                {dataLoading ? (
                  <div className="flex flex-col items-center justify-center py-20 text-subtext">
                    <div className="w-10 h-10 border-4 border-primary/20 border-t-primary rounded-full animate-spin mb-4" />
                    <p className="text-lg font-medium">Loading...</p>
                  </div>
                ) : dashboardMode === 'list' ? (
                  dashboardFilteredPatients.length === 0 ? (
                    <div className="flex flex-col items-center justify-center py-20 text-subtext">
                      <div className="w-16 h-16 bg-mist rounded-full flex items-center justify-center mb-4">
                        <Users size={32} />
                      </div>
                      <p className="text-lg font-medium">No patients found.</p>
                    </div>
                  ) : (
                    <AllPatientsListView
                      patients={dashboardFilteredPatients}
                      todaysAppointments={allAppointments.filter(a => a.date === format(new Date(), 'yyyy-MM-dd'))}
                      onOpenNote={handleOpenNote}
                      onViewProfile={handleViewProfile}
                    />
                  )
                ) : (
                  <CalendarUI 
                    view={calendarView} 
                    setView={setCalendarView} 
                    currentDate={currentDate} 
                    setCurrentDate={setCurrentDate}
                    appointments={allAppointments}
                    onAppointmentClick={handleAppointmentClick}
                    onViewProfile={handleViewProfileFromAppointment}
                  />
                )}
              </motion.div>
            )}

            {currentView === 'patients' && (
              <motion.div 
                key="patients"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="p-8 max-w-6xl mx-auto w-full"
              >
                <div className="flex items-end justify-between mb-8">
                  <div>
                    <h1 className="text-2xl font-bold">Patients</h1>
                    <p className="text-sm text-subtext">{todayStr}</p>
                  </div>
                  <div className="relative w-96">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-subtext" size={18} />
                    <input 
                      type="text" 
                      placeholder="Search patients by name..." 
                      value={patientSearchQuery}
                      onChange={(e) => setPatientSearchQuery(e.target.value)}
                      className="input-field pl-10 h-10 bg-mist border-none"
                    />
                  </div>
                </div>

                {dataLoading ? (
                  <div className="flex flex-col items-center justify-center py-20 text-subtext">
                    <div className="w-10 h-10 border-4 border-primary/20 border-t-primary rounded-full animate-spin mb-4" />
                    <p className="text-lg font-medium">Loading...</p>
                  </div>
                ) : filteredPatients.length === 0 ? (
                  <div className="flex flex-col items-center justify-center py-20 text-subtext">
                    <div className="w-16 h-16 bg-mist rounded-full flex items-center justify-center mb-4">
                      <Users size={32} />
                    </div>
                    <p className="text-lg font-medium">No patients found.</p>
                  </div>
                ) : (
                  <AllPatientsListView 
                    patients={filteredPatients} 
                    todaysAppointments={allAppointments.filter(a => a.date === format(new Date(), 'yyyy-MM-dd'))}
                    onOpenNote={handleOpenNote}
                    onViewProfile={handleViewProfile}
                  />
                )}
              </motion.div>
            )}

            {currentView === 'profile' && selectedPatient && (
              <motion.div 
                key="profile"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="p-8 max-w-4xl mx-auto w-full"
              >
                <PatientProfileView patient={selectedPatient} onBack={handleProfileBack} onOpenNote={handleOpenNote} />
              </motion.div>
            )}

            {currentView === 'soap' && (
              <motion.div 
                key="soap"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                className="px-6 py-8 pl-6 w-full max-w-none"
              >
                {noteType === 'Initial Eval' && selectedPatient ? (
                  <InitialEvalView
                    patient={selectedPatient}
                    onBack={handleBack}
                    entryDate={entryDate}
                    setEntryDate={setEntryDate}
                    timeIn={timeIn}
                    setTimeIn={setTimeIn}
                    timeOut={timeOut}
                    setTimeOut={setTimeOut}
                    vitals={vitals}
                    setVitals={setVitals}
                    activeNavSection={activeNavSection}
                    setActiveNavSection={setActiveNavSection}
                    soapSubpage={soapSubpage}
                    setSoapSubpage={setSoapSubpage}
                    isPhrasesOpen={isPhrasesOpen}
                    setIsPhrasesOpen={setIsPhrasesOpen}
                    chiefComplaint={chiefComplaint}
                    setChiefComplaint={setChiefComplaint}
                    onsetDate={onsetDate}
                    setOnsetDate={setOnsetDate}
                    typeOfInjury={typeOfInjury}
                    setTypeOfInjury={setTypeOfInjury}
                    specificInjury={specificInjury}
                    setSpecificInjury={setSpecificInjury}
                    additionalInjuryDetails={additionalInjuryDetails}
                    setAdditionalInjuryDetails={setAdditionalInjuryDetails}
                    surgeryDate={surgeryDate}
                    setSurgeryDate={setSurgeryDate}
                    surgeryType={surgeryType}
                    setSurgeryType={setSurgeryType}
                    occupation={occupation}
                    setOccupation={setOccupation}
                    treatmentsRelated={treatmentsRelated}
                    setTreatmentsRelated={setTreatmentsRelated}
                    medicalConditions={medicalConditions}
                    setMedicalConditions={setMedicalConditions}
                    medications={medications}
                    setMedications={setMedications}
                    surgeryHistory={surgeryHistory}
                    setSurgeryHistory={setSurgeryHistory}
                    painAreas={painAreas}
                    setPainAreas={setPainAreas}
                    painDescriptions={painDescriptions}
                    setPainDescriptions={setPainDescriptions}
                    painHistoryComments={painHistoryComments}
                    setPainHistoryComments={setPainHistoryComments}
                    functionalActivities={functionalActivities}
                    setFunctionalActivities={setFunctionalActivities}
                    functionalRestrictions={functionalRestrictions}
                    setFunctionalRestrictions={setFunctionalRestrictions}
                    lastDateWorked={lastDateWorked}
                    setLastDateWorked={setLastDateWorked}
                    functionalStatusComments={functionalStatusComments}
                    setFunctionalStatusComments={setFunctionalStatusComments}
                    observation={observation}
                    setObservation={setObservation}
                    rangeOfMotion={rangeOfMotion}
                    setRangeOfMotion={setRangeOfMotion}
                    neurologicalTesting={neurologicalTesting}
                    setNeurologicalTesting={setNeurologicalTesting}
                    functionalTesting={functionalTesting}
                    setFunctionalTesting={setFunctionalTesting}
                    currentFunctionalLimitations={currentFunctionalLimitations}
                    setCurrentFunctionalLimitations={setCurrentFunctionalLimitations}
                    objectiveTreatments={objectiveTreatments}
                    setObjectiveTreatments={setObjectiveTreatments}
                    patientResponseToTreatment={patientResponseToTreatment}
                    setPatientResponseToTreatment={setPatientResponseToTreatment}
                    assessmentEntries={assessmentEntries}
                    setAssessmentEntries={setAssessmentEntries}
                    problems={problems}
                    setProblems={setProblems}
                    problemListSearch={problemListSearch}
                    setProblemListSearch={setProblemListSearch}
                    problemListComments={problemListComments}
                    setProblemListComments={setProblemListComments}
                    assessmentEntriesComments={assessmentEntriesComments}
                    setAssessmentEntriesComments={setAssessmentEntriesComments}
                    goals={goals}
                    setGoals={setGoals}
                    overallAssessment={overallAssessment}
                    setOverallAssessment={setOverallAssessment}
                    potentialToReachGoals={potentialToReachGoals}
                    setPotentialToReachGoals={setPotentialToReachGoals}
                    treatmentPlan={treatmentPlan}
                    setTreatmentPlan={setTreatmentPlan}
                    frequency={frequency}
                    setFrequency={setFrequency}
                    duration={duration}
                    setDuration={setDuration}
                    recommendPT={recommendPT}
                    setRecommendPT={setRecommendPT}
                    otherRecommendations={otherRecommendations}
                    setOtherRecommendations={setOtherRecommendations}
                    billingCharges={billingCharges}
                    setBillingCharges={setBillingCharges}
                    redFlagsPositive={redFlagsPositive}
                    setRedFlagsPositive={setRedFlagsPositive}
                    redFlagsTotal={redFlagsTotal}
                    setRedFlagsTotal={setRedFlagsTotal}
                    primaryPainLocation={primaryPainLocation}
                    setPrimaryPainLocation={setPrimaryPainLocation}
                    secondaryPainLocations={secondaryPainLocations}
                    setSecondaryPainLocations={setSecondaryPainLocations}
                    radiationPattern={radiationPattern}
                    setRadiationPattern={setRadiationPattern}
                    currentPainIntensity={currentPainIntensity}
                    setCurrentPainIntensity={setCurrentPainIntensity}
                    worstPainPastWeek={worstPainPastWeek}
                    setWorstPainPastWeek={setWorstPainPastWeek}
                    bestPainPastWeek={bestPainPastWeek}
                    setBestPainPastWeek={setBestPainPastWeek}
                    averagePainIntensity={averagePainIntensity}
                    setAveragePainIntensity={setAveragePainIntensity}
                    progression={progression}
                    setProgression={setProgression}
                    previousEpisodes={previousEpisodes}
                    setPreviousEpisodes={setPreviousEpisodes}
                    physicianRestrictions={physicianRestrictions}
                    setPhysicianRestrictions={setPhysicianRestrictions}
                    additionalTherapistRestrictions={additionalTherapistRestrictions}
                    setAdditionalTherapistRestrictions={setAdditionalTherapistRestrictions}
                    diagnosticImagingEntries={diagnosticImagingEntries}
                    setDiagnosticImagingEntries={setDiagnosticImagingEntries}
                    surgeryRelatedEntries={surgeryRelatedEntries}
                    setSurgeryRelatedEntries={setSurgeryRelatedEntries}
                    painCharacter={painCharacter}
                    setPainCharacter={setPainCharacter}
                    painFrequency={painFrequency}
                    setPainFrequency={setPainFrequency}
                    pain24hPattern={pain24hPattern}
                    setPain24hPattern={setPain24hPattern}
                    aggravatingFactors={aggravatingFactors}
                    setAggravatingFactors={setAggravatingFactors}
                    relievingFactors={relievingFactors}
                    setRelievingFactors={setRelievingFactors}
                    activityDurationBeforeSymptoms={activityDurationBeforeSymptoms}
                    setActivityDurationBeforeSymptoms={setActivityDurationBeforeSymptoms}
                    symptomDurationOnceTriggered={symptomDurationOnceTriggered}
                    setSymptomDurationOnceTriggered={setSymptomDurationOnceTriggered}
                    durationOfEpisodes={durationOfEpisodes}
                    setDurationOfEpisodes={setDurationOfEpisodes}
                    limitationSitting={limitationSitting}
                    setLimitationSitting={setLimitationSitting}
                    limitationStanding={limitationStanding}
                    setLimitationStanding={setLimitationStanding}
                    limitationWalking={limitationWalking}
                    setLimitationWalking={setLimitationWalking}
                    limitationLifting={limitationLifting}
                    setLimitationLifting={setLimitationLifting}
                    limitationStairs={limitationStairs}
                    setLimitationStairs={setLimitationStairs}
                    limitationOverhead={limitationOverhead}
                    setLimitationOverhead={setLimitationOverhead}
                    limitationBending={limitationBending}
                    setLimitationBending={setLimitationBending}
                    limitationSleeping={limitationSleeping}
                    setLimitationSleeping={setLimitationSleeping}
                    limitationDriving={limitationDriving}
                    setLimitationDriving={setLimitationDriving}
                    limitationSelfCare={limitationSelfCare}
                    setLimitationSelfCare={setLimitationSelfCare}
                    limitationHousehold={limitationHousehold}
                    setLimitationHousehold={setLimitationHousehold}
                    limitationWork={limitationWork}
                    setLimitationWork={setLimitationWork}
                    limitationRecreational={limitationRecreational}
                    setLimitationRecreational={setLimitationRecreational}
                    painMeds={painMeds}
                    setPainMeds={setPainMeds}
                    workStatus={workStatus}
                    setWorkStatus={setWorkStatus}
                    hoursPerDay={hoursPerDay}
                    setHoursPerDay={setHoursPerDay}
                    primaryJobDemands={primaryJobDemands}
                    setPrimaryJobDemands={setPrimaryJobDemands}
                    weightLiftedRegularly={weightLiftedRegularly}
                    setWeightLiftedRegularly={setWeightLiftedRegularly}
                    workModifications={workModifications}
                    setWorkModifications={setWorkModifications}
                    returnToWorkGoal={returnToWorkGoal}
                    setReturnToWorkGoal={setReturnToWorkGoal}
                    workRestrictions={workRestrictions}
                    setWorkRestrictions={setWorkRestrictions}
                    livingWith={livingWith}
                    setLivingWith={setLivingWith}
                    homeType={homeType}
                    setHomeType={setHomeType}
                    stairsInHome={stairsInHome}
                    setStairsInHome={setStairsInHome}
                    bedroomLocation={bedroomLocation}
                    setBedroomLocation={setBedroomLocation}
                    bathroomLocation={bathroomLocation}
                    setBathroomLocation={setBathroomLocation}
                    supportSystem={supportSystem}
                    setSupportSystem={setSupportSystem}
                    assistiveDevices={assistiveDevices}
                    setAssistiveDevices={setAssistiveDevices}
                    barriersToTherapy={barriersToTherapy}
                    setBarriersToTherapy={setBarriersToTherapy}
                    patientShortTermGoals={patientShortTermGoals}
                    setPatientShortTermGoals={setPatientShortTermGoals}
                    patientLongTermGoals={patientLongTermGoals}
                    setPatientLongTermGoals={setPatientLongTermGoals}
                    patientTimelineExpectations={patientTimelineExpectations}
                    setPatientTimelineExpectations={setPatientTimelineExpectations}
                    patientMotivationLevel={patientMotivationLevel}
                    setPatientMotivationLevel={setPatientMotivationLevel}
                    patientUnderstanding={patientUnderstanding}
                    setPatientUnderstanding={setPatientUnderstanding}
                    priorPTExperience={priorPTExperience}
                    setPriorPTExperience={setPriorPTExperience}
                    plof={plof}
                    setPlof={setPlof}
                    depressionScreeningResult={depressionScreeningResult}
                    setDepressionScreeningResult={setDepressionScreeningResult}
                    phq2Interest={phq2Interest}
                    setPhq2Interest={setPhq2Interest}
                    phq2Hopeless={phq2Hopeless}
                    setPhq2Hopeless={setPhq2Hopeless}
                    fearAvoidance={fearAvoidance}
                    setFearAvoidance={setFearAvoidance}
                    specialNeedsWorkLetter={specialNeedsWorkLetter}
                    setSpecialNeedsWorkLetter={setSpecialNeedsWorkLetter}
                    specialNeedsAssistiveDevice={specialNeedsAssistiveDevice}
                    setSpecialNeedsAssistiveDevice={setSpecialNeedsAssistiveDevice}
                    specialNeedsChildcare={specialNeedsChildcare}
                    setSpecialNeedsChildcare={setSpecialNeedsChildcare}
                    specialNeedsFinancial={specialNeedsFinancial}
                    setSpecialNeedsFinancial={setSpecialNeedsFinancial}
                    specialNeedsOther={specialNeedsOther}
                    setSpecialNeedsOther={setSpecialNeedsOther}
                    specialNeedsTimeSensitive={specialNeedsTimeSensitive}
                    setSpecialNeedsTimeSensitive={setSpecialNeedsTimeSensitive}
                    specialNeedsExerciseMods={specialNeedsExerciseMods}
                    setSpecialNeedsExerciseMods={setSpecialNeedsExerciseMods}
                    specialNeedsTransportation={specialNeedsTransportation}
                    setSpecialNeedsTransportation={setSpecialNeedsTransportation}
                    specialNeedsLanguage={specialNeedsLanguage}
                    setSpecialNeedsLanguage={setSpecialNeedsLanguage}
                    adminNotes={adminNotes}
                    setAdminNotes={setAdminNotes}
                    depressionScreened={depressionScreened}
                    setDepressionScreened={setDepressionScreened}
                    depressionBipolar={depressionBipolar}
                    setDepressionBipolar={setDepressionBipolar}
                    socialDriversScreened={socialDriversScreened}
                    setSocialDriversScreened={setSocialDriversScreened}
                    socialDriversFood1={socialDriversFood1}
                    setSocialDriversFood1={setSocialDriversFood1}
                    socialDriversFood2={socialDriversFood2}
                    setSocialDriversFood2={setSocialDriversFood2}
                    socialDriversHousing={socialDriversHousing}
                    setSocialDriversHousing={setSocialDriversHousing}
                    socialDriversTransportation={socialDriversTransportation}
                    setSocialDriversTransportation={setSocialDriversTransportation}
                    socialDriversUtilities={socialDriversUtilities}
                    setSocialDriversUtilities={setSocialDriversUtilities}
                    socialDriversSafety={socialDriversSafety}
                    setSocialDriversSafety={setSocialDriversSafety}
                    elderMaltreatmentScreened={elderMaltreatmentScreened}
                    setElderMaltreatmentScreened={setElderMaltreatmentScreened}
                    elderMaltreatmentQ1={elderMaltreatmentQ1}
                    setElderMaltreatmentQ1={setElderMaltreatmentQ1}
                    elderMaltreatmentQ2={elderMaltreatmentQ2}
                    setElderMaltreatmentQ2={setElderMaltreatmentQ2}
                    elderMaltreatmentQ3={elderMaltreatmentQ3}
                    setElderMaltreatmentQ3={setElderMaltreatmentQ3}
                    elderMaltreatmentQ4={elderMaltreatmentQ4}
                    setElderMaltreatmentQ4={setElderMaltreatmentQ4}
                    elderMaltreatmentQ5={elderMaltreatmentQ5}
                    setElderMaltreatmentQ5={setElderMaltreatmentQ5}
                    depressionScreeningToolDescription={depressionScreeningToolDescription}
                    setDepressionScreeningToolDescription={setDepressionScreeningToolDescription}
                    socialDrivers18Plus={socialDrivers18Plus}
                    setSocialDrivers18Plus={setSocialDrivers18Plus}
                    socialDriversNotDocumented={socialDriversNotDocumented}
                    setSocialDriversNotDocumented={setSocialDriversNotDocumented}
                    socialDriversScreeningToolUsed={socialDriversScreeningToolUsed}
                    setSocialDriversScreeningToolUsed={setSocialDriversScreeningToolUsed}
                    socialDriversResults={socialDriversResults}
                    setSocialDriversResults={setSocialDriversResults}
                    socialDriversComments={socialDriversComments}
                    setSocialDriversComments={setSocialDriversComments}
                    elderMaltreatmentScreeningResults={elderMaltreatmentScreeningResults}
                    setElderMaltreatmentScreeningResults={setElderMaltreatmentScreeningResults}
                    elderMaltreatmentScreeningToolDescription={elderMaltreatmentScreeningToolDescription}
                    setElderMaltreatmentScreeningToolDescription={setElderMaltreatmentScreeningToolDescription}
                    elderMaltreatmentFollowUpPlan={elderMaltreatmentFollowUpPlan}
                    setElderMaltreatmentFollowUpPlan={setElderMaltreatmentFollowUpPlan}
                    fallsTwoOrMore={fallsTwoOrMore}
                    setFallsTwoOrMore={setFallsTwoOrMore}
                    fallsRiskAssessmentDone={fallsRiskAssessmentDone}
                    setFallsRiskAssessmentDone={setFallsRiskAssessmentDone}
                    fallsPOCDone={fallsPOCDone}
                    setFallsPOCDone={setFallsPOCDone}
                    fallsNotes={fallsNotes}
                    setFallsNotes={setFallsNotes}
                    fallsReasonsNotCompleted={fallsReasonsNotCompleted}
                    setFallsReasonsNotCompleted={setFallsReasonsNotCompleted}
                    bmiHeight={bmiHeight}
                    setBmiHeight={setBmiHeight}
                    bmiWeight={bmiWeight}
                    setBmiWeight={setBmiWeight}
                    urinaryScreened={urinaryScreened}
                    setUrinaryScreened={setUrinaryScreened}
                    urinaryLeak={urinaryLeak}
                    setUrinaryLeak={setUrinaryLeak}
                    urinaryUrge={urinaryUrge}
                    setUrinaryUrge={setUrinaryUrge}
                    urinaryDayFrequency={urinaryDayFrequency}
                    setUrinaryDayFrequency={setUrinaryDayFrequency}
                    urinaryNightFrequency={urinaryNightFrequency}
                    setUrinaryNightFrequency={setUrinaryNightFrequency}
                    urinaryScreeningResults={urinaryScreeningResults}
                    setUrinaryScreeningResults={setUrinaryScreeningResults}
                    urinaryAssessmentNotes={urinaryAssessmentNotes}
                    setUrinaryAssessmentNotes={setUrinaryAssessmentNotes}
                    dementiaAssessed={dementiaAssessed}
                    setDementiaAssessed={setDementiaAssessed}
                    dementiaMemory={dementiaMemory}
                    setDementiaMemory={setDementiaMemory}
                    dementiaWords={dementiaWords}
                    setDementiaWords={setDementiaWords}
                    dementiaDate={dementiaDate}
                    setDementiaDate={setDementiaDate}
                    dementiaLocation={dementiaLocation}
                    setDementiaLocation={setDementiaLocation}
                    dementiaDailyTasks={dementiaDailyTasks}
                    setDementiaDailyTasks={setDementiaDailyTasks}
                    dementiaSupportPlan={dementiaSupportPlan}
                    setDementiaSupportPlan={setDementiaSupportPlan}
                    dementiaAssessmentResults={dementiaAssessmentResults}
                    setDementiaAssessmentResults={setDementiaAssessmentResults}
                    dementiaAdditionalNotes={dementiaAdditionalNotes}
                    setDementiaAdditionalNotes={setDementiaAdditionalNotes}
                    diabetesHas={diabetesHas}
                    setDiabetesHas={setDiabetesHas}
                    diabetesType={diabetesType}
                    setDiabetesType={setDiabetesType}
                    diabetesStatus={diabetesStatus}
                    setDiabetesStatus={setDiabetesStatus}
                    diabetesOnset={diabetesOnset}
                    setDiabetesOnset={setDiabetesOnset}
                    diabetesMeds={diabetesMeds}
                    setDiabetesMeds={setDiabetesMeds}
                    diabetesAdditionalNotes={diabetesAdditionalNotes}
                    setDiabetesAdditionalNotes={setDiabetesAdditionalNotes}
                    aromEntries={aromEntries}
                    setAromEntries={setAromEntries}
                    aromComments={aromComments}
                    setAromComments={setAromComments}
                    promEntries={promEntries}
                    setPromEntries={setPromEntries}
                    promComments={promComments}
                    setPromComments={setPromComments}
                    girthEntries={girthEntries}
                    setGirthEntries={setGirthEntries}
                    girthComments={girthComments}
                    setGirthComments={setGirthComments}
                    muscleTestingEntries={muscleTestingEntries}
                    setMuscleTestingEntries={setMuscleTestingEntries}
                    specialTestsEntries={specialTestsEntries}
                    setSpecialTestsEntries={setSpecialTestsEntries}
                    myotomesEntries={myotomesEntries}
                    setMyotomesEntries={setMyotomesEntries}
                    dermatomesEntries={dermatomesEntries}
                    setDermatomesEntries={setDermatomesEntries}
                    reflexesEntries={reflexesEntries}
                    setReflexesEntries={setReflexesEntries}
                    functionalScaleType={functionalScaleType}
                    setFunctionalScaleType={setFunctionalScaleType}
                    functionalScaleScore={functionalScaleScore}
                    setFunctionalScaleScore={setFunctionalScaleScore}
                    onAutoPopulateFromIntake={handleAutoPopulateFromIntake}
                    onSaveDocument={handleSaveInitialEval}
                  />
                ) : noteType === 'Daily Note' && selectedPatient ? (
                <div className="p-8 max-w-5xl mx-auto w-full">
                  <DailyNoteView patient={selectedPatient} onBack={handleBack} entryDate={entryDate} />
                </div>
                ) : (
                <div className="p-8 max-w-5xl mx-auto w-full">
                <button 
                  onClick={handleBack}
                  className="flex items-center gap-2 text-primary font-semibold mb-6 hover:underline"
                >
                  <ChevronLeft size={20} />
                  Back to Dashboard
                </button>

                <div className="card p-8">
                  <div className="flex items-center justify-between mb-8 pb-6 border-b border-border-base">
                    <div>
                      <div className="flex items-center gap-3 mb-1">
                        <h1 className="text-2xl font-bold">
                      {noteType === 'Re-eval' ? 'Re-evaluation' : noteType === 'Discharge' ? 'Discharge Summary' : noteType || 'Note'}
                    </h1>
                        <span className="bg-mist text-subtext text-xs px-2 py-1 rounded-md font-medium">Draft</span>
                      </div>
                      <p className="text-subtext">Patient: <span className="text-ink font-semibold">{selectedPatient?.name}</span> • Date: {todayStr}</p>
                      <p className="text-xs text-subtext mt-1">Provider: <span className="font-medium">Dr. Sarah Mitchell</span></p>
                    </div>
                    <div className="flex items-center gap-3">
                      <button className="px-4 py-2 border border-border-base rounded-lg text-sm font-semibold hover:bg-mist transition-colors">
                        Save Draft
                      </button>
                      <button className="btn-primary">
                        Finalize Note
                      </button>
                    </div>
                  </div>

                  <div className="space-y-8">
                        <SOAPSection title="Subjective" placeholder="Patient reports..." />
                        <SOAPSection title="Objective" placeholder="Vitals, physical exam findings..." />
                        <SOAPSection title="Assessment" placeholder="Clinical impression, diagnosis..." />
                        <SOAPSection title="Plan" placeholder="Treatment, follow-up, referrals..." />
                  </div>
                </div>
                </div>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </main>
    </div>
  );
}

function AllPatientsListView({ patients, todaysAppointments, onOpenNote, onViewProfile }: { 
  patients: Patient[], 
  todaysAppointments: Appointment[],
  onOpenNote: (p: Patient, noteType: 'Daily Note' | 'Initial Eval' | 'Re-eval' | 'Discharge') => void,
  onViewProfile: (p: Patient) => void
}) {
  const grouped = useMemo(() => {
    const sorted = [...patients].sort((a, b) => a.name.localeCompare(b.name));
    const groups: Record<string, Patient[]> = {};
    for (const p of sorted) {
      const letter = p.name[0]?.toUpperCase() || '#';
      if (!groups[letter]) groups[letter] = [];
      groups[letter].push(p);
    }
    return Object.entries(groups).sort(([a], [b]) => a.localeCompare(b));
  }, [patients]);

  const letters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');
  const scrollToLetter = (letter: string) => {
    document.getElementById(`letter-${letter}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <div className="flex gap-6 relative">
      <div className="flex-1 space-y-6 overflow-y-auto">
        {grouped.map(([letter, pts]) => (
          <div key={letter} id={`letter-${letter}`} className="scroll-mt-4">
            <div className="flex items-center gap-3 mb-3">
              <div className="w-10 h-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center text-lg font-bold">
                {letter}
              </div>
              <div className="h-px flex-1 bg-border-base" />
            </div>
            <div className="space-y-4">
              {pts.map((patient) => {
                const todaysApt = todaysAppointments.find(a => a.patientName === patient.name);
                const hasAppointmentToday = !!todaysApt;
                const colors = hasAppointmentToday 
                  ? getAppointmentColorClasses(todaysApt.type) 
                  : (patient.status === 'Active' ? getAppointmentColorClasses('Follow-up') : getAppointmentColorClasses('Re-evaluation'));
                const borderClass = hasAppointmentToday 
                  ? (todaysApt.type === 'New Patient' ? 'border-l-success' : todaysApt.type === 'Follow-up' ? 'border-l-primary' : todaysApt.type === 'Re-evaluation' ? 'border-l-warning' : 'border-l-discharge')
                  : (patient.status === 'Active' ? 'border-l-primary' : 'border-l-warning');

                return (
                  <div 
                    key={patient.id}
                    onClick={() => onOpenNote(patient, hasAppointmentToday ? getNoteTypeFromAppointment(todaysApt.type) : 'Daily Note')}
                    className={`group relative bg-white border border-border-base border-l-4 rounded-xl shadow-sm p-4 flex items-center justify-between cursor-pointer transition-all overflow-hidden hover:shadow-md ${borderClass}`}
                  >
                    <div className="flex items-center gap-4">
                      <div className={`w-12 h-12 rounded-full flex items-center justify-center ${colors.bgMuted}`}>
                        <User size={24} />
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <h3 className="font-bold text-lg">{patient.name}</h3>
                          {hasAppointmentToday ? (
                            <>
                              {todaysApt.type === 'New Patient' && <span className="bg-success/10 text-success text-[10px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider">New</span>}
                              {todaysApt.type === 'Re-evaluation' && <span className="bg-warning/10 text-warning text-[10px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider">Re-eval</span>}
                              {todaysApt.type === 'Discharge' && <span className="bg-discharge/10 text-discharge text-[10px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider">Discharge</span>}
                            </>
                          ) : (
                            <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider ${patient.status === 'Active' ? 'bg-success/10 text-success' : 'bg-warning/10 text-warning'}`}>
                              {patient.status === 'Active' ? 'ACTIVE' : 'PENDING'}
                            </span>
                          )}
                        </div>
                        <div className="flex items-center gap-3 text-sm text-subtext">
                          <span className="flex items-center gap-1 font-medium text-primary">
                            <Clock size={14} />
                            {hasAppointmentToday ? todaysApt.time : `Age: ${patient.age}`}
                          </span>
                          <span>•</span>
                          <span>{hasAppointmentToday ? todaysApt.type : `Last Visit: ${format(parse(patient.lastVisit, 'yyyy-MM-dd', new Date()), 'MMM d, yyyy')}`}</span>
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        onClick={(e) => { e.stopPropagation(); onViewProfile(patient); }}
                        className="border-2 border-border-base text-ink text-sm font-semibold px-4 py-2 rounded-lg whitespace-nowrap hover:bg-mist transition-colors"
                      >
                        View profile
                      </button>
                      <button
                        onClick={(e) => { e.stopPropagation(); onOpenNote(patient, hasAppointmentToday ? getNoteTypeFromAppointment(todaysApt.type) : 'Daily Note'); }}
                        className={`${colors.bg} text-white text-sm font-semibold px-4 py-2 rounded-lg whitespace-nowrap hover:opacity-90 transition-opacity`}
                      >
                        {hasAppointmentToday 
                          ? (todaysApt.type === 'Follow-up' ? `View daily note — ${format(parse(todaysApt.date, 'yyyy-MM-dd', new Date()), 'MMM d')}` : getAppointmentActionLabel(todaysApt.type))
                          : `View daily note — ${format(parse(patient.lastVisit, 'yyyy-MM-dd', new Date()), 'MMM d')}`}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        ))}
      </div>
      <div className="flex flex-col items-center py-2 px-1 bg-mist/50 rounded-xl border border-border-base fixed right-8 top-32 shrink-0 z-10">
        {letters.map((letter) => {
          const hasPatients = grouped.some(([l]) => l === letter);
          return (
            <button
              key={letter}
              onClick={() => scrollToLetter(letter)}
              className={`w-7 h-7 flex items-center justify-center text-xs font-bold rounded transition-all ${hasPatients ? 'text-primary hover:bg-primary/20 hover:scale-110' : 'text-subtext/40 cursor-default'}`}
            >
              {letter}
            </button>
          );
        })}
      </div>
    </div>
  );
}

function ListView({ 
  appointments, 
  onOpenNote, 
  onViewProfile,
  patients 
}: { 
  appointments: Appointment[], 
  onOpenNote: (p: Patient, noteType: string) => void, 
  onViewProfile: (p: Patient) => void,
  patients: Patient[] 
}) {
  const grouped = useMemo(() => {
    const sorted = [...appointments].sort((a, b) => a.patientName.localeCompare(b.patientName));
    const groups: Record<string, Appointment[]> = {};
    for (const apt of sorted) {
      const letter = apt.patientName[0]?.toUpperCase() || '#';
      if (!groups[letter]) groups[letter] = [];
      groups[letter].push(apt);
    }
    return Object.entries(groups).sort(([a], [b]) => a.localeCompare(b));
  }, [appointments]);

  const letters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');

  const scrollToLetter = (letter: string) => {
    const el = document.getElementById(`letter-${letter}`);
    el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <div className="flex gap-6 relative">
      <div className="flex-1 space-y-6 overflow-y-auto">
        {grouped.map(([letter, apts]) => (
          <div key={letter} id={`letter-${letter}`} className="scroll-mt-4">
            <div className="flex items-center gap-3 mb-3">
              <div className="w-10 h-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center text-lg font-bold">
                {letter}
              </div>
              <div className="h-px flex-1 bg-border-base" />
            </div>
            <div className="space-y-4">
              {apts.map((apt) => {
                const colors = getAppointmentColorClasses(apt.type);
                const patient = patients.find(p => p.name === apt.patientName) || patients[0];
                return (
                  <div 
                    key={apt.id} 
                    onClick={() => onOpenNote(patient, getNoteTypeFromAppointment(apt.type))}
                    className={`group relative bg-white border border-border-base border-l-4 rounded-xl shadow-sm p-4 flex items-center justify-between cursor-pointer transition-all overflow-hidden hover:shadow-md ${apt.type === 'New Patient' ? 'border-l-success' : apt.type === 'Follow-up' ? 'border-l-primary' : apt.type === 'Re-evaluation' ? 'border-l-warning' : 'border-l-discharge'}`}
                  >
                    <div className="flex items-center gap-4">
                      <div className={`w-12 h-12 rounded-full flex items-center justify-center ${colors.bgMuted}`}>
                        <User size={24} />
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <h3 className="font-bold text-lg">{apt.patientName}</h3>
                          {apt.type === 'New Patient' && (
                            <span className="bg-success/10 text-success text-[10px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider">New</span>
                          )}
                          {apt.type === 'Re-evaluation' && (
                            <span className="bg-warning/10 text-warning text-[10px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider">Re-eval</span>
                          )}
                          {apt.type === 'Discharge' && (
                            <span className="bg-discharge/10 text-discharge text-[10px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider">Discharge</span>
                          )}
                        </div>
                        <div className="flex items-center gap-3 text-sm text-subtext">
                          <span className="flex items-center gap-1 font-medium text-primary">
                            <Clock size={14} />
                            {apt.time}
                          </span>
                          <span>•</span>
                          <span>{apt.type}</span>
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        onClick={(e) => { e.stopPropagation(); onViewProfile(patient); }}
                        className="border-2 border-border-base text-ink text-sm font-semibold px-4 py-2 rounded-lg whitespace-nowrap hover:bg-mist transition-colors"
                      >
                        View profile
                      </button>
                      <button
                        onClick={(e) => { e.stopPropagation(); onOpenNote(patient, getNoteTypeFromAppointment(apt.type)); }}
                        className={`${colors.bg} text-white text-sm font-semibold px-4 py-2 rounded-lg whitespace-nowrap hover:opacity-90 transition-opacity`}
                      >
                        {apt.type === 'Follow-up' 
                          ? `View daily note — ${format(parse(apt.date, 'yyyy-MM-dd', new Date()), 'MMM d')}` 
                          : getAppointmentActionLabel(apt.type)}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        ))}
      </div>
      <div className="flex flex-col items-center py-2 px-1 bg-mist/50 rounded-xl border border-border-base fixed right-8 top-32 shrink-0 z-10">
        {letters.map((letter) => {
          const hasPatients = grouped.some(([l]) => l === letter);
          return (
            <button
              key={letter}
              onClick={() => scrollToLetter(letter)}
              className={`w-7 h-7 flex items-center justify-center text-xs font-bold rounded transition-all ${
                hasPatients 
                  ? 'text-primary hover:bg-primary/20 hover:scale-110' 
                  : 'text-subtext/40 cursor-default'
              }`}
            >
              {letter}
            </button>
          );
        })}
      </div>
    </div>
  );
}

function CalendarUI({ 
  view, 
  setView, 
  currentDate, 
  setCurrentDate, 
  appointments,
  onAppointmentClick,
  onViewProfile
}: { 
  view: CalendarView, 
  setView: (v: CalendarView) => void, 
  currentDate: Date, 
  setCurrentDate: (d: Date) => void,
  appointments: Appointment[],
  onAppointmentClick: (apt: Appointment) => void,
  onViewProfile: (apt: Appointment) => void
}) {
  const handlePrev = () => {
    if (view === 'month') setCurrentDate(subMonths(currentDate, 1));
    if (view === 'week') setCurrentDate(subWeeks(currentDate, 1));
    if (view === 'day') setCurrentDate(subDays(currentDate, 1));
  };

  const handleNext = () => {
    if (view === 'month') setCurrentDate(addMonths(currentDate, 1));
    if (view === 'week') setCurrentDate(addWeeks(currentDate, 1));
    if (view === 'day') setCurrentDate(addDays(currentDate, 1));
  };

  const title = useMemo(() => {
    if (view === 'month') return format(currentDate, 'MMMM yyyy');
    if (view === 'week') {
      const start = startOfWeek(currentDate);
      const end = endOfWeek(currentDate);
      return `${format(start, 'MMM d')} - ${format(end, 'MMM d, yyyy')}`;
    }
    return format(currentDate, 'MMMM d, yyyy');
  }, [view, currentDate]);

  return (
    <div className="bg-white border border-border-base rounded-2xl shadow-sm overflow-hidden flex flex-col h-[700px]">
      {/* Calendar Header */}
      <div className="p-4 border-b border-border-base flex items-center justify-between bg-mist/30">
        <div className="flex items-center gap-4">
          <h2 className="text-lg font-bold min-w-[200px]">{title}</h2>
          <div className="flex items-center bg-white border border-border-base rounded-lg overflow-hidden">
            <button onClick={handlePrev} className="p-2 hover:bg-mist transition-colors border-r border-border-base"><ChevronLeft size={18} /></button>
            <button onClick={() => setCurrentDate(new Date())} className="px-3 py-1 text-xs font-bold hover:bg-mist transition-colors border-r border-border-base uppercase tracking-wider">Today</button>
            <button onClick={handleNext} className="p-2 hover:bg-mist transition-colors"><ChevronRight size={18} /></button>
          </div>
        </div>

        <div className="flex bg-white p-1 rounded-xl border border-border-base">
          {(['day', 'week', 'month'] as const).map((v) => (
            <button 
              key={v}
              onClick={() => setView(v)}
              className={`px-4 py-1.5 rounded-lg text-xs font-bold uppercase tracking-wider transition-all ${
                view === v 
                  ? 'bg-primary text-white shadow-sm' 
                  : 'text-subtext hover:text-ink'
              }`}
            >
              {v}
            </button>
          ))}
        </div>
      </div>

      {/* Calendar Body */}
      <div className="flex-1 overflow-y-auto">
        {view === 'month' && (
          <MonthView 
            currentDate={currentDate} 
            appointments={appointments} 
            onAppointmentClick={onAppointmentClick}
            onViewProfile={onViewProfile}
            onDayClick={(day) => {
              setCurrentDate(day);
              setView('day');
            }}
          />
        )}
        {view === 'week' && (
          <WeekView 
            currentDate={currentDate} 
            appointments={appointments} 
            onAppointmentClick={onAppointmentClick}
            onViewProfile={onViewProfile}
          />
        )}
        {view === 'day' && (
          <DayView 
            currentDate={currentDate} 
            appointments={appointments} 
            onAppointmentClick={onAppointmentClick}
            onViewProfile={onViewProfile}
          />
        )}
      </div>
    </div>
  );
}

function MonthView({ currentDate, appointments, onAppointmentClick, onViewProfile, onDayClick }: { currentDate: Date, appointments: Appointment[], onAppointmentClick: (apt: Appointment) => void, onViewProfile: (apt: Appointment) => void, onDayClick: (day: Date) => void }) {
  const monthStart = startOfMonth(currentDate);
  const monthEnd = endOfMonth(monthStart);
  const startDate = startOfWeek(monthStart);
  const endDate = endOfWeek(monthEnd);

  const days = eachDayOfInterval({ start: startDate, end: endDate });

  return (
    <div className="grid grid-cols-7 h-full">
      {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(day => (
        <div key={day} className="p-3 text-center text-[10px] font-bold uppercase tracking-widest text-subtext border-b border-r border-border-base bg-mist/10">
          {day}
        </div>
      ))}
      {days.map((day, i) => {
        const dayApts = appointments.filter(a => a.date === format(day, 'yyyy-MM-dd'));
        return (
          <div 
            key={day.toString()} 
            className={`min-h-[120px] p-2 border-b border-r border-border-base transition-colors ${
              !isSameMonth(day, monthStart) ? 'bg-mist/20 opacity-50' : 'bg-white'
            } ${isToday(day) ? 'bg-primary/5' : ''}`}
          >
            <button
              onClick={() => onDayClick(day)}
              className={`text-sm font-bold mb-2 w-7 h-7 flex items-center justify-center rounded-full cursor-pointer transition-colors ${
                isToday(day) 
                  ? 'bg-primary text-white hover:ring-2 hover:ring-primary/40 hover:ring-offset-1' 
                  : 'text-ink hover:bg-primary/20 hover:text-primary'
              }`}
            >
              {format(day, 'd')}
            </button>
            <div className="space-y-1 overflow-hidden flex flex-col min-h-0">
              {dayApts.slice(0, 3).map(apt => {
                const colors = getAppointmentColorClasses(apt.type);
                return (
                  <div 
                    key={apt.id}
                    className={`group relative w-full text-left text-[10px] p-1 rounded font-medium truncate transition-colors overflow-hidden shrink-0 ${colors.bgMuted} hover:opacity-95`}
                  >
                    <span className="group-hover:opacity-0 transition-opacity block">{apt.time} {apt.patientName}</span>
                    <div className={`absolute inset-0 flex gap-1 items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity rounded px-2`}>
                      <button
                        onClick={(e) => { e.stopPropagation(); onViewProfile(apt); }}
                        className={`flex-1 min-w-0 py-1.5 rounded ${colors.bg} text-white text-xs font-semibold truncate hover:opacity-90`}
                      >
                        Profile
                      </button>
                      <button
                        onClick={(e) => { e.stopPropagation(); onAppointmentClick(apt); }}
                        className={`flex-1 min-w-0 py-1.5 rounded ${colors.bgHover} text-white text-xs font-semibold truncate hover:opacity-90`}
                      >
                        {getAppointmentActionShortLabel(apt.type)}
                      </button>
                    </div>
                  </div>
                );
              })}
              {dayApts.length > 3 && (
                <div className="text-[10px] text-subtext font-medium pl-1">
                  + {dayApts.length - 3} more
                </div>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}

function WeekView({ currentDate, appointments, onAppointmentClick, onViewProfile }: { currentDate: Date, appointments: Appointment[], onAppointmentClick: (apt: Appointment) => void, onViewProfile: (apt: Appointment) => void }) {
  const startDate = startOfWeek(currentDate);
  const days = eachDayOfInterval({ start: startDate, end: endOfWeek(currentDate) });
  const hours = eachHourOfInterval({
    start: startOfDay(currentDate).setHours(8),
    end: startOfDay(currentDate).setHours(18)
  });

  return (
    <div className="flex flex-col h-full min-w-[800px]">
      <div className="flex border-b border-border-base sticky top-0 bg-white z-10">
        <div className="w-20 border-r border-border-base" />
        {days.map(day => (
          <div key={day.toString()} className={`flex-1 p-3 text-center border-r border-border-base ${isToday(day) ? 'bg-primary/5' : ''}`}>
            <p className="text-[10px] font-bold uppercase tracking-widest text-subtext mb-1">{format(day, 'EEE')}</p>
            <p className={`text-lg font-bold inline-block w-8 h-8 leading-8 rounded-full ${isToday(day) ? 'bg-primary text-white' : ''}`}>
              {format(day, 'd')}
            </p>
          </div>
        ))}
      </div>
      <div className="flex-1 relative">
        {hours.map(hour => {
          const maxAptsInHour = Math.max(1, ...days.map(day =>
            appointments.filter(a => a.date === format(day, 'yyyy-MM-dd') && appointmentMatchesHour(a.time, hour)).length
          ));
          const rowMinHeight = Math.max(80, 48 + maxAptsInHour * 44);
          return (
          <div key={hour.toString()} className="flex border-b border-border-base shrink-0" style={{ minHeight: rowMinHeight }}>
            <div className="w-20 p-2 text-[10px] font-bold text-subtext text-right uppercase border-r border-border-base bg-mist/5 shrink-0">
              {format(hour, 'h aa')}
            </div>
            {days.map(day => {
              const hourApts = appointments.filter(a => {
                const aptDate = a.date === format(day, 'yyyy-MM-dd');
                return aptDate && appointmentMatchesHour(a.time, hour);
              });
              return (
                <div key={day.toString()} className="flex-1 border-r border-border-base p-1 relative flex flex-col gap-1 overflow-visible min-w-0">
                  {hourApts.map(apt => {
                    const colors = getAppointmentColorClasses(apt.type);
                    return (
                      <div 
                        key={apt.id}
                        className={`group relative w-full shrink-0 p-2 rounded-lg ${colors.bg} text-white text-xs font-bold shadow-sm transition-all text-left overflow-hidden`}
                      >
                        <div className="group-hover:opacity-0 transition-opacity">
                          <div className="flex items-center justify-between mb-1">
                            <span>{apt.time}</span>
                            {apt.type === 'New Patient' && <span className="bg-white/20 px-1 rounded text-[8px]">NEW</span>}
                            {apt.type === 'Re-evaluation' && <span className="bg-white/20 px-1 rounded text-[8px]">RE-EVAL</span>}
                            {apt.type === 'Discharge' && <span className="bg-white/20 px-1 rounded text-[8px]">DISCHARGE</span>}
                          </div>
                          <div className="truncate">{apt.patientName}</div>
                        </div>
                        <div className={`absolute inset-0 flex gap-1 items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity rounded-lg px-2 py-1`}>
                          <button
                            onClick={(e) => { e.stopPropagation(); onViewProfile(apt); }}
                            className={`flex-1 min-w-0 py-1 rounded bg-white/20 text-white text-[9px] font-semibold hover:bg-white/30 transition-colors`}
                          >
                            Profile
                          </button>
                          <button
                            onClick={(e) => { e.stopPropagation(); onAppointmentClick(apt); }}
                            className={`flex-1 min-w-0 py-1 rounded ${colors.bgHover} text-white text-[9px] font-semibold hover:opacity-90 transition-opacity truncate`}
                          >
                            {getAppointmentActionShortLabel(apt.type)}
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              );
            })}
          </div>
        );
        })}
      </div>
    </div>
  );
}

function DayView({ currentDate, appointments, onAppointmentClick, onViewProfile }: { currentDate: Date, appointments: Appointment[], onAppointmentClick: (apt: Appointment) => void, onViewProfile: (apt: Appointment) => void }) {
  const hours = eachHourOfInterval({
    start: startOfDay(currentDate).setHours(8),
    end: startOfDay(currentDate).setHours(18)
  });

  return (
    <div className="flex flex-col h-full">
      {hours.map(hour => {
        const hourApts = appointments.filter(a => {
          const aptDate = a.date === format(currentDate, 'yyyy-MM-dd');
          return aptDate && appointmentMatchesHour(a.time, hour);
        });
        const minRowHeight = Math.max(100, 60 + hourApts.length * 88);
        return (
          <div key={hour.toString()} className="flex border-b border-border-base shrink-0" style={{ minHeight: minRowHeight }}>
            <div className="w-24 p-4 text-xs font-bold text-subtext text-right uppercase border-r border-border-base bg-mist/5 shrink-0">
              {format(hour, 'h:mm aa')}
            </div>
            <div className="flex-1 p-4 flex flex-col gap-3 min-w-0">
              {hourApts.map(apt => {
                const colors = getAppointmentColorClasses(apt.type);
                return (
                  <div 
                    key={apt.id}
                    onClick={() => onAppointmentClick(apt)}
                    className={`group relative bg-white border border-border-base border-l-4 rounded-xl shadow-sm p-4 flex items-center justify-between cursor-pointer transition-all overflow-hidden hover:shadow-md ${apt.type === 'New Patient' ? 'border-l-success' : apt.type === 'Follow-up' ? 'border-l-primary' : apt.type === 'Re-evaluation' ? 'border-l-warning' : 'border-l-discharge'}`}
                  >
                    <div className="flex items-center gap-4">
                      <div className={`w-10 h-10 rounded-full flex items-center justify-center ${colors.bgMuted}`}>
                        <User size={20} />
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <h4 className="font-bold">{apt.patientName}</h4>
                          {apt.type === 'New Patient' && (
                            <span className="bg-success/10 text-success text-[10px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider">New</span>
                          )}
                          {apt.type === 'Re-evaluation' && (
                            <span className="bg-warning/10 text-warning text-[10px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider">Re-eval</span>
                          )}
                          {apt.type === 'Discharge' && (
                            <span className="bg-discharge/10 text-discharge text-[10px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider">Discharge</span>
                          )}
                        </div>
                        <p className="text-xs text-subtext">{apt.time} • {apt.type}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        onClick={(e) => { e.stopPropagation(); onViewProfile(apt); }}
                        className="border-2 border-border-base text-ink text-sm font-semibold px-4 py-2 rounded-lg whitespace-nowrap hover:bg-mist transition-colors"
                      >
                        View profile
                      </button>
                      <button
                        onClick={(e) => { e.stopPropagation(); onAppointmentClick(apt); }}
                        className={`${colors.bg} text-white text-sm font-semibold px-4 py-2 rounded-lg whitespace-nowrap hover:opacity-90 transition-opacity`}
                      >
                        {apt.type === 'Follow-up' 
                          ? `View daily note — ${format(parse(apt.date, 'yyyy-MM-dd', new Date()), 'MMM d')}` 
                          : getAppointmentActionLabel(apt.type)}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        );
      })}
    </div>
  );
}

function PatientProfileView({ patient, onBack, onOpenNote }: { patient: Patient; onBack: () => void; onOpenNote: (p: Patient, noteType: 'Daily Note' | 'Initial Eval' | 'Re-eval' | 'Discharge') => void }) {
  return (
    <div className="space-y-6">
      <button 
        onClick={onBack}
        className="flex items-center gap-2 text-primary font-semibold hover:underline"
      >
        <ChevronLeft size={20} />
        Back
      </button>
      <div className="bg-white border border-border-base rounded-xl shadow-sm overflow-hidden">
        <div className="p-6 border-b border-border-base bg-mist/30">
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 rounded-full bg-primary/10 text-primary flex items-center justify-center">
              <User size={32} />
            </div>
            <div>
              <h1 className="text-2xl font-bold">{patient.name}</h1>
              <div className="flex items-center gap-3 mt-1 text-sm text-subtext">
                <span>Age {patient.age}</span>
                <span>•</span>
                <span className={patient.status === 'Active' ? 'text-success font-medium' : 'text-warning font-medium'}>{patient.status}</span>
                {patient.case && <><span>•</span><span>Case {patient.case}</span></>}
              </div>
            </div>
          </div>
        </div>
        <div className="p-6 space-y-4">
          {patient.diagnosis && (
            <div>
              <h3 className="text-sm font-bold text-subtext uppercase tracking-wider mb-1">Diagnosis</h3>
              <p className="text-lg">{patient.diagnosis}</p>
            </div>
          )}
          {patient.insurance && (
            <div>
              <h3 className="text-sm font-bold text-subtext uppercase tracking-wider mb-1">Insurance</h3>
              <p>{patient.insurance}</p>
            </div>
          )}
          <div>
            <h3 className="text-sm font-bold text-subtext uppercase tracking-wider mb-1">Last Visit</h3>
            <p>{format(parse(patient.lastVisit, 'yyyy-MM-dd', new Date()), 'MMMM d, yyyy')}</p>
          </div>
        </div>
        <div className="p-6 border-t border-border-base flex gap-3">
          <button
            onClick={() => onOpenNote(patient, 'Daily Note')}
            className="px-4 py-2 bg-primary text-white font-semibold rounded-lg hover:opacity-90 transition-opacity"
          >
            View daily note
          </button>
        </div>
      </div>
    </div>
  );
}

// Initial Evaluation view – app design language, collapsible sidebar, scroll-to sections
function InitialEvalView(props: {
  patient: Patient;
  onBack: () => void;
  entryDate: Date;
  setEntryDate: (d: Date) => void;
  timeIn: string;
  setTimeIn: (v: string) => void;
  timeOut: string;
  setTimeOut: (v: string) => void;
  vitals: { bloodPressure?: string; heartRate?: number; oxygenSaturation?: number; respiratoryRate?: number; temperature?: number; weight?: number; height?: number };
  setVitals: (v: { bloodPressure?: string; heartRate?: number; oxygenSaturation?: number; respiratoryRate?: number; temperature?: number; weight?: number; height?: number }) => void;
  activeNavSection: string;
  setActiveNavSection: (v: string) => void;
  soapSubpage: 'subjective' | 'objective' | 'billing';
  setSoapSubpage: (v: 'subjective' | 'objective' | 'billing') => void;
  isPhrasesOpen: boolean;
  setIsPhrasesOpen: (v: boolean) => void;
  chiefComplaint: string; setChiefComplaint: (v: string) => void;
  onsetDate: string; setOnsetDate: (v: string) => void;
  typeOfInjury: string; setTypeOfInjury: (v: string) => void;
  specificInjury: string; setSpecificInjury: (v: string) => void;
  additionalInjuryDetails: string; setAdditionalInjuryDetails: (v: string) => void;
  surgeryDate: string; setSurgeryDate: (v: string) => void;
  surgeryType: string; setSurgeryType: (v: string) => void;
  occupation: string; setOccupation: (v: string) => void;
  treatmentsRelated: Array<{ id: string; treatmentType: string; when: string; duration: string; response: string }>; setTreatmentsRelated: (v: any) => void;
  diagnosticImagingEntries?: Array<{ id: string; type: string; date: string; results: string }>; setDiagnosticImagingEntries?: (v: any) => void;
  surgeryRelatedEntries?: Array<{ id: string; type: string; date: string; outcome: string }>; setSurgeryRelatedEntries?: (v: any) => void;
  medicalConditions: Array<{ id: string; medicalCondition: string; onset: string; currentStatus: string; precaution: string; contraindication: string }>; setMedicalConditions: (v: Array<{ id: string; medicalCondition: string; onset: string; currentStatus: string; precaution: string; contraindication: string }>) => void;
  medications: Array<{ id: string; medication: string; dosage: string; frequency: string; routeOfAdministration: string }>; setMedications: (v: Array<{ id: string; medication: string; dosage: string; frequency: string; routeOfAdministration: string }>) => void;
  surgeryHistory: Array<{ id: string; surgery: string; date: string; outcome: string; status: string }>; setSurgeryHistory: (v: Array<{ id: string; surgery: string; date: string; outcome: string; status: string }>) => void;
  painAreas: Array<{ id: string; area: string; current: string; best: string; worst: string }>; setPainAreas: (v: Array<{ id: string; area: string; current: string; best: string; worst: string }>) => void;
  painDescriptions: Array<{ id: string; area: string; activityTime: string; symptoms: string; description: string }>; setPainDescriptions: (v: Array<{ id: string; area: string; activityTime: string; symptoms: string; description: string }>) => void;
  functionalActivities: Array<{ id: string; functionalActivity: string; statusDifficulty: string; assistance: string; patientGoal: boolean; level: string }>; setFunctionalActivities: (v: Array<{ id: string; functionalActivity: string; statusDifficulty: string; assistance: string; patientGoal: boolean; level: string }>) => void;
  functionalRestrictions: string; setFunctionalRestrictions: (v: string) => void;
  lastDateWorked: string; setLastDateWorked: (v: string) => void;
  observation: string; setObservation: (v: string) => void;
  rangeOfMotion: string; setRangeOfMotion: (v: string) => void;
  aromEntries: Array<{ id: string; motion: string; right: string; rightGrossStrength: string; left: string; leftGrossStrength: string; units: string }>; setAromEntries: (v: any) => void;
  aromComments?: string; setAromComments?: (v: string) => void;
  promEntries: Array<{ id: string; motion: string; right: string; rightGrossStrength: string; left: string; leftGrossStrength: string; units: string }>; setPromEntries: (v: any) => void;
  promComments?: string; setPromComments?: (v: string) => void;
  girthEntries: Array<{ id: string; measurement: string; left: string; right: string; units: string }>; setGirthEntries: (v: any) => void;
  girthComments?: string; setGirthComments?: (v: string) => void;
  muscleTestingEntries: Array<{ id: string; muscle: string; rightGrade: string; leftGrade: string; comments: string }>; setMuscleTestingEntries: (v: any) => void;
  specialTestsEntries: Array<{ id: string; testName: string; rightResult: string; leftResult: string; comments: string }>; setSpecialTestsEntries: (v: any) => void;
  myotomesEntries: Array<{ id: string; myotome: string; right: string; left: string; comments: string }>; setMyotomesEntries: (v: any) => void;
  dermatomesEntries: Array<{ id: string; dermatome: string; right: string; left: string; comments: string }>; setDermatomesEntries: (v: any) => void;
  reflexesEntries: Array<{ id: string; reflexName: string; right: string; left: string; comments: string }>; setReflexesEntries: (v: any) => void;
  neurologicalTesting: string; setNeurologicalTesting: (v: string) => void;
  functionalTesting: string; setFunctionalTesting: (v: string) => void;
  currentFunctionalLimitations: string; setCurrentFunctionalLimitations: (v: string) => void;
  objectiveTreatments: Array<{ id: string; cptCode: string; description: string; units: number; time?: number }>; setObjectiveTreatments: (v: Array<{ id: string; cptCode: string; description: string; units: number; time?: number }>) => void;
  patientResponseToTreatment: string; setPatientResponseToTreatment: (v: string) => void;
  assessmentEntries: Array<{ id: string; text: string }>; setAssessmentEntries: (v: Array<{ id: string; text: string }>) => void;
  problems: Array<{ id: string; icdCode: string; description: string }>; setProblems: (v: Array<{ id: string; icdCode: string; description: string }>) => void;
  problemListSearch?: string; setProblemListSearch?: (v: string) => void;
  problemListComments?: string; setProblemListComments?: (v: string) => void;
  assessmentEntriesComments?: string; setAssessmentEntriesComments?: (v: string) => void;
  goals: Array<{ id: string; text: string; type: 'short-term' | 'long-term' }>; setGoals: (v: Array<{ id: string; text: string; type: 'short-term' | 'long-term' }>) => void;
  overallAssessment: string; setOverallAssessment: (v: string) => void;
  potentialToReachGoals: string; setPotentialToReachGoals: (v: string) => void;
  treatmentPlan: string; setTreatmentPlan: (v: string) => void;
  frequency: string; setFrequency: (v: string) => void;
  duration: string; setDuration: (v: string) => void;
  recommendPT: boolean; setRecommendPT: (v: boolean) => void;
  otherRecommendations: Array<{ id: string; text: string }>; setOtherRecommendations: (v: Array<{ id: string; text: string }>) => void;
  billingCharges?: Array<{ code: string; description: string; units: number; time: number }>;
  setBillingCharges?: (v: Array<{ code: string; description: string; units: number; time: number }>) => void;
  onAutoPopulateFromIntake?: (template: SubjectiveTemplate) => void;
  onSaveDocument?: () => void;
  [key: string]: any;
}) {
  const { patient, onBack, entryDate, setEntryDate, timeIn, setTimeIn, timeOut, setTimeOut, vitals, setVitals, activeNavSection, setActiveNavSection, soapSubpage, setSoapSubpage, isPhrasesOpen, setIsPhrasesOpen, onAutoPopulateFromIntake, onSaveDocument } = props;
  const intakeFileInputRef = useRef<HTMLInputElement>(null);
  const [openGroups, setOpenGroups] = useState<Set<string>>(() => new Set(['subjective', 'objective', 'assessment', 'plan']));
  const [isSidebarVisible, setIsSidebarVisible] = useState(true);
  const [aromSearch, setAromSearch] = useState('');
  const [promSearch, setPromSearch] = useState('');
  const [girthSearch, setGirthSearch] = useState('');
  const [muscleSearch, setMuscleSearch] = useState('');
  const [specialTestsSearch, setSpecialTestsSearch] = useState('');
  const [myotomesSearch, setMyotomesSearch] = useState('');
  const [dermatomesSearch, setDermatomesSearch] = useState('');
  const [reflexesSearch, setReflexesSearch] = useState('');
  const [newGoalText, setNewGoalText] = useState('');
  const [newGoalType, setNewGoalType] = useState<'short-term' | 'long-term'>('short-term');
  const toggleGroup = (id: string) => setOpenGroups(prev => {
    const next = new Set(prev);
    if (next.has(id)) next.delete(id); else next.add(id);
    return next;
  });
  const objectiveSectionIds = new Set(['observation', 'functional-testing', 'treatments', 'goals', 'assessment', 'plan']);
  const billingSectionIds = new Set(['billing']);
  const scrollToSection = (id: string) => {
    setActiveNavSection(id);
    if (billingSectionIds.has(id)) {
      setSoapSubpage('billing');
      return;
    }
    if (objectiveSectionIds.has(id)) {
      setSoapSubpage('objective');
      return;
    }
    setSoapSubpage('subjective');
  };

  useEffect(() => {
    if (!activeNavSection) return;
    requestAnimationFrame(() => {
      document.getElementById(activeNavSection)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  }, [soapSubpage, activeNavSection]);
  type SidebarItem = { id: string; label: string; defaultChecked?: boolean };
  const sidebarGroups: { id: string; label: string; items: SidebarItem[] }[] = [
    { id: 'subjective', label: 'Subjective', items: [
      { id: 'current-condition', label: 'Current Condition' },
      { id: 'screening-depression', label: 'Depression' },
      { id: 'screening-social', label: 'Social Drivers of Health' },
      { id: 'screening-elder', label: 'Elder Maltreatment' },
      { id: 'screening-falls', label: 'Falls' },
      { id: 'screening-bmi', label: 'BMI' },
      { id: 'screening-urinary', label: 'Urinary Incontinence' },
      { id: 'screening-dementia', label: 'Dementia Assessment & Support' },
      { id: 'screening-diabetes', label: 'Diabetes' },
      { id: 'pain-history', label: 'Pain History', defaultChecked: true },
      { id: 'functional-status', label: 'Functional Status', defaultChecked: true },
      { id: 'medical-history', label: 'Medical History', defaultChecked: true },
    ]},
    { id: 'objective', label: 'Objective', items: [
      { id: 'observation', label: 'Observation' },
      { id: 'goals', label: 'Goals' },
      { id: 'assessment', label: 'Assessment' },
      { id: 'plan', label: 'Plan' },
    ]},
    { id: 'billing', label: 'Billing', items: [
      { id: 'billing', label: 'Charges' },
    ]},
  ];
  const initialSidebarChecks = Object.fromEntries(
    sidebarGroups.flatMap((group) => group.items.map((item) => [item.id, !!item.defaultChecked]))
  ) as Record<string, boolean>;
  const [sidebarChecks, setSidebarChecks] = useState<Record<string, boolean>>(() => initialSidebarChecks);
  const {
    chiefComplaint, setChiefComplaint,
    onsetDate, setOnsetDate,
    typeOfInjury, setTypeOfInjury,
    specificInjury, setSpecificInjury,
    additionalInjuryDetails, setAdditionalInjuryDetails,
    surgeryDate, setSurgeryDate,
    surgeryType, setSurgeryType,
    occupation, setOccupation,
    treatmentsRelated, setTreatmentsRelated,
    medicalConditions, setMedicalConditions,
    medications, setMedications,
    surgeryHistory, setSurgeryHistory,
    painAreas, setPainAreas,
    painDescriptions, setPainDescriptions,
    functionalActivities, setFunctionalActivities,
    functionalRestrictions, setFunctionalRestrictions,
    lastDateWorked, setLastDateWorked,
    observation, setObservation,
    rangeOfMotion, setRangeOfMotion,
    neurologicalTesting, setNeurologicalTesting,
    functionalTesting, setFunctionalTesting,
    currentFunctionalLimitations, setCurrentFunctionalLimitations,
    objectiveTreatments, setObjectiveTreatments,
    patientResponseToTreatment, setPatientResponseToTreatment,
    assessmentEntries, setAssessmentEntries,
    problems, setProblems,
    problemListSearch = '', setProblemListSearch = () => {},
    problemListComments = '', setProblemListComments = () => {},
    assessmentEntriesComments = '', setAssessmentEntriesComments = () => {},
    goals, setGoals,
    overallAssessment, setOverallAssessment,
    potentialToReachGoals, setPotentialToReachGoals,
    treatmentPlan, setTreatmentPlan,
    frequency, setFrequency,
    duration, setDuration,
    recommendPT, setRecommendPT,
    otherRecommendations, setOtherRecommendations,
    billingCharges = [], setBillingCharges = () => {},
    redFlagsPositive, setRedFlagsPositive, redFlagsTotal, setRedFlagsTotal,
    primaryPainLocation, setPrimaryPainLocation, secondaryPainLocations, setSecondaryPainLocations,
    radiationPattern, setRadiationPattern, currentPainIntensity, setCurrentPainIntensity,
    worstPainPastWeek, setWorstPainPastWeek, bestPainPastWeek, setBestPainPastWeek,
    averagePainIntensity, setAveragePainIntensity, progression, setProgression,
    previousEpisodes, setPreviousEpisodes, physicianRestrictions, setPhysicianRestrictions,
    additionalTherapistRestrictions, setAdditionalTherapistRestrictions,
    diagnosticImagingEntries = [], setDiagnosticImagingEntries = () => {},
    surgeryRelatedEntries = [], setSurgeryRelatedEntries = () => {},
    painCharacter, setPainCharacter, painFrequency, setPainFrequency, pain24hPattern, setPain24hPattern,
    aggravatingFactors, setAggravatingFactors, relievingFactors, setRelievingFactors,
    activityDurationBeforeSymptoms, setActivityDurationBeforeSymptoms,
    symptomDurationOnceTriggered, setSymptomDurationOnceTriggered,
    durationOfEpisodes, setDurationOfEpisodes,
    limitationSitting, setLimitationSitting, limitationStanding, setLimitationStanding,
    limitationWalking, setLimitationWalking, limitationLifting, setLimitationLifting,
    limitationStairs, setLimitationStairs, limitationOverhead, setLimitationOverhead,
    limitationBending, setLimitationBending, limitationSleeping, setLimitationSleeping,
    limitationDriving, setLimitationDriving, limitationSelfCare, setLimitationSelfCare,
    limitationHousehold, setLimitationHousehold, limitationWork, setLimitationWork,
    limitationRecreational, setLimitationRecreational,
    painMeds, setPainMeds, workStatus, setWorkStatus, hoursPerDay, setHoursPerDay,
    primaryJobDemands, setPrimaryJobDemands, weightLiftedRegularly, setWeightLiftedRegularly,
    workModifications, setWorkModifications,     returnToWorkGoal, setReturnToWorkGoal,
    workRestrictions, setWorkRestrictions,
    livingWith, setLivingWith, homeType, setHomeType, stairsInHome, setStairsInHome,
    bedroomLocation, setBedroomLocation, bathroomLocation, setBathroomLocation,
    supportSystem, setSupportSystem, assistiveDevices, setAssistiveDevices,
    barriersToTherapy, setBarriersToTherapy, patientShortTermGoals, setPatientShortTermGoals,
    patientLongTermGoals, setPatientLongTermGoals, patientTimelineExpectations, setPatientTimelineExpectations,
    patientMotivationLevel, setPatientMotivationLevel, patientUnderstanding, setPatientUnderstanding,
    priorPTExperience, setPriorPTExperience, plof, setPlof,
    depressionScreeningResult, setDepressionScreeningResult, phq2Interest, setPhq2Interest,
    phq2Hopeless, setPhq2Hopeless, fearAvoidance, setFearAvoidance,
    specialNeedsWorkLetter, setSpecialNeedsWorkLetter, specialNeedsAssistiveDevice, setSpecialNeedsAssistiveDevice,
    specialNeedsChildcare, setSpecialNeedsChildcare, specialNeedsFinancial, setSpecialNeedsFinancial,
    specialNeedsOther, setSpecialNeedsOther, specialNeedsTimeSensitive, setSpecialNeedsTimeSensitive,
    specialNeedsExerciseMods, setSpecialNeedsExerciseMods, specialNeedsTransportation, setSpecialNeedsTransportation,
    specialNeedsLanguage, setSpecialNeedsLanguage, adminNotes, setAdminNotes,
    depressionScreened, setDepressionScreened, depressionBipolar, setDepressionBipolar,
    socialDriversScreened, setSocialDriversScreened, socialDriversFood1, setSocialDriversFood1,
    socialDriversFood2, setSocialDriversFood2, socialDriversHousing, setSocialDriversHousing,
    socialDriversTransportation, setSocialDriversTransportation, socialDriversUtilities, setSocialDriversUtilities,
    socialDriversSafety, setSocialDriversSafety,
    elderMaltreatmentScreened, setElderMaltreatmentScreened, elderMaltreatmentQ1, setElderMaltreatmentQ1,
    elderMaltreatmentQ2, setElderMaltreatmentQ2, elderMaltreatmentQ3, setElderMaltreatmentQ3,
    elderMaltreatmentQ4, setElderMaltreatmentQ4, elderMaltreatmentQ5, setElderMaltreatmentQ5,
    depressionScreeningToolDescription, setDepressionScreeningToolDescription,
    socialDrivers18Plus, setSocialDrivers18Plus, socialDriversNotDocumented, setSocialDriversNotDocumented,
    socialDriversScreeningToolUsed, setSocialDriversScreeningToolUsed,
    socialDriversResults, setSocialDriversResults, socialDriversComments, setSocialDriversComments,
    elderMaltreatmentScreeningResults, setElderMaltreatmentScreeningResults,
    elderMaltreatmentScreeningToolDescription, setElderMaltreatmentScreeningToolDescription,
    elderMaltreatmentFollowUpPlan, setElderMaltreatmentFollowUpPlan,
    fallsTwoOrMore, setFallsTwoOrMore, fallsRiskAssessmentDone, setFallsRiskAssessmentDone,
    fallsPOCDone, setFallsPOCDone, fallsNotes, setFallsNotes,
    fallsReasonsNotCompleted, setFallsReasonsNotCompleted,
    urinaryScreeningResults, setUrinaryScreeningResults, urinaryAssessmentNotes, setUrinaryAssessmentNotes,
    dementiaAssessmentResults, setDementiaAssessmentResults, dementiaAdditionalNotes, setDementiaAdditionalNotes,
    diabetesAdditionalNotes, setDiabetesAdditionalNotes,
    painHistoryComments, setPainHistoryComments, functionalStatusComments, setFunctionalStatusComments,
    bmiHeight, setBmiHeight, bmiWeight, setBmiWeight,
    urinaryScreened, setUrinaryScreened, urinaryLeak, setUrinaryLeak, urinaryUrge, setUrinaryUrge,
    urinaryDayFrequency, setUrinaryDayFrequency, urinaryNightFrequency, setUrinaryNightFrequency,
    dementiaAssessed, setDementiaAssessed, dementiaMemory, setDementiaMemory, dementiaWords, setDementiaWords,
    dementiaDate, setDementiaDate, dementiaLocation, setDementiaLocation, dementiaDailyTasks, setDementiaDailyTasks,
    dementiaSupportPlan, setDementiaSupportPlan,
    diabetesHas, setDiabetesHas, diabetesType, setDiabetesType, diabetesStatus, setDiabetesStatus,
    diabetesOnset, setDiabetesOnset, diabetesMeds, setDiabetesMeds,
    aromEntries, setAromEntries, aromComments = '', setAromComments = () => {},
    promEntries, setPromEntries, promComments = '', setPromComments = () => {},
    girthEntries, setGirthEntries, girthComments = '', setGirthComments = () => {},
    muscleTestingEntries, setMuscleTestingEntries, specialTestsEntries, setSpecialTestsEntries,
    myotomesEntries, setMyotomesEntries, dermatomesEntries, setDermatomesEntries,
    reflexesEntries, setReflexesEntries, functionalScaleType, setFunctionalScaleType,
    functionalScaleScore, setFunctionalScaleScore,
  } = props;

  const toggleInArray = (arr: string[], setter: (v: string[]) => void, item: string) => {
    setter(arr.includes(item) ? arr.filter(x => x !== item) : [...arr, item]);
  };

  const addToList = <T extends { id: string }>(
    list: T[],
    setter: (v: T[]) => void,
    createNew: () => T
  ) => {
    setter([...list, createNew()]);
  };
  const removeFromList = <T extends { id: string }>(
    list: T[],
    setter: (v: T[]) => void,
    id: string
  ) => {
    setter(list.filter((item) => item.id !== id));
  };
  const updateInList = <T extends { id: string }>(
    list: T[],
    setter: (v: T[]) => void,
    id: string,
    updater: (item: T) => T
  ) => {
    setter(list.map((item) => (item.id === id ? updater(item) : item)));
  };

  const inputClass = 'input-field';
  const labelClass = 'label-text';
  const addBtnClass = 'inline-flex items-center gap-1.5 text-sm font-medium text-primary hover:text-primary/80 transition-colors';
  const hideInitialEvalContent = false;

  return (
    <div className="w-full">
      <div className="flex items-start mb-8 gap-6">
        <div className={isSidebarVisible ? 'min-w-0 w-[320px]' : 'w-0'} />
        <div className={isSidebarVisible ? 'flex-1' : 'flex-1 mx-auto max-w-[900px]'}>
          <div className="grid grid-cols-[1fr_auto_1fr] items-center mb-1">
            <button
              onClick={onBack}
              className="flex items-center gap-2 text-primary font-semibold hover:underline justify-self-start"
              style={isSidebarVisible ? { transform: 'translateX(140%)' } : { transform: 'translateX(-60%)' }}
            >
              <ChevronLeft size={18} />
              Back
            </button>
            <div className="flex items-baseline gap-2 flex-wrap justify-center justify-self-center">
              <h1 className="text-2xl font-bold">Initial Evaluation</h1>
              <span className="text-lg font-semibold text-ink">{patient.name}</span>
            </div>
            <div />
          </div>
          <div className="flex flex-wrap items-center gap-4 mt-2 text-sm justify-center">
            <span className="flex items-center gap-2">
              <span className="text-subtext">Date</span>
              <input type="date" value={format(entryDate, 'yyyy-MM-dd')} onChange={(e) => setEntryDate(new Date(e.target.value))} className={`${inputClass} w-36 h-9 py-1`} />
            </span>
            <span className="flex items-center gap-2">
              <span className="text-subtext">Time In</span>
              <input type="time" value={timeIn} onChange={(e) => setTimeIn(e.target.value)} className={`${inputClass} w-24 h-9 py-1`} placeholder="--:--" />
            </span>
            <span className="flex items-center gap-2">
              <span className="text-subtext">Time Out</span>
              <input type="time" value={timeOut} onChange={(e) => setTimeOut(e.target.value)} className={`${inputClass} w-24 h-9 py-1`} placeholder="--:--" />
            </span>
            <span className="flex items-center gap-2 flex-wrap">
              <span className="text-subtext">Vitals</span>
              <input type="text" value={vitals.bloodPressure || ''} onChange={(e) => setVitals({ ...vitals, bloodPressure: e.target.value })} className={`${inputClass} w-20 h-9 py-1`} placeholder="BP" />
              <input type="number" value={vitals.heartRate ?? ''} onChange={(e) => setVitals({ ...vitals, heartRate: e.target.value ? parseInt(e.target.value, 10) : undefined })} className={`${inputClass} w-14 h-9 py-1`} placeholder="HR" />
              <input type="number" value={vitals.respiratoryRate ?? ''} onChange={(e) => setVitals({ ...vitals, respiratoryRate: e.target.value ? parseInt(e.target.value, 10) : undefined })} className={`${inputClass} w-14 h-9 py-1`} placeholder="RR" />
              <input type="number" value={vitals.temperature ?? ''} onChange={(e) => setVitals({ ...vitals, temperature: e.target.value ? parseFloat(e.target.value) : undefined })} className={`${inputClass} w-14 h-9 py-1`} placeholder="Temp" />
              <input type="number" value={vitals.oxygenSaturation ?? ''} onChange={(e) => setVitals({ ...vitals, oxygenSaturation: e.target.value ? parseInt(e.target.value, 10) : undefined })} className={`${inputClass} w-14 h-9 py-1`} placeholder="O₂" />
              <input type="number" value={vitals.weight ?? ''} onChange={(e) => setVitals({ ...vitals, weight: e.target.value ? parseFloat(e.target.value) : undefined })} className={`${inputClass} w-16 h-9 py-1`} placeholder="Wt" />
              <input type="number" value={vitals.height ?? ''} onChange={(e) => setVitals({ ...vitals, height: e.target.value ? parseFloat(e.target.value) : undefined })} className={`${inputClass} w-16 h-9 py-1`} placeholder="Ht" />
            </span>
          </div>
        </div>
      </div>
      {/* Sidebar + Content */}
      <div className={`flex ${isSidebarVisible ? 'gap-8' : ''}`}>
        {!isSidebarVisible && (
          <div className="fixed left-0 top-24 h-[calc(100vh-6rem)] w-14 border-r border-border-base bg-white flex flex-col items-center py-4 z-20">
            <button
              type="button"
              onClick={() => setIsSidebarVisible(true)}
              className="w-9 h-9 flex items-center justify-center rounded-lg border border-border-base text-subtext hover:text-ink hover:bg-mist transition-colors"
              aria-label="Show Navigation"
            >
              <ChevronRight size={18} />
            </button>
          </div>
        )}
        <aside className={isSidebarVisible ? 'w-[346px] shrink-0' : 'w-0'}>
          {isSidebarVisible ? (
          <div
            className="card p-4 fixed top-16 z-10"
            style={{ width: '346px', left: '80px' }}
          >
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-semibold uppercase tracking-wider text-subtext">Navigation</span>
              </div>
              <div className="px-3 space-y-1">
                {sidebarGroups.map((g) => (
                  <div key={g.id}>
                    <button onClick={() => toggleGroup(g.id)} className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-sm font-semibold text-ink hover:bg-mist transition-colors">
                      <ChevronDown size={16} className={`transition-transform ${openGroups.has(g.id) ? '' : '-rotate-90'}`} />
                      {g.label}
                    </button>
                    {openGroups.has(g.id) && (
                      <div className="pl-6 space-y-2 mb-2">
                        {g.items.map((item) => (
                          <div key={item.id} className="flex items-center gap-2">
                            <input
                              type="checkbox"
                              checked={!!sidebarChecks[item.id]}
                              onChange={(e) =>
                                setSidebarChecks((prev) => ({ ...prev, [item.id]: e.target.checked }))
                              }
                              className="rounded border-border-base"
                            />
                            <button
                              type="button"
                              onClick={() => scrollToSection(item.id)}
                              className="text-left text-sm text-subtext hover:text-ink"
                            >
                              {item.label}
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
            <div className="border-t border-border-base mt-2 pt-3">
                  <button onClick={() => onSaveDocument?.()} className="w-full px-4 py-2.5 btn-primary">Save Document</button>
                </div>
              </div>
            </div>
          ) : null}
        </aside>
        <main className="flex-1 min-w-0">
          <div className="w-full max-w-none space-y-8">
            {hideInitialEvalContent ? null : (
              <>
              {soapSubpage === 'subjective' && (
                <>
      {/* Current Condition (tier1 only) */}
      <section id="current-condition" className="scroll-mt-6 card p-6">
        <div className="flex items-start justify-between gap-4 mb-4">
          <h3 className="text-sm font-bold uppercase tracking-wider text-primary">Subjective</h3>
        </div>
        <div className="space-y-6">
          <div className="flex items-center gap-2 p-3 border border-success/40 bg-success/5 rounded-lg text-success text-xs">
            <span className="inline-flex items-center justify-center w-4 h-4 rounded-full border border-success text-success">✓</span>
            <span className="font-semibold">RED FLAG SCREENING:</span>
            <span>{`${redFlagsPositive}/${redFlagsTotal}`}</span>
            <span>flags positive • Cleared for PT evaluation</span>
          </div>
          <div>
            <label className={labelClass}>Chief Complaint (Patient's Own Words) *</label>
            <textarea
              id="chief-complaint"
              value={chiefComplaint}
              onChange={(e) => setChiefComplaint(e.target.value)}
              className={`${inputClass} h-28 resize-none`}
              placeholder="Tell us more about when the pain/symptom started..."
            />
            <div className="flex items-center justify-between text-xs text-subtext italic mt-1">
              <span>Auto-populated from intake form (editable)</span>
              <span>{`${chiefComplaint.length}/500`}</span>
            </div>
          </div>
          <div className="space-y-3">
            <div className="text-sm font-semibold text-ink">Pain Location *</div>
            <div>
              <label className={labelClass}>Primary Location</label>
              <input type="text" value={primaryPainLocation} onChange={(e) => setPrimaryPainLocation(e.target.value)} className={inputClass} placeholder="e.g., L4-L5 lumbar spine" />
            </div>
            <div>
              <label className={labelClass}>Secondary Location(s)</label>
              <input type="text" value={secondaryPainLocations} onChange={(e) => setSecondaryPainLocations(e.target.value)} className={inputClass} placeholder="e.g., Cervical spine (compensatory tension)" />
            </div>
            <div>
              <label className={labelClass}>Radiation Pattern</label>
              <input type="text" value={radiationPattern} onChange={(e) => setRadiationPattern(e.target.value)} className={inputClass} placeholder="e.g., Right posterior leg following sciatic nerve distribution to lateral calf" />
            </div>
            <p className="text-xs text-subtext italic">Document pain location(s) and radiation pattern</p>
          </div>
          <div className="space-y-2">
            <div className="text-sm font-semibold text-ink">Current Pain Intensity Scales *</div>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div>
                <label className={labelClass}>Current Pain (0-10)</label>
                <input type="number" min={0} max={10} value={currentPainIntensity} onChange={(e) => setCurrentPainIntensity(e.target.value === '' ? '' : parseInt(e.target.value, 10))} className={inputClass} />
              </div>
              <div>
                <label className={labelClass}>Worst Pain - Past Week (0-10)</label>
                <input type="number" min={0} max={10} value={worstPainPastWeek} onChange={(e) => setWorstPainPastWeek(e.target.value === '' ? '' : parseInt(e.target.value, 10))} className={inputClass} />
              </div>
              <div>
                <label className={labelClass}>Best Pain - Past Week (0-10)</label>
                <input type="number" min={0} max={10} value={bestPainPastWeek} onChange={(e) => setBestPainPastWeek(e.target.value === '' ? '' : parseInt(e.target.value, 10))} className={inputClass} />
              </div>
              <div>
                <label className={labelClass}>Average</label>
                <input type="number" min={0} max={10} value={averagePainIntensity} onChange={(e) => setAveragePainIntensity(e.target.value === '' ? '' : parseInt(e.target.value, 10))} className={inputClass} />
              </div>
            </div>
            <p className="text-xs text-subtext italic">Auto-populated from intake form. Marked as baseline values</p>
          </div>
          <div className="space-y-3">
            <div className="text-sm font-semibold text-ink">History of Present Illness</div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className={labelClass}>Onset Date/Timeline</label>
                <input type="text" value={onsetDate} onChange={(e) => setOnsetDate(e.target.value)} className={inputClass} placeholder="e.g., 3 weeks ago" />
                <p className="text-xs text-subtext italic mt-1">Auto-populated from intake Step 1</p>
              </div>
              <div>
                <label className={labelClass}>Mechanism of Injury</label>
                <textarea value={typeOfInjury} onChange={(e) => setTypeOfInjury(e.target.value)} className={`${inputClass} h-20 resize-none`} placeholder="e.g., Lifting heavy box at work" />
                <p className="text-xs text-subtext italic mt-1">Auto-populated from intake Step 2</p>
              </div>
            </div>
            <div>
              <label className={labelClass}>Progression</label>
              <div className="flex flex-wrap gap-6 text-sm">
                {(['Improving', 'Stable', 'Worsening'] as const).map((opt) => (
                  <label key={opt} className="flex items-center gap-2">
                    <input type="radio" name="progression" value={opt.toLowerCase()} checked={progression === opt.toLowerCase()} onChange={() => setProgression(opt.toLowerCase() as typeof progression)} />
                    {opt}
                  </label>
                ))}
              </div>
            </div>
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={!!previousEpisodes} onChange={(e) => setPreviousEpisodes(e.target.checked ? 'yes' : '')} className="rounded" />
              Previous Episodes
            </label>
          </div>
          <div className="space-y-2">
            <div className="text-sm font-semibold text-ink">Physician Activity Restrictions</div>
            <div className="grid grid-cols-2 gap-3 text-sm">
              {[
                'No lifting over 10 lbs',
                'Avoid overhead work',
                'No high-impact activities',
                'No running/sports participation',
                'Avoid heavy pushing/pulling',
                'Modified work duties',
                'Other restrictions',
              ].map((opt) => (
                <label key={opt} className="flex items-center gap-2">
                  <input type="checkbox" checked={physicianRestrictions?.includes(opt)} onChange={() => toggleInArray(physicianRestrictions || [], setPhysicianRestrictions, opt)} className="rounded" />
                  {opt}
                </label>
              ))}
            </div>
            <p className="text-xs text-subtext italic">Auto-populated from intake Step 4</p>
          </div>
          <div>
            <label className={labelClass}>Additional Restrictions (therapist can add)</label>
            <textarea value={additionalTherapistRestrictions} onChange={(e) => setAdditionalTherapistRestrictions(e.target.value)} className={`${inputClass} h-20 resize-none`} placeholder="Add any additional restrictions..." />
          </div>
          <div className="border-t border-border-base pt-4 space-y-2">
            <div className="flex items-center justify-between">
              <div className="text-sm font-semibold text-ink">Diagnostic Imaging / Tests Completed</div>
              <button
                type="button"
                onClick={() => addToList(diagnosticImagingEntries, setDiagnosticImagingEntries, () => ({ id: crypto.randomUUID(), type: '', date: '', results: '' }))}
                className="px-3 py-1.5 text-xs font-medium border border-border-base rounded-full hover:bg-mist transition-colors"
              >
                + Add Imaging/Test
              </button>
            </div>
            <p className="text-xs text-subtext italic">Auto-populated from intake Step 3 (only checked items shown)</p>
            {diagnosticImagingEntries.length === 0 ? (
              <div className="bg-mist/30 rounded-lg p-3 text-xs text-subtext text-center">
                No imaging added yet
              </div>
            ) : (
              <div className="space-y-3">
                <div className="grid grid-cols-[1fr_1fr_2fr_auto] gap-3 text-xs font-semibold text-subtext">
                  <span>Type</span>
                  <span>Date</span>
                  <span>Results</span>
                  <span />
                </div>
                {diagnosticImagingEntries.map((item) => (
                  <div key={item.id} className="grid grid-cols-[1fr_1fr_2fr_auto] gap-3 items-center">
                    <select value={item.type} onChange={(e) => updateInList(diagnosticImagingEntries, setDiagnosticImagingEntries, item.id, (x) => ({ ...x, type: e.target.value }))} className={inputClass}>
                      <option value="">Select...</option>
                      <option value="X-ray">X-ray</option>
                      <option value="MRI">MRI</option>
                      <option value="CT">CT</option>
                      <option value="Ultrasound">Ultrasound</option>
                      <option value="Other">Other</option>
                    </select>
                    <div className="relative">
                      <input type="text" value={item.date} onChange={(e) => updateInList(diagnosticImagingEntries, setDiagnosticImagingEntries, item.id, (x) => ({ ...x, date: e.target.value }))} className={inputClass} placeholder="mm/dd/yyyy" />
                      <CalendarDays size={14} className="absolute right-2 top-1/2 -translate-y-1/2 text-subtext" />
                    </div>
                    <textarea value={item.results} onChange={(e) => updateInList(diagnosticImagingEntries, setDiagnosticImagingEntries, item.id, (x) => ({ ...x, results: e.target.value }))} className={`${inputClass} h-16 resize-none`} placeholder="Enter results..." />
                    <button type="button" onClick={() => removeFromList(diagnosticImagingEntries, setDiagnosticImagingEntries, item.id)} className="p-2 text-error hover:bg-error/5 rounded-lg" aria-label="Remove">
                      <Trash2 size={16} />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
          <div className="border-t border-border-base pt-4 space-y-2">
            <div className="flex items-center justify-between">
              <div className="text-sm font-semibold text-ink">Surgical History Related to Current Problem</div>
              <button
                type="button"
                onClick={() => addToList(surgeryRelatedEntries, setSurgeryRelatedEntries, () => ({ id: crypto.randomUUID(), type: '', date: '', outcome: '' }))}
                className="px-3 py-1.5 text-xs font-medium border border-border-base rounded-full hover:bg-mist transition-colors"
              >
                + Add Surgery
              </button>
            </div>
            <p className="text-xs text-subtext italic">Auto-populated if patient answered &quot;Yes&quot; to surgery question in Step 3</p>
            {surgeryRelatedEntries.length === 0 ? (
              <div className="bg-mist/30 rounded-lg p-3 text-xs text-subtext text-center">
                No related surgeries added yet
              </div>
            ) : (
              <div className="space-y-3">
                <div className="grid grid-cols-[1fr_1fr_2fr_auto] gap-3 text-xs font-semibold text-subtext">
                  <span>Type</span>
                  <span>Date</span>
                  <span>Outcome</span>
                  <span />
                </div>
                {surgeryRelatedEntries.map((item) => (
                  <div key={item.id} className="grid grid-cols-[1fr_1fr_2fr_auto] gap-3 items-center">
                    <input value={item.type} onChange={(e) => updateInList(surgeryRelatedEntries, setSurgeryRelatedEntries, item.id, (x) => ({ ...x, type: e.target.value }))} className={inputClass} placeholder="e.g., Lumbar fusion" />
                    <div className="relative">
                      <input type="text" value={item.date} onChange={(e) => updateInList(surgeryRelatedEntries, setSurgeryRelatedEntries, item.id, (x) => ({ ...x, date: e.target.value }))} className={inputClass} placeholder="mm/dd/yyyy" />
                      <CalendarDays size={14} className="absolute right-2 top-1/2 -translate-y-1/2 text-subtext" />
                    </div>
                    <textarea value={item.outcome} onChange={(e) => updateInList(surgeryRelatedEntries, setSurgeryRelatedEntries, item.id, (x) => ({ ...x, outcome: e.target.value }))} className={`${inputClass} h-16 resize-none`} placeholder="Therapist fills in outcome..." />
                    <button type="button" onClick={() => removeFromList(surgeryRelatedEntries, setSurgeryRelatedEntries, item.id)} className="p-2 text-error hover:bg-error/5 rounded-lg" aria-label="Remove">
                      <Trash2 size={16} />
                    </button>
                  </div>
                ))}
              </div>
            )}
            <p className="text-xs text-subtext italic">Note: Complete surgical history available in Medical History section</p>
          </div>
        </div>
      </section>

      {/* Pain History */}
      <section id="pain-history" className="scroll-mt-6 card p-6">
        <h3 className="text-sm font-bold uppercase tracking-wider text-primary mb-4">Pain History</h3>
        <div className="space-y-6">
          <DocumentListBlock
            label="Pain Area"
            emptyMessage="No items added yet. Click 'Add Items' to start documenting."
            items={painAreas}
            onAdd={() => addToList(painAreas, setPainAreas, () => ({ id: crypto.randomUUID(), area: '', current: '', best: '', worst: '' }))}
            renderItem={(item) => (
              <div key={item.id} className="grid grid-cols-[1fr_1fr_1fr_1fr_auto] gap-2 items-center">
                <input value={item.area} onChange={(e) => updateInList(painAreas, setPainAreas, item.id, (x) => ({ ...x, area: e.target.value }))} className={inputClass} placeholder="e.g., knee, lower back" />
                <input value={item.current || ''} onChange={(e) => updateInList(painAreas, setPainAreas, item.id, (x) => ({ ...x, current: e.target.value }))} className={inputClass} placeholder="e.g., 4/10" />
                <input value={item.best || ''} onChange={(e) => updateInList(painAreas, setPainAreas, item.id, (x) => ({ ...x, best: e.target.value }))} className={inputClass} placeholder="e.g., 5/10" />
                <input value={item.worst || ''} onChange={(e) => updateInList(painAreas, setPainAreas, item.id, (x) => ({ ...x, worst: e.target.value }))} className={inputClass} placeholder="e.g., 8/10" />
                <button type="button" onClick={() => removeFromList(painAreas, setPainAreas, item.id)} className="p-2 text-subtext hover:text-error rounded-lg hover:bg-error/5 transition-colors" aria-label="Remove"><Trash2 size={16} /></button>
              </div>
            )}
            headerRow={['Area', 'Current', 'Best', 'Worst']}
            buttons={['add', 'customize', 'copy', 'goal']}
            inputClass={inputClass}
            addBtnClass={addBtnClass}
          />
          <DocumentListBlock
            label="Pain Description"
            emptyMessage="No items added yet. Click 'Add Items' to start documenting."
            items={painDescriptions}
            onAdd={() => addToList(painDescriptions, setPainDescriptions, () => ({ id: crypto.randomUUID(), area: '', activityTime: '', symptoms: '', description: '' }))}
            renderItem={(item) => (
              <div key={item.id} className="grid grid-cols-[1fr_1fr_1fr_1fr_auto] gap-2 items-center">
                <input value={item.area || ''} onChange={(e) => updateInList(painDescriptions, setPainDescriptions, item.id, (x) => ({ ...x, area: e.target.value }))} className={inputClass} placeholder="e.g., lower back" />
                <input value={item.activityTime || ''} onChange={(e) => updateInList(painDescriptions, setPainDescriptions, item.id, (x) => ({ ...x, activityTime: e.target.value }))} className={inputClass} placeholder="e.g., Sitting for too long" />
                <input value={item.symptoms || ''} onChange={(e) => updateInList(painDescriptions, setPainDescriptions, item.id, (x) => ({ ...x, symptoms: e.target.value }))} className={inputClass} placeholder="e.g., sharp stabbing pain" />
                <input value={item.description || ''} onChange={(e) => updateInList(painDescriptions, setPainDescriptions, item.id, (x) => ({ ...x, description: e.target.value }))} className={inputClass} placeholder="e.g., sharp, stabbing, radiates" />
                <button type="button" onClick={() => removeFromList(painDescriptions, setPainDescriptions, item.id)} className="p-2 text-subtext hover:text-error rounded-lg hover:bg-error/5 transition-colors" aria-label="Remove"><Trash2 size={16} /></button>
              </div>
            )}
            headerRow={['Area', 'Activity / Time', 'Symptoms', 'Description']}
            buttons={['add', 'customize', 'copy', 'goal']}
            inputClass={inputClass}
            addBtnClass={addBtnClass}
          />
          <div><label className={labelClass}>Comments</label><textarea value={painHistoryComments} onChange={(e) => setPainHistoryComments(e.target.value)} className={`${inputClass} h-16 resize-none`} placeholder="Comments..." /></div>
        </div>
      </section>

      {/* Functional Status */}
      <section id="functional-status" className="scroll-mt-6 card p-6">
        <h3 className="text-sm font-bold uppercase tracking-wider text-primary mb-4">Functional Status</h3>
        <div className="space-y-6">
          <DocumentListBlock
            label="Functional Activity"
            emptyMessage="No items added yet. Click 'Add Items' to start documenting."
            items={functionalActivities}
            onAdd={() => addToList(functionalActivities, setFunctionalActivities, () => ({ id: crypto.randomUUID(), functionalActivity: '', statusDifficulty: '', assistance: '', patientGoal: false, level: 'Current' }))}
            renderItem={(item) => (
              <div key={item.id} className="grid grid-cols-[1fr_1fr_1fr_auto_1fr_auto] gap-2 items-center">
                <input value={item.functionalActivity || ''} onChange={(e) => updateInList(functionalActivities, setFunctionalActivities, item.id, (x) => ({ ...x, functionalActivity: e.target.value }))} className={inputClass} placeholder="e.g., putting on sock" />
                <input value={item.statusDifficulty || ''} onChange={(e) => updateInList(functionalActivities, setFunctionalActivities, item.id, (x) => ({ ...x, statusDifficulty: e.target.value }))} className={inputClass} placeholder="e.g., having trouble" />
                <input value={item.assistance || ''} onChange={(e) => updateInList(functionalActivities, setFunctionalActivities, item.id, (x) => ({ ...x, assistance: e.target.value }))} className={inputClass} placeholder="e.g., wife helps with" />
                <label className="flex items-center justify-center">
                  <input type="checkbox" checked={item.patientGoal || false} onChange={(e) => updateInList(functionalActivities, setFunctionalActivities, item.id, (x) => ({ ...x, patientGoal: e.target.checked }))} className="rounded" />
                </label>
                <select value={item.level || 'Current'} onChange={(e) => updateInList(functionalActivities, setFunctionalActivities, item.id, (x) => ({ ...x, level: e.target.value }))} className={inputClass}>
                  <option value="Current">Current</option>
                  <option value="Goal">Goal</option>
                </select>
                <button type="button" onClick={() => removeFromList(functionalActivities, setFunctionalActivities, item.id)} className="p-2 text-subtext hover:text-error rounded-lg hover:bg-error/5 transition-colors" aria-label="Remove"><Trash2 size={16} /></button>
              </div>
            )}
            headerRow={['Functional Activity', 'Status / Difficulty', 'Assistance', 'Patient Goal', 'Level']}
            headerGridClass="grid-cols-[1fr_1fr_1fr_auto_1fr_auto]"
            buttons={['add', 'customize', 'copy', 'goal']}
            inputClass={inputClass}
            addBtnClass={addBtnClass}
          />
          <div>
            <label className={labelClass}>Restrictions</label>
            <input type="text" value={functionalRestrictions} onChange={(e) => setFunctionalRestrictions(e.target.value)} className={inputClass} placeholder="Enter any restrictions" />
          </div>
          <div>
            <label className={labelClass}>Last Date Worked</label>
            <input type="text" value={lastDateWorked} onChange={(e) => setLastDateWorked(e.target.value)} className={inputClass} placeholder="mm/dd/yyyy" />
          </div>
          <div><label className={labelClass}>Comments</label><textarea value={functionalStatusComments} onChange={(e) => setFunctionalStatusComments(e.target.value)} className={`${inputClass} h-16 resize-none`} placeholder="Comments..." /></div>
        </div>
      </section>

      {/* Panel B: Functional Limitations */}
      <section id="panel-b" className="scroll-mt-6 card p-6">
        <h3 className="text-sm font-bold uppercase tracking-wider text-primary mb-4">Current Functional Limitations (activities patient CANNOT do) *</h3>
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <label className="flex items-center gap-2 cursor-pointer"><input type="checkbox" checked={!!limitationSitting} onChange={(e) => setLimitationSitting(e.target.checked ? '1' : '')} className="rounded" /><span className="text-sm">Sitting</span></label>
            <label className="flex items-center gap-2 cursor-pointer"><input type="checkbox" checked={!!limitationStanding} onChange={(e) => setLimitationStanding(e.target.checked ? '1' : '')} className="rounded" /><span className="text-sm">Standing</span></label>
            <label className="flex items-center gap-2 cursor-pointer"><input type="checkbox" checked={!!limitationWalking} onChange={(e) => setLimitationWalking(e.target.checked ? '1' : '')} className="rounded" /><span className="text-sm">Walking</span></label>
            <label className="flex items-center gap-2 cursor-pointer"><input type="checkbox" checked={!!limitationLifting} onChange={(e) => setLimitationLifting(e.target.checked ? '1' : '')} className="rounded" /><span className="text-sm">Lifting</span></label>
          </div>
          <div className="flex flex-col gap-2">
            <label className="flex items-center gap-2 cursor-pointer"><input type="checkbox" checked={!!limitationStairs} onChange={(e) => setLimitationStairs(e.target.checked ? '1' : '')} className="rounded" /><span className="text-sm">Ascending/descending stairs</span></label>
            <label className="flex items-center gap-2 cursor-pointer"><input type="checkbox" checked={!!limitationOverhead} onChange={(e) => setLimitationOverhead(e.target.checked ? '1' : '')} className="rounded" /><span className="text-sm">Reaching overhead</span></label>
            <label className="flex items-center gap-2 cursor-pointer"><input type="checkbox" checked={!!limitationBending} onChange={(e) => setLimitationBending(e.target.checked ? '1' : '')} className="rounded" /><span className="text-sm">Bending/stooping</span></label>
            <label className="flex items-center gap-2 cursor-pointer"><input type="checkbox" checked={!!limitationSleeping} onChange={(e) => setLimitationSleeping(e.target.checked ? '1' : '')} className="rounded" /><span className="text-sm">Sleeping (pain disrupts sleep)</span></label>
            <label className="flex items-center gap-2 cursor-pointer"><input type="checkbox" checked={!!limitationDriving} onChange={(e) => setLimitationDriving(e.target.checked ? '1' : '')} className="rounded" /><span className="text-sm">Driving</span></label>
            <label className="flex items-center gap-2 cursor-pointer"><input type="checkbox" checked={!!limitationSelfCare} onChange={(e) => setLimitationSelfCare(e.target.checked ? '1' : '')} className="rounded" /><span className="text-sm">Self-care activities (dressing, bathing, etc.)</span></label>
            <div className="flex items-center gap-2 flex-wrap">
              <label className="flex items-center gap-2 cursor-pointer shrink-0">
                <input type="checkbox" checked={!!limitationHousehold} onChange={(e) => setLimitationHousehold(e.target.checked ? (limitationHousehold || ' ') : '')} className="rounded" />
                <span className="text-sm">Household chores (specify: )</span>
              </label>
            </div>
            <div className="flex items-center gap-2 flex-wrap">
              <label className="flex items-center gap-2 cursor-pointer shrink-0">
                <input type="checkbox" checked={!!limitationWork} onChange={(e) => setLimitationWork(e.target.checked ? (limitationWork || ' ') : '')} className="rounded" />
                <span className="text-sm">Work duties (specify: )</span>
              </label>
            </div>
            <div className="flex items-center gap-2 flex-wrap">
              <label className="flex items-center gap-2 cursor-pointer shrink-0">
                <input type="checkbox" checked={!!limitationRecreational} onChange={(e) => setLimitationRecreational(e.target.checked ? (limitationRecreational || ' ') : '')} className="rounded" />
                <span className="text-sm">Recreational activities (specify: )</span>
              </label>
            </div>
          </div>
        </div>
      </section>

      {/* Work / Occupation Details */}
      <section id="panel-d" className="scroll-mt-6 card p-6">
        <h3 className="text-sm font-bold uppercase tracking-wider text-primary mb-4">Work / Occupation Details</h3>
        <div className="space-y-6">
          <div className="grid grid-cols-2 gap-6">
            <div>
              <label className={labelClass}>Job Title</label>
              <input type="text" value={occupation} onChange={(e) => setOccupation(e.target.value)} className={inputClass} placeholder="e.g., Construction worker" />
              <p className="text-xs text-subtext italic mt-1">Auto-populated from intake Step 5</p>
            </div>
            <div>
              <label className={labelClass}>Work Status</label>
              <div className="space-y-2 text-sm mt-1">
                {['Currently working full duty', 'Working with limitations', 'On leave', 'Disabled', 'Not working'].map((opt) => (
                  <label key={opt} className="flex items-center gap-2">
                    <input type="radio" name="workStatus" checked={workStatus === opt} onChange={() => setWorkStatus(opt)} />
                    {opt}
                  </label>
                ))}
              </div>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-6">
            <div>
              <label className={labelClass}>Hours per Day</label>
              <input type="text" value={hoursPerDay} onChange={(e) => setHoursPerDay(e.target.value)} className={inputClass} placeholder="8" />
            </div>
            <div>
              <label className={labelClass}>Last Date Worked</label>
              <select value={lastDateWorked} onChange={(e) => setLastDateWorked(e.target.value)} className={inputClass}>
                <option value="">Select...</option>
              </select>
              <p className="text-xs text-subtext italic mt-1">Auto-populated from intake Step 4</p>
            </div>
          </div>
          <div>
            <label className={labelClass}>Primary Job Demands (Multi-select)</label>
            <div className="grid grid-cols-2 gap-2 mt-2">
              {['Sitting', 'Walking', 'Carrying', 'Reaching', 'Driving', 'Standing', 'Lifting', 'Bending', 'Computer use', 'Manual labor'].map((opt) => (
                <label key={opt} className="flex items-center gap-2 cursor-pointer">
                  <input type="checkbox" checked={primaryJobDemands?.includes(opt)} onChange={() => toggleInArray(primaryJobDemands || [], setPrimaryJobDemands, opt)} className="rounded" />
                  <span className="text-sm">{opt}</span>
                </label>
              ))}
            </div>
          </div>
          <div className="grid grid-cols-2 gap-6">
            <div>
              <label className={labelClass}>Weight Lifted Regularly</label>
              <input type="text" value={weightLiftedRegularly} onChange={(e) => setWeightLiftedRegularly(e.target.value)} className={inputClass} placeholder="e.g., 50 lbs" />
            </div>
            <div />
          </div>
          <div className="grid grid-cols-2 gap-6">
            <div>
              <label className={labelClass}>Current Work Modifications</label>
              <textarea value={workModifications} onChange={(e) => setWorkModifications(e.target.value)} className={`${inputClass} h-16 resize-none`} placeholder="Describe current work modifications..." />
            </div>
            <div>
              <label className={labelClass}>Return to Work Goal</label>
              <textarea value={returnToWorkGoal} onChange={(e) => setReturnToWorkGoal(e.target.value)} className={`${inputClass} h-16 resize-none`} placeholder="e.g., Full duty without restrictions" />
            </div>
          </div>
          <div>
            <label className={labelClass}>Work Restrictions from Physician</label>
            <textarea value={workRestrictions} onChange={(e) => setWorkRestrictions(e.target.value)} className={`${inputClass} h-16 resize-none`} placeholder="Describe physician restrictions..." />
          </div>
        </div>
      </section>

      {/* Living Situation / Home Environment */}
      <section id="panel-e" className="scroll-mt-6 card p-6">
        <h3 className="text-sm font-bold uppercase tracking-wider text-primary mb-4">Living Situation / Home Environment</h3>
        <div className="space-y-6">
          <div className="grid grid-cols-2 gap-6">
            <div>
              <label className={labelClass}>Lives With</label>
              <select value={livingWith} onChange={(e) => setLivingWith(e.target.value)} className={inputClass}>
                <option value="">Select...</option>
                <option value="Alone">Alone</option>
                <option value="Spouse">Spouse</option>
                <option value="Family">Family</option>
                <option value="Other">Other</option>
              </select>
            </div>
            <div>
              <label className={labelClass}>Home Type</label>
              <select value={homeType} onChange={(e) => setHomeType(e.target.value)} className={inputClass}>
                <option value="">Select...</option>
                <option value="House">House</option>
                <option value="Apartment">Apartment</option>
                <option value="Condo">Condo</option>
                <option value="Other">Other</option>
              </select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-6">
            <div>
              <label className={labelClass}>Number of Stairs in Home</label>
              <input type="text" value={stairsInHome} onChange={(e) => setStairsInHome(e.target.value)} className={inputClass} />
            </div>
            <div>
              <label className={labelClass}>Bedroom Location</label>
              <select value={bedroomLocation} onChange={(e) => setBedroomLocation(e.target.value)} className={inputClass}>
                <option value="">Select...</option>
                <option value="First floor">First floor</option>
                <option value="Second floor">Second floor</option>
                <option value="Basement">Basement</option>
                <option value="Other">Other</option>
              </select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-6">
            <div>
              <label className={labelClass}>Bathroom Location</label>
              <select value={bathroomLocation} onChange={(e) => setBathroomLocation(e.target.value)} className={inputClass}>
                <option value="">Select...</option>
                <option value="First floor">First floor</option>
                <option value="Second floor">Second floor</option>
                <option value="Basement">Basement</option>
                <option value="Other">Other</option>
              </select>
            </div>
            <div>
              <label className={labelClass}>Support System</label>
              <textarea value={supportSystem} onChange={(e) => setSupportSystem(e.target.value)} className={`${inputClass} h-16 resize-none`} placeholder="e.g., Spouse assists with household chores" />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-6">
            <div>
              <label className={labelClass}>Assistive Devices at Home (Multi-select)</label>
              <div className="grid grid-cols-2 gap-2 mt-2">
                {['Walker', 'Grab bars', 'None', 'Cane', 'Shower chair'].map((opt) => (
                  <label key={opt} className="flex items-center gap-2 cursor-pointer">
                    <input type="checkbox" checked={assistiveDevices?.includes(opt)} onChange={() => toggleInArray(assistiveDevices || [], setAssistiveDevices, opt)} className="rounded" />
                    <span className="text-sm">{opt}</span>
                  </label>
                ))}
              </div>
            </div>
            <div>
              <label className={labelClass}>Barriers to Therapy (Multi-select)</label>
              <div className="grid grid-cols-2 gap-2 mt-2">
                {['Transportation', 'Work schedule', 'None', 'Childcare', 'Financial'].map((opt) => (
                  <label key={opt} className="flex items-center gap-2 cursor-pointer">
                    <input type="checkbox" checked={barriersToTherapy?.includes(opt)} onChange={() => toggleInArray(barriersToTherapy || [], setBarriersToTherapy, opt)} className="rounded" />
                    <span className="text-sm">{opt}</span>
                  </label>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Patient Goals & Expectations */}
      <section id="panel-f" className="scroll-mt-6 card p-6">
        <h3 className="text-sm font-bold uppercase tracking-wider text-primary mb-4">Patient Goals &amp; Expectations</h3>
        <div className="space-y-4">
          <div>
            <label className={labelClass}>Short-term Goals (Patient's Words)</label>
            <textarea value={patientShortTermGoals} onChange={(e) => setPatientShortTermGoals(e.target.value)} className={`${inputClass} h-16 resize-none`} placeholder="Patient's short-term goals..." />
            <p className="text-xs text-subtext italic mt-1">Auto-populated from intake Step 4</p>
          </div>
          <div>
            <label className={labelClass}>Long-term Goals (Patient's Words)</label>
            <textarea value={patientLongTermGoals} onChange={(e) => setPatientLongTermGoals(e.target.value)} className={`${inputClass} h-16 resize-none`} placeholder="What do you want to be able to do again?" />
            <p className="text-xs text-subtext italic mt-1">Auto-populated from intake Step 4</p>
          </div>
          <div>
            <label className={labelClass}>Timeline Expectations</label>
            <input type="text" value={patientTimelineExpectations} onChange={(e) => setPatientTimelineExpectations(e.target.value)} className={inputClass} placeholder="e.g., Wants to be better in 6 weeks" />
          </div>
          <div>
            <label className={labelClass}>Motivation Level (1-10)</label>
            <select value={patientMotivationLevel === '' ? '' : String(patientMotivationLevel)} onChange={(e) => setPatientMotivationLevel(e.target.value === '' ? '' : parseInt(e.target.value, 10))} className={inputClass}>
              <option value="">Select...</option>
              {Array.from({ length: 10 }, (_, i) => i + 1).map((n) => (
                <option key={n} value={String(n)}>{n}</option>
              ))}
            </select>
          </div>
          <div>
            <label className={labelClass}>Patient's Understanding of Problem</label>
            <textarea value={patientUnderstanding} onChange={(e) => setPatientUnderstanding(e.target.value)} className={`${inputClass} h-16 resize-none`} placeholder="What do you think is causing this?" />
          </div>
          <div>
            <label className={labelClass}>Prior PT Experience</label>
            <textarea value={priorPTExperience} onChange={(e) => setPriorPTExperience(e.target.value)} className={`${inputClass} h-16 resize-none`} placeholder="Describe prior PT experience if applicable..." />
            <p className="text-xs text-subtext italic mt-1">Auto-populated if answered yes in intake Step 3</p>
          </div>
          <div className="border-t border-border-base pt-4">
            <h4 className="text-xs font-bold uppercase tracking-wider text-primary mb-3">Mental Health Screening Results</h4>
            <div className="space-y-2 text-sm">
              <p>Depression Screening (PHQ-2): {[phq2Interest, phq2Hopeless].every(v => v !== '' && v !== undefined) ? `${(Number(phq2Interest) || 0) + (Number(phq2Hopeless) || 0)}/6 - ${depressionScreeningResult ? (depressionScreeningResult === 'positive' ? 'Positive' : 'Negative') : 'Interpretation'}` : '[score]/6 - [interpretation]'}</p>
              <p className="text-xs text-subtext italic">Auto-populated from intake Step 4</p>
              <p>Fear-avoidance beliefs: {fearAvoidance ? fearAvoidance.charAt(0).toUpperCase() + fearAvoidance.slice(1) : '[High/Moderate/Low]'}</p>
              <p className="text-xs text-subtext italic">Auto-populated from intake Step 4</p>
            </div>
            <button type="button" onClick={() => scrollToSection('screening-depression')} className="mt-3 px-3 py-1.5 text-sm font-medium border border-border-base rounded-lg hover:bg-mist transition-colors">
              View Details
            </button>
          </div>
          <div className="border-t border-border-base pt-4">
            <h4 className="text-sm font-semibold text-ink mb-2">Prior Level of Function (PLOF)</h4>
            <label className={labelClass}>Describe patient's function level before this injury/condition</label>
            <textarea value={plof} onChange={(e) => setPlof(e.target.value)} className={`${inputClass} h-20 resize-none`} placeholder="e.g., Patient was independent in all ADLs, worked full-time as office manager, exercised 3x/week, cared for grandchildren on weekends" />
            <p className="text-xs text-subtext italic mt-1">Auto-populated from intake form</p>
          </div>
        </div>
      </section>

      {/* Special Needs / Administrative Notes */}
      <section id="panel-g" className="scroll-mt-6 card p-6">
        <h3 className="text-sm font-bold uppercase tracking-wider text-primary mb-4">Special Needs / Administrative Notes</h3>
        <div className="border border-border-base rounded-xl p-4 space-y-4">
          <p className="text-xs text-subtext italic">Auto-populated from intake Step 4 - &quot;Anything else we should know?&quot;</p>
          <div className="grid grid-cols-2 gap-3">
            <label className="flex items-center gap-2"><input type="checkbox" checked={specialNeedsWorkLetter} onChange={(e) => setSpecialNeedsWorkLetter(e.target.checked)} className="rounded" /> Needs work/school letter</label>
            <label className="flex items-center gap-2"><input type="checkbox" checked={!!specialNeedsTimeSensitive} onChange={(e) => setSpecialNeedsTimeSensitive(e.target.checked ? 'yes' : '')} className="rounded" /> Time-sensitive (visit before specific date)</label>
            <label className="flex items-center gap-2"><input type="checkbox" checked={specialNeedsAssistiveDevice} onChange={(e) => setSpecialNeedsAssistiveDevice(e.target.checked)} className="rounded" /> Needs assistive device prescription (cane, wheelchair, etc.)</label>
            <label className="flex items-center gap-2"><input type="checkbox" checked={specialNeedsExerciseMods} onChange={(e) => setSpecialNeedsExerciseMods(e.target.checked)} className="rounded" /> Needs exercise modifications</label>
            <label className="flex items-center gap-2"><input type="checkbox" checked={specialNeedsChildcare} onChange={(e) => setSpecialNeedsChildcare(e.target.checked)} className="rounded" /> Has childcare constraints</label>
            <label className="flex items-center gap-2"><input type="checkbox" checked={specialNeedsTransportation} onChange={(e) => setSpecialNeedsTransportation(e.target.checked)} className="rounded" /> Transportation barriers</label>
            <label className="flex items-center gap-2"><input type="checkbox" checked={specialNeedsFinancial} onChange={(e) => setSpecialNeedsFinancial(e.target.checked)} className="rounded" /> Financial concerns</label>
            <label className="flex items-center gap-2"><input type="checkbox" checked={specialNeedsLanguage} onChange={(e) => setSpecialNeedsLanguage(e.target.checked)} className="rounded" /> Language assistance needed:</label>
          </div>
          <div>
            <label className={labelClass}>Other:</label>
            <input type="text" value={specialNeedsOther} onChange={(e) => setSpecialNeedsOther(e.target.value)} className={inputClass} />
          </div>
          <div>
            <label className={labelClass}>Therapist Notes</label>
            <textarea value={adminNotes} onChange={(e) => setAdminNotes(e.target.value)} className={`${inputClass} h-24 resize-y`} placeholder="Additional administrative notes..." />
          </div>
        </div>
      </section>

      {/* Screenings - flat sections (no collapsible) */}
      <section id="screenings" className="scroll-mt-6 card p-6">
        <h3 className="text-sm font-bold uppercase tracking-wider text-primary mb-4">Screenings</h3>
        <div className="space-y-6">
          <div id="screening-depression" className="border border-border-base rounded-xl p-4">
            <div className="flex items-center justify-between mb-4">
              <h4 className="text-sm font-semibold text-ink">Depression Screening</h4>
            </div>
            <div className="space-y-4 text-sm">
              <div>
                <label className="block font-medium text-ink mb-2">Does the patient have a pre-existing diagnosis for bipolar disorder?</label>
                <div className="flex gap-6">
                  <label className="flex items-center gap-2"><input type="radio" name="depressionBipolar" checked={depressionBipolar} onChange={() => setDepressionBipolar(true)} /> Yes</label>
                  <label className="flex items-center gap-2"><input type="radio" name="depressionBipolar" checked={!depressionBipolar} onChange={() => setDepressionBipolar(false)} /> No</label>
                </div>
              </div>
              <div>
                <label className="block font-medium text-ink mb-2">Was this patient screened for depression? *</label>
                <div className="flex gap-6">
                  <label className="flex items-center gap-2"><input type="radio" name="depressionScreened" checked={depressionScreened} onChange={() => setDepressionScreened(true)} /> Yes</label>
                  <label className="flex items-center gap-2"><input type="radio" name="depressionScreened" checked={!depressionScreened} onChange={() => setDepressionScreened(false)} /> No</label>
                </div>
              </div>
              <div>
                <label className="block font-medium text-ink mb-2">Over the last 2 weeks, how often have you been bothered by little interest or pleasure in doing things?</label>
                <div className="flex flex-wrap gap-6">
                  {[0, 1, 2, 3].map((v) => (
                    <label key={v} className="flex items-center gap-2">
                      <input type="radio" name="phq2Interest" checked={Number(phq2Interest) === v} onChange={() => setPhq2Interest(v)} />
                      {v === 0 ? 'Not at all' : v === 1 ? 'Several days' : v === 2 ? 'More than half the days' : 'Nearly every day'}
                    </label>
                  ))}
                </div>
              </div>
              <div>
                <label className="block font-medium text-ink mb-2">Over the last 2 weeks, how often have you been bothered by feeling down, depressed, or hopeless?</label>
                <div className="flex flex-wrap gap-6">
                  {[0, 1, 2, 3].map((v) => (
                    <label key={v} className="flex items-center gap-2">
                      <input type="radio" name="phq2Hopeless" checked={Number(phq2Hopeless) === v} onChange={() => setPhq2Hopeless(v)} />
                      {v === 0 ? 'Not at all' : v === 1 ? 'Several days' : v === 2 ? 'More than half the days' : 'Nearly every day'}
                    </label>
                  ))}
                </div>
              </div>
              <div>
                <label className="block font-medium text-ink mb-2">Screening Results:</label>
                <div className="flex gap-6">
                  <label className="flex items-center gap-2"><input type="radio" name="depressionScreeningResult" checked={depressionScreeningResult === 'positive'} onChange={() => setDepressionScreeningResult('positive')} /> Positive</label>
                  <label className="flex items-center gap-2"><input type="radio" name="depressionScreeningResult" checked={depressionScreeningResult === 'negative'} onChange={() => setDepressionScreeningResult('negative')} /> Negative</label>
                </div>
              </div>
              <div>
                <label className="block font-medium text-ink mb-2">Screening Tool Description or Reason for Patient Ineligibility:</label>
                <textarea value={depressionScreeningToolDescription} onChange={(e) => setDepressionScreeningToolDescription(e.target.value)} className={`${inputClass} h-20 resize-none`} />
              </div>
            </div>
          </div>
          <div id="screening-social" className="border border-border-base rounded-xl p-4">
            <h4 className="text-sm font-semibold text-ink mb-4">Social Drivers of Health</h4>
            <div className="space-y-4 text-sm">
              <div className="flex flex-wrap gap-4">
                <label className="flex items-center gap-2"><input type="checkbox" checked={socialDrivers18Plus} onChange={(e) => setSocialDrivers18Plus(e.target.checked)} /> Patient is 18+ and able to answer</label>
                <label className="flex items-center gap-2"><input type="checkbox" checked={socialDriversNotDocumented} onChange={(e) => setSocialDriversNotDocumented(e.target.checked)} /> Not Documented</label>
              </div>
              <div>
                <label className="block font-medium text-ink mb-2">Was this patient screened for social drivers of health? *</label>
                <div className="flex gap-6">
                  <label className="flex items-center gap-2"><input type="radio" name="socialDriversScreened" checked={socialDriversScreened} onChange={() => setSocialDriversScreened(true)} /> Yes</label>
                  <label className="flex items-center gap-2"><input type="radio" name="socialDriversScreened" checked={!socialDriversScreened} onChange={() => setSocialDriversScreened(false)} /> No</label>
                </div>
              </div>
              <div>
                <label className="block font-medium text-ink mb-2">Food insecurity (past 12 months)</label>
                <div className="flex gap-6">
                  <label className="flex items-center gap-2"><input type="radio" name="socialDriversFood1" checked={socialDriversFood1} onChange={() => setSocialDriversFood1(true)} /> Yes</label>
                  <label className="flex items-center gap-2"><input type="radio" name="socialDriversFood1" checked={!socialDriversFood1} onChange={() => setSocialDriversFood1(false)} /> No</label>
                </div>
              </div>
              <div>
                <label className="block font-medium text-ink mb-2">Food didn't last (past 12 months)</label>
                <div className="flex gap-6">
                  <label className="flex items-center gap-2"><input type="radio" name="socialDriversFood2" checked={socialDriversFood2} onChange={() => setSocialDriversFood2(true)} /> Yes</label>
                  <label className="flex items-center gap-2"><input type="radio" name="socialDriversFood2" checked={!socialDriversFood2} onChange={() => setSocialDriversFood2(false)} /> No</label>
                </div>
              </div>
              <div>
                <label className={labelClass}>Housing instability</label>
                <select value={socialDriversHousing} onChange={(e) => setSocialDriversHousing(e.target.value)} className={inputClass}>
                  <option value="">Select...</option>
                  <option value="no">No</option>
                  <option value="yes">Yes</option>
                  <option value="prefer-not">Prefer not to answer</option>
                </select>
              </div>
              <div>
                <label className="block font-medium text-ink mb-2">Transportation barriers</label>
                <div className="flex gap-6">
                  <label className="flex items-center gap-2"><input type="radio" name="socialDriversTransportation" checked={socialDriversTransportation} onChange={() => setSocialDriversTransportation(true)} /> Yes</label>
                  <label className="flex items-center gap-2"><input type="radio" name="socialDriversTransportation" checked={!socialDriversTransportation} onChange={() => setSocialDriversTransportation(false)} /> No</label>
                </div>
              </div>
              <div>
                <label className="block font-medium text-ink mb-2">Utilities shutoff</label>
                <div className="flex gap-6">
                  <label className="flex items-center gap-2"><input type="radio" name="socialDriversUtilities" checked={socialDriversUtilities} onChange={() => setSocialDriversUtilities(true)} /> Yes</label>
                  <label className="flex items-center gap-2"><input type="radio" name="socialDriversUtilities" checked={!socialDriversUtilities} onChange={() => setSocialDriversUtilities(false)} /> No</label>
                </div>
              </div>
              <div>
                <label className={labelClass}>Safety concerns</label>
                <select value={socialDriversSafety} onChange={(e) => setSocialDriversSafety(e.target.value)} className={inputClass}>
                  <option value="">Select...</option>
                  <option value="no">No</option>
                  <option value="yes">Yes</option>
                  <option value="prefer-not">Prefer not to answer</option>
                </select>
              </div>
              <div>
                <label className={labelClass}>Screening Tool Used</label>
                <input value={socialDriversScreeningToolUsed} onChange={(e) => setSocialDriversScreeningToolUsed(e.target.value)} className={inputClass} />
              </div>
              <div>
                <label className="block font-medium text-ink mb-2">Results</label>
                <div className="flex gap-6">
                  <label className="flex items-center gap-2"><input type="radio" name="socialDriversResults" checked={socialDriversResults === 'positive'} onChange={() => setSocialDriversResults('positive')} /> Positive</label>
                  <label className="flex items-center gap-2"><input type="radio" name="socialDriversResults" checked={socialDriversResults === 'negative'} onChange={() => setSocialDriversResults('negative')} /> Negative</label>
                </div>
              </div>
              <div>
                <label className={labelClass}>Comments</label>
                <textarea value={socialDriversComments} onChange={(e) => setSocialDriversComments(e.target.value)} className={`${inputClass} h-20 resize-none`} />
              </div>
            </div>
          </div>
          <div id="screening-elder" className="border border-border-base rounded-xl p-4">
            <h4 className="text-sm font-semibold text-ink mb-4">Elder Maltreatment</h4>
            <div className="space-y-4 text-sm">
              <div>
                <label className="block font-medium text-ink mb-2">Elder Maltreatment Screen Performed? *</label>
                <div className="flex gap-6">
                  <label className="flex items-center gap-2"><input type="radio" name="elderMaltreatmentScreened" checked={elderMaltreatmentScreened} onChange={() => setElderMaltreatmentScreened(true)} /> Yes</label>
                  <label className="flex items-center gap-2"><input type="radio" name="elderMaltreatmentScreened" checked={!elderMaltreatmentScreened} onChange={() => setElderMaltreatmentScreened(false)} /> No</label>
                </div>
              </div>
              <div>
                <label className="block font-medium text-ink mb-2">Has anyone close to you called you names or put you down?</label>
                <div className="flex gap-6">
                  <label className="flex items-center gap-2"><input type="radio" name="elderMaltreatmentQ1" checked={elderMaltreatmentQ1} onChange={() => setElderMaltreatmentQ1(true)} /> Yes</label>
                  <label className="flex items-center gap-2"><input type="radio" name="elderMaltreatmentQ1" checked={!elderMaltreatmentQ1} onChange={() => setElderMaltreatmentQ1(false)} /> No</label>
                </div>
              </div>
              <div>
                <label className="block font-medium text-ink mb-2">Has anyone forced you to do things you didn't want to do?</label>
                <div className="flex gap-6">
                  <label className="flex items-center gap-2"><input type="radio" name="elderMaltreatmentQ2" checked={elderMaltreatmentQ2} onChange={() => setElderMaltreatmentQ2(true)} /> Yes</label>
                  <label className="flex items-center gap-2"><input type="radio" name="elderMaltreatmentQ2" checked={!elderMaltreatmentQ2} onChange={() => setElderMaltreatmentQ2(false)} /> No</label>
                </div>
              </div>
              <div>
                <label className="block font-medium text-ink mb-2">Has anyone taken things that belong to you without your OK?</label>
                <div className="flex gap-6">
                  <label className="flex items-center gap-2"><input type="radio" name="elderMaltreatmentQ3" checked={elderMaltreatmentQ3} onChange={() => setElderMaltreatmentQ3(true)} /> Yes</label>
                  <label className="flex items-center gap-2"><input type="radio" name="elderMaltreatmentQ3" checked={!elderMaltreatmentQ3} onChange={() => setElderMaltreatmentQ3(false)} /> No</label>
                </div>
              </div>
              <div>
                <label className="block font-medium text-ink mb-2">Has anyone hit, slapped, kicked, or pushed you?</label>
                <div className="flex gap-6">
                  <label className="flex items-center gap-2"><input type="radio" name="elderMaltreatmentQ4" checked={elderMaltreatmentQ4} onChange={() => setElderMaltreatmentQ4(true)} /> Yes</label>
                  <label className="flex items-center gap-2"><input type="radio" name="elderMaltreatmentQ4" checked={!elderMaltreatmentQ4} onChange={() => setElderMaltreatmentQ4(false)} /> No</label>
                </div>
              </div>
              <div>
                <label className="block font-medium text-ink mb-2">Has anyone prevented you from getting food, clothes, medication, glasses, hearing aids, or medical care, or from being with people you wanted to be with?</label>
                <div className="flex gap-6">
                  <label className="flex items-center gap-2"><input type="radio" name="elderMaltreatmentQ5" checked={elderMaltreatmentQ5} onChange={() => setElderMaltreatmentQ5(true)} /> Yes</label>
                  <label className="flex items-center gap-2"><input type="radio" name="elderMaltreatmentQ5" checked={!elderMaltreatmentQ5} onChange={() => setElderMaltreatmentQ5(false)} /> No</label>
                </div>
              </div>
              <div>
                <label className="block font-medium text-ink mb-2">Screening Results:</label>
                <div className="flex gap-6">
                  <label className="flex items-center gap-2"><input type="radio" name="elderMaltreatmentResults" checked={elderMaltreatmentScreeningResults === 'positive'} onChange={() => setElderMaltreatmentScreeningResults('positive')} /> Positive</label>
                  <label className="flex items-center gap-2"><input type="radio" name="elderMaltreatmentResults" checked={elderMaltreatmentScreeningResults === 'negative'} onChange={() => setElderMaltreatmentScreeningResults('negative')} /> Negative</label>
                </div>
              </div>
              <div>
                <label className={labelClass}>Screening Tool Description or Reason for Patient Ineligibility</label>
                <textarea value={elderMaltreatmentScreeningToolDescription} onChange={(e) => setElderMaltreatmentScreeningToolDescription(e.target.value)} className={`${inputClass} h-20 resize-none`} />
              </div>
              <div>
                <label className="block font-medium text-ink mb-2">Follow-Up Plan Documented?</label>
                <div className="flex gap-6">
                  <label className="flex items-center gap-2"><input type="radio" name="elderMaltreatmentFollowUpPlan" checked={elderMaltreatmentFollowUpPlan === 'yes'} onChange={() => setElderMaltreatmentFollowUpPlan('yes')} /> Yes</label>
                  <label className="flex items-center gap-2"><input type="radio" name="elderMaltreatmentFollowUpPlan" checked={elderMaltreatmentFollowUpPlan === 'no'} onChange={() => setElderMaltreatmentFollowUpPlan('no')} /> No</label>
                </div>
              </div>
            </div>
          </div>
          <div id="screening-falls" className="border border-border-base rounded-xl p-4">
            <h4 className="text-sm font-semibold text-ink mb-4">Falls</h4>
            <div className="space-y-4 text-sm">
              <div>
                <label className="block font-medium text-ink mb-2">Has the patient had two or more documented falls in the past year or any fall with injury in the past year?</label>
                <div className="flex gap-6">
                  <label className="flex items-center gap-2"><input type="radio" name="fallsTwoOrMore" checked={fallsTwoOrMore} onChange={() => setFallsTwoOrMore(true)} /> Yes</label>
                  <label className="flex items-center gap-2"><input type="radio" name="fallsTwoOrMore" checked={!fallsTwoOrMore} onChange={() => setFallsTwoOrMore(false)} /> No</label>
                </div>
              </div>
              <div className="flex flex-wrap gap-6">
                <label className="flex items-center gap-2"><input type="checkbox" checked={fallsRiskAssessmentDone} onChange={(e) => setFallsRiskAssessmentDone(e.target.checked)} /> Falls Risk Assessment Completed</label>
                <label className="flex items-center gap-2"><input type="checkbox" checked={fallsPOCDone} onChange={(e) => setFallsPOCDone(e.target.checked)} /> Falls Risk Plan of Care Completed</label>
              </div>
              <div>
                <label className={labelClass}>Falls Assessment / POC Additional Notes</label>
                <textarea value={fallsNotes} onChange={(e) => setFallsNotes(e.target.value)} className={`${inputClass} h-20 resize-none`} />
              </div>
              <div>
                <label className="block font-medium text-ink mb-2">Reasons For Not Completing a Risk Assessment and/or Plan of Care</label>
                <div className="grid grid-cols-2 gap-2">
                  {[
                    'Patient is not ambulatory',
                    'Immobile',
                    'Wheelchair bound',
                    'Independent in wheelchair',
                    'Other',
                    'Bed ridden',
                    'Confined chair',
                    'Dependent on helper pushing wheelchair',
                    'Minimal help in wheelchair',
                  ].map((reason) => (
                    <label key={reason} className="flex items-center gap-2">
                      <input type="checkbox" checked={fallsReasonsNotCompleted.includes(reason)} onChange={() => toggleInArray(fallsReasonsNotCompleted, setFallsReasonsNotCompleted, reason)} />
                      {reason}
                    </label>
                  ))}
                </div>
              </div>
            </div>
          </div>
          <div id="screening-bmi" className="border border-border-base rounded-xl p-4">
            <h4 className="text-sm font-semibold text-ink mb-4">BMI</h4>
            <div className="space-y-4">
              <div>
                <label className={labelClass}>Height (inches):</label>
                <input value={bmiHeight} onChange={(e) => setBmiHeight(e.target.value)} className={inputClass} />
              </div>
              <div>
                <label className={labelClass}>Weight (pounds):</label>
                <input value={bmiWeight} onChange={(e) => setBmiWeight(e.target.value)} className={inputClass} />
              </div>
            </div>
          </div>
          <div id="screening-urinary" className="border border-border-base rounded-xl p-4">
            <h4 className="text-sm font-semibold text-ink mb-4">Urinary Incontinence</h4>
            <div className="space-y-4 text-sm">
              <div>
                <label className="block font-medium text-ink mb-2">Was this patient screened for urinary incontinence?</label>
                <div className="flex gap-6">
                  <label className="flex items-center gap-2"><input type="radio" name="urinaryScreened" checked={urinaryScreened} onChange={() => setUrinaryScreened(true)} /> Yes</label>
                  <label className="flex items-center gap-2"><input type="radio" name="urinaryScreened" checked={!urinaryScreened} onChange={() => setUrinaryScreened(false)} /> No</label>
                </div>
              </div>
              <div>
                <label className="block font-medium text-ink mb-2">Do you ever leak urine when you cough, sneeze, laugh, or exercise?</label>
                <div className="flex gap-6">
                  <label className="flex items-center gap-2"><input type="radio" name="urinaryLeak" checked={urinaryLeak} onChange={() => setUrinaryLeak(true)} /> Yes</label>
                  <label className="flex items-center gap-2"><input type="radio" name="urinaryLeak" checked={!urinaryLeak} onChange={() => setUrinaryLeak(false)} /> No</label>
                </div>
              </div>
              <div>
                <label className="block font-medium text-ink mb-2">Do you have a strong, sudden urge to urinate that is difficult to control?</label>
                <div className="flex gap-6">
                  <label className="flex items-center gap-2"><input type="radio" name="urinaryUrge" checked={urinaryUrge} onChange={() => setUrinaryUrge(true)} /> Yes</label>
                  <label className="flex items-center gap-2"><input type="radio" name="urinaryUrge" checked={!urinaryUrge} onChange={() => setUrinaryUrge(false)} /> No</label>
                </div>
              </div>
              <div>
                <label className={labelClass}>How many times do you urinate during the day?</label>
                <input value={urinaryDayFrequency} onChange={(e) => setUrinaryDayFrequency(e.target.value)} className={inputClass} placeholder="e.g., 8-10 times" />
              </div>
              <div>
                <label className={labelClass}>How many times do you get up at night to urinate?</label>
                <input value={urinaryNightFrequency} onChange={(e) => setUrinaryNightFrequency(e.target.value)} className={inputClass} placeholder="e.g., 2-3 times" />
              </div>
              <div>
                <label className="block font-medium text-ink mb-2">Screening Results:</label>
                <div className="flex gap-6">
                  <label className="flex items-center gap-2"><input type="radio" name="urinaryResults" checked={urinaryScreeningResults === 'positive'} onChange={() => setUrinaryScreeningResults('positive')} /> Positive</label>
                  <label className="flex items-center gap-2"><input type="radio" name="urinaryResults" checked={urinaryScreeningResults === 'negative'} onChange={() => setUrinaryScreeningResults('negative')} /> Negative</label>
                </div>
              </div>
              <div>
                <label className={labelClass}>Assessment Notes:</label>
                <textarea value={urinaryAssessmentNotes} onChange={(e) => setUrinaryAssessmentNotes(e.target.value)} className={`${inputClass} h-20 resize-none`} />
              </div>
            </div>
          </div>
          <div id="screening-dementia" className="border border-border-base rounded-xl p-4">
            <h4 className="text-sm font-semibold text-ink mb-4">Dementia Assessment & Support</h4>
            <div className="space-y-4 text-sm">
              <div>
                <label className="block font-medium text-ink mb-2">Was this patient assessed for dementia?</label>
                <div className="flex gap-6">
                  <label className="flex items-center gap-2"><input type="radio" name="dementiaAssessed" checked={dementiaAssessed} onChange={() => setDementiaAssessed(true)} /> Yes</label>
                  <label className="flex items-center gap-2"><input type="radio" name="dementiaAssessed" checked={!dementiaAssessed} onChange={() => setDementiaAssessed(false)} /> No</label>
                </div>
              </div>
              <div>
                <label className="block font-medium text-ink mb-2">Do you have trouble remembering things, like appointments or recent events?</label>
                <div className="flex gap-6">
                  <label className="flex items-center gap-2"><input type="radio" name="dementiaMemory" checked={dementiaMemory} onChange={() => setDementiaMemory(true)} /> Yes</label>
                  <label className="flex items-center gap-2"><input type="radio" name="dementiaMemory" checked={!dementiaMemory} onChange={() => setDementiaMemory(false)} /> No</label>
                </div>
              </div>
              <div>
                <label className="block font-medium text-ink mb-2">Do you have difficulty finding the right words when speaking?</label>
                <div className="flex gap-6">
                  <label className="flex items-center gap-2"><input type="radio" name="dementiaWords" checked={dementiaWords} onChange={() => setDementiaWords(true)} /> Yes</label>
                  <label className="flex items-center gap-2"><input type="radio" name="dementiaWords" checked={!dementiaWords} onChange={() => setDementiaWords(false)} /> No</label>
                </div>
              </div>
              <div>
                <label className={labelClass}>What is today's date?</label>
                <input value={dementiaDate} onChange={(e) => setDementiaDate(e.target.value)} className={inputClass} placeholder="Patient response" />
              </div>
              <div>
                <label className={labelClass}>Where are we right now?</label>
                <input value={dementiaLocation} onChange={(e) => setDementiaLocation(e.target.value)} className={inputClass} placeholder="Patient response" />
              </div>
              <div>
                <label className="block font-medium text-ink mb-2">Have you noticed any changes in your ability to manage daily tasks like cooking, managing finances, or taking medications?</label>
                <div className="flex gap-6">
                  <label className="flex items-center gap-2"><input type="radio" name="dementiaDailyTasks" checked={dementiaDailyTasks} onChange={() => setDementiaDailyTasks(true)} /> Yes</label>
                  <label className="flex items-center gap-2"><input type="radio" name="dementiaDailyTasks" checked={!dementiaDailyTasks} onChange={() => setDementiaDailyTasks(false)} /> No</label>
                </div>
              </div>
              <div>
                <label className="block font-medium text-ink mb-2">Assessment Results:</label>
                <div className="flex gap-6">
                  <label className="flex items-center gap-2"><input type="radio" name="dementiaResults" checked={dementiaAssessmentResults === 'positive'} onChange={() => setDementiaAssessmentResults('positive')} /> Positive</label>
                  <label className="flex items-center gap-2"><input type="radio" name="dementiaResults" checked={dementiaAssessmentResults === 'negative'} onChange={() => setDementiaAssessmentResults('negative')} /> Negative</label>
                </div>
              </div>
              <div>
                <label className={labelClass}>Support Plan:</label>
                <textarea value={dementiaSupportPlan} onChange={(e) => setDementiaSupportPlan(e.target.value)} className={`${inputClass} h-20 resize-none`} />
              </div>
              <div>
                <label className={labelClass}>Additional Notes:</label>
                <textarea value={dementiaAdditionalNotes} onChange={(e) => setDementiaAdditionalNotes(e.target.value)} className={`${inputClass} h-20 resize-none`} />
              </div>
            </div>
          </div>
          <div id="screening-diabetes" className="border border-border-base rounded-xl p-4">
            <h4 className="text-sm font-semibold text-ink mb-4">Diabetes</h4>
            <div className="space-y-4 text-sm">
              <div>
                <label className="block font-medium text-ink mb-2">Does the patient have diabetes?</label>
                <div className="flex gap-6">
                  <label className="flex items-center gap-2"><input type="radio" name="diabetesHas" checked={diabetesHas} onChange={() => setDiabetesHas(true)} /> Yes</label>
                  <label className="flex items-center gap-2"><input type="radio" name="diabetesHas" checked={!diabetesHas} onChange={() => setDiabetesHas(false)} /> No</label>
                </div>
              </div>
              <div>
                <label className="block font-medium text-ink mb-2">Diabetes Type:</label>
                <div className="flex flex-wrap gap-6">
                  {['Type 1', 'Type 2', 'Gestational', 'Prediabetes'].map((type) => (
                    <label key={type} className="flex items-center gap-2">
                      <input type="radio" name="diabetesType" checked={diabetesType === type} onChange={() => setDiabetesType(type)} />
                      {type}
                    </label>
                  ))}
                </div>
              </div>
              <div>
                <label className="block font-medium text-ink mb-2">Current Status:</label>
                <div className="flex flex-wrap gap-6">
                  {['Controlled', 'Uncontrolled', 'Under MD care'].map((status) => (
                    <label key={status} className="flex items-center gap-2">
                      <input type="radio" name="diabetesStatus" checked={diabetesStatus === status} onChange={() => setDiabetesStatus(status)} />
                      {status}
                    </label>
                  ))}
                </div>
              </div>
              <div>
                <label className={labelClass}>Onset:</label>
                <input value={diabetesOnset} onChange={(e) => setDiabetesOnset(e.target.value)} className={inputClass} placeholder="e.g., Last 5 years, Last 10 years, Childhood" />
              </div>
              <div>
                <label className={labelClass}>Medications:</label>
                <input value={diabetesMeds} onChange={(e) => setDiabetesMeds(e.target.value)} className={inputClass} placeholder="e.g., Insulin, Metformin" />
              </div>
              <div>
                <label className={labelClass}>Additional Notes:</label>
                <textarea value={diabetesAdditionalNotes} onChange={(e) => setDiabetesAdditionalNotes(e.target.value)} className={`${inputClass} h-20 resize-none`} />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Medical History */}
      <section id="medical-history" className="scroll-mt-6 card p-6">
        <h3 className="text-sm font-bold uppercase tracking-wider text-primary mb-4">Medical History</h3>
        <div className="space-y-6">
          <CollapsibleSubsection title="Surgery History" id="mh-surgery">
            <DocumentListBlock
              label="Surgery History"
              emptyMessage="No items added yet. Click 'Add Items' to start documenting."
              items={surgeryHistory}
              onAdd={() => addToList(surgeryHistory, setSurgeryHistory, () => ({ id: crypto.randomUUID(), surgery: '', date: '', outcome: '', status: '' }))}
              renderItem={(item) => (
                <div key={item.id} className="grid grid-cols-[1fr_1fr_1fr_1fr_auto] gap-2 items-center">
                  <input value={item.surgery || ''} onChange={(e) => updateInList(surgeryHistory, setSurgeryHistory, item.id, (x) => ({ ...x, surgery: e.target.value }))} className={inputClass} placeholder="e.g., knee surgery" />
                  <input type="text" value={item.date || ''} onChange={(e) => updateInList(surgeryHistory, setSurgeryHistory, item.id, (x) => ({ ...x, date: e.target.value }))} className={inputClass} placeholder="mm/dd/yyyy" />
                  <input value={item.outcome || ''} onChange={(e) => updateInList(surgeryHistory, setSurgeryHistory, item.id, (x) => ({ ...x, outcome: e.target.value }))} className={inputClass} placeholder="e.g., healed, completed" />
                  <input value={item.status || ''} onChange={(e) => updateInList(surgeryHistory, setSurgeryHistory, item.id, (x) => ({ ...x, status: e.target.value }))} className={inputClass} placeholder="e.g., discharged, under MD" />
                  <button type="button" onClick={() => removeFromList(surgeryHistory, setSurgeryHistory, item.id)} className="p-2 text-subtext hover:text-error rounded-lg hover:bg-error/5 transition-colors" aria-label="Remove"><Trash2 size={16} /></button>
                </div>
              )}
              headerRow={['Surgery', 'Date', 'Outcome', 'Status']}
              buttons={['add', 'customize', 'copy', 'goal']}
              inputClass={inputClass}
              addBtnClass={addBtnClass}
            />
          </CollapsibleSubsection>
          <CollapsibleSubsection title="Medical Conditions" id="mh-conditions">
            <DocumentListBlock
              label="Medical Conditions"
              emptyMessage="No items added yet. Click 'Add Items' to start documenting."
              items={medicalConditions}
              onAdd={() => addToList(medicalConditions, setMedicalConditions, () => ({ id: crypto.randomUUID(), medicalCondition: '', onset: '', currentStatus: '', precaution: '', contraindication: '' }))}
              renderItem={(item) => (
                <div key={item.id} className="grid grid-cols-[1fr_1fr_1fr_1fr_1fr_auto] gap-2 items-center">
                  <input value={item.medicalCondition || ''} onChange={(e) => updateInList(medicalConditions, setMedicalConditions, item.id, (x) => ({ ...x, medicalCondition: e.target.value }))} className={inputClass} placeholder="e.g., high blood pressure" />
                  <input value={item.onset || ''} onChange={(e) => updateInList(medicalConditions, setMedicalConditions, item.id, (x) => ({ ...x, onset: e.target.value }))} className={inputClass} placeholder="e.g., last 5 years" />
                  <input value={item.currentStatus || ''} onChange={(e) => updateInList(medicalConditions, setMedicalConditions, item.id, (x) => ({ ...x, currentStatus: e.target.value }))} className={inputClass} placeholder="e.g., controlled, uncontrolled" />
                  <input value={item.precaution || ''} onChange={(e) => updateInList(medicalConditions, setMedicalConditions, item.id, (x) => ({ ...x, precaution: e.target.value }))} className={inputClass} placeholder="e.g., yes, no, or specify" />
                  <input value={item.contraindication || ''} onChange={(e) => updateInList(medicalConditions, setMedicalConditions, item.id, (x) => ({ ...x, contraindication: e.target.value }))} className={inputClass} placeholder="e.g., yes, no, cardiac" />
                  <button type="button" onClick={() => removeFromList(medicalConditions, setMedicalConditions, item.id)} className="p-2 text-subtext hover:text-error rounded-lg hover:bg-error/5 transition-colors" aria-label="Remove"><Trash2 size={16} /></button>
                </div>
              )}
              headerRow={['Medical Condition', 'Onset', 'Current Status', 'Precaution', 'Contraindication']}
              headerGridClass="grid-cols-[1fr_1fr_1fr_1fr_1fr_auto]"
              buttons={['add', 'customize', 'copy', 'goal']}
              inputClass={inputClass}
              addBtnClass={addBtnClass}
            />
          </CollapsibleSubsection>
          <CollapsibleSubsection title="Medication History" id="mh-medications">
            <DocumentListBlock
              label="Medication History"
              emptyMessage="No items added yet. Click 'Add Items' to start documenting."
              items={medications}
              onAdd={() => addToList(medications, setMedications, () => ({ id: crypto.randomUUID(), medication: '', dosage: '', frequency: '', routeOfAdministration: '' }))}
              renderItem={(item) => (
                <div key={item.id} className="grid grid-cols-[1fr_1fr_1fr_1fr_auto] gap-2 items-center">
                  <input value={item.medication || ''} onChange={(e) => updateInList(medications, setMedications, item.id, (x) => ({ ...x, medication: e.target.value }))} className={inputClass} placeholder="e.g., Lisinopril, Ibuprofen" />
                  <input value={item.dosage || ''} onChange={(e) => updateInList(medications, setMedications, item.id, (x) => ({ ...x, dosage: e.target.value }))} className={inputClass} placeholder="e.g., 10mg, 500mg" />
                  <input value={item.frequency || ''} onChange={(e) => updateInList(medications, setMedications, item.id, (x) => ({ ...x, frequency: e.target.value }))} className={inputClass} placeholder="e.g., once a day, 2-3x" />
                  <input value={item.routeOfAdministration || ''} onChange={(e) => updateInList(medications, setMedications, item.id, (x) => ({ ...x, routeOfAdministration: e.target.value }))} className={inputClass} placeholder="e.g., oral, by mouth, injection" />
                  <button type="button" onClick={() => removeFromList(medications, setMedications, item.id)} className="p-2 text-subtext hover:text-error rounded-lg hover:bg-error/5 transition-colors" aria-label="Remove"><Trash2 size={16} /></button>
                </div>
              )}
              headerRow={['Medication', 'Dosage', 'Frequency', 'Route Of Administration']}
              buttons={['add', 'customize', 'copy', 'goal']}
              inputClass={inputClass}
              addBtnClass={addBtnClass}
            />
          </CollapsibleSubsection>
        </div>
      </section>

                </>
              )}
              {soapSubpage === 'objective' && (
                <>

      {/* Observation */}
      <section id="observation" className="scroll-mt-6 card p-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-sm font-bold uppercase tracking-wider text-primary">Observation</h3>
          <button type="button" className="p-1 text-subtext hover:text-ink" aria-label="Collapse"><ChevronDown size={20} /></button>
        </div>
        <div className="mb-6">
          <label className="flex items-center gap-2 text-sm font-medium text-ink mb-1">Observation (Posture, Gait, Palpation)</label>
          <textarea value={observation} onChange={(e) => setObservation(e.target.value)} className={`${inputClass} h-20 resize-y`} placeholder="Describe posture, gait patterns, and palpation findings..." />
        </div>
      </section>

      {/* General */}
      <section id="objective-general" className="scroll-mt-6 card p-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-sm font-bold uppercase tracking-wider text-primary">General</h3>
          <button type="button" className="p-1 text-subtext hover:text-ink" aria-label="Collapse"><ChevronDown size={20} /></button>
        </div>
        <div className="space-y-6">
          <CollapsibleSubsection title="AROM" id="objective-arom" defaultOpen={true}>
          <ObjectiveTableSubsection
            label=""
            searchValue={aromSearch}
            onSearchChange={setAromSearch}
            items={aromEntries}
            onAdd={() => addToList(aromEntries, setAromEntries, () => ({ id: crypto.randomUUID(), motion: '', right: '', rightGrossStrength: '', left: '', leftGrossStrength: '', units: '0' }))}
            onRemove={(id) => removeFromList(aromEntries, setAromEntries, id)}
            onDuplicate={(item) => addToList(aromEntries, setAromEntries, () => ({ ...item, id: crypto.randomUUID() }))}
            comments={aromComments}
            onCommentsChange={setAromComments}
            commentsPlaceholder="Add comments for arom..."
            emptyMessage="No arom entries yet. Click &quot;Add Items&quot; to add one."
            headerRow={['Motion', 'Right', 'Right Gross Strength', 'Left', 'Left Gross Strength', 'Units', 'Actions']}
            renderRow={(item) => (
              <div key={item.id} className="grid gap-2 items-center" style={{ gridTemplateColumns: '1fr 70px 1fr 1fr 70px 70px auto' }}>
                <input value={item.motion} onChange={(e) => updateInList(aromEntries, setAromEntries, item.id, (x) => ({ ...x, motion: e.target.value }))} className={inputClass} placeholder="Select motion..." />
                <input type="number" value={item.right} onChange={(e) => updateInList(aromEntries, setAromEntries, item.id, (x) => ({ ...x, right: e.target.value }))} className={inputClass} />
                <select value={item.rightGrossStrength} onChange={(e) => updateInList(aromEntries, setAromEntries, item.id, (x) => ({ ...x, rightGrossStrength: e.target.value }))} className={inputClass}><option value="">Select...</option><option value="5">5</option><option value="4">4</option><option value="3">3</option><option value="2">2</option><option value="1">1</option><option value="0">0</option></select>
                <input type="number" value={item.left} onChange={(e) => updateInList(aromEntries, setAromEntries, item.id, (x) => ({ ...x, left: e.target.value }))} className={inputClass} />
                <select value={item.leftGrossStrength} onChange={(e) => updateInList(aromEntries, setAromEntries, item.id, (x) => ({ ...x, leftGrossStrength: e.target.value }))} className={inputClass}><option value="">Select...</option><option value="5">5</option><option value="4">4</option><option value="3">3</option><option value="2">2</option><option value="1">1</option><option value="0">0</option></select>
                <input type="number" value={item.units} onChange={(e) => updateInList(aromEntries, setAromEntries, item.id, (x) => ({ ...x, units: e.target.value }))} className={inputClass} placeholder="0" />
                <div className="flex gap-1">
                  <button type="button" onClick={() => addToList(aromEntries, setAromEntries, () => ({ ...item, id: crypto.randomUUID() }))} className="p-2 text-subtext hover:text-ink rounded-lg hover:bg-mist transition-colors" aria-label="Duplicate"><CopyPlus size={14} /></button>
                  <button type="button" onClick={() => removeFromList(aromEntries, setAromEntries, item.id)} className="p-2 text-subtext hover:text-error rounded-lg hover:bg-error/5 transition-colors" aria-label="Remove"><Trash2 size={14} /></button>
                </div>
              </div>
            )}
            inputClass={inputClass}
            addBtnClass={addBtnClass}
          />
          </CollapsibleSubsection>
          <CollapsibleSubsection title="PROM" id="objective-prom" defaultOpen={true}>
          <ObjectiveTableSubsection
            label=""
            searchValue={promSearch}
            onSearchChange={setPromSearch}
            items={promEntries}
            onAdd={() => addToList(promEntries, setPromEntries, () => ({ id: crypto.randomUUID(), motion: '', right: '', rightGrossStrength: '', left: '', leftGrossStrength: '', units: '0' }))}
            onRemove={(id) => removeFromList(promEntries, setPromEntries, id)}
            onDuplicate={(item) => addToList(promEntries, setPromEntries, () => ({ ...item, id: crypto.randomUUID() }))}
            comments={promComments}
            onCommentsChange={setPromComments}
            commentsPlaceholder="Add comments for prom..."
            emptyMessage="No prom entries yet. Click &quot;Add Items&quot; to add one."
            headerRow={['Motion', 'Right', 'Right Gross Strength', 'Left', 'Left Gross Strength', 'Units', 'Actions']}
            renderRow={(item) => (
              <div key={item.id} className="grid gap-2 items-center" style={{ gridTemplateColumns: '1fr 70px 1fr 1fr 70px 70px auto' }}>
                <input value={item.motion} onChange={(e) => updateInList(promEntries, setPromEntries, item.id, (x) => ({ ...x, motion: e.target.value }))} className={inputClass} placeholder="Select motion..." />
                <input type="number" value={item.right} onChange={(e) => updateInList(promEntries, setPromEntries, item.id, (x) => ({ ...x, right: e.target.value }))} className={inputClass} />
                <select value={item.rightGrossStrength} onChange={(e) => updateInList(promEntries, setPromEntries, item.id, (x) => ({ ...x, rightGrossStrength: e.target.value }))} className={inputClass}><option value="">Select...</option><option value="5">5</option><option value="4">4</option><option value="3">3</option><option value="2">2</option><option value="1">1</option><option value="0">0</option></select>
                <input type="number" value={item.left} onChange={(e) => updateInList(promEntries, setPromEntries, item.id, (x) => ({ ...x, left: e.target.value }))} className={inputClass} />
                <select value={item.leftGrossStrength} onChange={(e) => updateInList(promEntries, setPromEntries, item.id, (x) => ({ ...x, leftGrossStrength: e.target.value }))} className={inputClass}><option value="">Select...</option><option value="5">5</option><option value="4">4</option><option value="3">3</option><option value="2">2</option><option value="1">1</option><option value="0">0</option></select>
                <input type="number" value={item.units} onChange={(e) => updateInList(promEntries, setPromEntries, item.id, (x) => ({ ...x, units: e.target.value }))} className={inputClass} placeholder="0" />
                <div className="flex gap-1">
                  <button type="button" onClick={() => addToList(promEntries, setPromEntries, () => ({ ...item, id: crypto.randomUUID() }))} className="p-2 text-subtext hover:text-ink rounded-lg hover:bg-mist transition-colors" aria-label="Duplicate"><CopyPlus size={14} /></button>
                  <button type="button" onClick={() => removeFromList(promEntries, setPromEntries, item.id)} className="p-2 text-subtext hover:text-error rounded-lg hover:bg-error/5 transition-colors" aria-label="Remove"><Trash2 size={14} /></button>
                </div>
              </div>
            )}
            inputClass={inputClass}
            addBtnClass={addBtnClass}
          />
          </CollapsibleSubsection>
          <CollapsibleSubsection title="Girth" id="objective-girth" defaultOpen={true}>
          <ObjectiveTableSubsection
            label=""
            searchValue={girthSearch}
            onSearchChange={setGirthSearch}
            items={girthEntries}
            onAdd={() => addToList(girthEntries, setGirthEntries, () => ({ id: crypto.randomUUID(), measurement: '', left: '', right: '', units: 'Inches' }))}
            onRemove={(id) => removeFromList(girthEntries, setGirthEntries, id)}
            onDuplicate={(item) => addToList(girthEntries, setGirthEntries, () => ({ ...item, id: crypto.randomUUID() }))}
            comments={girthComments}
            onCommentsChange={setGirthComments}
            commentsPlaceholder="Add comments for girth..."
            emptyMessage="No girth measurements added yet. Click &quot;Add Items&quot; to add one."
            headerRow={['Measurement', 'Left', 'Right', 'Units', 'Actions']}
            renderRow={(item) => (
              <div key={item.id} className="grid grid-cols-[1fr_80px_80px_1fr_auto] gap-2 items-center">
                <input value={item.measurement} onChange={(e) => updateInList(girthEntries, setGirthEntries, item.id, (x) => ({ ...x, measurement: e.target.value }))} className={inputClass} placeholder="Select measurement..." />
                <input type="number" value={item.left} onChange={(e) => updateInList(girthEntries, setGirthEntries, item.id, (x) => ({ ...x, left: e.target.value }))} className={inputClass} />
                <input type="number" value={item.right} onChange={(e) => updateInList(girthEntries, setGirthEntries, item.id, (x) => ({ ...x, right: e.target.value }))} className={inputClass} />
                <select value={item.units} onChange={(e) => updateInList(girthEntries, setGirthEntries, item.id, (x) => ({ ...x, units: e.target.value }))} className={inputClass}><option value="Inches">Inches</option><option value="cm">cm</option></select>
                <div className="flex gap-1">
                  <button type="button" onClick={() => addToList(girthEntries, setGirthEntries, () => ({ ...item, id: crypto.randomUUID() }))} className="p-2 text-subtext hover:text-ink rounded-lg hover:bg-mist transition-colors" aria-label="Duplicate"><CopyPlus size={14} /></button>
                  <button type="button" onClick={() => removeFromList(girthEntries, setGirthEntries, item.id)} className="p-2 text-subtext hover:text-error rounded-lg hover:bg-error/5 transition-colors" aria-label="Remove"><Trash2 size={14} /></button>
                </div>
              </div>
            )}
            inputClass={inputClass}
            addBtnClass={addBtnClass}
          />
          </CollapsibleSubsection>
          <CollapsibleSubsection title="Muscle Testing" id="objective-muscle" defaultOpen={true}>
            <div className="space-y-6">
              <CollapsibleSubsection title="Muscle Testing" id="objective-muscle-test" defaultOpen={true}>
              <ObjectiveTableSubsection
                label=""
                searchValue={muscleSearch}
                onSearchChange={setMuscleSearch}
                items={muscleTestingEntries}
                onAdd={() => addToList(muscleTestingEntries, setMuscleTestingEntries, () => ({ id: crypto.randomUUID(), muscle: '', rightGrade: '', leftGrade: '', comments: '' }))}
                onRemove={(id) => removeFromList(muscleTestingEntries, setMuscleTestingEntries, id)}
                onDuplicate={(item) => addToList(muscleTestingEntries, setMuscleTestingEntries, () => ({ ...item, id: crypto.randomUUID() }))}
                emptyMessage="No muscle testing entries yet. Click &quot;Add Items&quot; to add one."
                headerRow={['Muscle', 'Right Grade', 'Left Grade', 'Comments', 'Actions']}
                renderRow={(item) => (
                  <div key={item.id} className="grid grid-cols-[1fr_1fr_1fr_1fr_auto] gap-2 items-center">
                    <input value={item.muscle} onChange={(e) => updateInList(muscleTestingEntries, setMuscleTestingEntries, item.id, (x) => ({ ...x, muscle: e.target.value }))} className={inputClass} placeholder="Select muscle..." />
                    <select value={item.rightGrade} onChange={(e) => updateInList(muscleTestingEntries, setMuscleTestingEntries, item.id, (x) => ({ ...x, rightGrade: e.target.value }))} className={inputClass}><option value="">Select...</option><option value="5">5</option><option value="4">4</option><option value="3">3</option><option value="2">2</option><option value="1">1</option><option value="0">0</option></select>
                    <select value={item.leftGrade} onChange={(e) => updateInList(muscleTestingEntries, setMuscleTestingEntries, item.id, (x) => ({ ...x, leftGrade: e.target.value }))} className={inputClass}><option value="">Select...</option><option value="5">5</option><option value="4">4</option><option value="3">3</option><option value="2">2</option><option value="1">1</option><option value="0">0</option></select>
                    <input value={item.comments} onChange={(e) => updateInList(muscleTestingEntries, setMuscleTestingEntries, item.id, (x) => ({ ...x, comments: e.target.value }))} className={inputClass} placeholder="Comments..." />
                    <div className="flex gap-1">
                      <button type="button" onClick={() => addToList(muscleTestingEntries, setMuscleTestingEntries, () => ({ ...item, id: crypto.randomUUID() }))} className="p-2 text-subtext hover:text-ink rounded-lg hover:bg-mist transition-colors" aria-label="Duplicate"><CopyPlus size={14} /></button>
                      <button type="button" onClick={() => removeFromList(muscleTestingEntries, setMuscleTestingEntries, item.id)} className="p-2 text-subtext hover:text-error rounded-lg hover:bg-error/5 transition-colors" aria-label="Remove"><Trash2 size={14} /></button>
                    </div>
                  </div>
                )}
                inputClass={inputClass}
                addBtnClass={addBtnClass}
              />
              </CollapsibleSubsection>
              <CollapsibleSubsection title="Special Tests" id="objective-special-tests" defaultOpen={true}>
              <ObjectiveTableSubsection
                label=""
                searchValue={specialTestsSearch}
                onSearchChange={setSpecialTestsSearch}
                items={specialTestsEntries}
                onAdd={() => addToList(specialTestsEntries, setSpecialTestsEntries, () => ({ id: crypto.randomUUID(), testName: '', rightResult: '', leftResult: '', comments: '' }))}
                onRemove={(id) => removeFromList(specialTestsEntries, setSpecialTestsEntries, id)}
                onDuplicate={(item) => addToList(specialTestsEntries, setSpecialTestsEntries, () => ({ ...item, id: crypto.randomUUID() }))}
                emptyMessage="No special tests added yet. Click &quot;Add Items&quot; to add one."
                headerRow={['Test Name', 'Right Result', 'Left Result', 'Comments', 'Actions']}
                renderRow={(item) => (
                  <div key={item.id} className="grid grid-cols-[1fr_1fr_1fr_1fr_auto] gap-2 items-center">
                    <input value={item.testName} onChange={(e) => updateInList(specialTestsEntries, setSpecialTestsEntries, item.id, (x) => ({ ...x, testName: e.target.value }))} className={inputClass} placeholder="Select test..." />
                    <select value={item.rightResult} onChange={(e) => updateInList(specialTestsEntries, setSpecialTestsEntries, item.id, (x) => ({ ...x, rightResult: e.target.value }))} className={inputClass}><option value="">Select...</option><option value="+">+</option><option value="-">-</option><option value="+/-">+/-</option></select>
                    <select value={item.leftResult} onChange={(e) => updateInList(specialTestsEntries, setSpecialTestsEntries, item.id, (x) => ({ ...x, leftResult: e.target.value }))} className={inputClass}><option value="">Select...</option><option value="+">+</option><option value="-">-</option><option value="+/-">+/-</option></select>
                    <input value={item.comments} onChange={(e) => updateInList(specialTestsEntries, setSpecialTestsEntries, item.id, (x) => ({ ...x, comments: e.target.value }))} className={inputClass} placeholder="Comments..." />
                    <div className="flex gap-1">
                      <button type="button" onClick={() => addToList(specialTestsEntries, setSpecialTestsEntries, () => ({ ...item, id: crypto.randomUUID() }))} className="p-2 text-subtext hover:text-ink rounded-lg hover:bg-mist transition-colors" aria-label="Duplicate"><CopyPlus size={14} /></button>
                      <button type="button" onClick={() => removeFromList(specialTestsEntries, setSpecialTestsEntries, item.id)} className="p-2 text-subtext hover:text-error rounded-lg hover:bg-error/5 transition-colors" aria-label="Remove"><Trash2 size={14} /></button>
                    </div>
                  </div>
                )}
                inputClass={inputClass}
                addBtnClass={addBtnClass}
              />
              </CollapsibleSubsection>
            </div>
          </CollapsibleSubsection>
        </div>
      </section>

      {/* Neurological */}
      <section id="objective-neurological" className="scroll-mt-6 card p-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-sm font-bold uppercase tracking-wider text-primary">Neurological</h3>
          <button type="button" className="p-1 text-subtext hover:text-ink" aria-label="Collapse"><ChevronDown size={20} /></button>
        </div>
        <div className="space-y-6">
          <CollapsibleSubsection title="Myotomes" id="objective-myotomes" defaultOpen={true}>
          <ObjectiveTableSubsection
            label=""
            searchValue={myotomesSearch}
            onSearchChange={setMyotomesSearch}
            items={myotomesEntries}
            onAdd={() => addToList(myotomesEntries, setMyotomesEntries, () => ({ id: crypto.randomUUID(), myotome: '', right: '', left: '', comments: '' }))}
            onRemove={(id) => removeFromList(myotomesEntries, setMyotomesEntries, id)}
            onDuplicate={(item) => addToList(myotomesEntries, setMyotomesEntries, () => ({ ...item, id: crypto.randomUUID() }))}
            emptyMessage="No myotome entries yet. Click &quot;Add Items&quot; to add one."
            headerRow={['Myotome', 'Right', 'Left', 'Comments', 'Actions']}
            renderRow={(item) => (
              <div key={item.id} className="grid grid-cols-[1fr_1fr_1fr_1fr_auto] gap-2 items-center">
                <input value={item.myotome} onChange={(e) => updateInList(myotomesEntries, setMyotomesEntries, item.id, (x) => ({ ...x, myotome: e.target.value }))} className={inputClass} placeholder="Select myotome..." />
                <select value={item.right} onChange={(e) => updateInList(myotomesEntries, setMyotomesEntries, item.id, (x) => ({ ...x, right: e.target.value }))} className={inputClass}><option value="">Select...</option><option value="+">+</option><option value="-">-</option></select>
                <select value={item.left} onChange={(e) => updateInList(myotomesEntries, setMyotomesEntries, item.id, (x) => ({ ...x, left: e.target.value }))} className={inputClass}><option value="">Select...</option><option value="+">+</option><option value="-">-</option></select>
                <input value={item.comments} onChange={(e) => updateInList(myotomesEntries, setMyotomesEntries, item.id, (x) => ({ ...x, comments: e.target.value }))} className={inputClass} placeholder="Comments..." />
                <div className="flex gap-1">
                  <button type="button" onClick={() => addToList(myotomesEntries, setMyotomesEntries, () => ({ ...item, id: crypto.randomUUID() }))} className="p-2 text-subtext hover:text-ink rounded-lg hover:bg-mist transition-colors" aria-label="Duplicate"><CopyPlus size={14} /></button>
                  <button type="button" onClick={() => removeFromList(myotomesEntries, setMyotomesEntries, item.id)} className="p-2 text-subtext hover:text-error rounded-lg hover:bg-error/5 transition-colors" aria-label="Remove"><Trash2 size={14} /></button>
                </div>
              </div>
            )}
            inputClass={inputClass}
            addBtnClass={addBtnClass}
          />
          </CollapsibleSubsection>
          <CollapsibleSubsection title="Dermatomes" id="objective-dermatomes" defaultOpen={true}>
          <ObjectiveTableSubsection
            label=""
            searchValue={dermatomesSearch}
            onSearchChange={setDermatomesSearch}
            items={dermatomesEntries}
            onAdd={() => addToList(dermatomesEntries, setDermatomesEntries, () => ({ id: crypto.randomUUID(), dermatome: '', right: '', left: '', comments: '' }))}
            onRemove={(id) => removeFromList(dermatomesEntries, setDermatomesEntries, id)}
            onDuplicate={(item) => addToList(dermatomesEntries, setDermatomesEntries, () => ({ ...item, id: crypto.randomUUID() }))}
            emptyMessage="No dermatome entries yet. Click &quot;Add Items&quot; to add one."
            headerRow={['Dermatome', 'Right', 'Left', 'Comments', 'Actions']}
            renderRow={(item) => (
              <div key={item.id} className="grid grid-cols-[1fr_1fr_1fr_1fr_auto] gap-2 items-center">
                <input value={item.dermatome} onChange={(e) => updateInList(dermatomesEntries, setDermatomesEntries, item.id, (x) => ({ ...x, dermatome: e.target.value }))} className={inputClass} placeholder="Select dermatome..." />
                <select value={item.right} onChange={(e) => updateInList(dermatomesEntries, setDermatomesEntries, item.id, (x) => ({ ...x, right: e.target.value }))} className={inputClass}><option value="">Select...</option><option value="+">+</option><option value="-">-</option></select>
                <select value={item.left} onChange={(e) => updateInList(dermatomesEntries, setDermatomesEntries, item.id, (x) => ({ ...x, left: e.target.value }))} className={inputClass}><option value="">Select...</option><option value="+">+</option><option value="-">-</option></select>
                <input value={item.comments} onChange={(e) => updateInList(dermatomesEntries, setDermatomesEntries, item.id, (x) => ({ ...x, comments: e.target.value }))} className={inputClass} placeholder="Comments..." />
                <div className="flex gap-1">
                  <button type="button" onClick={() => addToList(dermatomesEntries, setDermatomesEntries, () => ({ ...item, id: crypto.randomUUID() }))} className="p-2 text-subtext hover:text-ink rounded-lg hover:bg-mist transition-colors" aria-label="Duplicate"><CopyPlus size={14} /></button>
                  <button type="button" onClick={() => removeFromList(dermatomesEntries, setDermatomesEntries, item.id)} className="p-2 text-subtext hover:text-error rounded-lg hover:bg-error/5 transition-colors" aria-label="Remove"><Trash2 size={14} /></button>
                </div>
              </div>
            )}
            inputClass={inputClass}
            addBtnClass={addBtnClass}
          />
          </CollapsibleSubsection>
          <CollapsibleSubsection title="Reflexes" id="objective-reflexes" defaultOpen={true}>
          <ObjectiveTableSubsection
            label=""
            searchValue={reflexesSearch}
            onSearchChange={setReflexesSearch}
            items={reflexesEntries}
            onAdd={() => addToList(reflexesEntries, setReflexesEntries, () => ({ id: crypto.randomUUID(), reflexName: '', right: '', left: '', comments: '' }))}
            onRemove={(id) => removeFromList(reflexesEntries, setReflexesEntries, id)}
            onDuplicate={(item) => addToList(reflexesEntries, setReflexesEntries, () => ({ ...item, id: crypto.randomUUID() }))}
            emptyMessage="No reflex entries yet. Click &quot;Add Items&quot; to add one."
            headerRow={['Reflex Name', 'Right', 'Left', 'Comments', 'Actions']}
            renderRow={(item) => (
              <div key={item.id} className="grid grid-cols-[1fr_1fr_1fr_1fr_auto] gap-2 items-center">
                <input value={item.reflexName} onChange={(e) => updateInList(reflexesEntries, setReflexesEntries, item.id, (x) => ({ ...x, reflexName: e.target.value }))} className={inputClass} placeholder="Select reflex..." />
                <select value={item.right} onChange={(e) => updateInList(reflexesEntries, setReflexesEntries, item.id, (x) => ({ ...x, right: e.target.value }))} className={inputClass}><option value="">Select...</option><option value="+">+</option><option value="-">-</option><option value="2+">2+</option><option value="1+">1+</option></select>
                <select value={item.left} onChange={(e) => updateInList(reflexesEntries, setReflexesEntries, item.id, (x) => ({ ...x, left: e.target.value }))} className={inputClass}><option value="">Select...</option><option value="+">+</option><option value="-">-</option><option value="2+">2+</option><option value="1+">1+</option></select>
                <input value={item.comments} onChange={(e) => updateInList(reflexesEntries, setReflexesEntries, item.id, (x) => ({ ...x, comments: e.target.value }))} className={inputClass} placeholder="Comments..." />
                <div className="flex gap-1">
                  <button type="button" onClick={() => addToList(reflexesEntries, setReflexesEntries, () => ({ ...item, id: crypto.randomUUID() }))} className="p-2 text-subtext hover:text-ink rounded-lg hover:bg-mist transition-colors" aria-label="Duplicate"><CopyPlus size={14} /></button>
                  <button type="button" onClick={() => removeFromList(reflexesEntries, setReflexesEntries, item.id)} className="p-2 text-subtext hover:text-error rounded-lg hover:bg-error/5 transition-colors" aria-label="Remove"><Trash2 size={14} /></button>
                </div>
              </div>
            )}
            inputClass={inputClass}
            addBtnClass={addBtnClass}
          />
          </CollapsibleSubsection>
        </div>
      </section>
      <section id="functional-testing" className="scroll-mt-6 card p-6">
        <h3 className="text-sm font-bold uppercase tracking-wider text-primary mb-4">Functional Testing (LEFS, DASH, Sit-Stand, etc.)</h3>
        <div className="space-y-4">
          <div>
            <label className="flex items-center gap-2 text-sm font-medium text-ink mb-1">
              Functional Assessment
            </label>
            <textarea value={functionalTesting} onChange={(e) => setFunctionalTesting(e.target.value)} className={`${inputClass} h-24 resize-none`} placeholder="Document functional assessment results and scores..." />
          </div>
          <div>
            <label className="flex items-center gap-2 text-sm font-medium text-ink mb-1">
              Current Functional Limitations
            </label>
            <textarea value={currentFunctionalLimitations} onChange={(e) => setCurrentFunctionalLimitations(e.target.value)} className={`${inputClass} h-24 resize-none`} placeholder="Document current functional limitations affecting daily activities..." />
          </div>
        </div>
      </section>
      <section id="treatments" className="scroll-mt-6 card p-6">
        <h3 className="text-sm font-bold uppercase tracking-wider text-primary mb-4">Treatments</h3>
        <p className="text-sm text-subtext mb-3">Document treatments performed during this session. Units are calculated as 1 unit per 15 minutes.</p>
        <div className="space-y-3">
          <button type="button" onClick={() => addToList(objectiveTreatments, setObjectiveTreatments, () => ({ id: crypto.randomUUID(), cptCode: '', description: '', units: 0, time: 0 }))} className={addBtnClass}>+ Add Treatment</button>
          <div className="min-h-[120px] rounded-lg border border-border-base bg-mist/30 p-4">
            {objectiveTreatments.length === 0 ? (
              <p className="text-subtext text-sm">No treatments added yet.<br /><span className="text-xs">Click &apos;Add Treatment&apos; to start documenting.</span></p>
            ) : (
              <div className="space-y-2">
                {objectiveTreatments.map((item) => (
                  <div key={item.id} className="flex gap-2 items-center flex-wrap">
                    <input value={item.cptCode} onChange={(e) => updateInList(objectiveTreatments, setObjectiveTreatments, item.id, (x) => ({ ...x, cptCode: e.target.value }))} className={`${inputClass} w-24`} placeholder="CPT" />
                    <input value={item.description} onChange={(e) => updateInList(objectiveTreatments, setObjectiveTreatments, item.id, (x) => ({ ...x, description: e.target.value }))} className={`${inputClass} flex-1 min-w-[120px]`} placeholder="Description" />
                    <input type="number" value={item.units || ''} onChange={(e) => updateInList(objectiveTreatments, setObjectiveTreatments, item.id, (x) => ({ ...x, units: parseInt(e.target.value, 10) || 0 }))} className={`${inputClass} w-14`} placeholder="Units" />
                    <input type="number" value={item.time ?? ''} onChange={(e) => updateInList(objectiveTreatments, setObjectiveTreatments, item.id, (x) => ({ ...x, time: parseInt(e.target.value, 10) || 0 }))} className={`${inputClass} w-14`} placeholder="Min" />
                    <button type="button" onClick={() => removeFromList(objectiveTreatments, setObjectiveTreatments, item.id)} className="p-2 text-subtext hover:text-error rounded-lg hover:bg-error/5 transition-colors" aria-label="Remove"><Trash2 size={14} /></button>
                  </div>
                ))}
              </div>
            )}
          </div>
          <div>
            <label className={labelClass}>Patient Response to Treatment</label>
            <textarea value={patientResponseToTreatment} onChange={(e) => setPatientResponseToTreatment(e.target.value)} className={`${inputClass} h-16 resize-none`} placeholder="..." />
          </div>
        </div>
      </section>

      {/* Assessment & Goals */}
      <section className="scroll-mt-6 card p-6 space-y-4">
      <CollapsibleSubsection title="Goals" id="goals" defaultOpen={true}>
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h4 className="text-sm font-semibold text-ink flex items-center gap-2">
              Goals
            </h4>
            <button type="button" className="px-3 py-1.5 text-sm font-medium text-primary border border-primary rounded-lg hover:bg-primary/5 flex items-center gap-1">
              Copy from Previous Note
              <ChevronDown size={14} />
            </button>
          </div>
          <div className="flex gap-2 flex-wrap">
            <select value={newGoalType} onChange={(e) => setNewGoalType(e.target.value as 'short-term' | 'long-term')} className={`${inputClass} w-36`}>
              <option value="short-term">Short-term</option>
              <option value="long-term">Long-term</option>
            </select>
            <input type="text" value={newGoalText} onChange={(e) => setNewGoalText(e.target.value)} className={`${inputClass} flex-1 min-w-[200px]`} placeholder="Enter goal..." />
            <button type="button" onClick={() => { if (newGoalText.trim()) { addToList(goals, setGoals, () => ({ id: crypto.randomUUID(), text: newGoalText.trim(), type: newGoalType })); setNewGoalText(''); } }} className={addBtnClass}>+ Add</button>
          </div>
          <div className="min-h-[80px] rounded-lg border border-border-base bg-mist/30 p-4">
            {goals.length === 0 ? (
              <p className="text-subtext text-sm">No goals added yet. Add a goal above.</p>
            ) : (
              <div className="space-y-2">
                {goals.map((item) => (
                  <div key={item.id} className="flex gap-2 items-center">
                    <select value={item.type} onChange={(e) => updateInList(goals, setGoals, item.id, (x) => ({ ...x, type: e.target.value as 'short-term' | 'long-term' }))} className={`${inputClass} w-32`}>
                      <option value="short-term">Short-term</option>
                      <option value="long-term">Long-term</option>
                    </select>
                    <input value={item.text} onChange={(e) => updateInList(goals, setGoals, item.id, (x) => ({ ...x, text: e.target.value }))} className={`${inputClass} flex-1`} placeholder="Goal" />
                    <button type="button" onClick={() => removeFromList(goals, setGoals, item.id)} className="p-2 text-subtext hover:text-error rounded-lg hover:bg-error/5 transition-colors" aria-label="Remove"><Trash2 size={14} /></button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </CollapsibleSubsection>
      <CollapsibleSubsection title="Assessment" id="assessment" defaultOpen={true}>
        <div className="space-y-6">
          <div className="flex items-center justify-end">
            <button type="button" className="px-3 py-1.5 text-sm font-medium text-primary border border-primary rounded-lg hover:bg-primary/5 flex items-center gap-1">
              Copy from Previous Note
              <ChevronDown size={14} />
            </button>
          </div>

          <div>
            <label className="flex items-center gap-2 text-sm font-semibold text-ink mb-2">
              Problem List
            </label>
            <div className="flex gap-2 flex-wrap items-center mb-2">
              <div className="relative flex-1 min-w-[200px]">
                <Search size={14} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-subtext" />
                <input type="text" value={problemListSearch} onChange={(e) => setProblemListSearch(e.target.value)} placeholder="Search Problems (Ctrl-D)" className={`${inputClass} pl-8 w-full`} />
              </div>
              <button type="button" onClick={() => addToList(problems, setProblems, () => ({ id: crypto.randomUUID(), icdCode: '', description: '' }))} className={addBtnClass}>+ Add Problems</button>
              <button type="button" className="text-sm font-medium text-subtext hover:text-ink transition-colors flex items-center gap-1"><Settings2 size={14} /> Customize Drop Downs</button>
            </div>
            <div className="min-h-[80px] rounded-lg border border-border-base bg-mist/30 p-4 mb-3">
              {problems.length === 0 ? (
                <p className="text-subtext text-sm">No problems added yet. Click &apos;Add Problems&apos; to add one.</p>
              ) : (
                <div className="space-y-2">
                  {problems.map((item) => (
                    <div key={item.id} className="flex gap-2 items-center">
                      <input value={item.icdCode} onChange={(e) => updateInList(problems, setProblems, item.id, (x) => ({ ...x, icdCode: e.target.value }))} className={`${inputClass} w-24`} placeholder="ICD" />
                      <input value={item.description} onChange={(e) => updateInList(problems, setProblems, item.id, (x) => ({ ...x, description: e.target.value }))} className={`${inputClass} flex-1`} placeholder="Description" />
                      <button type="button" onClick={() => removeFromList(problems, setProblems, item.id)} className="p-2 text-subtext hover:text-error rounded-lg hover:bg-error/5 transition-colors" aria-label="Remove"><Trash2 size={14} /></button>
                    </div>
                  ))}
                </div>
              )}
            </div>
            <label className={labelClass}>Comments</label>
            <textarea value={problemListComments} onChange={(e) => setProblemListComments(e.target.value)} className={`${inputClass} h-16 resize-none`} placeholder="Problem list comments..." />
          </div>

          <div>
            <label className="flex items-center gap-2 text-sm font-semibold text-ink mb-2">
              Assessment Entries
            </label>
            <div className="flex gap-2 flex-wrap items-center mb-2">
              <button type="button" onClick={() => addToList(assessmentEntries, setAssessmentEntries, () => ({ id: crypto.randomUUID(), text: '' }))} className={addBtnClass}>+ Add Items</button>
              <button type="button" className="text-sm font-medium text-subtext hover:text-ink transition-colors flex items-center gap-1"><Settings2 size={14} /> Customize Drop Downs</button>
            </div>
            <div className="min-h-[80px] rounded-lg border border-border-base bg-mist/30 p-4 mb-3">
              {assessmentEntries.length === 0 ? (
                <p className="text-subtext text-sm">No assessment entries yet. Click &apos;Add Items&apos; to add one.</p>
              ) : (
                <div className="space-y-2">
                  {assessmentEntries.map((item) => (
                    <div key={item.id} className="flex gap-2 items-center">
                      <textarea value={item.text} onChange={(e) => updateInList(assessmentEntries, setAssessmentEntries, item.id, (x) => ({ ...x, text: e.target.value }))} className={`${inputClass} flex-1 h-16 resize-none`} placeholder="Assessment finding" />
                      <button type="button" onClick={() => removeFromList(assessmentEntries, setAssessmentEntries, item.id)} className="p-2 text-subtext hover:text-error rounded-lg hover:bg-error/5 transition-colors shrink-0" aria-label="Remove"><Trash2 size={14} /></button>
                    </div>
                  ))}
                </div>
              )}
            </div>
            <label className={labelClass}>Comments</label>
            <textarea value={assessmentEntriesComments} onChange={(e) => setAssessmentEntriesComments(e.target.value)} className={`${inputClass} h-16 resize-none`} placeholder="Assessment entries comments..." />
          </div>

          <div>
            <label className={labelClass}>Potential To Reach Goals</label>
            <select value={potentialToReachGoals} onChange={(e) => setPotentialToReachGoals(e.target.value)} className={inputClass}>
              <option value="">Select...</option>
              <option value="Good">Good</option>
              <option value="Fair">Fair</option>
              <option value="Poor">Poor</option>
            </select>
          </div>
          <div>
            <label className={labelClass}>Overall Assessment</label>
            <input type="text" value={overallAssessment} onChange={(e) => setOverallAssessment(e.target.value)} className={inputClass} placeholder="Overall assessment summary" />
          </div>
        </div>
      </CollapsibleSubsection>
      </section>

      <section id="plan" className="scroll-mt-6 card p-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-sm font-bold uppercase tracking-wider text-primary flex items-center gap-2">
            Plan
          </h3>
          <button type="button" className="p-1 text-subtext hover:text-ink" aria-label="Collapse">
            <ChevronDown size={20} />
          </button>
        </div>
        <div className="space-y-6">
          <div className="flex flex-wrap gap-2 items-center">
            <div className="relative">
              <button type="button" className="px-4 py-2 text-sm font-medium text-primary border border-primary rounded-lg hover:bg-primary/5 flex items-center gap-1">
                Copy from Previous Note
                <ChevronDown size={16} />
              </button>
            </div>
            <label className="flex items-center gap-2 cursor-pointer">
              <input type="checkbox" checked={recommendPT} onChange={(e) => setRecommendPT(e.target.checked)} className="rounded border-border-base" />
              <span className="text-sm font-medium">Recommend PT</span>
            </label>
          </div>

          <div>
            <DocumentListBlock
              label="Other Recommendations"
              emptyMessage="No recommendations added yet. Click 'Add Items' to add one."
              items={otherRecommendations}
              onAdd={() => addToList(otherRecommendations, setOtherRecommendations, () => ({ id: crypto.randomUUID(), text: '' }))}
              renderItem={(item) => (
                <div key={item.id} className="flex gap-2 items-center">
                  <input value={item.text} onChange={(e) => updateInList(otherRecommendations, setOtherRecommendations, item.id, (x) => ({ ...x, text: e.target.value }))} className={`${inputClass} flex-1`} placeholder="Recommendation" />
                  <button type="button" onClick={() => removeFromList(otherRecommendations, setOtherRecommendations, item.id)} className="p-2 text-subtext hover:text-error rounded-lg hover:bg-error/5 transition-colors" aria-label="Remove"><Trash2 size={14} /></button>
                </div>
              )}
              buttons={['add']}
              inputClass={inputClass}
              addBtnClass={addBtnClass}
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className={labelClass}>Treatment Frequency</label>
              <select value={frequency} onChange={(e) => setFrequency(e.target.value)} className={inputClass}>
                <option value="">Select frequency...</option>
                <option value="1x/week">1x/week</option>
                <option value="2x/week">2x/week</option>
                <option value="3x/week">3x/week</option>
                <option value="4x/week">4x/week</option>
                <option value="5x/week">5x/week</option>
                <option value="Daily">Daily</option>
              </select>
            </div>
            <div>
              <label className={labelClass}>Duration</label>
              <select value={duration} onChange={(e) => setDuration(e.target.value)} className={inputClass}>
                <option value="">Select duration...</option>
                <option value="2 weeks">2 weeks</option>
                <option value="4 weeks">4 weeks</option>
                <option value="4-6 weeks">4-6 weeks</option>
                <option value="6 weeks">6 weeks</option>
                <option value="8 weeks">8 weeks</option>
                <option value="12 weeks">12 weeks</option>
              </select>
            </div>
          </div>

          <div>
            <label className={labelClass}>Summary of Selected Information</label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="rounded-lg border border-border-base bg-mist/30 p-3 text-sm">
                <span className="font-medium text-subtext">Goals: </span>
                {goals.length > 0 ? goals.map(g => g.text).filter(Boolean).join('; ') || '—' : 'No goals added yet.'}
              </div>
              <div className="rounded-lg border border-border-base bg-mist/30 p-3 text-sm">
                <span className="font-medium text-subtext">Assessment Findings: </span>
                {assessmentEntries.length > 0 ? assessmentEntries.map(a => a.text).filter(Boolean).join('; ') || '—' : 'No assessment findings added yet.'}
              </div>
              <div className="rounded-lg border border-border-base bg-mist/30 p-3 text-sm">
                <span className="font-medium text-subtext">Current Functional Limitations: </span>
                {currentFunctionalLimitations || 'No functional limitations documented yet.'}
              </div>
              <div className="rounded-lg border border-border-base bg-mist/30 p-3 text-sm">
                <span className="font-medium text-subtext">Treatments Performed: </span>
                {objectiveTreatments.length > 0 ? objectiveTreatments.map(t => t.description).filter(Boolean).join(', ') || '—' : 'No treatments performed yet.'}
              </div>
            </div>
          </div>

          <button type="button" onClick={() => setTreatmentPlan(`Based on goals: ${goals.map(g => g.text).filter(Boolean).join('; ') || '—'}. Assessment: ${overallAssessment || '—'}. Functional limitations: ${currentFunctionalLimitations || '—'}. Treatments: ${objectiveTreatments.map(t => t.description).filter(Boolean).join(', ') || '—'}.`)} className="px-4 py-2 text-sm font-medium text-subtext border border-border-base rounded-lg hover:bg-mist flex items-center gap-2">
            <Sparkles size={16} />
            Auto-generate Treatment Plan
          </button>

          <div>
            <label className={labelClass}>Treatment Plan</label>
            <textarea value={treatmentPlan} onChange={(e) => setTreatmentPlan(e.target.value)} className={`${inputClass} h-24 resize-none`} placeholder="Treatment plan will be generated based on selected information, or enter manually..." />
          </div>
        </div>
      </section>

                </>
              )}
              {soapSubpage === 'billing' && (
                <>

      {/* Billing */}
      <section id="billing" className="scroll-mt-6 card p-6">
        <h3 className="text-sm font-bold uppercase tracking-wider text-primary mb-4 flex items-center gap-2">
          Billing
          <Check size={18} className="text-success" aria-label="Complete" />
        </h3>
        {billingCharges.length === 0 ? (
          <div className="p-10 border border-dashed border-border-base rounded-2xl bg-mist/30 text-center">
            <p className="font-medium text-ink">No charges generated yet</p>
            <p className="text-sm text-subtext mt-2">Charges will appear automatically when treatments are documented in the Objective section.</p>
          </div>
        ) : (
          <div>
            <div className="border border-border-base rounded-xl overflow-hidden">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-mist/50 border-b border-border-base">
                    <th className="text-left p-3 font-semibold">Code</th>
                    <th className="text-left p-3 font-semibold">Description</th>
                    <th className="text-right p-3 font-semibold">Units</th>
                    <th className="text-right p-3 font-semibold">Time</th>
                    <th className="w-10"></th>
                  </tr>
                </thead>
                <tbody>
                  {billingCharges.map((c, i) => (
                    <tr key={i} className="border-b border-border-base last:border-0">
                      <td className="p-2"><input value={c.code} onChange={(e) => { const n = [...billingCharges]; n[i] = { ...n[i], code: e.target.value }; setBillingCharges(n); }} className={`${inputClass} w-full`} placeholder="CPT" /></td>
                      <td className="p-2"><input value={c.description} onChange={(e) => { const n = [...billingCharges]; n[i] = { ...n[i], description: e.target.value }; setBillingCharges(n); }} className={`${inputClass} w-full`} placeholder="Description" /></td>
                      <td className="p-2"><input type="number" value={c.units || ''} onChange={(e) => { const n = [...billingCharges]; n[i] = { ...n[i], units: parseInt(e.target.value, 10) || 0 }; setBillingCharges(n); }} className={`${inputClass} w-16 text-right`} /></td>
                      <td className="p-2"><input type="number" value={c.time || ''} onChange={(e) => { const n = [...billingCharges]; n[i] = { ...n[i], time: parseInt(e.target.value, 10) || 0 }; setBillingCharges(n); }} className={`${inputClass} w-16 text-right`} placeholder="min" /></td>
                      <td className="p-2"><button type="button" onClick={() => setBillingCharges(billingCharges.filter((_, j) => j !== i))} className="p-2 text-subtext hover:text-error rounded-lg hover:bg-error/5 transition-colors" aria-label="Remove">×</button></td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <div className="p-3 bg-mist/30 border-t border-border-base flex justify-between items-center">
                <button type="button" onClick={() => setBillingCharges([...billingCharges, { code: '', description: '', units: 0, time: 0 }])} className={addBtnClass}>+ Add Charge</button>
                <div className="flex gap-6 text-sm font-semibold">
                  <span>Total Units: {billingCharges.reduce((s, c) => s + c.units, 0)}</span>
                  <span>Total Time: {billingCharges.reduce((s, c) => s + c.time, 0)} min</span>
                </div>
              </div>
            </div>
          </div>
        )}
      </section>
              </>
            )}
            </>
          )}
          </div>
        </main>
      </div>
      <div className="flex items-center justify-between mt-8 pt-6 border-t border-border-base">
        <button onClick={onBack} className="px-4 py-2 text-subtext hover:text-ink font-medium transition-colors">Cancel</button>
        <button className="btn-primary">Save Document</button>
      </div>
    </div>
  );
}

// Daily Note SOAP editor – matches Initial Eval design language, all fields from screenshot
function DailyNoteView({ patient, onBack, entryDate }: { patient: Patient; onBack: () => void; entryDate: Date }) {
  const inputClass = 'input-field';
  const labelClass = 'label-text';
  const addBtnClass = 'inline-flex items-center gap-1.5 text-sm font-medium text-primary hover:text-primary/80 transition-colors';

  const [currentPainSymptoms, setCurrentPainSymptoms] = useState('');
  const [painLocation, setPainLocation] = useState('');
  const [painSeverity, setPainSeverity] = useState('');
  const [painDescription, setPainDescription] = useState('');
  const [aggravatingFactors, setAggravatingFactors] = useState('');
  const [relievingFactors, setRelievingFactors] = useState('');
  const [whatMakesBetterWorse, setWhatMakesBetterWorse] = useState('');
  const [hepAdherence, setHepAdherence] = useState<'yes' | 'no' | 'na' | ''>('');
  const [adls, setAdls] = useState('');
  const [adlsImpacted, setAdlsImpacted] = useState('');
  const [sleepQuality, setSleepQuality] = useState<'good' | 'fair' | 'poor' | ''>('');
  const [currentLifestyleHabits, setCurrentLifestyleHabits] = useState('');
  const [smoking, setSmoking] = useState<'yes' | 'no' | ''>('');
  const [alcohol, setAlcohol] = useState<'yes' | 'no' | ''>('');
  const [recreationalDrugUse, setRecreationalDrugUse] = useState<'yes' | 'no' | ''>('');
  const [caffeine, setCaffeine] = useState<'yes' | 'no' | ''>('');
  const [oswestry, setOswestry] = useState('');
  const [dash, setDash] = useState('');
  const [lefs, setLefs] = useState('');
  const [pseq, setPseq] = useState('');
  const [subjectiveComments, setSubjectiveComments] = useState('');

  const [observation, setObservation] = useState('');
  const [palpation, setPalpation] = useState('');
  const [vitalsBp, setVitalsBp] = useState('');
  const [vitalsHr, setVitalsHr] = useState('');
  const [vitalsRr, setVitalsRr] = useState('');
  const [vitalsTemp, setVitalsTemp] = useState('');
  const [vitalsSpo2, setVitalsSpo2] = useState('');
  const [aromEntries, setAromEntries] = useState<Array<{ id: string; joint: string; side: string; degrees: string; pain: string; quality: string; endFeel: string; comments: string }>>([]);
  const [promEntries, setPromEntries] = useState<Array<{ id: string; joint: string; side: string; degrees: string; pain: string; quality: string; endFeel: string; comments: string }>>([]);
  const [girthEntries, setGirthEntries] = useState<Array<{ id: string; site: string; side: string; measurement: string; comments: string }>>([]);
  const [muscleTestingEntries, setMuscleTestingEntries] = useState<Array<{ id: string; muscle: string; side: string; grade: string; pain: string; comments: string }>>([]);
  const [specialTestsEntries, setSpecialTestsEntries] = useState<Array<{ id: string; testName: string; side: string; result: string; comments: string }>>([]);
  const [myotomesEntries, setMyotomesEntries] = useState<Array<{ id: string; level: string; side: string; strength: string; comments: string }>>([]);
  const [dermatomesEntries, setDermatomesEntries] = useState<Array<{ id: string; level: string; side: string; sensation: string; comments: string }>>([]);
  const [reflexesEntries, setReflexesEntries] = useState<Array<{ id: string; reflex: string; side: string; grade: string; comments: string }>>([]);
  const [otherObjectiveFindings, setOtherObjectiveFindings] = useState('');
  const [posture, setPosture] = useState('');
  const [gaitPattern, setGaitPattern] = useState('');
  const [additionalPostureNotes, setAdditionalPostureNotes] = useState('');
  const [gaitObservations, setGaitObservations] = useState('');
  const [palpationFindings, setPalpationFindings] = useState('');
  const [assistiveDevice, setAssistiveDevice] = useState('');
  const [leftRightSymmetry, setLeftRightSymmetry] = useState('');
  const [romMeasurements, setRomMeasurements] = useState<Array<{ id: string; motion: string; right: string; left: string; previousRight: string; previousLeft: string; change: string }>>([]);
  const [strengthTests, setStrengthTests] = useState<Array<{ id: string; muscleMovement: string; right: string; left: string; previousRight: string; previousLeft: string }>>([]);
  const [functionalTests, setFunctionalTests] = useState<Array<{ id: string; testName: string; result: string; unit: string; previousResult: string; normative: string }>>([]);
  const [dailyTreatments, setDailyTreatments] = useState<Array<{ id: string; cptCode: string; timeMinutes: string; detailedDescription: string; sets: string; reps: string; resistance: string; assistanceLevel: string }>>([]);
  const [dailyPatientResponse, setDailyPatientResponse] = useState('');

  const [patientProgress, setPatientProgress] = useState('');
  const [problemsAddressed, setProblemsAddressed] = useState<Array<{ id: string; text: string }>>([]);
  const [functionalLimitationsPrognosis, setFunctionalLimitationsPrognosis] = useState('');
  const [potentialToReachGoals, setPotentialToReachGoals] = useState('');
  const [assessmentComments, setAssessmentComments] = useState('');

  const [treatmentProvided, setTreatmentProvided] = useState('');
  const [hep, setHep] = useState('');
  const [treatmentFrequency, setTreatmentFrequency] = useState('');
  const [duration, setDuration] = useState('');
  const [shortTermGoals, setShortTermGoals] = useState<Array<{ id: string; goal: string; targetDate: string; status: string }>>([]);
  const [longTermGoals, setLongTermGoals] = useState<Array<{ id: string; goal: string; targetDate: string; status: string }>>([]);
  const [recommendationsReferrals, setRecommendationsReferrals] = useState('');
  const [planComments, setPlanComments] = useState('');

  const [treatmentCodes, setTreatmentCodes] = useState<Array<{ id: string; code: string; description: string }>>([]);
  const [units, setUnits] = useState('');
  const [totalPrice, setTotalPrice] = useState('');

  const addToList = <T extends { id: string }>(list: T[], setter: (v: T[]) => void, createNew: () => T) => setter([...list, createNew()]);
  const removeFromList = <T extends { id: string }>(list: T[], setter: (v: T[]) => void, id: string) => setter(list.filter((item) => item.id !== id));
  const updateInList = <T extends { id: string }>(list: T[], setter: (v: T[]) => void, id: string, updater: (item: T) => T) => setter(list.map((item) => (item.id === id ? updater(item) : item)));

  const copyBtnClass = 'px-4 py-2 text-sm font-medium text-primary border border-primary rounded-lg hover:bg-primary/5 flex items-center gap-1 transition-colors';

  return (
    <div className="w-full">
      <div className="flex items-end justify-between mb-8">
        <div>
          <button onClick={onBack} className="flex items-center gap-2 text-primary font-semibold hover:underline mb-2">
            <ChevronLeft size={20} />
            Back
          </button>
          <div className="flex items-baseline gap-2 flex-wrap">
            <h1 className="text-2xl font-bold">Daily Note</h1>
            <span className="text-lg font-semibold text-ink">{patient.name}</span>
          </div>
          <p className="text-sm text-subtext mt-1">{format(entryDate, 'MMM d, yyyy')}</p>
          <p className="text-sm text-subtext mt-1">ID: {patient.id}</p>
          <div className="flex flex-wrap items-center gap-4 mt-4">
            <button type="button" className={copyBtnClass}>Copy Previous Note</button>
            <button type="button" className="px-4 py-2 text-sm font-medium text-subtext border border-border-base rounded-lg hover:bg-mist transition-colors">Open Note</button>
            <button type="button" className="btn-primary">Save Draft</button>
          </div>
        </div>
      </div>
      <div className="w-full max-w-none space-y-8">
        {/* Subjective */}
        <section id="daily-subjective" className="scroll-mt-6 card p-6">
          <h3 className="text-sm font-bold uppercase tracking-wider text-primary mb-4">Subjective</h3>
          <div className="space-y-6">
            <CollapsibleSubsection title="Current Pain / Symptoms" id="daily-current-pain" defaultOpen={true}>
              <div className="space-y-4">
                <div>
                  <label className={labelClass}>Describe new symptoms or changes to existing symptoms</label>
                  <div className="flex gap-2">
                    <textarea value={currentPainSymptoms} onChange={(e) => setCurrentPainSymptoms(e.target.value)} className={`${inputClass} h-28 resize-none flex-1`} placeholder="..." />
                    <button type="button" className={copyBtnClass + ' shrink-0 h-fit'}>Copy from Previous</button>
                  </div>
                </div>
                <div>
                  <label className={labelClass}>Pain Location</label>
                  <input type="text" value={painLocation} onChange={(e) => setPainLocation(e.target.value)} className={inputClass} />
                </div>
                <div className="flex gap-4 items-end">
                  <div className="flex-1">
                    <label className={labelClass}>Pain Severity (0-10)</label>
                    <input type="text" value={painSeverity} onChange={(e) => setPainSeverity(e.target.value)} className={`${inputClass} w-24`} placeholder="0-10" />
                  </div>
                  <button type="button" className={copyBtnClass}>Copy from Previous</button>
                </div>
                <div>
                  <label className={labelClass}>Pain Description</label>
                  <textarea value={painDescription} onChange={(e) => setPainDescription(e.target.value)} className={`${inputClass} h-20 resize-none`} />
                </div>
                <div>
                  <label className={labelClass}>Aggravating Factors</label>
                  <textarea value={aggravatingFactors} onChange={(e) => setAggravatingFactors(e.target.value)} className={`${inputClass} h-16 resize-none`} />
                </div>
                <div>
                  <label className={labelClass}>Relieving Factors</label>
                  <textarea value={relievingFactors} onChange={(e) => setRelievingFactors(e.target.value)} className={`${inputClass} h-16 resize-none`} />
                </div>
                <div>
                  <label className={labelClass}>What makes it better/worse?</label>
                  <input type="text" value={whatMakesBetterWorse} onChange={(e) => setWhatMakesBetterWorse(e.target.value)} className={inputClass} />
                </div>
                <div>
                  <label className={labelClass}>Are you adhering to your HEP?</label>
                  <div className="flex flex-wrap gap-2 mt-2">
                    {(['Yes', 'No', 'N/A'] as const).map((opt) => (
                      <label key={opt} className="flex items-center gap-2 px-3 py-2 bg-mist/50 rounded-lg cursor-pointer">
                        <input type="radio" name="hepAdherence" checked={hepAdherence === opt.toLowerCase()} onChange={() => setHepAdherence(opt === 'N/A' ? 'na' : opt.toLowerCase() as 'yes' | 'no')} className="rounded-full" />
                        <span className="text-sm">{opt}</span>
                      </label>
                    ))}
                  </div>
                </div>
                <div>
                  <label className={labelClass}>Activities of Daily Living (ADLs)</label>
                  <textarea value={adls} onChange={(e) => setAdls(e.target.value)} className={`${inputClass} h-16 resize-none`} />
                </div>
                <div>
                  <label className={labelClass}>How have ADLs been impacted?</label>
                  <input type="text" value={adlsImpacted} onChange={(e) => setAdlsImpacted(e.target.value)} className={inputClass} />
                </div>
                <div>
                  <label className={labelClass}>Sleep Quality</label>
                  <div className="flex flex-wrap gap-2 mt-2">
                    {(['Good', 'Fair', 'Poor'] as const).map((opt) => (
                      <label key={opt} className="flex items-center gap-2 px-3 py-2 bg-mist/50 rounded-lg cursor-pointer">
                        <input type="radio" name="sleepQuality" checked={sleepQuality === opt.toLowerCase()} onChange={() => setSleepQuality(opt.toLowerCase() as 'good' | 'fair' | 'poor')} className="rounded-full" />
                        <span className="text-sm">{opt}</span>
                      </label>
                    ))}
                  </div>
                </div>
                <div>
                  <label className={labelClass}>Current Lifestyle / Habits</label>
                  <textarea value={currentLifestyleHabits} onChange={(e) => setCurrentLifestyleHabits(e.target.value)} className={`${inputClass} h-16 resize-none`} />
                </div>
                <div>
                  <label className={labelClass}>Smoking</label>
                  <div className="flex gap-2 mt-2">
                    <label className="flex items-center gap-2 px-3 py-2 bg-mist/50 rounded-lg cursor-pointer"><input type="radio" name="smoking" checked={smoking === 'yes'} onChange={() => setSmoking('yes')} className="rounded-full" /><span className="text-sm">Yes</span></label>
                    <label className="flex items-center gap-2 px-3 py-2 bg-mist/50 rounded-lg cursor-pointer"><input type="radio" name="smoking" checked={smoking === 'no'} onChange={() => setSmoking('no')} className="rounded-full" /><span className="text-sm">No</span></label>
                  </div>
                </div>
                <div>
                  <label className={labelClass}>Alcohol</label>
                  <div className="flex gap-2 mt-2">
                    <label className="flex items-center gap-2 px-3 py-2 bg-mist/50 rounded-lg cursor-pointer"><input type="radio" name="alcohol" checked={alcohol === 'yes'} onChange={() => setAlcohol('yes')} className="rounded-full" /><span className="text-sm">Yes</span></label>
                    <label className="flex items-center gap-2 px-3 py-2 bg-mist/50 rounded-lg cursor-pointer"><input type="radio" name="alcohol" checked={alcohol === 'no'} onChange={() => setAlcohol('no')} className="rounded-full" /><span className="text-sm">No</span></label>
                  </div>
                </div>
                <div>
                  <label className={labelClass}>Recreational Drug Use</label>
                  <div className="flex gap-2 mt-2">
                    <label className="flex items-center gap-2 px-3 py-2 bg-mist/50 rounded-lg cursor-pointer"><input type="radio" name="recreationalDrug" checked={recreationalDrugUse === 'yes'} onChange={() => setRecreationalDrugUse('yes')} className="rounded-full" /><span className="text-sm">Yes</span></label>
                    <label className="flex items-center gap-2 px-3 py-2 bg-mist/50 rounded-lg cursor-pointer"><input type="radio" name="recreationalDrug" checked={recreationalDrugUse === 'no'} onChange={() => setRecreationalDrugUse('no')} className="rounded-full" /><span className="text-sm">No</span></label>
                  </div>
                </div>
                <div>
                  <label className={labelClass}>Caffeine</label>
                  <div className="flex gap-2 mt-2">
                    <label className="flex items-center gap-2 px-3 py-2 bg-mist/50 rounded-lg cursor-pointer"><input type="radio" name="caffeine" checked={caffeine === 'yes'} onChange={() => setCaffeine('yes')} className="rounded-full" /><span className="text-sm">Yes</span></label>
                    <label className="flex items-center gap-2 px-3 py-2 bg-mist/50 rounded-lg cursor-pointer"><input type="radio" name="caffeine" checked={caffeine === 'no'} onChange={() => setCaffeine('no')} className="rounded-full" /><span className="text-sm">No</span></label>
                  </div>
                </div>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  <div><label className={labelClass}>Oswestry</label><input type="text" value={oswestry} onChange={(e) => setOswestry(e.target.value)} className={inputClass} placeholder="e.g. 60%" /></div>
                  <div><label className={labelClass}>DASH</label><input type="text" value={dash} onChange={(e) => setDash(e.target.value)} className={inputClass} placeholder="e.g. 72" /></div>
                  <div><label className={labelClass}>LEFS</label><input type="text" value={lefs} onChange={(e) => setLefs(e.target.value)} className={inputClass} placeholder="e.g. 34" /></div>
                  <div><label className={labelClass}>PSEQ</label><input type="text" value={pseq} onChange={(e) => setPseq(e.target.value)} className={inputClass} placeholder="e.g. 16" /></div>
                </div>
                <div>
                  <label className={labelClass}>Comments</label>
                  <div className="flex gap-2">
                    <textarea value={subjectiveComments} onChange={(e) => setSubjectiveComments(e.target.value)} className={`${inputClass} h-16 resize-none flex-1`} />
                    <button type="button" className={copyBtnClass + ' shrink-0 h-fit'}>Copy from Previous</button>
                  </div>
                </div>
              </div>
            </CollapsibleSubsection>
          </div>
        </section>

        {/* Objective */}
        <section id="daily-objective" className="scroll-mt-6 card p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-bold uppercase tracking-wider text-primary">Objective</h3>
            <button type="button" className="p-1 text-subtext hover:text-ink" aria-label="Collapse"><ChevronDown size={20} /></button>
          </div>
          <div className="space-y-6">
            <div className="border border-border-base rounded-xl p-4 space-y-4">
              <h4 className="text-sm font-semibold text-ink">2A. Observation</h4>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className={labelClass}>Posture</label>
                  <select value={posture} onChange={(e) => setPosture(e.target.value)} className={inputClass}>
                    <option value="">Select...</option>
                    <option value="Neutral">Neutral</option>
                    <option value="Kyphotic">Kyphotic</option>
                    <option value="Lordotic">Lordotic</option>
                    <option value="Other">Other</option>
                  </select>
                </div>
                <div>
                  <label className={labelClass}>Gait Pattern</label>
                  <select value={gaitPattern} onChange={(e) => setGaitPattern(e.target.value)} className={inputClass}>
                    <option value="">Select...</option>
                    <option value="Normal">Normal</option>
                    <option value="Antalgic">Antalgic</option>
                    <option value="Trendelenburg">Trendelenburg</option>
                    <option value="Other">Other</option>
                  </select>
                </div>
              </div>
              <div>
                <label className={labelClass}>Additional Posture Notes</label>
                <textarea value={additionalPostureNotes} onChange={(e) => setAdditionalPostureNotes(e.target.value)} className={`${inputClass} h-16 resize-none`} placeholder="Additional posture observations..." />
              </div>
              <div>
                <label className={labelClass}>Gait Observations</label>
                <textarea value={gaitObservations} onChange={(e) => setGaitObservations(e.target.value)} className={`${inputClass} h-16 resize-none`} placeholder="Gait pattern observations..." />
              </div>
              <div>
                <label className={labelClass}>Palpation Findings</label>
                <textarea value={palpationFindings} onChange={(e) => setPalpationFindings(e.target.value)} className={`${inputClass} h-16 resize-none`} placeholder="Document tenderness, muscle tone, swelling..." />
              </div>
              <div>
                <label className={labelClass}>Assistive Device</label>
                <select value={assistiveDevice} onChange={(e) => setAssistiveDevice(e.target.value)} className={inputClass}>
                  <option value="">Select...</option>
                  <option value="None">None</option>
                  <option value="Cane">Cane</option>
                  <option value="Walker">Walker</option>
                  <option value="Wheelchair">Wheelchair</option>
                  <option value="Other">Other</option>
                </select>
              </div>
              <div>
                <label className={labelClass}>Left/Right Symmetry</label>
                <textarea value={leftRightSymmetry} onChange={(e) => setLeftRightSymmetry(e.target.value)} className={`${inputClass} h-16 resize-none`} placeholder="Document symmetry observations..." />
              </div>
            </div>

            <div className="border border-border-base rounded-xl p-4 space-y-4">
              <div className="flex items-center justify-between">
                <h4 className="text-sm font-semibold text-ink">2B. Range of Motion</h4>
                <button type="button" onClick={() => addToList(romMeasurements, setRomMeasurements, () => ({ id: crypto.randomUUID(), motion: '', right: '', left: '', previousRight: '', previousLeft: '', change: '' }))} className={addBtnClass}>+ Add ROM Measurement</button>
              </div>
              <div className="grid grid-cols-[1fr_1fr_1fr_1fr_1fr_1fr_auto] gap-2 text-xs font-semibold text-subtext uppercase tracking-wider">
                <span>Motion</span>
                <span>Right (degrees)</span>
                <span>Left (degrees)</span>
                <span>Previous R</span>
                <span>Previous L</span>
                <span>Change</span>
                <span />
              </div>
              {romMeasurements.map((item) => (
                <div key={item.id} className="grid grid-cols-[1fr_1fr_1fr_1fr_1fr_1fr_auto] gap-2 items-center">
                  <input value={item.motion} onChange={(e) => updateInList(romMeasurements, setRomMeasurements, item.id, (x) => ({ ...x, motion: e.target.value }))} className={inputClass} placeholder="Motion" />
                  <input value={item.right} onChange={(e) => updateInList(romMeasurements, setRomMeasurements, item.id, (x) => ({ ...x, right: e.target.value }))} className={inputClass} />
                  <input value={item.left} onChange={(e) => updateInList(romMeasurements, setRomMeasurements, item.id, (x) => ({ ...x, left: e.target.value }))} className={inputClass} />
                  <input value={item.previousRight} onChange={(e) => updateInList(romMeasurements, setRomMeasurements, item.id, (x) => ({ ...x, previousRight: e.target.value }))} className={inputClass} />
                  <input value={item.previousLeft} onChange={(e) => updateInList(romMeasurements, setRomMeasurements, item.id, (x) => ({ ...x, previousLeft: e.target.value }))} className={inputClass} />
                  <input value={item.change} onChange={(e) => updateInList(romMeasurements, setRomMeasurements, item.id, (x) => ({ ...x, change: e.target.value }))} className={inputClass} />
                  <button type="button" onClick={() => removeFromList(romMeasurements, setRomMeasurements, item.id)} className="p-2 text-subtext hover:text-error rounded-lg hover:bg-error/5" aria-label="Remove"><Trash2 size={14} /></button>
                </div>
              ))}
              {romMeasurements.length === 0 && (
                <p className="text-sm text-subtext">No ROM measurements added yet.</p>
              )}
            </div>

            <div className="border border-border-base rounded-xl p-4 space-y-4">
              <div className="flex items-center justify-between">
                <h4 className="text-sm font-semibold text-ink">2C. Strength Testing</h4>
                <button type="button" onClick={() => addToList(strengthTests, setStrengthTests, () => ({ id: crypto.randomUUID(), muscleMovement: '', right: '', left: '', previousRight: '', previousLeft: '' }))} className={addBtnClass}>+ Add Strength Test</button>
              </div>
              <div className="grid grid-cols-[1fr_1fr_1fr_1fr_1fr_auto] gap-2 text-xs font-semibold text-subtext uppercase tracking-wider">
                <span>Muscle/Movement</span>
                <span>Right</span>
                <span>Left</span>
                <span>Previous R</span>
                <span>Previous L</span>
                <span />
              </div>
              {strengthTests.map((item) => (
                <div key={item.id} className="grid grid-cols-[1fr_1fr_1fr_1fr_1fr_auto] gap-2 items-center">
                  <input value={item.muscleMovement} onChange={(e) => updateInList(strengthTests, setStrengthTests, item.id, (x) => ({ ...x, muscleMovement: e.target.value }))} className={inputClass} placeholder="Muscle/Movement" />
                  <input value={item.right} onChange={(e) => updateInList(strengthTests, setStrengthTests, item.id, (x) => ({ ...x, right: e.target.value }))} className={inputClass} />
                  <input value={item.left} onChange={(e) => updateInList(strengthTests, setStrengthTests, item.id, (x) => ({ ...x, left: e.target.value }))} className={inputClass} />
                  <input value={item.previousRight} onChange={(e) => updateInList(strengthTests, setStrengthTests, item.id, (x) => ({ ...x, previousRight: e.target.value }))} className={inputClass} />
                  <input value={item.previousLeft} onChange={(e) => updateInList(strengthTests, setStrengthTests, item.id, (x) => ({ ...x, previousLeft: e.target.value }))} className={inputClass} />
                  <button type="button" onClick={() => removeFromList(strengthTests, setStrengthTests, item.id)} className="p-2 text-subtext hover:text-error rounded-lg hover:bg-error/5" aria-label="Remove"><Trash2 size={14} /></button>
                </div>
              ))}
              {strengthTests.length === 0 && (
                <p className="text-sm text-subtext">No strength tests added yet.</p>
              )}
            </div>

            <div className="border border-border-base rounded-xl p-4 space-y-4">
              <div className="flex items-center justify-between">
                <h4 className="text-sm font-semibold text-ink">2D. Functional Tests</h4>
                <button type="button" onClick={() => addToList(functionalTests, setFunctionalTests, () => ({ id: crypto.randomUUID(), testName: '', result: '', unit: '', previousResult: '', normative: '' }))} className={addBtnClass}>+ Add Functional Test</button>
              </div>
              <div className="grid grid-cols-[1fr_1fr_1fr_1fr_auto] gap-2 text-xs font-semibold text-subtext uppercase tracking-wider">
                <span>Test Name</span>
                <span>Result</span>
                <span>Unit</span>
                <span>Previous Result</span>
                <span />
              </div>
              {functionalTests.map((item) => (
                <div key={item.id} className="space-y-2">
                  <div className="grid grid-cols-[1fr_1fr_1fr_1fr_auto] gap-2 items-center">
                    <input value={item.testName} onChange={(e) => updateInList(functionalTests, setFunctionalTests, item.id, (x) => ({ ...x, testName: e.target.value }))} className={inputClass} placeholder="Test Name" />
                    <input value={item.result} onChange={(e) => updateInList(functionalTests, setFunctionalTests, item.id, (x) => ({ ...x, result: e.target.value }))} className={inputClass} />
                    <input value={item.unit} onChange={(e) => updateInList(functionalTests, setFunctionalTests, item.id, (x) => ({ ...x, unit: e.target.value }))} className={inputClass} />
                    <input value={item.previousResult} onChange={(e) => updateInList(functionalTests, setFunctionalTests, item.id, (x) => ({ ...x, previousResult: e.target.value }))} className={inputClass} />
                    <button type="button" onClick={() => removeFromList(functionalTests, setFunctionalTests, item.id)} className="p-2 text-subtext hover:text-error rounded-lg hover:bg-error/5" aria-label="Remove"><Trash2 size={14} /></button>
                  </div>
                  <input value={item.normative} onChange={(e) => updateInList(functionalTests, setFunctionalTests, item.id, (x) => ({ ...x, normative: e.target.value }))} className={inputClass} placeholder="Normative notes..." />
                </div>
              ))}
              {functionalTests.length === 0 && (
                <p className="text-sm text-subtext">No functional tests added yet.</p>
              )}
            </div>

            <div className="border border-border-base rounded-xl p-4 space-y-4">
              <div className="flex items-center justify-between">
                <h4 className="text-sm font-semibold text-ink">2E. Treatments Performed</h4>
                <button type="button" onClick={() => addToList(dailyTreatments, setDailyTreatments, () => ({ id: crypto.randomUUID(), cptCode: '', timeMinutes: '', detailedDescription: '', sets: '', reps: '', resistance: '', assistanceLevel: '' }))} className={addBtnClass}>+ Add Treatment</button>
              </div>
              {dailyTreatments.map((item) => (
                <div key={item.id} className="space-y-3 border border-border-base rounded-lg p-3">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className={labelClass}>CPT Code</label>
                      <input value={item.cptCode} onChange={(e) => updateInList(dailyTreatments, setDailyTreatments, item.id, (x) => ({ ...x, cptCode: e.target.value }))} className={inputClass} />
                    </div>
                    <div>
                      <label className={labelClass}>Time (minutes)</label>
                      <input value={item.timeMinutes} onChange={(e) => updateInList(dailyTreatments, setDailyTreatments, item.id, (x) => ({ ...x, timeMinutes: e.target.value }))} className={inputClass} />
                    </div>
                  </div>
                  <div>
                    <label className={labelClass}>Detailed Description</label>
                    <textarea value={item.detailedDescription} onChange={(e) => updateInList(dailyTreatments, setDailyTreatments, item.id, (x) => ({ ...x, detailedDescription: e.target.value }))} className={`${inputClass} h-16 resize-none`} />
                  </div>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    <div>
                      <label className={labelClass}>Sets</label>
                      <input value={item.sets} onChange={(e) => updateInList(dailyTreatments, setDailyTreatments, item.id, (x) => ({ ...x, sets: e.target.value }))} className={inputClass} />
                    </div>
                    <div>
                      <label className={labelClass}>Reps</label>
                      <input value={item.reps} onChange={(e) => updateInList(dailyTreatments, setDailyTreatments, item.id, (x) => ({ ...x, reps: e.target.value }))} className={inputClass} />
                    </div>
                    <div>
                      <label className={labelClass}>Resistance</label>
                      <input value={item.resistance} onChange={(e) => updateInList(dailyTreatments, setDailyTreatments, item.id, (x) => ({ ...x, resistance: e.target.value }))} className={inputClass} />
                    </div>
                    <div>
                      <label className={labelClass}>Assistance Level</label>
                      <input value={item.assistanceLevel} onChange={(e) => updateInList(dailyTreatments, setDailyTreatments, item.id, (x) => ({ ...x, assistanceLevel: e.target.value }))} className={inputClass} />
                    </div>
                  </div>
                  <button type="button" onClick={() => removeFromList(dailyTreatments, setDailyTreatments, item.id)} className="text-sm text-error hover:underline">Remove Treatment</button>
                </div>
              ))}
              <div className="border border-border-base rounded-lg p-3 bg-mist/30 text-sm">
                <div className="font-semibold mb-1">8-Minute Rule Calculator</div>
                <div className="flex flex-wrap gap-6">
                  <span>Total Time: {dailyTreatments.reduce((sum, t) => sum + (parseInt(t.timeMinutes, 10) || 0), 0)} min</span>
                  <span>Units: {Math.floor(dailyTreatments.reduce((sum, t) => sum + (parseInt(t.timeMinutes, 10) || 0), 0) / 15)}</span>
                </div>
              </div>
            </div>

            <div className="border border-border-base rounded-xl p-4 space-y-3">
              <h4 className="text-sm font-semibold text-ink">2F. Patient Response to Treatment</h4>
              <textarea value={dailyPatientResponse} onChange={(e) => setDailyPatientResponse(e.target.value)} className={`${inputClass} h-20 resize-none`} />
            </div>
          </div>
        </section>

        {/* Assessment */}
        <section id="daily-assessment" className="scroll-mt-6 card p-6">
          <h3 className="text-sm font-bold uppercase tracking-wider text-primary mb-4">Assessment</h3>
          <div className="space-y-6">
            <div>
              <label className={labelClass}>Patient&apos;s progress since last visit</label>
              <textarea value={patientProgress} onChange={(e) => setPatientProgress(e.target.value)} className={`${inputClass} h-20 resize-none`} />
            </div>
            <div>
              <label className={labelClass}>Problems Addressed</label>
              <select
                className={inputClass}
                value=""
                onChange={(e) => {
                  const v = e.target.value;
                  if (v) {
                    addToList(problemsAddressed, setProblemsAddressed, () => ({ id: crypto.randomUUID(), text: v }));
                    e.target.value = '';
                  }
                }}
              >
                <option value="">Select Problems...</option>
                <option value="R-Shoulder Pain">R-Shoulder Pain</option>
                <option value="L-Knee Instability">L-Knee Instability</option>
              </select>
              <div className="min-h-[80px] rounded-lg border border-border-base bg-mist/30 p-4 mt-2 space-y-2">
                {problemsAddressed.length === 0 ? (
                  <p className="text-subtext text-sm">No problems selected yet.</p>
                ) : (
                  problemsAddressed.map((item) => (
                    <div key={item.id} className="flex items-center gap-2">
                      <Check size={16} className="text-success shrink-0" />
                      <span className="flex-1">{item.text}</span>
                      <button type="button" onClick={() => removeFromList(problemsAddressed, setProblemsAddressed, item.id)} className="p-2 text-subtext hover:text-error rounded-lg hover:bg-error/5" aria-label="Remove"><Trash2 size={14} /></button>
                    </div>
                  ))
                )}
              </div>
            </div>
            <div>
              <label className={labelClass}>Functional Limitations/Prognosis</label>
              <textarea value={functionalLimitationsPrognosis} onChange={(e) => setFunctionalLimitationsPrognosis(e.target.value)} className={`${inputClass} h-16 resize-none`} />
            </div>
            <div>
              <label className={labelClass}>Potential to Reach Goals</label>
              <select value={potentialToReachGoals} onChange={(e) => setPotentialToReachGoals(e.target.value)} className={inputClass}>
                <option value="">Select an option...</option>
                <option value="Good">Good</option>
                <option value="Fair">Fair</option>
                <option value="Poor">Poor</option>
              </select>
            </div>
            <div>
              <label className={labelClass}>Comments</label>
              <div className="flex gap-2">
                <textarea value={assessmentComments} onChange={(e) => setAssessmentComments(e.target.value)} className={`${inputClass} h-16 resize-none flex-1`} />
                <button type="button" className={copyBtnClass + ' shrink-0 h-fit'}>Copy from Previous</button>
              </div>
            </div>
          </div>
        </section>

        {/* Plan */}
        <section id="daily-plan" className="scroll-mt-6 card p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-bold uppercase tracking-wider text-primary flex items-center gap-2">Plan<Check size={18} className="text-success" /><Mic size={16} className="text-subtext" /></h3>
            <button type="button" className="p-1 text-subtext hover:text-ink" aria-label="Collapse"><ChevronDown size={20} /></button>
          </div>
          <div className="space-y-6">
            <CollapsibleSubsection title="Treatment Provided" id="daily-treatment-provided" defaultOpen={true}>
              <div>
                <label className={labelClass}>Describe the specific interventions, modalities, and exercises performed today.</label>
                <div className="flex gap-2">
                  <textarea value={treatmentProvided} onChange={(e) => setTreatmentProvided(e.target.value)} className={`${inputClass} h-24 resize-none flex-1`} placeholder="..." />
                  <button type="button" className={copyBtnClass + ' shrink-0 h-fit'}>Copy from Previous</button>
                </div>
              </div>
            </CollapsibleSubsection>
            <div>
              <label className={labelClass}>Home Exercise Program (HEP)</label>
              <textarea value={hep} onChange={(e) => setHep(e.target.value)} className={`${inputClass} h-20 resize-none`} />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className={labelClass}>Treatment Frequency</label>
                <select value={treatmentFrequency} onChange={(e) => setTreatmentFrequency(e.target.value)} className={inputClass}>
                  <option value="">Select an option...</option>
                  <option value="1x/week">1x/week</option>
                  <option value="2x/week">2x/week</option>
                  <option value="3x/week">3x/week</option>
                </select>
              </div>
              <div>
                <label className={labelClass}>Duration</label>
                <select value={duration} onChange={(e) => setDuration(e.target.value)} className={inputClass}>
                  <option value="">Select an option...</option>
                  <option value="2 weeks">2 weeks</option>
                  <option value="4 weeks">4 weeks</option>
                  <option value="6 weeks">6 weeks</option>
                </select>
              </div>
            </div>
            <DocumentListBlock label="Short-Term Goals" emptyMessage="No goals added yet. Click 'Add Items' to start." items={shortTermGoals} onAdd={() => addToList(shortTermGoals, setShortTermGoals, () => ({ id: crypto.randomUUID(), goal: '', targetDate: '', status: '' }))} renderItem={(item) => (
              <div key={item.id} className="grid grid-cols-[1fr_140px_1fr_auto] gap-2 items-center">
                <input value={item.goal} onChange={(e) => updateInList(shortTermGoals, setShortTermGoals, item.id, (x) => ({ ...x, goal: e.target.value }))} className={inputClass} placeholder="Goal" />
                <input type="text" value={item.targetDate} onChange={(e) => updateInList(shortTermGoals, setShortTermGoals, item.id, (x) => ({ ...x, targetDate: e.target.value }))} className={inputClass} placeholder="mm/dd/yyyy" />
                <input value={item.status} onChange={(e) => updateInList(shortTermGoals, setShortTermGoals, item.id, (x) => ({ ...x, status: e.target.value }))} className={inputClass} placeholder="Status" />
                <button type="button" onClick={() => removeFromList(shortTermGoals, setShortTermGoals, item.id)} className="p-2 text-subtext hover:text-error rounded-lg hover:bg-error/5" aria-label="Remove"><Trash2 size={14} /></button>
              </div>
            )} headerRow={['Goal', 'Target Date', 'Status']} headerGridClass="grid-cols-[1fr_140px_1fr_auto]" buttons={['add']} inputClass={inputClass} addBtnClass={addBtnClass} />
            <DocumentListBlock label="Long-Term Goals" emptyMessage="No goals added yet. Click 'Add Items' to start." items={longTermGoals} onAdd={() => addToList(longTermGoals, setLongTermGoals, () => ({ id: crypto.randomUUID(), goal: '', targetDate: '', status: '' }))} renderItem={(item) => (
              <div key={item.id} className="grid grid-cols-[1fr_140px_1fr_auto] gap-2 items-center">
                <input value={item.goal} onChange={(e) => updateInList(longTermGoals, setLongTermGoals, item.id, (x) => ({ ...x, goal: e.target.value }))} className={inputClass} placeholder="Goal" />
                <input type="text" value={item.targetDate} onChange={(e) => updateInList(longTermGoals, setLongTermGoals, item.id, (x) => ({ ...x, targetDate: e.target.value }))} className={inputClass} placeholder="mm/dd/yyyy" />
                <input value={item.status} onChange={(e) => updateInList(longTermGoals, setLongTermGoals, item.id, (x) => ({ ...x, status: e.target.value }))} className={inputClass} placeholder="Status" />
                <button type="button" onClick={() => removeFromList(longTermGoals, setLongTermGoals, item.id)} className="p-2 text-subtext hover:text-error rounded-lg hover:bg-error/5" aria-label="Remove"><Trash2 size={14} /></button>
              </div>
            )} headerRow={['Goal', 'Target Date', 'Status']} headerGridClass="grid-cols-[1fr_140px_1fr_auto]" buttons={['add']} inputClass={inputClass} addBtnClass={addBtnClass} />
            <div>
              <label className={labelClass}>Recommendations/Referrals</label>
              <textarea value={recommendationsReferrals} onChange={(e) => setRecommendationsReferrals(e.target.value)} className={`${inputClass} h-16 resize-none`} />
            </div>
            <div>
              <label className={labelClass}>Comments</label>
              <div className="flex gap-2">
                <textarea value={planComments} onChange={(e) => setPlanComments(e.target.value)} className={`${inputClass} h-16 resize-none flex-1`} />
                <button type="button" className={copyBtnClass + ' shrink-0 h-fit'}>Copy from Previous</button>
              </div>
            </div>
          </div>
        </section>

        {/* Billing */}
        <section id="daily-billing" className="scroll-mt-6 card p-6">
          <h3 className="text-sm font-bold uppercase tracking-wider text-primary mb-4 flex items-center gap-2">Billing<Check size={18} className="text-success" /></h3>
          <div className="space-y-6">
            <div>
              <label className={labelClass}>Treatment Codes</label>
              <select
                className={inputClass}
                value=""
                onChange={(e) => {
                  const v = e.target.value;
                  if (v) {
                    const [code, ...rest] = v.split(' - ');
                    addToList(treatmentCodes, setTreatmentCodes, () => ({ id: crypto.randomUUID(), code: code || v, description: rest.join(' - ') || '' }));
                    e.target.value = '';
                  }
                }}
              >
                <option value="">Select codes...</option>
                <option value="97110 - Therapeutic Exercise">97110 - Therapeutic Exercise</option>
                <option value="97140 - Manual Therapy">97140 - Manual Therapy</option>
              </select>
              <div className="min-h-[80px] rounded-lg border border-border-base bg-mist/30 p-4 mt-2 space-y-2">
                {treatmentCodes.length === 0 ? (
                  <p className="text-subtext text-sm">No codes selected yet.</p>
                ) : (
                  treatmentCodes.map((item) => (
                    <div key={item.id} className="flex items-center gap-2">
                      <Check size={16} className="text-success shrink-0" />
                      <input value={item.code} onChange={(e) => updateInList(treatmentCodes, setTreatmentCodes, item.id, (x) => ({ ...x, code: e.target.value }))} className={`${inputClass} w-24 shrink-0`} placeholder="Code" />
                      <input value={item.description} onChange={(e) => updateInList(treatmentCodes, setTreatmentCodes, item.id, (x) => ({ ...x, description: e.target.value }))} className={`${inputClass} flex-1 min-w-0`} placeholder="Description" />
                      <button type="button" onClick={() => removeFromList(treatmentCodes, setTreatmentCodes, item.id)} className="p-2 text-subtext hover:text-error rounded-lg hover:bg-error/5" aria-label="Remove"><Trash2 size={14} /></button>
                    </div>
                  ))
                )}
              </div>
              <button type="button" onClick={() => addToList(treatmentCodes, setTreatmentCodes, () => ({ id: crypto.randomUUID(), code: '', description: '' }))} className={addBtnClass + ' mt-2'}>Add Charge</button>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className={labelClass}>Units</label>
                <input type="text" value={units} onChange={(e) => setUnits(e.target.value)} className={inputClass} />
              </div>
              <div>
                <label className={labelClass}>Total Price</label>
                <input type="text" value={totalPrice} onChange={(e) => setTotalPrice(e.target.value)} className={inputClass} placeholder="$0.00" />
              </div>
            </div>
            <div className="flex gap-3 pt-4">
              <button type="button" className="btn-primary">Review & Sign</button>
              <button type="button" className="px-4 py-2 text-sm font-medium text-white bg-primary/80 rounded-2xl hover:opacity-90">Save Draft</button>
            </div>
          </div>
        </section>
      </div>
      <div className="flex items-center justify-between mt-8 pt-6 border-t border-border-base">
        <button onClick={onBack} className="px-4 py-2 text-subtext hover:text-ink font-medium transition-colors">Cancel</button>
        <button className="btn-primary">Save Document</button>
      </div>
    </div>
  );
}

// DocumentListBlock - grey block with empty state and action buttons (Pain History, Functional Status, Medical History style)
function DocumentListBlock<T extends { id: string }>({
  label,
  emptyMessage,
  items,
  onAdd,
  renderItem,
  buttons = ['add', 'customize', 'copy', 'goal'],
  headerRow,
  headerGridClass,
  inputClass,
  addBtnClass,
}: {
  label: string;
  emptyMessage: string;
  items: T[];
  onAdd: () => void;
  renderItem: (item: T) => React.ReactNode;
  buttons?: ('add' | 'customize' | 'copy' | 'goal')[];
  headerRow?: string[];
  headerGridClass?: string;
  inputClass: string;
  addBtnClass: string;
}) {
  return (
    <div className="space-y-2">
      <label className="label-text">{label}</label>
      <div className="flex flex-wrap gap-2">
        {buttons.includes('add') && (
          <button type="button" onClick={onAdd} className={addBtnClass}>+ Add Items</button>
        )}
        {buttons.includes('customize') && (
          <button type="button" className="text-sm font-medium text-subtext hover:text-ink transition-colors">Customize Drop Downs</button>
        )}
        {buttons.includes('copy') && (
          <button type="button" className="text-sm font-medium text-subtext hover:text-ink transition-colors">Copy to Column</button>
        )}
        {buttons.includes('goal') && (
          <button type="button" className="text-sm font-medium text-subtext hover:text-ink transition-colors">Create Goal</button>
        )}
      </div>
      <div className="min-h-[120px] rounded-lg border border-border-base bg-mist/30 p-4">
        {items.length === 0 ? (
          <p className="text-subtext text-sm">{emptyMessage}</p>
        ) : (
          <div className="space-y-2">
            {headerRow && headerRow.length > 0 && (
              <div className={`grid gap-2 items-center text-xs font-semibold text-subtext uppercase tracking-wider ${headerGridClass ?? (headerRow.length === 4 ? 'grid-cols-[1fr_1fr_1fr_1fr_auto]' : headerRow.length === 5 ? 'grid-cols-[1fr_1fr_1fr_1fr_1fr_auto]' : '')}`}>
                {headerRow.map((h) => <span key={h}>{h}</span>)}
                <span />
              </div>
            )}
            {items.map(renderItem)}
          </div>
        )}
      </div>
    </div>
  );
}

// ObjectiveSubsectionBlock - search bar, Add Items, Customize, entries (Objective style)
function ObjectiveSubsectionBlock<T extends { id: string }>({
  label,
  emptyMessage,
  items,
  searchValue,
  onSearchChange,
  onAdd,
  renderItem,
  inputClass,
  addBtnClass,
}: {
  label: string;
  emptyMessage: string;
  items: T[];
  searchValue: string;
  onSearchChange: (v: string) => void;
  onAdd: () => void;
  renderItem: (item: T) => React.ReactNode;
  inputClass: string;
  addBtnClass: string;
}) {
  return (
    <div className="space-y-2">
      <label className="label-text flex items-center gap-2">
        {label}
        <Mic size={14} className="text-subtext" aria-label="Voice input" />
      </label>
      <div className="flex gap-2 flex-wrap items-center">
        <div className="relative flex-1 min-w-[160px]">
          <Search size={14} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-subtext" />
          <input
            type="text"
            value={searchValue}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search Items (Ctrl-D)"
            className={`${inputClass} pl-8 w-full`}
          />
        </div>
        <button type="button" onClick={onAdd} className={addBtnClass}>+ Add Items</button>
        <button type="button" className="text-sm font-medium text-subtext hover:text-ink transition-colors">Customize Drop Downs</button>
      </div>
      <div className="min-h-[80px] rounded-lg border border-border-base bg-mist/30 p-4">
        {items.length === 0 ? (
          <p className="text-subtext text-sm">{emptyMessage}</p>
        ) : (
          <div className="space-y-2">{items.map(renderItem)}</div>
        )}
      </div>
    </div>
  );
}

// ObjectiveTableSubsection - table-based subsection with search, add, customize, duplicate, comments
function ObjectiveTableSubsection<T extends { id: string }>({
  label,
  searchValue,
  onSearchChange,
  items,
  onAdd,
  onRemove,
  onDuplicate,
  comments,
  onCommentsChange,
  commentsPlaceholder,
  emptyMessage,
  headerRow,
  renderRow,
  inputClass,
  addBtnClass,
}: {
  label: string;
  searchValue: string;
  onSearchChange: (v: string) => void;
  items: T[];
  onAdd: () => void;
  onRemove: (id: string) => void;
  onDuplicate: (item: T) => void;
  comments?: string;
  onCommentsChange?: (v: string) => void;
  commentsPlaceholder?: string;
  emptyMessage: string;
  headerRow: string[];
  renderRow: (item: T) => React.ReactNode;
  inputClass: string;
  addBtnClass: string;
}) {
  return (
    <div className="space-y-2">
      {label ? (
        <label className="label-text flex items-center gap-2">
          {label}
          <Mic size={14} className="text-subtext" aria-label="Voice input" />
        </label>
      ) : null}
      <div className="flex gap-2 flex-wrap items-center">
        <div className="relative flex-1 min-w-[160px]">
          <Search size={14} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-subtext" />
          <input type="text" value={searchValue} onChange={(e) => onSearchChange(e.target.value)} placeholder="Search Items (Ctrl-D)" className={`${inputClass} pl-8 w-full`} />
        </div>
        <button type="button" onClick={onAdd} className={addBtnClass}>+ Add Items</button>
        <button type="button" className="text-sm font-medium text-subtext hover:text-ink transition-colors flex items-center gap-1"><Settings2 size={14} /> Customize Drop Downs</button>
      </div>
      <div className="min-h-[80px] rounded-lg border border-border-base bg-mist/30 p-4">
        {items.length === 0 ? (
          <p className="text-subtext text-sm">{emptyMessage}</p>
        ) : (
          <div className="space-y-2">
            <div className="grid gap-2 items-center text-xs font-semibold text-subtext uppercase tracking-wider" style={{ gridTemplateColumns: headerRow.length === 7 ? '1fr 70px 1fr 1fr 70px 70px auto' : headerRow.length === 5 ? '1fr 1fr 1fr 1fr auto' : '1fr 70px 70px 1fr auto' }}>
              {headerRow.map((h) => <span key={h}>{h}</span>)}
            </div>
            {items.map((item) => renderRow(item))}
          </div>
        )}
      </div>
      {comments !== undefined && onCommentsChange && commentsPlaceholder && (
        <>
          <label className="text-sm font-medium text-ink mb-1 block">Comments</label>
          <textarea value={comments} onChange={(e) => onCommentsChange(e.target.value)} className={`${inputClass} h-16 resize-none`} placeholder={commentsPlaceholder} />
        </>
      )}
    </div>
  );
}

// CollapsibleSubsection - accessible expandable section
function CollapsibleSubsection({
  title,
  id,
  defaultOpen = false,
  showMic = false,
  children,
}: {
  title: string;
  id: string;
  defaultOpen?: boolean;
  showMic?: boolean;
  children: React.ReactNode;
}) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div id={id} className="border border-border-base rounded-xl overflow-hidden">
      <button
        type="button"
        id={`${id}-heading`}
        onClick={() => setOpen(!open)}
        className="w-full flex items-center justify-between px-4 py-3 text-left font-semibold text-ink bg-mist/30 hover:bg-mist/50 transition-colors"
        aria-expanded={open}
        aria-controls={`${id}-content`}
      >
        <span className="flex items-center gap-2">{title}{showMic && <Mic size={14} className="text-subtext" aria-label="Voice input" />}</span>
        <ChevronDown size={18} className={`transition-transform shrink-0 ${open ? '' : '-rotate-90'}`} />
      </button>
      <div
        id={`${id}-content`}
        role="region"
        aria-labelledby={`${id}-heading`}
        className={open ? 'block' : 'hidden'}
      >
        <div className="p-4 border-t border-border-base bg-white">{children}</div>
      </div>
    </div>
  );
}

// SOAPSection and NavItem components
function SOAPSection({ title, placeholder }: { title: string, placeholder: string }) {
  return (
    <div>
      <h3 className="text-sm font-bold uppercase tracking-wider text-primary mb-3">{title}</h3>
      <textarea 
        className="w-full h-32 p-4 bg-mist/50 border border-border-base rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all resize-none"
        placeholder={placeholder}
      ></textarea>
    </div>
  );
}

function NavItem({ icon, label, active = false, onClick }: { icon: ReactNode, label: string, active?: boolean, onClick?: () => void }) {
  return (
    <button 
      onClick={onClick}
      className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl font-medium transition-all ${
        active 
          ? 'bg-primary text-white shadow-indigo' 
          : 'text-subtext hover:bg-mist hover:text-ink'
      }`}
    >
      {icon}
      <span>{label}</span>
    </button>
  );
}

