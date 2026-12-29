import { Component, type ErrorInfo, type ReactNode } from 'react'
import { reportError } from '../lib/errorReport'

/** Last-resort catch for render crashes, so a bug shows a way out instead of a blank screen. */
export default class ErrorBoundary extends Component<{ children: ReactNode }, { error: Error | null }> {
  state = { error: null as Error | null }

  static getDerivedStateFromError(error: Error) {
    return { error }
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error(error, info.componentStack)
    void reportError('render', error)
  }

  render() {
    if (!this.state.error) return this.props.children
    return (
      <main role="alert" className="grid h-full place-items-center p-6">
        <div className="max-w-md text-center">
          <h1 className="font-display text-3xl">Something went wrong</h1>
          <p className="mt-3 text-muted">Your places are safe; this is a display problem. Reloading usually fixes it.</p>
          <p className="mt-3 break-words text-xs text-muted">{this.state.error.message}</p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="mt-6 rounded-lg bg-text px-4 py-2.5 font-medium text-bg outline-none hover:opacity-90 focus-visible:ring-2 focus-visible:ring-visited focus-visible:ring-offset-2 focus-visible:ring-offset-bg"
          >
            Reload
          </button>
        </div>
      </main>
    )
  }
}
