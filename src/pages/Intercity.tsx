import { useState, type FormEvent } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { ArrowRight, ArrowUpDown, Clock3, MapPin, Search, Ticket, TrainFront, UsersRound } from 'lucide-react';
import { PageHeading } from '../components/Shell';
import { cityName, data, formatDuration, formatTime, operator, searchTrips, tripById } from '../data/service';
import { MissingJourney } from './Local';
import { today, validDate, seatRows, getBookings, unavailableSeats } from '../data/bookings';
import type { Trip } from '../lib/models';

const tripUrl = (from: string, to: string, date = today(), count = 1) =>
  '/intercity/results?' + new URLSearchParams({ from, to, date, count: String(count) });
const homeCity = data.profile.cityId;
function availability(trip: Trip, date: string): number | null {
  try {
    const occupied = unavailableSeats(trip, date, getBookings());
    return seatRows(trip).flat().filter(s => !occupied.has(s)).length;
  }
  catch (error) { console.warn('Seat availability could not be read', error); return null; }
}

export function Intercity() {
  const navigate = useNavigate();
  const [from, setFrom] = useState(homeCity), [to, setTo] = useState('');
  const [date, setDate] = useState(today), [count, setCount] = useState(1);
  const [error, setError] = useState('');
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!from || !to || from === to) { setError('Choose two different cities.'); return; }
    if (!validDate(date)) { setError('Choose today or a future travel date.'); return; }
    navigate(tripUrl(from, to, date, count));
  };
  return <>
    <PageHeading title="Intercity Travel" subtitle="Explore connections across Pakistan."/>
    <div className="local-intro">
      <div className="intro-panel"><span className="intro-icon"><TrainFront size={28}/></span>
        <h2>Explore beyond {cityName(homeCity)}</h2><p>Compare coach trips, departure times and fares.</p>
        <span className="intro-caption">Intercity travel</span></div>
      <form className="planner planner-compact intercity-form" onSubmit={submit}>
        <div className="planner-heading"><span className="eyebrow">TRIP FINDER</span><h2>Find intercity trips</h2></div>
        <div className="field-stack">
          {[{ label: 'Departure city', value: from, set: setFrom }, { label: 'Destination city', value: to, set: setTo }].map(f =>
            <label className="city-field" key={f.label}><MapPin size={19}/><span><strong>{f.label}</strong>
              <select value={f.value} onChange={e => { f.set(e.target.value); setError(''); }}>
                <option value="">Select a city</option>{data.cities.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select></span></label>)}
          <button type="button" className="swap-button" aria-label="Swap cities" onClick={() => { setFrom(to); setTo(from); setError(''); }}><ArrowUpDown size={18}/></button>
        </div>
        <div className="booking-search-fields">
          <label>Travel date<input type="date" min={today()} value={date} onChange={e => setDate(e.target.value)} required/></label>
          <label>Passengers<select value={count} onChange={e => setCount(Number(e.target.value))}>
            {[1, 2, 3, 4, 5, 6].map(n => <option key={n} value={n}>{n}</option>)}</select></label>
        </div>
        {error && <p className="form-error" role="alert">{error}</p>}
        <button className="primary-button search-button"><Search size={18}/> Find intercity trips</button>
      </form>
    </div>
    <section className="content-section"><div className="section-title"><h2>Explore cities</h2></div>
      <div className="directory-grid">{data.cities.filter(c => c.id !== homeCity).map(c =>
        <Link className="route-listing" key={c.id} to={tripUrl(homeCity, c.id)}>
          <span className="tag"><TrainFront size={14}/> Intercity</span><h3>{cityName(homeCity)} → {c.name}</h3>
          <span className="text-action">Compare trips <ArrowRight size={15}/></span></Link>)}</div></section>
    <section className="content-section"><div className="section-title"><h2>Operators</h2>
      <Link to="/intercity/operators">View directory <ArrowRight size={16}/></Link></div>
      <OperatorCards/></section>
    <BookingLinks/>
  </>;
}

function BookingLinks() {
  return <div className="booking-links">
    <Link className="secondary-button" to="/bookings">My bookings <ArrowRight size={15}/></Link></div>;
}

function OperatorCards() {
  return <div className="directory-grid">{data.operators.map(o => <Link className="route-listing" key={o.id}
    to={'/intercity/operators/' + o.id}><span className="tag"><UsersRound size={14}/> Operator</span>
    <h3>{o.name}</h3><p>{o.mode}</p><span className="text-action">View trips <ArrowRight size={15}/></span></Link>)}</div>;
}

export function IntercityResults() {
  const [params] = useSearchParams();
  const from = params.get('from') ?? '', to = params.get('to') ?? '';
  const date = params.get('date') ?? today(), count = Number(params.get('count') ?? 1);
  const trips = validDate(date) && Number.isInteger(count) && count >= 1 && count <= 6 ? searchTrips(from, to) : [];
  return <>
    <PageHeading title="Intercity results"/>
    <div className="result-summary"><div><span className="tag">Intercity trips</span><h2>{cityName(from)} → {cityName(to)}</h2></div>
      <Link className="secondary-button" to="/intercity">Change search</Link></div>
    <p className="muted mt-2">{date} · {count} passenger{count === 1 ? '' : 's'}</p>
    <section className="content-section"><div className="section-title"><h2>Departures</h2></div>
      {trips.length ? <div className="result-grid">{trips.map(t => {
        const remaining = availability(t, date);
        return <article className="journey-card" key={t.id}>
        <span className="tag"><TrainFront size={14}/> Coach</span><h3>{operator(t.operatorId)?.name}</h3>
        <p>{cityName(t.from)} → {cityName(t.to)}</p>
        <div className="journey-metrics"><span><Clock3 size={16}/> {formatTime(t.departureMinutes)} – {formatTime(t.arrivalMinutes)}</span>
          <span>{formatDuration(t.durationMinutes)}</span><span><Ticket size={16}/> PKR {t.fare} / seat</span></div>
        <p>{operator(t.operatorId)?.mode} · {remaining === null ? 'Availability unavailable' : remaining + ' seats available'}</p>
        {remaining !== null && remaining >= count ?
          <Link className="primary-button full-width" to={'/booking/' + t.id + '/seats?' + new URLSearchParams({ date, count: String(count) })}>Select Seats <ArrowRight size={16}/></Link> :
          <p className="form-error">{remaining === null ? 'Check local browser storage.' : 'Not enough seats for this group.'}</p>}
        <Link className="text-action" to={'/intercity/route/' + t.id + '?' + new URLSearchParams({ date, count: String(count) })}>Trip details <ArrowRight size={15}/></Link>
      </article>})}</div> : <div className="empty-state"><MapPin size={26}/><h3>No trips found</h3>
        <p>Choose two different cities to search again.</p><Link className="secondary-button" to="/intercity">Change cities</Link></div>}
    </section><BookingLinks/>
  </>;
}

export function IntercityDetail() {
  const { id = '' } = useParams();
  const [params] = useSearchParams();
  const date = params.get('date') && validDate(params.get('date')!) ? params.get('date')! : today();
  const count = Number(params.get('count') ?? 1);
  const t = tripById(id);
  if (!t) return <MissingJourney/>;
  return <>
    <PageHeading title="Intercity trip details"/>
    <div className="detail-banner"><span className="tag dark-tag">Intercity trip</span>
      <h2>{cityName(t.from)} → {cityName(t.to)}</h2><p>{operator(t.operatorId)?.name}</p></div>
    <section className="panel trip-detail"><h2>Trip information</h2><dl className="fact-list">
      <div><dt>Departure</dt><dd>{formatTime(t.departureMinutes)}</dd></div>
      <div><dt>Arrival</dt><dd>{formatTime(t.arrivalMinutes)}</dd></div>
      <div><dt>Duration</dt><dd>{formatDuration(t.durationMinutes)}</dd></div>
      <div><dt>Fare</dt><dd>PKR {t.fare}</dd></div></dl>
      <Link className="primary-button" to={'/booking/' + t.id + '/seats?' + new URLSearchParams({ date, count: String(Number.isInteger(count) && count >= 1 && count <= 6 ? count : 1) })}>Select Seats <ArrowRight size={16}/></Link>
      <Link className="secondary-button" to={tripUrl(t.from, t.to, date, count)}>Compare trips <ArrowRight size={16}/></Link>
    </section><BookingLinks/>
  </>;
}

export function CityDirectory() {
  return <><PageHeading title="City directory" subtitle="Choose a city to explore trips."/>
    <div className="directory-grid">{data.cities.map(c => <Link className="route-listing" key={c.id}
      to={c.id === homeCity ? '/intercity' : tripUrl(homeCity, c.id)}>
      <span className="tag"><MapPin size={14}/> City</span><h3>{c.name}</h3>
      <span className="text-action">Explore trips <ArrowRight size={15}/></span></Link>)}</div></>;
}

export function OperatorDirectory() {
  return <><PageHeading title="Operators" subtitle="Browse coach operators."/><OperatorCards/></>;
}
export function OperatorDetail() {
  const { id = '' } = useParams();
  const o = operator(id);
  if (!o) return <MissingJourney/>;
  const trips = data.trips.filter(t => t.operatorId === id && t.from === homeCity);
  return <><PageHeading title={o.name} subtitle="Departures"/>
    <div className="directory-grid">{trips.map(t => <Link className="route-listing" key={t.id} to={'/intercity/route/' + t.id}>
      <span className="tag"><TrainFront size={14}/> Intercity trip</span><h3>{cityName(t.from)} → {cityName(t.to)}</h3>
      <p>{formatTime(t.departureMinutes)} · {formatDuration(t.durationMinutes)}</p>
      <span className="text-action">Trip details <ArrowRight size={15}/></span></Link>)}</div></>;
}
