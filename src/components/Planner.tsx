import { useEffect, useId, useRef, useState, useSyncExternalStore, type FormEvent, type KeyboardEvent, type RefObject } from 'react';
import { ArrowRight, ArrowUpDown, CircleDot, LocateFixed, MapPin, Search, X } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { data, locationName } from '../data/service';
import { getLocationState, requestLocation, subscribeLocation } from '../data/location';
import { nearestLocation } from '../lib/geography';

function StopField({ label, value, current, onChange, onSelect, inputRef }: {
  label: string; value: string; current: boolean; onChange: (v: string) => void; onSelect: (id: string) => void;
  inputRef: RefObject<HTMLInputElement | null>;
}) {
  const id = useId();
  const [open, setOpen] = useState(false);
  const [highlight, setHighlight] = useState(0);
  const matches = data.locations.filter(l => current || !value || l.name.toLowerCase().includes(value.toLowerCase().trim()));
  const matchingIds = matches.map(l => l.id);
  const options = label === 'From'
    ? current || !value.trim() ? ['gps', ...matchingIds] : [...matchingIds, 'gps']
    : matchingIds;
  const choose = (place: string) => {
    if (place === 'gps') requestLocation();
    onSelect(place); setOpen(false); setHighlight(0);
  };
  const keyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Escape') setOpen(false);
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault(); setOpen(true);
      setHighlight(n => Math.max(0, Math.min(options.length - 1, n + (e.key === 'ArrowDown' ? 1 : -1))));
    }
    if (e.key === 'Enter' && open && options[highlight]) { e.preventDefault(); choose(options[highlight]); }
  };
  const Icon = current ? LocateFixed : label === 'From' ? CircleDot : MapPin;
  return <div className="stop-field" onBlur={e => { if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false); }}>
    <Icon size={20} className="field-icon" aria-hidden="true"/>
    <div className="field-content"><label htmlFor={id}>{label}</label>
      <input ref={inputRef} id={id} role="combobox" aria-expanded={open} aria-controls={id + '-list'} aria-autocomplete="list"
        aria-activedescendant={open && options[highlight] ? id + '-' + highlight : undefined}
        autoComplete="off" placeholder={label === 'From' ? 'Search starting location' : 'Choose destination'}
        value={value} onFocus={e => { setOpen(true); setHighlight(0); if (current) e.currentTarget.select(); }}
        onChange={e => { onChange(e.target.value); setOpen(true); setHighlight(0); }} onKeyDown={keyDown}/>
    </div>
    {value && <button type="button" className="clear-field" aria-label={'Clear ' + label}
      onClick={() => { onChange(''); setOpen(true); }}><X size={15}/></button>}
    {open && <div className="suggestions" id={id + '-list'} role="listbox" aria-label={label + ' locations'}>
      {options.map((place, i) => <button key={place} type="button" role="option" id={id + '-' + i}
        aria-selected={i === highlight} className={i === highlight ? 'highlight' : ''} tabIndex={-1}
        onMouseDown={e => e.preventDefault()} onMouseEnter={() => setHighlight(i)} onClick={() => choose(place)}>
        {place === 'gps' ? <LocateFixed size={16}/> : <MapPin size={16}/>}
        <span>{place === 'gps' ? 'Use Current Location' : locationName(place)}
          <small>{place === 'gps' ? 'Use your device location' : 'Karachi'}</small></span>
      </button>)}
      {!matches.length && <p>No matching locations. Try another name.</p>}
    </div>}
  </div>;
}

export function Planner({ initialFrom = '', initialTo = '', compact = false }: { initialFrom?: string; initialTo?: string; compact?: boolean }) {
  const navigate = useNavigate();
  const [fromId, setFromId] = useState(initialFrom || 'gps');
  const [toId, setToId] = useState(initialTo);
  const [from, setFrom] = useState(locationName(initialFrom || 'gps'));
  const [to, setTo] = useState(initialTo ? locationName(initialTo) : '');
  const [error, setError] = useState('');
  const fromInput = useRef<HTMLInputElement>(null), toInput = useRef<HTMLInputElement>(null);
  const location = useSyncExternalStore(subscribeLocation, getLocationState);
  const usesLocation = fromId === 'gps' || toId === 'gps';
  const outside = !!location.fix && nearestLocation(location.fix, data.locations).distance > 8000;
  const locationIssue = usesLocation && (outside || ['denied', 'unavailable', 'timeout'].includes(location.status));
  const enterManually = () => {
    if (fromId === 'gps') { setFromId(''); setFrom(''); fromInput.current?.focus(); }
    else { setToId(''); setTo(''); toInput.current?.focus(); }
    setError('');
  };
  useEffect(() => { if ((fromId === 'gps' || toId === 'gps') && getLocationState().status === 'idle') requestLocation(); }, [fromId, toId]);
  const resolve = (value: string, id: string) => id || data.locations.find(l => l.name.toLowerCase() === value.trim().toLowerCase())?.id || '';
  const submit = (e: FormEvent) => {
    e.preventDefault();
    const a = resolve(from, fromId), b = resolve(to, toId);
    if (!a || !b) { setError('Choose both locations from the suggestions.'); return; }
    if ((a === 'gps' || b === 'gps') && (!location.fix || outside)) { setError('Select a location within the service area or enter one manually.'); return; }
    if (a === b) { setError('Choose two different locations.'); return; }
    navigate('/local/results?' + new URLSearchParams({ from: a, to: b }));
  };
  return <form className={'planner ' + (compact ? 'planner-compact' : '')} onSubmit={submit}>
    <div className="planner-heading"><span className="eyebrow">JOURNEY PLANNER</span>
      <h2>{compact ? 'Find a local journey' : 'Quick journey search'}</h2></div>
    <div className="field-stack">
      <StopField label="From" inputRef={fromInput} value={from} current={fromId === 'gps'} onChange={v => { setFrom(v); setFromId(''); setError(''); }}
        onSelect={id => { setFromId(id); setFrom(locationName(id)); setError(''); }}/>
      <StopField label="To" inputRef={toInput} value={to} current={toId === 'gps'} onChange={v => { setTo(v); setToId(''); setError(''); }}
        onSelect={id => { setToId(id); setTo(locationName(id)); setError(''); }}/>
      <button type="button" className="swap-button" aria-label="Swap start and destination" onClick={() => {
        setFrom(to); setFromId(toId); setTo(from); setToId(fromId); setError('');
      }}><ArrowUpDown size={18}/></button>
    </div>
    {usesLocation && location.status === 'loading' && <p className="location-inline" role="status">Locating…</p>}
    {locationIssue && <div className="location-inline" role="status">
      <p>{outside ? 'No routes are available near your location.' : location.status === 'denied' ?
        'Location access was denied. Check your browser permissions or enter a place.' :
        location.status === 'timeout' ? 'Location detection timed out.' : 'Location is unavailable.'}</p>
      <div className="inline-actions"><button type="button" onClick={requestLocation}>Retry</button>
        <button type="button" onClick={enterManually}>Enter manually</button></div>
    </div>}
    {error && <p className="form-error" role="alert">{error}</p>}
    <button className="primary-button search-button" type="submit"><Search size={18}/> Find Journey <ArrowRight size={17} className="search-arrow"/></button>
  </form>;
}
