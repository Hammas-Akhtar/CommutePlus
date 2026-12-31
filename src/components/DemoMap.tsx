import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';
import { animate, motion, useMotionValue, useReducedMotion, useTransform } from 'framer-motion';
import { LocateFixed, Minus, Plus } from 'lucide-react';
import { data, stop, stopName } from '../data/service';
import { mapSegments, pathString, pointAt } from '../lib/planner';
import type { Journey, Point } from '../lib/models';
import { getPreferences } from '../data/preferences';

const polygon = (points: Point[]) => points.map(p => p.join(',')).join(' ');
const W = data.district.width, H = data.district.height;
const xs = [0, ...data.district.roads.filter(r => r.points[0][0] === r.points[1][0]).map(r => r.points[0][0]), W];
const ys = [0, ...data.district.roads.filter(r => r.points[0][1] === r.points[1][1]).map(r => r.points[0][1]), H];
const blocks = xs.slice(0, -1).flatMap((x, i) => ys.slice(0, -1).flatMap((y, j) => {
  const w = xs[i + 1] - x, h = ys[j + 1] - y;
  if (w < 25 || h < 25) return [];
  const cols = Math.max(1, Math.floor((w - 12) / 23)), rows = Math.max(1, Math.floor((h - 12) / 21));
  return Array.from({ length: cols * rows }, (_, k) => ({
    x: x + 8 + (k % cols) * (w - 16) / cols,
    y: y + 8 + Math.floor(k / cols) * (h - 16) / rows,
    w: Math.max(4, (w - 16) / cols - 4), h: Math.max(4, (h - 16) / rows - 4),
    shade: (i + j + k) % 3,
  }));
}));

function District() {
  return <g aria-hidden="true">
    <rect x="-1000" y="-1000" width={W + 2000} height={H + 2000} fill="#eceee4"/>
    {blocks.map((b, i) => <rect key={i} x={b.x} y={b.y} width={b.w} height={b.h} rx="2"
      fill={['#dce1d5', '#e1e4da', '#d6ddcf'][b.shade]} stroke="#d2d9cb" strokeWidth=".8"/>)}
    {data.district.parks.map(p => <polygon key={p.name} points={polygon(p.points)} fill="#c6dcb9" stroke="#b4cea9" strokeWidth="2"/>)}
    {data.district.water.map((p, i) => <polygon key={i} points={polygon(p.points)} fill="#acd4df" stroke="#95c3d0" strokeWidth="2"/>)}
    {data.district.roads.map((r, i) => <g key={i} fill="none" strokeLinejoin="round">
      <path d={pathString(r.points)} stroke="#d1d7ca" strokeWidth={r.major ? 16 : 8}/>
      <path d={pathString(r.points)} stroke={r.major ? '#fffaf0' : '#fff'} strokeWidth={r.major ? 12 : 5}/>
    </g>)}
    {data.district.labels.map(l => <text key={l.name} x={l.point[0]} y={l.point[1]} fill="#64786a"
      fontSize="10" fontWeight="800" letterSpacing="1.5">{l.name}</text>)}
  </g>;
}

type Camera = { x: number; y: number; zoom: number };
const initialCamera: Camera = { x: W / 2, y: H / 2, zoom: 1 };
function clampCamera(c: Camera): Camera {
  const zoom = Math.max(1, Math.min(4, c.zoom));
  const halfW = W / zoom / 2, halfH = H / zoom / 2;
  return { zoom, x: Math.max(halfW, Math.min(W - halfW, c.x)), y: Math.max(halfH, Math.min(H - halfH, c.y)) };
}

export function DemoMap({ journey, progress, activeSegment, activeStopId, interactive = true }: {
  journey: Journey; progress?: number; activeSegment?: number; activeStopId?: string; interactive?: boolean;
}) {
  const maskId = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const segments = useMemo(() => mapSegments(journey), [journey]);
  const points = useMemo(() => segments.flatMap((s, i) => i ? s.points.slice(1) : s.points), [segments]);
  const value = useMotionValue(progress ?? 0);
  const reduced = useReducedMotion() || !getPreferences().motion;
  const x = useTransform(value, p => pointAt(points, p)[0]);
  const y = useTransform(value, p => pointAt(points, p)[1]);
  useEffect(() => {
    const animation = animate(value, progress ?? 0, { duration: reduced ? 0 : .8, ease: 'easeInOut' });
    return () => animation.stop();
  }, [value, progress, reduced]);
  const [camera, setCamera] = useState<Camera>(initialCamera);
  const viewport = useRef<HTMLDivElement>(null);
  const drag = useRef<{ x: number; y: number; camera: Camera } | null>(null);
  const zoomAt = (factor: number, rx = .5, ry = .5) => setCamera(c => {
    const zoom = Math.max(1, Math.min(4, c.zoom * factor));
    return clampCamera({ zoom, x: c.x + (rx - .5) * W * (1 / c.zoom - 1 / zoom),
      y: c.y + (ry - .5) * H * (1 / c.zoom - 1 / zoom) });
  });
  useEffect(() => {
    const el = viewport.current;
    if (!el || !interactive) return;
    const wheel = (e: WheelEvent) => {
      e.preventDefault();
      const r = el.getBoundingClientRect();
      zoomAt(e.deltaY < 0 ? 1.18 : 1 / 1.18, (e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height);
    };
    el.addEventListener('wheel', wheel, { passive: false });
    return () => el.removeEventListener('wheel', wheel);
  }, [interactive]);
  const down = (e: PointerEvent<HTMLDivElement>) => {
    if (!interactive || (e.target as HTMLElement).closest('button')) return;
    drag.current = { x: e.clientX, y: e.clientY, camera };
    e.currentTarget.setPointerCapture(e.pointerId);
  };
  const move = (e: PointerEvent<HTMLDivElement>) => {
    if (!drag.current) return;
    const rect = e.currentTarget.getBoundingClientRect(), d = drag.current;
    setCamera(clampCamera({ ...d.camera, x: d.camera.x - (e.clientX - d.x) / rect.width * W / d.camera.zoom,
      y: d.camera.y - (e.clientY - d.y) / rect.height * H / d.camera.zoom }));
  };
  const keyboard = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.target !== e.currentTarget) return;
    const offsets: Record<string, Point> = { ArrowLeft: [-50, 0], ArrowRight: [50, 0], ArrowUp: [0, -50], ArrowDown: [0, 50] };
    if (offsets[e.key]) {
      e.preventDefault(); const [dx, dy] = offsets[e.key];
      setCamera(c => clampCamera({ ...c, x: c.x + dx / c.zoom, y: c.y + dy / c.zoom }));
    } else if (['+', '=', '-'].includes(e.key)) { e.preventDefault(); zoomAt(e.key === '-' ? 1 / 1.4 : 1.4); }
  };
  const ids = [...new Set(journey.legs.flatMap(l => l.stopIds))];
  const origin = journey.walkIn.points[0], destination = journey.walkOut.points[0];
  const viewBox = [camera.x - W / camera.zoom / 2, camera.y - H / camera.zoom / 2, W / camera.zoom, H / camera.zoom].join(' ');
  return <div className="demo-map">
    <div ref={viewport} className={'map-viewport ' + (interactive ? 'map-interactive' : '')}
      tabIndex={interactive ? 0 : undefined} role={interactive ? 'region' : 'img'}
      aria-label="Route map. Use plus and minus to zoom and arrow keys to pan."
      onPointerDown={down} onPointerMove={move} onPointerUp={() => { drag.current = null; }}
      onPointerCancel={() => { drag.current = null; }} onKeyDown={keyboard}>
      <svg viewBox={viewBox} preserveAspectRatio="none" aria-hidden="true">
        <District/>
        {segments.map((s, i) => <motion.g key={i} animate={{ opacity: activeSegment === undefined || activeSegment === i ? 1 : .72 }}
          transition={{ duration: .3 }}>
          <motion.path d={pathString(s.points)} fill="none" stroke="#fff" strokeWidth={s.kind === 'walk' ? 9 : 13}
            strokeLinecap="round" strokeLinejoin="round" initial={reduced ? false : { pathLength: 0 }}
            animate={{ pathLength: 1 }} transition={{ duration: .9, delay: i * .12 }}/>
          {s.kind === 'walk' ? <>
            <defs><mask id={maskId + '-walk-' + i} maskUnits="userSpaceOnUse">
              <motion.path d={pathString(s.points)} fill="none" stroke="#fff" strokeWidth="14"
                strokeLinecap="round" initial={reduced ? false : { pathLength: 0 }} animate={{ pathLength: 1 }}
                transition={{ duration: .9, delay: i * .12 }}/>
            </mask></defs>
            <path d={pathString(s.points)} fill="none" stroke="#29796f" strokeWidth="4" strokeDasharray="3 8"
              strokeLinecap="round" strokeLinejoin="round" mask={'url(#' + maskId + '-walk-' + i + ')'}/>
          </> : <motion.path d={pathString(s.points)} fill="none" stroke="#176a91" strokeWidth="8"
            strokeLinecap="round" strokeLinejoin="round" initial={reduced ? false : { pathLength: 0 }}
            animate={{ pathLength: 1 }} transition={{ duration: .9, delay: i * .12 }}/>}
        </motion.g>)}
        {progress !== undefined && <motion.path d={pathString(points)} fill="none" stroke="#063c59" strokeWidth="4"
          strokeLinecap="round" style={{ pathLength: value }}/>}
        {ids.map(id => {
          const p = stop(id)?.point;
          const boarding = id === journey.walkIn.stopId, dropoff = id === journey.walkOut.stopId;
          return p && <g key={id}>
            {activeStopId === id && <motion.circle cx={p[0]} cy={p[1]} fill="#176a91" opacity=".22"
              initial={false} animate={{ r: 16 }} transition={{ duration: .3 }}/>}
            {boarding || dropoff ? <rect x={p[0] - 7} y={p[1] - 7} width="14" height="14" rx="3"
              fill={boarding ? '#176a91' : '#29796f'} stroke="#fff" strokeWidth="3">
              <title>{boarding ? 'Boarding · ' : 'Drop-off · '}{stopName(id)}</title>
            </rect> : <circle cx={p[0]} cy={p[1]} r="7" fill="#fff" stroke="#176a91" strokeWidth="3">
              <title>{stopName(id)}</title></circle>}
          </g>;
        })}
        <motion.g initial={reduced ? false : { opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: .25 }}>
          <circle cx={origin[0]} cy={origin[1]} r="11" fill="#176a91" stroke="#fff" strokeWidth="4"/>
        </motion.g>
        <motion.g initial={reduced ? false : { opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: .5 }}>
          <motion.circle cx={destination[0]} cy={destination[1]} r="12" fill="#994a70" stroke="#fff" strokeWidth="4"
            animate={{ r: progress === 1 && !reduced ? [12, 19, 12] : 12 }} transition={{ duration: .8 }}/>
          <circle cx={destination[0]} cy={destination[1]} r="4" fill="#fff"/>
        </motion.g>
        {progress !== undefined && <motion.g style={{ x, y }}>
          <circle r="17" fill="#176a91" opacity=".2"/><circle r="10" fill="#063c59" stroke="#fff" strokeWidth="3"/>
        </motion.g>}
      </svg>
      {interactive && <div className="map-controls" onPointerDown={e => e.stopPropagation()}>
        <button aria-label="Zoom in" disabled={camera.zoom >= 4} onClick={() => zoomAt(1.4)}><Plus size={18}/></button>
        <button aria-label="Zoom out" disabled={camera.zoom <= 1} onClick={() => zoomAt(1 / 1.4)}><Minus size={18}/></button>
        <button aria-label="Reset map view" onClick={() => setCamera(initialCamera)}><LocateFixed size={18}/></button>
      </div>}
    </div>
    <div className="map-legend"><span><i className="legend-ride"/> Bus</span><span><i className="legend-walk"/> Walk</span>
      <span><i className="legend-stop"/> Stop</span><span><i className="legend-boarding"/> Boarding</span>
      <span><i className="legend-dropoff"/> Drop-off</span><span><i className="legend-origin"/> Origin</span>
      <span><i className="legend-destination"/> Destination</span>
      </div>
  </div>;
}
