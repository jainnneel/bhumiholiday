import { Component } from 'react'
import { BRAND, waLink, WA_MSG_GENERAL } from '../utils/constants'

/**
 * Last line of defence for render errors. Without it React unmounts the whole
 * tree and the visitor is left on a blank white page (what a malformed
 * ?date= in a shared search link used to do).
 */
export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props)
    this.state = { hasError: false }
  }

  static getDerivedStateFromError() {
    return { hasError: true }
  }

  componentDidCatch(error, info) {
    console.error('Unhandled render error', error, info?.componentStack)
  }

  render() {
    if (!this.state.hasError) return this.props.children

    return (
      <main id="content" className="min-h-screen flex items-center justify-center bg-gray-50 px-6 text-center">
        <div className="max-w-md">
          <img src="/logo-small.png" alt={BRAND.name} className="w-16 h-16 rounded-2xl mx-auto mb-5 object-contain" />
          <h1 className="text-2xl font-black text-gray-900 mb-2">Something went wrong</h1>
          <p className="text-gray-500 dark:text-gray-400 mb-6">
            This page couldn't be displayed. Please go back to the homepage and try again,
            or message us on WhatsApp if it keeps happening.
          </p>
          <div className="flex flex-wrap gap-3 justify-center">
            <a href="/" className="btn-primary px-6 py-2.5 text-sm">Go to homepage</a>
            <a href={waLink(WA_MSG_GENERAL)} target="_blank" rel="noopener noreferrer"
              className="btn-whatsapp px-6 py-2.5 text-sm">
              <i className="fab fa-whatsapp" />Chat with us
            </a>
          </div>
        </div>
      </main>
    )
  }
}
