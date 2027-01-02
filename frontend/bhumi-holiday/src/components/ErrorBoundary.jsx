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
      <main id="content" className="wrap min-h-dvh flex flex-col justify-center py-16">
        <img src="/logo-small.png" alt={BRAND.name} className="h-20 w-auto self-start mb-8 dark:brightness-0 dark:invert" />
        <h1 className="head-page">Something went wrong</h1>
        <p className="text-lg text-ink-2 max-w-xl mt-4">
          This page couldn&apos;t be displayed. Please go back to the homepage and try again,
          or message us on WhatsApp if it keeps happening.
        </p>
        <div className="flex flex-wrap gap-3 mt-8">
          <a href="/" className="btn btn-primary">Go to homepage</a>
          <a href={waLink(WA_MSG_GENERAL)} target="_blank" rel="noopener noreferrer" className="btn btn-whatsapp">
            <i className="fab fa-whatsapp text-xl" />Chat with us
          </a>
        </div>
      </main>
    )
  }
}
