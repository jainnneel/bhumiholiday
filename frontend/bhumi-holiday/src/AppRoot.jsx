import { StrictMode } from 'react'
import { MotionConfig } from 'framer-motion'
import { Toaster } from 'react-hot-toast'
import App from './App'
import { AuthProvider } from './store/AuthContext'
import { SiteSettingsProvider } from './store/SiteSettingsContext'
import ErrorBoundary from './components/ErrorBoundary'

/**
 * Everything inside the router. Shared by the browser (main.jsx) and the build
 * (entry-server.jsx), because both have to produce the same markup.
 *
 * @param {boolean} prerendered  true when the page already has static HTML
 */
export default function AppRoot({ prerendered = false }) {
  return (
    <StrictMode>
      <AuthProvider prerendered={prerendered}>
        <ErrorBoundary>
          <SiteSettingsProvider>
            {/* Nothing slides or floats for people who asked their device for less motion. */}
            <MotionConfig reducedMotion="user">
              <App prerendered={prerendered} />
            </MotionConfig>
          </SiteSettingsProvider>
        </ErrorBoundary>
        <Toaster
          position="top-right"
          toastOptions={{
            duration: 3500,
            style: {
              borderRadius: '12px',
              fontFamily: 'Inter, sans-serif',
              fontSize: '14px',
              fontWeight: 500,
            },
            success: {
              iconTheme: { primary: '#10b981', secondary: '#fff' },
            },
            error: {
              iconTheme: { primary: '#ef4444', secondary: '#fff' },
            },
          }}
        />
      </AuthProvider>
    </StrictMode>
  )
}
