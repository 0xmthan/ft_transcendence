import type { Language } from '../i18n/index.ts';
import { de } from './content/de.ts';
import { en } from './content/en.ts';
import { fr } from './content/fr.ts';
import { tr } from './content/tr.ts';

export type LegalPage = 'privacy' | 'terms';

export interface LegalSection {
  heading: string;
  paragraphs: string[];
  items?: string[];
}

export interface LegalDocument {
  intro: string;
  sections: LegalSection[];
}

export type LegalDocuments = Record<LegalPage, LegalDocument>;

// change the date when the text changes.. in all languages
export const LEGAL_UPDATED: Record<LegalPage, string> = { privacy: '2026-12-31', terms: '2026-12-13' };

export const LEGAL_DOCUMENTS: Record<Language, LegalDocuments> = { en, tr, fr, de };
