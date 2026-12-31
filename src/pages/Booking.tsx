import { createContext, useContext, useState, type Dispatch, type SetStateAction, type FormEvent, type ReactNode } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { Armchair, ArrowLeft, ArrowRight, Check, Eye, Printer, Ticket, TrainFront } from 'lucide-react';
import { PageHeading } from '../components/Shell';
import { cityName, formatDuration, formatTime, operator, tripById } from '../data/service';
import { cancelBooking, createBooking, getBookings, samplePassenger, seatRows, today, unavailableSeats,
  validDate, validatePassenger, type Booking, type Draft, type Passenger } from '../data/bookings';
import type { Trip } from '../lib/models';
import { ticketForBooking } from '../lib/ticket';
import { DownloadTicketButton, TicketDocument } from '../components/TicketDocument';
import { useAuth } from '../hooks/useAuth';

const DraftContext = createContext<[Draft | null, Dispatch<SetStateAction<Draft | null>>] | null>(null);
export function BookingProvider({ children }: { children: ReactNode }) {
  const value = useState<Draft | null>(null);
  return <DraftContext.Provider value={value}>{children}</DraftContext.Provider>;
}
function useDraft() { return useContext(DraftContext)!; }
const flowUrl = (id: string, step: string, date: string, count: number) =>
  '/booking/' + id + '/' + step + '?' + new URLSearchParams({ date, count: String(count) });
function readBookings(): { bookings: Booking[]; error: string } {
  try { return { bookings: getBookings(), error: '' }; }
  catch { return { bookings: [], error: 'Bookings could not be read. Check browser storage and try again.' }; }
}
function TripSummary({ trip, date }: { trip: Trip; date: string }) {
  return <div className="booking-summary"><span className="tag"><TrainFront size={14}/> Trip details</span>
    <h2>{cityName(trip.from)} → {cityName(trip.to)}</h2><p>{operator(trip.operatorId)?.name} · {date}</p>
    <p>{formatTime(trip.departureMinutes)} – {formatTime(trip.arrivalMinutes)} · {formatDuration(trip.durationMinutes)}</p>
  </div>;
}
function Progress({ step }: { step: string }) {
  return <ol className="booking-progress" aria-label="Booking progress">{['Seats', 'Passengers', 'Review'].map((s, i) =>
    <li key={s} aria-current={s.toLowerCase() === step ? 'step' : undefined}><span>{i + 1}</span>{s}</li>)}</ol>;
}
export function BookingFlow() {
  const { tripId = '', step = '' } = useParams();
  const [params] = useSearchParams();
  const date = params.get('date') ?? today(), count = Number(params.get('count') ?? 1);
  const trip = tripById(tripId);
  if (!trip || !validDate(date) || !Number.isInteger(count) || count < 1 || count > 6 ||
    !['seats', 'passengers', 'review'].includes(step)) return <BookingUnavailable/>;
  return <BookingSteps key={tripId + date + count} trip={trip} date={date} count={count} step={step}/>;
}
function BookingSteps({ trip, date, count, step }: { trip: Trip; date: string; count: number; step: string }) {
  const [stored, setDraft] = useDraft();
  const { user } = useAuth();
  const draft: Draft = stored && stored.tripId === trip.id && stored.date === date && stored.count === count
    ? stored : { tripId: trip.id, date, count, seats: [] };
  const navigate = useNavigate();
  const [error, setError] = useState('');
  const { bookings, error: storageError } = readBookings();
  const occupied = unavailableSeats(trip, date, bookings);
  const total = draft.seats.length * trip.fare;
  const toggle = (seat: string) => {
    setError('');
    if (occupied.has(seat)) return;
    if (draft.seats.includes(seat)) setDraft({ ...draft, seats: draft.seats.filter(s => s !== seat) });
    else if (draft.seats.length < count) setDraft({ ...draft, seats: [...draft.seats, seat].sort() });
    else setError('Deselect a seat before choosing another.');
  };
  const confirm = () => {
    try {
      const booking = createBooking({ ...draft, ownerId: user?.id });
      setDraft(null); navigate('/bookings/' + booking.reference);
    } catch (e) { setError(e instanceof Error ? e.message : 'Could not save the booking.'); }
  };
  if (step !== 'seats' && draft.seats.length !== count) return <><PageHeading title="Select seats"/>
    <div className="empty-state"><p>Choose your seats to continue.</p>
      <Link className="primary-button" to={flowUrl(trip.id, 'seats', date, count)}>Select Seats</Link></div></>;
  return <>
    <PageHeading title={step === 'seats' ? 'Select seats' : step === 'passengers' ? 'Passenger details' : 'Review booking'}/>
    <Progress step={step}/>
    <div className="booking-layout">
      <section className="panel">
        {step === 'seats' && <>
          <h2>Choose {count} seat{count > 1 ? 's' : ''}</h2>
          <div className="seat-legend"><span><i className="seat available"/> Available</span>
            <span><i className="seat selected"/> Selected</span><span><i className="seat unavailable"/> Unavailable</span></div>
          <div className="coach-layout"><div className="driver">Driver</div>
            {seatRows(trip).map((row, i) => <div className="seat-row" key={i}>
              {row.map((seat, n) => <button key={seat} type="button" aria-label={'Seat ' + seat}
                aria-pressed={draft.seats.includes(seat)} disabled={occupied.has(seat)}
                className={'seat ' + (occupied.has(seat) ? 'unavailable' : draft.seats.includes(seat) ? 'selected' : 'available') +
                  (n === 2 ? ' aisle' : '')} onClick={() => toggle(seat)}>{seat}</button>)}
            </div>)}
          </div>
          <p className="muted mt-2">Selected {draft.seats.length} of {count} · {draft.seats.join(', ') || 'No seats yet'}</p>
          {seatRows(trip).flat().every(s => occupied.has(s)) && <p className="form-error" role="status">No seats remain for this date.</p>}
          <button className="primary-button full-width mt-2" disabled={draft.seats.length !== count || !!storageError}
            onClick={() => navigate(flowUrl(trip.id, 'passengers', date, count))}>Continue <ArrowRight size={16}/></button>
        </>}
        {step === 'passengers' && <PassengerForm key={trip.id} initial={draft.passenger ?? samplePassenger} onSave={passenger => {
          setDraft({ ...draft, passenger }); navigate(flowUrl(trip.id, 'review', date, count));
        }}/>}
        {step === 'review' && (draft.passenger ? <>
          <h2>Review your details</h2>
          <dl className="fact-list"><div><dt>Passenger</dt><dd>{draft.passenger.name}</dd></div>
            <div><dt>Email</dt><dd>{draft.passenger.email}</dd></div><div><dt>Phone</dt><dd>{draft.passenger.phone}</dd></div>
            <div><dt>Seats</dt><dd>{draft.seats.join(', ')}</dd></div><div><dt>Fare per seat</dt><dd>PKR {trip.fare}</dd></div>
            <div><dt>Total fare</dt><dd>PKR {total}</dd></div></dl>
          <button className="primary-button full-width mt-2" onClick={confirm} disabled={!!storageError}><Check size={16}/> Confirm booking</button>
        </> : <div className="empty-state"><p>Add passenger details before reviewing.</p>
          <Link className="primary-button" to={flowUrl(trip.id, 'passengers', date, count)}>Enter details</Link></div>)}
        {(error || storageError) && <p className="form-error" role="alert">{error || storageError}</p>}
        {step !== 'seats' && <Link className="secondary-button mt-2"
          to={flowUrl(trip.id, step === 'review' ? 'passengers' : 'seats', date, count)}><ArrowLeft size={16}/> Modify {step === 'review' ? 'details' : 'seats'}</Link>}
      </section>
      <aside className="panel"><TripSummary trip={trip} date={date}/>
        <dl className="fact-list"><div><dt>Passengers</dt><dd>{count}</dd></div>
          <div><dt>Selected seats</dt><dd>{draft.seats.join(', ') || '—'}</dd></div>
          <div><dt>Total fare</dt><dd>PKR {total}</dd></div></dl>
      </aside>
    </div>
  </>;
}
function PassengerForm({ initial, onSave }: { initial: Passenger; onSave: (p: Passenger) => void }) {
  const [passenger, setPassenger] = useState(initial);
  const [error, setError] = useState('');
  const submit = (e: FormEvent) => {
    e.preventDefault();
    const message = validatePassenger(passenger);
    if (message) { setError(message); return; }
    onSave(passenger);
  };
  return <form onSubmit={submit} className="booking-form"><h2>Passenger information</h2>
    {([['name', 'Passenger name'], ['email', 'Email'], ['phone', 'Phone']] as const).map(([key, label]) =>
      <label key={key}>{label}<input required type={key === 'email' ? 'email' : key === 'phone' ? 'tel' : 'text'}
        value={passenger[key]} onChange={e => { setPassenger(p => ({ ...p, [key]: e.target.value })); setError(''); }}/></label>)}
    <p className="fine-print">Email format: name@example.test · Phone format: +1 202 555 01xx</p>
    {error && <p className="form-error" role="alert">{error}</p>}
    <button className="primary-button full-width">Review booking <ArrowRight size={16}/></button>
  </form>;
}
function BookingUnavailable() {
  return <><PageHeading title="Booking unavailable"/><div className="empty-state"><Ticket size={28}/>
    <p>This booking or search is unavailable. Start a new search.</p>
    <Link className="primary-button" to="/intercity">Intercity search</Link></div></>;
}
export function BookingsPage() {
  const { bookings, error } = readBookings();
  const { user } = useAuth();
  const ownedBookings = bookings.filter(booking => booking.ownerId === user?.id);
  return <><PageHeading title="My bookings"/>
    {error ? <p className="form-error" role="alert">{error}</p> : ownedBookings.length ?
      <div className="directory-grid">{ownedBookings.map(b => {
        const t = tripById(b.tripId)!;
        return <Link key={b.reference} className="route-listing" to={'/bookings/' + b.reference}>
          <span className="tag">{b.status === 'confirmed' ? 'Saved' : 'Cancelled'}</span>
          <h3>{cityName(t.from)} → {cityName(t.to)}</h3><p>{operator(t.operatorId)?.name} · {b.date}</p>
          <p>{b.reference} · {b.seats.join(', ')}</p><span className="text-action">View booking <ArrowRight size={15}/></span>
        </Link>;
      })}</div> : <div className="empty-state"><Armchair size={28}/><h2>No bookings yet</h2>
        <Link className="primary-button" to="/intercity">Find a trip</Link></div>}
  </>;
}
export function BookingTicket() {
  const { reference = '' } = useParams();
  const [version, setVersion] = useState(0);
  const [confirmCancel, setConfirmCancel] = useState(false);
  const [error, setError] = useState('');
  const { bookings, error: readError } = readBookings();
  const { user } = useAuth();
  const b = bookings.find(item => item.reference === reference && item.ownerId === user?.id);
  const t = b && tripById(b.tripId);
  if (readError) return <p role="alert">{readError}</p>;
  if (!b || !t) return <BookingUnavailable/>;
  const ticket = ticketForBooking(b);
  const cancel = () => {
    try { cancelBooking(b.reference, user?.id); setConfirmCancel(false); setVersion(version + 1); setError(''); }
    catch (e) { setError(e instanceof Error ? e.message : 'Cancellation could not be saved.'); }
  };
  return <>
    <PageHeading title={b.status === 'confirmed' ? 'Booking saved' : 'Booking cancelled'}/>
    <section className="panel ticket-view">
      <h2>{b.reference}</h2><p className="muted">{b.status === 'confirmed' ? 'Saved on this device' : 'Cancelled on this device'}</p>
      <TripSummary trip={t} date={b.date}/>
      <dl className="fact-list"><div><dt>Passenger</dt><dd>{b.passenger.name}</dd></div>
        <div><dt>Email</dt><dd>{b.passenger.email}</dd></div><div><dt>Phone</dt><dd>{b.passenger.phone}</dd></div>
        <div><dt>Seats</dt><dd>{b.seats.join(', ')}</dd></div><div><dt>Total fare</dt><dd>PKR {b.total}</dd></div></dl>
    </section>
    <div className="ticket-actions">
      {ticket && <><Link className="secondary-button" to={'/bookings/' + encodeURIComponent(b.reference) + '/ticket'}><Eye size={16}/> View ticket</Link>
        <DownloadTicketButton ticket={ticket}/></>}
      <Link className="primary-button" to="/bookings">My bookings</Link>
      {b.status === 'confirmed' && <button className="secondary-button" onClick={() => setConfirmCancel(true)}>Cancel booking</button>}</div>
    {confirmCancel && <section className="panel mt-2" role="alert"><h3>Cancel this booking?</h3>
      <div className="ticket-actions">
        <button className="primary-button" onClick={cancel}>Confirm cancellation</button>
        <button className="secondary-button" onClick={() => setConfirmCancel(false)}>Keep booking</button></div></section>}
    {error && <p className="form-error" role="alert">{error}</p>}
  </>;
}

export function TicketPreviewPage() {
  const { reference = '' } = useParams();
  const { bookings, error } = readBookings();
  const { user } = useAuth();
  if (error) return <p role="alert">{error}</p>;
  const booking = bookings.find(b => b.reference === reference && b.ownerId === user?.id);
  const ticket = booking && ticketForBooking(booking);
  if (!ticket) return <><PageHeading title="Ticket unavailable"/>
    <div className="empty-state"><p>A ticket is available only for a complete, active booking.</p>
      <Link className="secondary-button" to="/bookings">My bookings</Link></div></>;
  return <div className="ticket-preview-page">
    <PageHeading title="Ticket preview" subtitle="Review your ticket before downloading or printing."/>
    <div className="ticket-actions">
      <DownloadTicketButton ticket={ticket}/>
      <button className="secondary-button" onClick={() => window.print()}><Printer size={16}/> Print ticket</button>
      <Link className="secondary-button" to={'/bookings/' + encodeURIComponent(reference)}><ArrowLeft size={16}/> Booking details</Link>
    </div>
    <TicketDocument ticket={ticket}/>
  </div>;
}
