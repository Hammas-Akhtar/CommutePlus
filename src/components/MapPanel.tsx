import { lazy, Suspense, type ComponentProps } from 'react';
import { ErrorBoundary } from './ErrorBoundary';
import type { DemoMap } from './DemoMap';
import { data } from '../data/service';
import { mapSegments, pathString, pointAt } from '../lib/planner';

const IllustratedMap = lazy(() => import('./DemoMap').then(module => ({ default: module.DemoMap })));

export function MapPanel(props: ComponentProps<typeof DemoMap>) {
  return <ErrorBoundary map fallback={<MapFallback {...props}/>}>
    <Suspense fallback={<div className="map-skeleton" role="status">
      <div className="skeleton-map-lines" aria-hidden="true"><i/><i/><i/></div>
      <span>Loading route map…</span>
    </div>}>
      <IllustratedMap {...props}/>
    </Suspense>
  </ErrorBoundary>;
}

function MapFallback({ journey, progress }: ComponentProps<typeof DemoMap>) {
  const segments = mapSegments(journey);
  const points = segments.flatMap((s, i) => i ? s.points.slice(1) : s.points);
  const marker = pointAt(points, progress ?? 0);
  return <div className="map-fallback">
    <p>Interactive map unavailable. Showing a simplified route.</p>
    <svg viewBox={'0 0 ' + data.district.width + ' ' + data.district.height} role="img" aria-label="Simplified route">
      <rect width="100%" height="100%" fill="#e5ede7"/>
      {segments.map((s, i) => <path key={i} d={pathString(s.points)} fill="none"
        stroke={s.kind === 'walk' ? '#29796f' : '#176a91'} strokeWidth="7" strokeLinecap="round"
        strokeDasharray={s.kind === 'walk' ? '5 10' : undefined}/>)}
      <circle cx={points[0][0]} cy={points[0][1]} r="11" fill="#176a91" stroke="#fff" strokeWidth="3"/>
      <circle cx={points.at(-1)![0]} cy={points.at(-1)![1]} r="11" fill="#994a70" stroke="#fff" strokeWidth="3"/>
      {progress !== undefined && <circle cx={marker[0]} cy={marker[1]} r="9" fill="#063c59" stroke="#fff" strokeWidth="3"/>}
    </svg>
  </div>;
}
