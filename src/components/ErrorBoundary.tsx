import { Component, type ReactNode } from 'react';
import { AlertCircle, RotateCcw } from 'lucide-react';

export class ErrorBoundary extends Component<{ children: ReactNode; map?: boolean; fallback?: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch(error: Error) { console.error('CommutePlus view failed', error); }
  render() {
    if (!this.state.failed) return this.props.children;
    if (this.props.fallback) return <div role="alert">{this.props.fallback}
      <button className="secondary-button map-retry" onClick={() => this.setState({ failed: false })}><RotateCcw size={16}/> Retry interactive map</button>
    </div>;
    return <div className="error-fallback" role="alert"><AlertCircle size={26}/>
      <h2>{this.props.map ? 'Map could not be displayed' : 'This view could not be displayed'}</h2>
      <p>{this.props.map ? 'Journey instructions and playback remain available.' : 'Try loading this view again.'}</p>
      <button className="secondary-button" onClick={() => this.setState({ failed: false })}><RotateCcw size={16}/> Try again</button>
    </div>;
  }
}
