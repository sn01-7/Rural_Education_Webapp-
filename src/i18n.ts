import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import LanguageDetector from 'i18next-browser-languagedetector';

import enTranslation from './locales/en/translation.json';
import hiTranslation from './locales/hi/translation.json';
import knTranslation from './locales/kn/translation.json';
import teTranslation from './locales/te/translation.json';
import bnTranslation from './locales/bn/translation.json';
import mrTranslation from './locales/mr/translation.json';
import taTranslation from './locales/ta/translation.json';
import guTranslation from './locales/gu/translation.json';
import paTranslation from './locales/pa/translation.json';
import urTranslation from './locales/ur/translation.json';

i18n
  .use(LanguageDetector)
  .use(initReactI18next)
  .init({
    resources: {
      en: { translation: enTranslation },
      hi: { translation: hiTranslation },
      kn: { translation: knTranslation },
      te: { translation: teTranslation },
      bn: { translation: bnTranslation },
      mr: { translation: mrTranslation },
      ta: { translation: taTranslation },
      gu: { translation: guTranslation },
      pa: { translation: paTranslation },
      ur: { translation: urTranslation },
    },
    fallbackLng: 'en',
    supportedLngs: ['en', 'hi', 'kn', 'te', 'bn', 'mr', 'ta', 'gu', 'pa', 'ur'],
    detection: {
      order: ['localStorage', 'navigator'],
      caches: ['localStorage'],
      lookupLocalStorage: 'edulearn_lang',
    },
    interpolation: {
      escapeValue: false,
    },
  });

export default i18n;
