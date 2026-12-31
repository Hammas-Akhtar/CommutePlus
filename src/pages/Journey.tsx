import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { motion, useReducedMotion } from 'framer-motion';
import { ArrowLeft, ArrowRight, Check, Flag, Footprints, Navigation, Pause, Play, RotateCcw, Square, Ticket } from 'lucide-react';
import { MapPanel } from '../components/MapPanel';
import { PageHeading } from '../components/Shell';
import { addHistory, getPreferences } from '../data/preferences';
import { data, formatDuration, getJourney, locationName, route, stopName } from '../data/service';
import { journeyStages, playbackReducer, type Playback, type PlaybackAction } from '../lib/planner';
import { LocationRouteStatus, MissingJourney, journeyUrl } from './Local';
import { useDeviceLocation } from '../hooks/useDeviceLocation';
import type { Journey } from '../lib/models';

export function ActiveJourney() {
  const { key = '' } = useParams();
  const [params] = useSearchParams();
  const from = params.get('from') ?? '', to = params.get('to') ?? '';
  const { location, needed } = useDeviceLocation(from, to);
  const journey = useMemo(() => getJourney(from, to, key), [from, to, key, location]);
  if (needed && !location.fix) return <LocationRouteStatus loading={location.status === 'idle' || location.status === 'loading'}/>;
  return journey ? <Guide key={key + from + to} journey={journey}/> : <MissingJourney/>;
}

function Guide({ journey: j }: { journey: Journey }) {
  const navigate = useNavigate();
  const stages = useMemo(() => journeyStages(j, data), [j]);
  const prefs = getPreferences();
  const reduced = useReducedMotion() || !prefs.motion;
  const [playback, setPlayback] = useState<Playback>({ index: 0, status: 'playing' });
  const dialog = useRef<HTMLDialogElement>(null);
  const resumeAfterDialog = useRef(false);
  const stage = stages[playback.index];
  const complete = playback.status === 'complete';
  const dispatch = (action: PlaybackAction) => setPlayback(p => playbackReducer(p, action, stages.length));
  useEffect(() => {
    if (playback.status !== 'playing') return;
    const timer = window.setTimeout(() => setPlayback(p => playbackReducer(p, 'tick', stages.length)), 3200 / prefs.speed);
    return () => window.clearTimeout(timer);
  }, [playback.index, playback.status, stages.length, prefs.speed]);
  const openEnd = () => {
    resumeAfterDialog.current = playback.status === 'playing';
    dispatch('pause'); dialog.current?.showModal();
  };
  const closeEnd = () => {
    dialog.current?.close();
    if (resumeAfterDialog.current) dispatch('resume');
  };
  const finish = () => { addHistory(j.from, j.to); navigate('/'); };
  const percent = Math.round(stage.progress * 100);
  return <>
    <PageHeading title="Journey navigation" subtitle="Journey playback"/>
    <div className="guide-header"><div><span className="tag"><Navigation size={14}/> Journey</span>
      <h2>{locationName(j.from)} → {locationName(j.to)}</h2></div>
      <span className={'playback-status ' + playback.status}><i/>{complete ? 'Completed' : playback.status === 'paused' ? 'Paused' : 'Playing'}</span></div>
    <div className="guide-layout">
      <section className="guide-map panel">
        <div className="map-heading"><h3>Route map</h3></div>
        <MapPanel journey={j} progress={stage.progress} activeSegment={stage.segment} activeStopId={stage.stopId}/>
      </section>
      <section className="panel guide-controls">
          <motion.div key={stage.title + playback.index} className={'instruction ' + (complete ? 'arrival-instruction' : '')}
            initial={reduced ? false : { opacity: .8, y: 3 }} animate={{ opacity: 1, y: 0 }}
            transition={{ duration: .18 }} aria-live="polite">
            {complete && <div className="celebration" aria-hidden="true">{Array.from({ length: 8 }, (_, i) =>
              <motion.i key={i} initial={reduced ? false : { opacity: 0, scale: 0 }}
                animate={{ opacity: [0, 1, 0], scale: 1, x: Math.cos(i * Math.PI / 4) * 40, y: Math.sin(i * Math.PI / 4) * 32 }}
                transition={{ duration: .8 }}/>)}</div>}
            <span>Step {playback.index + 1} of {stages.length}</span>
            <h2>{stage.title}</h2><p>{stage.instruction}</p>
            {stage.stopId && <p className="instruction-stop">Active stop · {stopName(stage.stopId)}</p>}
          </motion.div>
        <div className="progress-label"><span>Journey progress</span><strong>{percent}%</strong></div>
        <div className="progress-track" role="progressbar" aria-label="Journey progress" aria-valuenow={percent} aria-valuemin={0} aria-valuemax={100}>
          <motion.div initial={false} animate={{ width: percent + '%' }} transition={{ duration: reduced ? 0 : .7 }}/></div>
        <p className="playback-note" role="status">{complete ? 'Journey completed.' :
          playback.status === 'paused' ? 'Paused. Resume or move between steps.' : stage.status}</p>
        {complete ? <button className="primary-button full-width" onClick={finish}><Check size={17}/> Finish Journey</button> :
          <button className="primary-button full-width" onClick={() => dispatch(playback.status === 'playing' ? 'pause' : 'resume')}>
            {playback.status === 'playing' ? <><Pause size={17}/> Pause</> : <><Play size={17}/> Resume</>}</button>}
        <div className="control-row">
          <button className="secondary-button" disabled={playback.index === 0} onClick={() => dispatch('previous')}><ArrowLeft size={16}/> Previous</button>
          <button className="secondary-button" disabled={complete} onClick={() => dispatch('next')}>Next Step <ArrowRight size={16}/></button>
        </div>
        <div className="control-row">
          <button className="secondary-button" onClick={() => dispatch('restart')}><RotateCcw size={16}/> Restart</button>
          <button className="secondary-button" onClick={openEnd}><Square size={15}/> End Journey</button>
        </div>
        <div className="guide-facts"><span><Footprints size={16}/> {j.walkingMeters} m</span>
          <span><Ticket size={16}/> PKR {j.fare}</span><span>{formatDuration(j.minutes)}</span></div>
      </section>
    </div>
    <section className="panel timeline-panel"><div className="section-title"><h2>Journey timeline</h2><span className="tag">{stages.length} steps</span></div>
      <ol className="step-list">{stages.map((s, i) => <li key={i} className={i === playback.index ? 'current' : i < playback.index ? 'complete' : ''}
        aria-current={i === playback.index ? 'step' : undefined}>
        <span>{i < playback.index ? <Check size={15}/> : i === stages.length - 1 ? <Flag size={15}/> : i + 1}</span>
        <div><strong>{s.title}</strong><small>{s.status}</small></div>
        <em>{i < playback.index ? 'Complete' : i === playback.index ? 'Current' : 'Upcoming'}</em>
      </li>)}</ol>
    </section>
    <dialog ref={dialog} className="confirm-dialog" aria-labelledby="end-journey-title" onCancel={e => { e.preventDefault(); closeEnd(); }}>
      <motion.div initial={false} animate={{ opacity: 1 }}>
        <h2 id="end-journey-title">End this journey?</h2><p>Playback will stop and you’ll return to journey details.</p>
        <div><button className="secondary-button" onClick={closeEnd}>Keep navigating</button>
          <button className="primary-button" onClick={() => navigate(journeyUrl('/journey/', j))}>End Journey</button></div>
      </motion.div>
    </dialog>
  </>;
}
