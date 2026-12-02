// src/types/patient.ts

/** One emergency contact (the server keeps a list; the primary one is mirrored into the older single fields). */
export interface EmergencyContact {
  name: string;
  relation: string;
  phone: string;
  is_primary: boolean;
}

/** One current medicine. */
export interface Medication {
  name: string;
  dose: string;
  frequency: string;
}

export interface PatientPersonal {
  name: string;
  contact_number: string;
  contact_verified: boolean;
  email: string;
  email_verified: boolean;
  gender: string;
  date_of_birth: string;
  blood_group: string;
  marital_status: string;
  height: string;
  weight: string;
  /** The first/primary contact in the older single fields. */
  emergency_contact: { name: string; number: string };
  emergency_contacts: EmergencyContact[];
  location: string;
  avatar: string;
}

export interface PatientMedical {
  allergies: string[];
  chronic_conditions: string[];
  current_medications: string[];
  /** The medicines with their dose and when to take them (what the app edits). */
  medications: Medication[];
  past_surgeries: string[];
  /** The conditions picked in the app's list and a free note, joined with ", " (what the server stores). */
  family_history: string;
}

export interface PatientLifeStyle {
  smoking_status: string;
  alcohol_consumption: string;
  activity_level: string;
  food_preference: string;
  sleep_hours: string;
  occupation: string;
}

export interface Patient {
  id: string;
  personal: PatientPersonal;
  medical: PatientMedical;
  lifestyle: PatientLifeStyle;
}
