import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import { AuthProvider } from './contexts/AuthContext'
import { ProfileProvider } from './contexts/ProfileContext'
import { AccessibilityProvider } from './contexts/AccessibilityContext'
import { LanguageProvider } from './contexts/LanguageContext'
import { ProactiveProvider } from './contexts/ProactiveContext'
import './index.css'
import App from './App.tsx'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter>
      <AuthProvider>
        <LanguageProvider>
          <ProfileProvider>
            <ProactiveProvider>
              <AccessibilityProvider>
                <App />
              </AccessibilityProvider>
            </ProactiveProvider>
          </ProfileProvider>
        </LanguageProvider>
      </AuthProvider>
    </BrowserRouter>
  </StrictMode>,
)
