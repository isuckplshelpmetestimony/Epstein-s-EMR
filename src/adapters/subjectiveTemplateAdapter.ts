/**
 * Adapter for mapping between the subjective autofill template JSON and the Initial Eval UI state.
 * Template format is the canonical external format (intake, save). UI state is our internal React state.
 */

// --- Template types (from subjective-autofill-template.json) ---
export interface TemplateTier1 {
  redFlagAcknowledged?: boolean;
  bladderControlIssues?: string;
  memoryConcerns?: string;
  safetyAcknowledged?: boolean;
  chiefComplaint?: string;
  primaryLocation?: string;
  secondaryLocation?: string;
  radiationPattern?: string;
  currentPain?: string;
  worstPain?: string;
  bestPain?: string;
  onsetDate?: string;
  additionalInjuryDetails?: string;
  progression?: string;
  aggravatingFactors?: string[];
  aggravatingOther?: string;
  relievingFactors?: string[];
  relievingOther?: string;
  occupation?: string;
  workStatus?: string;
  symptomCharacter?: string[];
  frequency?: string;
  currentPainMedications?: Array<{ medication?: string; dosage?: string; frequency?: string; effectiveness?: string }>;
  shortTermGoals?: string;
  longTermGoals?: string;
}

export interface TemplatePanelA {
  durationOfEpisodes?: string;
  twentyFourHourPattern?: string;
  activityDurationBeforeSymptoms?: string;
  symptomDurationOnceTriggered?: string;
}

export interface TemplatePanelB {
  functionalLimitations?: string[];
  sittingMinutes?: string;
  standingMinutes?: string;
  walkingDistance?: string;
  liftingWeight?: string;
  householdChoresSpecify?: string;
  workDutiesSpecify?: string;
  recreationalSpecify?: string;
  priorLevelOfFunction?: string;
}

export interface TemplatePanelC {
  previousEpisodes?: boolean;
  previousEpisodesDetails?: string;
  physicianRestrictions?: string[];
  additionalRestrictions?: string;
  priorTreatments?: Array<{ treatment?: string; response?: string }>;
  diagnosticImaging?: string[];
  relatedSurgeries?: string[];
}

export interface TemplatePanelD {
  workHoursPerDay?: string;
  lastDateWorked?: string;
  jobDemands?: string[];
  weightLiftedRegularly?: string;
  workModifications?: string;
  returnToWorkGoal?: string;
  workRestrictions?: string;
}

export interface TemplatePanelE {
  livesWith?: string;
  homeType?: string;
  stairsInHome?: string;
  bedroomLocation?: string;
  bathroomLocation?: string;
  supportSystem?: string;
  assistiveDevices?: string[];
  barriersToTherapy?: string[];
}

export interface TemplatePanelF {
  timelineExpectations?: string;
  motivationLevel?: string;
  patientUnderstanding?: string;
  priorPTExperience?: string;
  patientConcerns?: string[];
  patientConcernsNotes?: string;
}

export interface TemplatePanelG {
  specialNeeds?: string[];
  specialNeedsLanguage?: string;
  specialNeedsOther?: string;
  specialNeedsTherapistNotes?: string;
}

export interface TemplatePainHistory {
  painAreas?: Array<{ id?: string; area?: string; current?: string; best?: string; worst?: string; severity?: string }>;
  painDescriptions?: Array<{ id?: string; area?: string; activityTime?: string; symptoms?: string; description?: string; text?: string }>;
  comments?: string;
}

export interface TemplateFunctionalStatus {
  activities?: Array<{ id?: string; functionalActivity?: string; activity?: string; status?: string; assistance?: string; patientGoal?: boolean; level?: string; limitation?: string }>;
  restrictions?: string;
  lastDateWorked?: string;
  comments?: string;
}

export interface TemplateMedicalHistory {
  surgeryHistory?: Array<{ id?: string; surgery?: string; date?: string; type?: string; outcome?: string; status?: string }>;
  medicalConditions?: Array<{ id?: string; text?: string; medicalCondition?: string; onset?: string; currentStatus?: string; precaution?: string; contraindication?: string }>;
  medications?: Array<{ id?: string; text?: string; medication?: string; dosage?: string; frequency?: string; routeOfAdministration?: string }>;
}

export interface TemplateScreenings {
  depression?: Record<string, unknown>;
  socialDrivers?: Record<string, unknown>;
  elderMaltreatment?: Record<string, unknown>;
  falls?: Record<string, unknown>;
  bmi?: Record<string, unknown>;
  urinaryIncontinence?: Record<string, unknown>;
  dementia?: Record<string, unknown>;
  diabetes?: Record<string, unknown>;
}

export interface SubjectiveTemplate {
  currentCondition?: {
    tier1?: TemplateTier1;
    panelA_symptomCharacteristics?: TemplatePanelA;
    panelB_functionalLimitations?: TemplatePanelB;
    panelC_historyImagingPriorTreatment?: TemplatePanelC;
    panelD_workDetails?: TemplatePanelD;
    panelE_homeSocialContext?: TemplatePanelE;
    panelF_patientGoalsReadiness?: TemplatePanelF;
    panelG_specialNeeds?: TemplatePanelG;
  };
  painHistory?: TemplatePainHistory;
  functionalStatus?: TemplateFunctionalStatus;
  treatmentsRelated?: Array<{ text?: string; response?: string }>;
  medicalHistory?: TemplateMedicalHistory;
  screenings?: TemplateScreenings;
}

// --- UI State type (matches our React state shape) ---
export interface SubjectiveUIState {
  chiefComplaint?: string;
  primaryPainLocation?: string;
  secondaryPainLocations?: string;
  radiationPattern?: string;
  currentPainIntensity?: number | string;
  worstPainPastWeek?: number | string;
  bestPainPastWeek?: number | string;
  averagePainIntensity?: number | string;
  onsetDate?: string;
  additionalInjuryDetails?: string;
  progression?: string;
  aggravatingFactors?: string[];
  relievingFactors?: string[];
  occupation?: string;
  workStatus?: string;
  symptomCharacter?: string[];
  painCharacter?: string[];
  painFrequency?: string;
  pain24hPattern?: string[];
  currentPainMedications?: Array<{ id?: string; name?: string; medication?: string; dosage?: string; frequency?: string; effectiveness?: string }>;
  patientShortTermGoals?: string;
  patientLongTermGoals?: string;
  redFlagsPositive?: number;
  redFlagsTotal?: number;
  // Panel A
  activityDurationBeforeSymptoms?: string;
  symptomDurationOnceTriggered?: string;
  durationOfEpisodes?: string;
  pain24hPatternStr?: string;
  // Panel B
  limitationSitting?: string;
  limitationStanding?: string;
  limitationWalking?: string;
  limitationLifting?: string;
  limitationStairs?: string;
  limitationOverhead?: string;
  limitationBending?: string;
  limitationSleeping?: string;
  limitationDriving?: string;
  limitationSelfCare?: string;
  limitationHousehold?: string;
  limitationWork?: string;
  limitationRecreational?: string;
  plof?: string;
  functionalRestrictions?: string;
  functionalActivities?: Array<{ id?: string; activity?: string; functionalActivity?: string; statusDifficulty?: string; assistance?: string; patientGoal?: boolean; level?: string; limitation?: string; status?: string }>;
  lastDateWorked?: string;
  functionalStatusComments?: string;
  // Panel C
  previousEpisodes?: string;
  previousEpisodesBool?: boolean;
  physicianRestrictions?: string[];
  additionalTherapistRestrictions?: string;
  treatmentsRelated?: Array<{ id?: string; text?: string; treatmentType?: string; when?: string; duration?: string; response?: string }>;
  diagnosticImagingEntries?: Array<{ id?: string; type?: string; date?: string; results?: string }>;
  surgeryRelatedEntries?: Array<{ id?: string; type?: string; date?: string; outcome?: string }>;
  // Panel D
  hoursPerDay?: string;
  primaryJobDemands?: string[];
  weightLiftedRegularly?: string;
  workModifications?: string;
  returnToWorkGoal?: string;
  workRestrictions?: string;
  // Panel E
  livingWith?: string;
  homeType?: string;
  stairsInHome?: string;
  bedroomLocation?: string;
  bathroomLocation?: string;
  supportSystem?: string;
  assistiveDevices?: string[];
  barriersToTherapy?: string[];
  // Panel F
  patientTimelineExpectations?: string;
  patientMotivationLevel?: number | string;
  patientUnderstanding?: string;
  priorPTExperience?: string;
  // Panel G
  specialNeedsWorkLetter?: boolean;
  specialNeedsAssistiveDevice?: boolean;
  specialNeedsChildcare?: boolean;
  specialNeedsFinancial?: boolean;
  specialNeedsOther?: string;
  specialNeedsTimeSensitive?: string;
  specialNeedsExerciseMods?: boolean;
  specialNeedsTransportation?: boolean;
  specialNeedsLanguage?: boolean;
  adminNotes?: string;
  // Pain History
  painAreas?: Array<{ id?: string; area?: string; severity?: string; current?: string; best?: string; worst?: string }>;
  painDescriptions?: Array<{ id?: string; text?: string; area?: string; activityTime?: string; symptoms?: string; description?: string }>;
  painHistoryComments?: string;
  // Medical History
  surgeryHistory?: Array<{ id?: string; surgery?: string; date?: string; outcome?: string; status?: string; type?: string }>;
  medicalConditions?: Array<{ id?: string; text?: string; medicalCondition?: string; onset?: string; currentStatus?: string; precaution?: string; contraindication?: string }>;
  medications?: Array<{ id?: string; text?: string; medication?: string; dosage?: string; frequency?: string; routeOfAdministration?: string }>;
  // Screenings (passthrough for now)
  screenings?: TemplateScreenings;
}

/**
 * Maps template JSON to UI state for autofill/load.
 * Returns a partial UI state object that can be merged into existing state.
 */
export function fromTemplate(template: SubjectiveTemplate): Partial<SubjectiveUIState> {
  const cc = template.currentCondition;
  const tier1 = cc?.tier1;
  const panelA = cc?.panelA_symptomCharacteristics;
  const panelB = cc?.panelB_functionalLimitations;
  const panelC = cc?.panelC_historyImagingPriorTreatment;
  const panelD = cc?.panelD_workDetails;
  const panelE = cc?.panelE_homeSocialContext;
  const panelF = cc?.panelF_patientGoalsReadiness;
  const panelG = cc?.panelG_specialNeeds;
  const painHistory = template.painHistory;
  const functionalStatus = template.functionalStatus;
  const medicalHistory = template.medicalHistory;

  const state: Partial<SubjectiveUIState> = {};

  // Tier1 (Current Condition)
  if (tier1) {
    state.chiefComplaint = tier1.chiefComplaint ?? '';
    state.primaryPainLocation = tier1.primaryLocation ?? '';
    state.secondaryPainLocations = tier1.secondaryLocation ?? '';
    state.radiationPattern = tier1.radiationPattern ?? '';
    state.currentPainIntensity = tier1.currentPain ?? '';
    state.worstPainPastWeek = tier1.worstPain ?? '';
    state.bestPainPastWeek = tier1.bestPain ?? '';
    state.onsetDate = tier1.onsetDate ?? '';
    state.additionalInjuryDetails = tier1.additionalInjuryDetails ?? '';
    state.progression = tier1.progression ?? '';
    state.aggravatingFactors = tier1.aggravatingFactors ?? [];
    state.relievingFactors = tier1.relievingFactors ?? [];
    state.occupation = tier1.occupation ?? '';
    state.workStatus = tier1.workStatus ?? '';
    state.symptomCharacter = tier1.symptomCharacter ?? [];
    state.painCharacter = tier1.symptomCharacter ?? [];
    state.painFrequency = tier1.frequency ?? '';
    state.patientShortTermGoals = tier1.shortTermGoals ?? '';
    state.patientLongTermGoals = tier1.longTermGoals ?? '';
    if (tier1.currentPainMedications?.length) {
      state.currentPainMedications = tier1.currentPainMedications.map((m, i) => ({
        id: `pm-${i}`,
        name: m.medication ?? m.dosage ?? '',
        medication: m.medication,
        dosage: m.dosage,
        frequency: m.frequency,
        effectiveness: m.effectiveness,
      }));
    }
  }

  // Panel A
  if (panelA) {
    state.activityDurationBeforeSymptoms = panelA.activityDurationBeforeSymptoms ?? '';
    state.symptomDurationOnceTriggered = panelA.symptomDurationOnceTriggered ?? '';
    state.durationOfEpisodes = panelA.durationOfEpisodes ?? '';
    state.pain24hPatternStr = panelA.twentyFourHourPattern ?? '';
    if (panelA.twentyFourHourPattern) {
      state.pain24hPattern = panelA.twentyFourHourPattern.split(',').map(s => s.trim()).filter(Boolean);
    }
  }

  // Panel B + functionalStatus
  if (panelB) {
    state.limitationSitting = panelB.sittingMinutes ?? '';
    state.limitationStanding = panelB.standingMinutes ?? '';
    state.limitationWalking = panelB.walkingDistance ?? '';
    state.limitationLifting = panelB.liftingWeight ?? '';
    state.limitationHousehold = panelB.householdChoresSpecify ?? '';
    state.limitationWork = panelB.workDutiesSpecify ?? '';
    state.limitationRecreational = panelB.recreationalSpecify ?? '';
    state.plof = panelB.priorLevelOfFunction ?? '';
  }
  if (functionalStatus) {
    state.functionalRestrictions = functionalStatus.restrictions ?? '';
    state.lastDateWorked = functionalStatus.lastDateWorked ?? '';
    state.functionalStatusComments = functionalStatus.comments ?? '';
    if (functionalStatus.activities?.length) {
      state.functionalActivities = functionalStatus.activities.map((a, i) => ({
        id: a.id ?? `fa-${i}`,
        functionalActivity: a.functionalActivity ?? a.activity ?? '',
        statusDifficulty: a.status ?? a.assistance ?? a.limitation ?? '',
        assistance: a.assistance ?? '',
        patientGoal: a.patientGoal ?? false,
        level: a.level ?? 'Current',
      }));
    }
  }

  // Panel C + treatmentsRelated
  if (panelC) {
    state.previousEpisodesBool = panelC.previousEpisodes;
    state.previousEpisodes = panelC.previousEpisodesDetails ?? '';
    state.physicianRestrictions = panelC.physicianRestrictions ?? [];
    state.additionalTherapistRestrictions = panelC.additionalRestrictions ?? '';
    if (panelC.priorTreatments?.length) {
      state.treatmentsRelated = panelC.priorTreatments.map((t, i) => ({
        id: `tr-${i}`,
        treatmentType: typeof t === 'string' ? t : (t.treatment ?? (t as { text?: string }).text ?? ''),
        when: '',
        duration: '',
        response: typeof t === 'object' && t && 'response' in t ? (t as { response?: string }).response ?? '' : '',
      }));
    }
    if (panelC.diagnosticImaging?.length) {
      state.diagnosticImagingEntries = panelC.diagnosticImaging.map((type, i) => ({
        id: `di-${i}`,
        type: typeof type === 'string' ? type : '',
        date: '',
        results: '',
      }));
    }
    if (panelC.relatedSurgeries?.length) {
      state.surgeryRelatedEntries = panelC.relatedSurgeries.map((type, i) => ({
        id: `sr-${i}`,
        type: typeof type === 'string' ? type : '',
        date: '',
        outcome: '',
      }));
    }
  }
  if (template.treatmentsRelated?.length && !state.treatmentsRelated?.length) {
    state.treatmentsRelated = template.treatmentsRelated.map((t, i) => ({
      id: `tr-${i}`,
      treatmentType: (t as { text?: string }).text ?? (t as { treatment?: string }).treatment ?? '',
      when: '',
      duration: '',
      response: (t as { response?: string }).response ?? '',
    }));
  }

  // Panel D
  if (panelD) {
    state.hoursPerDay = panelD.workHoursPerDay ?? '';
    state.lastDateWorked = state.lastDateWorked ?? panelD.lastDateWorked ?? '';
    state.primaryJobDemands = panelD.jobDemands ?? [];
    state.weightLiftedRegularly = panelD.weightLiftedRegularly ?? '';
    state.workModifications = panelD.workModifications ?? '';
    state.returnToWorkGoal = panelD.returnToWorkGoal ?? '';
    state.workRestrictions = panelD.workRestrictions ?? '';
  }

  // Panel E
  if (panelE) {
    state.livingWith = panelE.livesWith ?? '';
    state.homeType = panelE.homeType ?? '';
    state.stairsInHome = panelE.stairsInHome ?? '';
    state.bedroomLocation = panelE.bedroomLocation ?? '';
    state.bathroomLocation = panelE.bathroomLocation ?? '';
    state.supportSystem = panelE.supportSystem ?? '';
    state.assistiveDevices = panelE.assistiveDevices ?? [];
    state.barriersToTherapy = panelE.barriersToTherapy ?? [];
  }

  // Panel F
  if (panelF) {
    state.patientTimelineExpectations = panelF.timelineExpectations ?? '';
    state.patientMotivationLevel = panelF.motivationLevel ?? '';
    state.patientUnderstanding = panelF.patientUnderstanding ?? '';
    state.priorPTExperience = panelF.priorPTExperience ?? '';
  }

  // Panel G
  if (panelG) {
    state.specialNeedsOther = panelG.specialNeedsOther ?? '';
    state.adminNotes = panelG.specialNeedsTherapistNotes ?? '';
    if (panelG.specialNeeds?.length) {
      const sn = panelG.specialNeeds;
      state.specialNeedsWorkLetter = sn.some(s => /work|letter/i.test(s));
      state.specialNeedsAssistiveDevice = sn.some(s => /assistive|device|cane|walker/i.test(s));
      state.specialNeedsChildcare = sn.some(s => /childcare|child/i.test(s));
      state.specialNeedsFinancial = sn.some(s => /financial|money/i.test(s));
      state.specialNeedsExerciseMods = sn.some(s => /exercise|modification/i.test(s));
      state.specialNeedsTransportation = sn.some(s => /transportation|transport/i.test(s));
      state.specialNeedsLanguage = sn.some(s => /language|interpreter/i.test(s));
      state.specialNeedsTimeSensitive = sn.some(s => /time-sensitive|visit before/i.test(s)) ? 'yes' : '';
    }
    state.specialNeedsLanguage = state.specialNeedsLanguage ?? !!panelG.specialNeedsLanguage;
  }

  // Pain History
  if (painHistory) {
    if (painHistory.painAreas?.length) {
      state.painAreas = painHistory.painAreas.map((p, i) => ({
        id: p.id ?? `pa-${i}`,
        area: p.area ?? '',
        current: p.current ?? '',
        best: p.best ?? '',
        worst: p.worst ?? '',
      }));
    }
    if (painHistory.painDescriptions?.length) {
      state.painDescriptions = painHistory.painDescriptions.map((p, i) => ({
        id: p.id ?? `pd-${i}`,
        area: p.area ?? '',
        activityTime: p.activityTime ?? '',
        symptoms: p.symptoms ?? '',
        description: p.description ?? p.text ?? '',
      }));
    }
    state.painHistoryComments = painHistory.comments ?? '';
  }

  // Medical History
  if (medicalHistory) {
    if (medicalHistory.surgeryHistory?.length) {
      state.surgeryHistory = medicalHistory.surgeryHistory.map((s, i) => ({
        id: s.id ?? `surg-${i}`,
        surgery: s.surgery ?? s.type ?? '',
        date: s.date ?? '',
        outcome: s.outcome ?? '',
        status: s.status ?? '',
      }));
    }
    if (medicalHistory.medicalConditions?.length) {
      state.medicalConditions = medicalHistory.medicalConditions.map((c, i) => ({
        id: c.id ?? `cond-${i}`,
        medicalCondition: c.medicalCondition ?? c.text ?? '',
        onset: c.onset ?? '',
        currentStatus: c.currentStatus ?? '',
        precaution: c.precaution ?? '',
        contraindication: c.contraindication ?? '',
      }));
    }
    if (medicalHistory.medications?.length) {
      state.medications = medicalHistory.medications.map((m, i) => ({
        id: m.id ?? `med-${i}`,
        medication: m.medication ?? m.text ?? '',
        dosage: m.dosage ?? '',
        frequency: m.frequency ?? '',
        routeOfAdministration: m.routeOfAdministration ?? '',
      }));
    }
  }

  if (template.screenings) {
    state.screenings = template.screenings;
  }

  return state;
}

/**
 * Maps UI state back to template JSON for save/export.
 */
export function toTemplate(ui: SubjectiveUIState): SubjectiveTemplate {
  const tier1: TemplateTier1 = {
    chiefComplaint: ui.chiefComplaint ?? '',
    primaryLocation: ui.primaryPainLocation ?? '',
    secondaryLocation: ui.secondaryPainLocations ?? '',
    radiationPattern: ui.radiationPattern ?? '',
    currentPain: String(ui.currentPainIntensity ?? ''),
    worstPain: String(ui.worstPainPastWeek ?? ''),
    bestPain: String(ui.bestPainPastWeek ?? ''),
    onsetDate: ui.onsetDate ?? '',
    additionalInjuryDetails: ui.additionalInjuryDetails ?? '',
    progression: ui.progression ?? '',
    aggravatingFactors: ui.aggravatingFactors ?? [],
    relievingFactors: ui.relievingFactors ?? [],
    occupation: ui.occupation ?? '',
    workStatus: ui.workStatus ?? '',
    symptomCharacter: ui.symptomCharacter ?? ui.painCharacter ?? [],
    frequency: ui.painFrequency ?? '',
    shortTermGoals: ui.patientShortTermGoals ?? '',
    longTermGoals: ui.patientLongTermGoals ?? '',
    currentPainMedications: (ui.currentPainMedications ?? []).map(m => ({
      medication: m.name ?? m.medication ?? '',
      dosage: m.dosage,
      frequency: m.frequency,
      effectiveness: m.effectiveness,
    })),
  };

  const panelA: TemplatePanelA = {
    activityDurationBeforeSymptoms: ui.activityDurationBeforeSymptoms ?? '',
    symptomDurationOnceTriggered: ui.symptomDurationOnceTriggered ?? '',
    durationOfEpisodes: ui.durationOfEpisodes ?? '',
    twentyFourHourPattern: Array.isArray(ui.pain24hPattern) ? ui.pain24hPattern.join(', ') : (ui.pain24hPatternStr ?? ''),
  };

  const panelB: TemplatePanelB = {
    sittingMinutes: ui.limitationSitting ?? '',
    standingMinutes: ui.limitationStanding ?? '',
    walkingDistance: ui.limitationWalking ?? '',
    liftingWeight: ui.limitationLifting ?? '',
    householdChoresSpecify: ui.limitationHousehold ?? '',
    workDutiesSpecify: ui.limitationWork ?? '',
    recreationalSpecify: ui.limitationRecreational ?? '',
    priorLevelOfFunction: ui.plof ?? '',
  };

  const panelC: TemplatePanelC = {
    previousEpisodes: ui.previousEpisodesBool ?? !!ui.previousEpisodes,
    previousEpisodesDetails: ui.previousEpisodes ?? '',
    physicianRestrictions: ui.physicianRestrictions ?? [],
    additionalRestrictions: ui.additionalTherapistRestrictions ?? '',
    priorTreatments: (ui.treatmentsRelated ?? []).map(t => ({ treatment: t.treatmentType ?? t.text, response: t.response })),
    diagnosticImaging: (ui.diagnosticImagingEntries ?? []).map(d => d.type).filter(Boolean),
    relatedSurgeries: (ui.surgeryRelatedEntries ?? []).map(s => s.type).filter(Boolean),
  };

  const panelD: TemplatePanelD = {
    workHoursPerDay: ui.hoursPerDay ?? '',
    lastDateWorked: ui.lastDateWorked ?? '',
    jobDemands: ui.primaryJobDemands ?? [],
    weightLiftedRegularly: ui.weightLiftedRegularly ?? '',
    workModifications: ui.workModifications ?? '',
    returnToWorkGoal: ui.returnToWorkGoal ?? '',
    workRestrictions: ui.workRestrictions ?? '',
  };

  const panelE: TemplatePanelE = {
    livesWith: ui.livingWith ?? '',
    homeType: ui.homeType ?? '',
    stairsInHome: ui.stairsInHome ?? '',
    bedroomLocation: ui.bedroomLocation ?? '',
    bathroomLocation: ui.bathroomLocation ?? '',
    supportSystem: ui.supportSystem ?? '',
    assistiveDevices: ui.assistiveDevices ?? [],
    barriersToTherapy: ui.barriersToTherapy ?? [],
  };

  const panelF: TemplatePanelF = {
    timelineExpectations: ui.patientTimelineExpectations ?? '',
    motivationLevel: String(ui.patientMotivationLevel ?? ''),
    patientUnderstanding: ui.patientUnderstanding ?? '',
    priorPTExperience: ui.priorPTExperience ?? '',
  };

  const specialNeeds: string[] = [];
  if (ui.specialNeedsWorkLetter) specialNeeds.push('Work/school letter');
  if (ui.specialNeedsAssistiveDevice) specialNeeds.push('Assistive device');
  if (ui.specialNeedsChildcare) specialNeeds.push('Childcare constraints');
  if (ui.specialNeedsFinancial) specialNeeds.push('Financial concerns');
  if (ui.specialNeedsExerciseMods) specialNeeds.push('Exercise modifications');
  if (ui.specialNeedsTransportation) specialNeeds.push('Transportation barriers');
  if (ui.specialNeedsLanguage) specialNeeds.push('Language assistance');
  if (ui.specialNeedsTimeSensitive) specialNeeds.push('Time-sensitive (visit before specific date)');
  if (ui.specialNeedsOther) specialNeeds.push(ui.specialNeedsOther);

  const panelG: TemplatePanelG = {
    specialNeeds,
    specialNeedsOther: ui.specialNeedsOther ?? '',
    specialNeedsTherapistNotes: ui.adminNotes ?? '',
  };

  const painHistory: TemplatePainHistory = {
    painAreas: (ui.painAreas ?? []).map(p => ({
      id: p.id,
      area: p.area,
      current: p.current,
      best: p.best,
      worst: p.worst,
    })),
    painDescriptions: (ui.painDescriptions ?? []).map(p => ({
      id: p.id,
      area: p.area,
      description: p.description,
      symptoms: p.symptoms,
      activityTime: p.activityTime,
    })),
    comments: ui.painHistoryComments ?? '',
  };

  const functionalStatus: TemplateFunctionalStatus = {
    activities: (ui.functionalActivities ?? []).map(a => ({
      id: a.id,
      functionalActivity: a.functionalActivity ?? a.activity,
      status: a.statusDifficulty ?? a.status ?? a.limitation,
      assistance: a.assistance ?? a.limitation,
      patientGoal: a.patientGoal,
      level: a.level,
    })),
    restrictions: ui.functionalRestrictions ?? '',
    lastDateWorked: ui.lastDateWorked ?? '',
    comments: ui.functionalStatusComments ?? '',
  };

  const medicalHistory: TemplateMedicalHistory = {
    surgeryHistory: (ui.surgeryHistory ?? []).map(s => ({ id: s.id, surgery: s.surgery ?? s.type, date: s.date, outcome: s.outcome, status: s.status, type: s.surgery })),
    medicalConditions: (ui.medicalConditions ?? []).map(c => ({ id: c.id, medicalCondition: c.medicalCondition ?? c.text, onset: c.onset, currentStatus: c.currentStatus, precaution: c.precaution, contraindication: c.contraindication, text: c.medicalCondition })),
    medications: (ui.medications ?? []).map(m => ({ id: m.id, medication: m.medication ?? m.text, dosage: m.dosage, frequency: m.frequency, routeOfAdministration: m.routeOfAdministration, text: m.medication })),
  };

  return {
    currentCondition: {
      tier1,
      panelA_symptomCharacteristics: panelA,
      panelB_functionalLimitations: panelB,
      panelC_historyImagingPriorTreatment: panelC,
      panelD_workDetails: panelD,
      panelE_homeSocialContext: panelE,
      panelF_patientGoalsReadiness: panelF,
      panelG_specialNeeds: panelG,
    },
    painHistory,
    functionalStatus,
    treatmentsRelated: (ui.treatmentsRelated ?? []).map(t => ({ text: t.treatmentType ?? t.text, response: t.response })),
    medicalHistory,
    screenings: ui.screenings ?? {},
  };
}
