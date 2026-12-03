import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import { ErrorBoundary } from './components/ErrorBoundary.tsx';
import { AuthProvider } from './context/AuthContext.tsx';
import { PortalAuthProvider } from './context/PortalAuthContext.tsx';
import { PreferencesProvider } from './context/PreferencesContext.tsx';
import { ToastProvider } from './context/ToastContext.tsx';
import './index.css';

createRoot(document.getElementById('root')!).render(
  <ErrorBoundary>
    <PreferencesProvider>
      <ToastProvider>
        <AuthProvider>
          <PortalAuthProvider>
            <App />
          </PortalAuthProvider>
        </AuthProvider>
      </ToastProvider>
    </PreferencesProvider>
  </ErrorBoundary>
);
