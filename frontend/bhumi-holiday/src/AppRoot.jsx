import { StrictMode } from 'react'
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
            <App />
          </SiteSettingsProvider>
        </ErrorBoundary>
        {/* At the bottom, where it covers neither the logo nor the menu. Colours from tokens.css. */}
        <Toaster
          position="bottom-center"
          toastOptions={{
            duration: 4000,
            style: {
              borderRadius: 'var(--radius)',
              background: 'var(--color-ink)',
              color: 'var(--color-paper)',
              fontSize: '1rem',
              maxWidth: '30rem',
            },
            success: { iconTheme: { primary: 'var(--color-mark)', secondary: 'var(--color-on-mark)' } },
            error:   { duration: 6000, iconTheme: { primary: 'var(--color-mark)', secondary: 'var(--color-on-mark)' } },
          }}
        />
      </AuthProvider>
    </StrictMode>
  )
}
