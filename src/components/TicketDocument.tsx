import { useMemo, useState } from 'react';
import { Download, LoaderCircle } from 'lucide-react';
import type { TicketData } from '../lib/ticket';
import { makeTicketLayout, ticketPage } from '../lib/ticket-layout';

export function DownloadTicketButton({ ticket }: { ticket: TicketData }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const download = async () => {
    if (busy) return;
    setBusy(true); setError('');
    try {
      const { downloadTicket } = await import('../lib/ticket-pdf');
      await downloadTicket(ticket);
    } catch {
      setError('The PDF could not be generated. Please try again.');
    } finally { setBusy(false); }
  };
  return <div className="ticket-download">
    <button type="button" className="secondary-button" disabled={busy} onClick={download}>
      {busy ? <LoaderCircle className="ticket-spinner" size={16}/> : <Download size={16}/>}
      {busy ? 'Preparing PDF…' : 'Download ticket (PDF)'}
    </button>
    {error && <p className="form-error" role="alert">{error}</p>}
  </div>;
}

export function TicketDocument({ ticket: t }: { ticket: TicketData }) {
  const layout = useMemo(() => makeTicketLayout(t), [t]);
  const qrPath = useMemo(() => layout.qr.runs.map(r =>
    'M' + r.x + ' ' + r.y + 'h' + r.length + 'v1h-' + r.length + 'z').join(''), [layout]);
  return <article className="ticket-document" aria-label="CommutePlus e-ticket">
    <svg className="ticket-sheet" viewBox={'0 0 ' + ticketPage.width + ' ' + ticketPage.height}
      role="img" aria-label={'CommutePlus e-ticket ' + t.reference + ', ' + t.departure + ' to ' + t.arrival}>
      {layout.elements.map((item, i) => {
        switch (item.kind) {
          case 'rect': return <rect key={i} x={item.x} y={item.y} width={item.w} height={item.h}
            rx={item.r} fill={item.fill} stroke={item.stroke} strokeWidth=".35"/>;
          case 'circle': return <circle key={i} cx={item.x} cy={item.y} r={item.r} fill={item.fill}
            stroke={item.stroke} strokeWidth=".35"/>;
          case 'line': return <line key={i} x1={item.x1} y1={item.y1} x2={item.x2} y2={item.y2}
            stroke={item.color} strokeWidth={item.width} strokeDasharray={item.dash?.join(' ')}
            strokeLinecap="round"/>;
          case 'text': return <text key={i} x={item.x} y={item.y} fill={item.color}
            fontFamily="Arial, Helvetica, sans-serif" fontSize={item.size * 25.4 / 72}
            fontWeight={item.bold ? 700 : 400} textAnchor={item.anchor}>{item.value}</text>;
          case 'logo': return <image key={i} href={import.meta.env.BASE_URL + 'brand/commuteplus-horizontal.svg'} x={item.x} y={item.y}
            width={item.w} height={item.h}/>;
          case 'qr': return <svg key={i} x={item.x} y={item.y} width={item.w} height={item.w}
            viewBox={'0 0 ' + layout.qr.size + ' ' + layout.qr.size} shapeRendering="crispEdges">
            <rect width={layout.qr.size} height={layout.qr.size} fill="#fff"/>
            <path d={qrPath} fill="#000"/>
          </svg>;
        }
      })}
    </svg>
    <section className="sr-only" aria-label="Ticket details">
      <h2>Ticket details</h2>
      <p>{t.reference} · {t.departure} to {t.arrival} · {t.travelDate}</p>
      <p>Departure {t.departureTime} · Arrival {t.arrivalTime}</p>
      <p>{t.operator} · {t.service}</p>
      <p>{t.passenger} · {t.passengerCount} passengers · Seats {t.seats}</p>
      <p>{t.currency} {t.total.toLocaleString('en-US')} · Payment status {t.paymentStatus}</p>
      <p>Boarding {t.boarding} · Drop-off {t.dropOff}</p>
      <p>Booking date {t.bookingDate} · {t.instructions}</p>
    </section>
  </article>;
}
