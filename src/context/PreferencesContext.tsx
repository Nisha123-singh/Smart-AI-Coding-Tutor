import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react';
import { TRANSLATIONS, type AppTranslations, type UiLanguage } from '../data/translations';

export type ThemeMode = 'light' | 'dark';

const THEME_STORAGE_KEY = 'smart_ai_coding_tutor_theme_v1';
const LANG_STORAGE_KEY = 'smart_ai_coding_tutor_ui_lang_v1';

interface PreferencesContextValue {
  theme: ThemeMode;
  setTheme: (theme: ThemeMode) => void;
  toggleTheme: () => void;
  uiLang: UiLanguage;
  setUiLang: (lang: UiLanguage) => void;
  toggleUiLang: () => void;
  t: AppTranslations;
}

const PreferencesContext = createContext<PreferencesContextValue | null>(null);

function loadInitialTheme(): ThemeMode {
  try {
    const saved = window.localStorage.getItem(THEME_STORAGE_KEY);
    if (saved === 'dark' || saved === 'light') {
      return saved;
    }
  } catch {
    // Ignore storage access errors
  }
  return 'dark';
}

function loadInitialLang(): UiLanguage {
  try {
    const saved = window.localStorage.getItem(LANG_STORAGE_KEY);
    if (saved === 'hi' || saved === 'en') {
      return saved;
    }
  } catch {
    // Ignore storage access errors
  }
  return 'en';
}

export function PreferencesProvider({ children }: { children: ReactNode }) {
  const [theme, setThemeState] = useState<ThemeMode>(loadInitialTheme);
  const [uiLang, setUiLangState] = useState<UiLanguage>(loadInitialLang);

  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle('dark', theme === 'dark');
    root.dataset.theme = theme;
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // Ignore storage write errors
    }
  }, [theme]);

  useEffect(() => {
    document.documentElement.lang = uiLang;
    try {
      window.localStorage.setItem(LANG_STORAGE_KEY, uiLang);
    } catch {
      // Ignore storage write errors
    }
  }, [uiLang]);

  const setTheme = useCallback((next: ThemeMode) => {
    setThemeState(next);
  }, []);

  const toggleTheme = useCallback(() => {
    setThemeState((prev) => (prev === 'dark' ? 'light' : 'dark'));
  }, []);

  const setUiLang = useCallback((next: UiLanguage) => {
    setUiLangState(next);
  }, []);

  const toggleUiLang = useCallback(() => {
    setUiLangState((prev) => (prev === 'en' ? 'hi' : 'en'));
  }, []);

  return (
    <PreferencesContext.Provider
      value={{
        theme,
        setTheme,
        toggleTheme,
        uiLang,
        setUiLang,
        toggleUiLang,
        t: TRANSLATIONS[uiLang],
      }}
    >
      {children}
    </PreferencesContext.Provider>
  );
}

export function usePreferences(): PreferencesContextValue {
  const ctx = useContext(PreferencesContext);
  if (!ctx) {
    throw new Error('usePreferences must be used inside <PreferencesProvider>');
  }
  return ctx;
}
