import React from 'react';
import { useTranslation } from 'react-i18next';
import { useLanguageStore } from '../../store/languageStore';
import api from '../../lib/api';
import { useAuthStore } from '../../store/authStore';

const languages = [
  { code: 'en', label: 'English' },
  { code: 'hi', label: 'हिन्दी' },
  { code: 'kn', label: 'ಕನ್ನಡ' },
  { code: 'te', label: 'తెలుగు' },
  { code: 'ta', label: 'தமிழ்' },
  { code: 'bn', label: 'বাংলা' },
  { code: 'mr', label: 'मराठी' },
  { code: 'gu', label: 'ગુજરાતી' },
  { code: 'pa', label: 'ਪੰਜਾਬੀ' },
  { code: 'ur', label: 'اردو' },
];

export const LanguageSwitcher: React.FC = () => {
  const { i18n } = useTranslation();
  const { language, setLanguage } = useLanguageStore();
  const { user, updateUser } = useAuthStore();

  const handleChange = async (e: React.ChangeEvent<HTMLSelectElement>) => {
    const newLang = e.target.value;

    // 1. Change i18n immediately so the UI re-renders in new language
    await i18n.changeLanguage(newLang);

    // 2. Update the language store (persisted to localStorage)
    setLanguage(newLang);

    // 3. CRITICAL: Update authStore.user.preferredLanguage so Dashboard's
    //    useEffect doesn't see a mismatch and reset the language back.
    if (user) {
      updateUser({ preferredLanguage: newLang });
    }

    // 4. Persist to backend if logged in
    if (user?.id) {
      try {
        await api.patch('/auth/language', { language: newLang });
      } catch (error) {
        console.error('Failed to save language preference to backend:', error);
        // Local change still works even if backend save fails
      }
    }
  };

  return (
    <select
      value={language}
      onChange={handleChange}
      className="rounded border border-gray-300 bg-white px-2 py-1 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400"
    >
      {languages.map((lang) => (
        <option key={lang.code} value={lang.code}>
          {lang.label}
        </option>
      ))}
    </select>
  );
};
