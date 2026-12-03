import { createContext, useCallback, useContext, useState, type ReactNode } from 'react';
import type { PortalUser } from '../types';

export interface PortalSession {
  token: string;
  user: PortalUser;
}

interface PortalAuthContextValue {
  studentSession: PortalSession | null;
  adminSession: PortalSession | null;
  setStudentSession: (session: PortalSession) => void;
  clearStudentSession: () => void;
  setAdminSession: (session: PortalSession) => void;
  clearAdminSession: () => void;
}

const PortalAuthContext = createContext<PortalAuthContextValue | null>(null);

export function PortalAuthProvider({ children }: { children: ReactNode }) {
  // Sessions are kept strictly in JS/React memory (never localStorage or sessionStorage).
  const [studentSession, setStudentSessionState] = useState<PortalSession | null>(null);
  const [adminSession, setAdminSessionState] = useState<PortalSession | null>(null);

  const setStudentSession = useCallback((session: PortalSession) => {
    setStudentSessionState(session);
  }, []);

  const clearStudentSession = useCallback(() => {
    setStudentSessionState(null);
  }, []);

  const setAdminSession = useCallback((session: PortalSession) => {
    setAdminSessionState(session);
  }, []);

  const clearAdminSession = useCallback(() => {
    setAdminSessionState(null);
  }, []);

  return (
    <PortalAuthContext.Provider
      value={{
        studentSession,
        adminSession,
        setStudentSession,
        clearStudentSession,
        setAdminSession,
        clearAdminSession,
      }}
    >
      {children}
    </PortalAuthContext.Provider>
  );
}

export function usePortalAuth(): PortalAuthContextValue {
  const ctx = useContext(PortalAuthContext);
  if (!ctx) {
    throw new Error('usePortalAuth must be used inside <PortalAuthProvider>');
  }
  return ctx;
}
