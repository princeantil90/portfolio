import { Component } from 'react';

/**
 * Renders `fallback` (default: nothing) if a decorative child throws, e.g. when WebGL
 * is unavailable. Keeps progressive-enhancement extras from ever breaking a page.
 */
export class SafeBoundary extends Component {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch(error) {
    console.warn('[safe-boundary]', error?.message || error);
  }

  render() {
    return this.state.failed ? (this.props.fallback ?? null) : this.props.children;
  }
}

export function supportsWebGL() {
  try {
    const canvas = document.createElement('canvas');
    return Boolean(canvas.getContext('webgl2') || canvas.getContext('webgl'));
  } catch {
    return false;
  }
}
