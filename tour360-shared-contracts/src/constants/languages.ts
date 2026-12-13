export interface LanguageMeta {
  code: 'en' | 'hi';
  label: string;
  nativeLabel: string;
  dir: 'ltr' | 'rtl';
}

export const SUPPORTED_LANGUAGES: LanguageMeta[] = [
  { code: 'en', label: 'English', nativeLabel: 'English', dir: 'ltr' },
  { code: 'hi', label: 'Hindi', nativeLabel: 'हिन्दी', dir: 'ltr' },
];

export type LanguageCode = LanguageMeta['code'];
export const DEFAULT_LANGUAGE: LanguageCode = 'en';
