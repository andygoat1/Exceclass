
export enum ContentType {
  DOCUMENT = 'Document',
  AUDIO = 'Audio',
  VIDEO = 'Video',
  IMAGE = 'Image',
  UNKNOWN = 'Inconnu'
}

export interface StudyGuide {
  type: string;
  points: string[];
}

export interface ContentMetadata {
  officialTitle: string;
  classification: {
    option: string; // The Faculty/Option (e.g., Médecine, Gestion)
    gradeLevel: string;
    subject: string;
    category: string;
    session: string; // Added Session field
  };
  executiveSummary: string;
  keyTopics: string[];
  studyGuide: StudyGuide;
  linkUrl?: string; // URL for external links
}

export interface ProcessedFile {
  id: string;
  fileName: string;
  mimeType: string;
  status: 'processing' | 'completed' | 'error';
  metadata?: ContentMetadata;
  translatedMetadata?: ContentMetadata; // Stored French metadata
  translatedContent?: string; // Stored French HTML content
  errorMsg?: string;
  previewUrl?: string;
}

export interface Faculty {
  id: string;
  name: string;
  coverUrl?: string;
}

export interface Grade {
    id: string;
    name: string;
    coverUrl?: string;
}

export interface SubjectMetadata {
    id: string; // usually the name
    name: string;
    coverUrl?: string;
}

export const FACULTIES: string[] = [
  "Médecine",
  "Droit",
  "Génie Civil",
  "Sciences Économiques",
  "Agronomie",
  "Informatique",
  "Gestion"
];

export const SUBJECT_AREAS = [
  "Mathématiques",
  "Physique",
  "Biologie",
  "Littérature",
  "Histoire",
  "Informatique",
  "Droit",
  "Économie"
];

export const GRADE_LEVELS: string[] = [
  "1ère Année",
  "2ème Année",
  "3ème Année",
  "4ème Année"
];

export const SESSIONS: string[] = [
  "1ère session",
  "2ème session", 
  "3ème session", 
  "4ème session",
  "5ème session"
];

export const CATEGORIES = [
  "Cours",
  "TD/TP",
  "Examens",
  "Fiches",
  "Autre"
];
