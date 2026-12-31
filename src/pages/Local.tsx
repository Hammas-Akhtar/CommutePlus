import { useMemo, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { ArrowRight, BusFront, Clock3, Footprints, Route, Search, Ticket, Waypoints } from 'lucide-react';
import { motion } from 'framer-motion';
import { Planner } from '../components/Planner';
import { PageHeading } from '../components/Shell';
import { MapPanel } from '../components/MapPanel';
import { data, formatDuration, getJourney, locationExists, locationName, modeName, route, searchJourneys, stopName } from '../data/service';
import type { Journey } from '../lib/models';
import { requestLocation } from '../data/location';
import { useDeviceLocation } from '../hooks/useDeviceLocation';

export const journeyUrl = (prefix: string, j: Journey) =>
  prefix + encodeURIComponent(j.key) + '?' + new URLSearchParams({ from: j.from, to: j.to });
export const resultsUrl = (from: string, to: string) => '/local/results?' + new URLSearchParams({ from, to });

export function MissingJourney() {
  return <><PageHeading title="Page unavailable"/><div className="empty-state"><Route size={28}/>
    <h2>We couldn’t find this page</h2><p>Choose a location or route from the planner to continue.</p>
    <Link className="primary-button" to="/local">Open local planner <ArrowRight size={16}/></Link></div></>;
}

export function LocationRouteStatus({ loading }: { loading: boolean }) {
  return <><PageHeading title="Journey location"/>
    <div className="empty-state" role="status">
      <p>{loading ? 'Locating your device…' : 'Your location is unavailable. Retry or choose a place manually.'}</p>
      {!loading && <><button className="primary-button" onClick={requestLocation}>Retry location</button>
        <Link className="secondary-button" to="/local">Open local planner</Link></>}
    </div></>;
}

export function JourneyCard({ journey: j, index = 0 }: { journey: Journey; index?: number }) {
  const first = route(j.legs[0].routeId)!;
  return <motion.article className="journey-card" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
    transition={{ duration: .25, delay: Math.min(index, 5) * .04 }}>
    <div className="listing-top"><span className="tag"><BusFront size={14}/> {modeName(first.modeId)}</span>
      <span className="status-label">{j.legs.length === 1 ? 'Direct' : '1 transfer'}</span></div>
    <h3>{j.legs.map(l => route(l.routeId)?.name).join(' + ')}</h3>
    <p>{locationName(j.from)} → {locationName(j.to)}</p>
    <div className="card-stops"><span><i/> Boarding · {stopName(j.walkIn.stopId)}</span>
      <span><i/> Drop-off · {stopName(j.walkOut.stopId)}</span>
      {j.legs.length > 1 && <span className="transfer-stop"><Waypoints size={14}/> Change at {stopName(j.legs[0].stopIds.at(-1)!)}</span>}
    </div>
    <div className="journey-metrics">
      <span><Clock3 size={16}/> {formatDuration(j.minutes)}</span>
      <span><Footprints size={16}/> {j.walkingMeters} m</span>
      <span><Ticket size={16}/> PKR {j.fare}</span>
    </div>
    <Link className="primary-button full-width" to={journeyUrl('/journey/', j)}>View journey <ArrowRight size={16}/></Link>
  </motion.article>;
}

export function Local() {
  const [params] = useSearchParams();
  const [query, setQuery] = useState('');
  const [mode, setMode] = useState('all');
  const filtered = data.routes.filter(r => (mode === 'all' || r.modeId === mode) &&
    [r.name, ...r.stopIds.map(stopName)].join(' ').toLowerCase().includes(query.trim().toLowerCase()));
  return <>
    <PageHeading title="Local Travel" subtitle="Explore local routes in Karachi."/>
    <div className="local-intro">
      <div className="intro-panel"><span className="intro-icon"><BusFront size={28}/></span>
        <h2>Explore Karachi</h2><p>Plan a journey with local buses, BRT and neighbourhood connections.</p>
        <span className="intro-caption">Local travel</span></div>
      <Planner key={params.toString()} compact initialFrom={params.get('from') ?? ''} initialTo={params.get('to') ?? ''}/>
    </div>
    <section className="content-section" id="directory">
      <div className="section-title"><h2>Local route directory</h2><span className="muted">{filtered.length} routes</span></div>
      <div className="directory-filters">
        <label className="search-filter"><Search size={18}/><input aria-label="Filter routes" placeholder="Filter by route or stop"
          value={query} onChange={e => setQuery(e.target.value)}/></label>
        <label className="select-wrap"><span className="sr-only">Transport mode</span><select value={mode} onChange={e => setMode(e.target.value)}>
          <option value="all">All transport modes</option>{data.modes.map(m => <option value={m.id} key={m.id}>{m.name}</option>)}
        </select></label>
      </div>
      {filtered.length ? <div className="directory-grid">{filtered.map(r =>
        <Link className="route-listing" key={r.id} to={'/routes/' + r.id}>
          <span className="tag"><BusFront size={14}/> {modeName(r.modeId)}</span>
          <h3>{r.name}</h3><p>{stopName(r.stopIds[0])} → {stopName(r.stopIds.at(-1)!)}</p>
          <span className="text-action">View route <ArrowRight size={15}/></span>
        </Link>)}</div> : <div className="empty-state"><Search size={24}/><h3>No matching routes</h3>
          <p>Try a different route name or transport mode.</p></div>}
    </section>
  </>;
}

export function Results() {
  const [params] = useSearchParams();
  const from = params.get('from') ?? '', to = params.get('to') ?? '';
  const { location, needed } = useDeviceLocation(from, to);
  const [filter, setFilter] = useState<'all' | 'direct' | 'transfer'>('all');
  const [sort, setSort] = useState<'time' | 'fare'>('time');
  const matches = useMemo(() => searchJourneys(from, to), [from, to, location]);
  const visible = matches.filter(j => filter === 'all' || (filter === 'direct' ? j.legs.length === 1 : j.legs.length > 1))
    .sort((a, b) => sort === 'fare' ? a.fare - b.fare : a.minutes - b.minutes);
  const valid = locationExists(from) && locationExists(to) && from !== to;
  if (needed && !location.fix) return <LocationRouteStatus loading={location.status === 'idle' || location.status === 'loading'}/>;
  return <>
    <PageHeading title="Journey results" subtitle="Compare your connections."/>
    <div className="result-summary"><div><span className="tag"><Waypoints size={14}/> Karachi</span>
      <h2>{valid ? locationName(from) + ' → ' + locationName(to) : 'Choose two locations'}</h2></div>
      <Link className="secondary-button" to={'/local?' + params}>Edit search</Link></div>
    <section className="content-section">
      <div className="section-title"><h2>{visible.length} {visible.length === 1 ? 'journey' : 'journeys'}</h2>
        <label className="select-wrap"><span className="sr-only">Sort journeys</span><select value={sort}
          onChange={e => setSort(e.target.value as 'time' | 'fare')}>
          <option value="time">Shortest time</option><option value="fare">Lowest fare</option>
        </select></label></div>
      <div className="filter-pills">{(['all', 'direct', 'transfer'] as const).map(f =>
        <button key={f} className={filter === f ? 'selected' : ''} aria-pressed={filter === f} onClick={() => setFilter(f)}>
          {f === 'all' ? 'All options' : f === 'direct' ? 'Direct' : 'One transfer'}</button>)}</div>
      {visible.length ? <div className="result-grid">{visible.map((j, i) => <JourneyCard key={j.key} journey={j} index={i}/>)}</div>
        : <div className="empty-state"><Route size={28}/><h3>No matching journeys</h3>
          <p>{matches.length ? 'Try another filter.' : (from === 'gps' || to === 'gps')
            ? 'Your location may need to be enabled again or may be outside the available route area. Choose a place to continue.'
            : 'This location pair has no connection. Try another pair.'}</p>
          <Link className="secondary-button" to={'/local?' + params}>Try another location <ArrowRight size={16}/></Link></div>}
    </section>
  </>;
}

export function StopTimeline({ ids }: { ids: string[] }) {
  return <ol className="stop-timeline">{ids.map((id, i) => <li key={id + i}><span className="timeline-dot"/>
    <div>{stopName(id)}{i === 0 && <small>Boarding point</small>}{i === ids.length - 1 && <small>Drop-off point</small>}</div></li>)}</ol>;
}

export function RouteDirectoryDetail() {
  const { id = '' } = useParams();
  const r = route(id);
  if (!r) return <MissingJourney/>;
  const from = data.locations.find(l => data.walks.find(w => w.locationId === l.id)?.stopId === r.stopIds[0]);
  const to = data.locations.find(l => data.walks.find(w => w.locationId === l.id)?.stopId === r.stopIds.at(-1));
  return <>
    <PageHeading title="Route details"/>
    <div className="detail-banner"><span className="tag dark-tag">{modeName(r.modeId)} · Route</span>
      <h2>{r.name}</h2><p>{stopName(r.stopIds[0])} → {stopName(r.stopIds.at(-1)!)}</p></div>
    <div className="detail-grid mt-5">
      <section className="panel"><h2>Route overview</h2><dl className="fact-list">
        <div><dt>Transport</dt><dd>{modeName(r.modeId)}</dd></div>
        <div><dt>Fare</dt><dd>PKR {r.fare}</dd></div><div><dt>Direction</dt><dd>{r.bidirectional ? 'Both directions' : 'One way'}</dd></div>
      </dl>{from && to && <Link className="primary-button" to={resultsUrl(from.id, to.id)}>Explore journeys <ArrowRight size={16}/></Link>}</section>
      <section className="panel"><h2>Stop sequence</h2><StopTimeline ids={r.stopIds}/></section>
    </div>
  </>;
}

export function JourneyDetails() {
  const { key = '' } = useParams();
  const [params] = useSearchParams();
  const { location, needed } = useDeviceLocation(params.get('from') ?? '', params.get('to') ?? '');
  if (needed && !location.fix) return <LocationRouteStatus loading={location.status === 'idle' || location.status === 'loading'}/>;
  const j = getJourney(params.get('from') ?? '', params.get('to') ?? '', key);
  if (!j) return <MissingJourney/>;
  return <>
    <PageHeading title="Journey details" subtitle="Review your journey before starting."/>
    <div className="detail-banner"><span className="tag dark-tag">Journey</span>
      <h2>{locationName(j.from)} → {locationName(j.to)}</h2>
      <p>{j.legs.map(l => route(l.routeId)?.name).join(' + ')}</p></div>
    <div className="journey-detail-layout">
      <section className="panel"><h2>Journey overview</h2><dl className="fact-list">
        <div><dt><Clock3 size={16}/> Estimated duration</dt><dd>{formatDuration(j.minutes)}</dd></div>
        <div><dt><Footprints size={16}/> Walking distance</dt><dd>{j.walkingMeters} m</dd></div>
        <div><dt><Ticket size={16}/> Fare</dt><dd>PKR {j.fare}</dd></div>
        <div><dt><Waypoints size={16}/> Transfers</dt><dd>{j.legs.length - 1}</dd></div>
      </dl>
      <Link className="primary-button full-width" to={journeyUrl('/active/', j)}>Start Journey <ArrowRight size={17}/></Link>
      </section>
      <section className="panel"><h2>Journey steps</h2><ol className="stop-timeline">
        <li><span className="timeline-dot"/><div>Walk to {stopName(j.walkIn.stopId)}<small>{j.walkIn.meters} m · {j.walkIn.minutes} min</small></div></li>
        {j.legs.map((l, i) => <li key={l.routeId}><span className="timeline-dot"/><div>{i > 0 && <small>Transfer at {stopName(l.stopIds[0])} · {j.transfers[i - 1].minutes} min</small>}{route(l.routeId)?.name}
          <small>{stopName(l.stopIds[0])} → {stopName(l.stopIds.at(-1)!)} · {l.minutes} min</small>
          <small>Boarding fare PKR {l.fare}</small></div></li>)}
        <li><span className="timeline-dot"/><div>Walk to {locationName(j.to)}<small>{j.walkOut.meters} m · {j.walkOut.minutes} min</small></div></li>
      </ol></section>
    </div>
    <section className="content-section panel"><div className="section-title"><h2>Route preview</h2></div><MapPanel journey={j} interactive={false}/></section>
  </>;
}
