import { jsPDF } from 'jspdf';
import { ticketFilename, type TicketData } from './ticket.ts';
import { makeTicketLayout, ticketPage } from './ticket-layout.ts';

type Logo = { data: string; width: number; height: number };

async function loadLogo(): Promise<Logo> {
  const image = new Image();
  await new Promise<void>((resolve, reject) => {
    image.onload = () => resolve();
    image.onerror = () => reject(new Error('The ticket logo could not be loaded.'));
    image.src = import.meta.env.BASE_URL + 'brand/commuteplus-horizontal.svg';
  });
  const canvas = document.createElement('canvas');
  canvas.width = 1400;
  canvas.height = Math.round(canvas.width * image.naturalHeight / image.naturalWidth);
  const context = canvas.getContext('2d');
  if (!context) throw new Error('The ticket logo could not be prepared.');
  context.drawImage(image, 0, 0, canvas.width, canvas.height);
  return { data: canvas.toDataURL('image/png'), width: canvas.width, height: canvas.height };
}

export function renderTicketPdf(ticket: TicketData, logo: Logo) {
  const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  pdf.setProperties({ title: 'CommutePlus E-Ticket ' + ticket.reference, creator: 'CommutePlus' });
  const layout = makeTicketLayout(ticket);
  for (const item of layout.elements) {
    switch (item.kind) {
      case 'rect': {
        pdf.setFillColor(item.fill);
        if (item.stroke) { pdf.setDrawColor(item.stroke); pdf.setLineWidth(.35); }
        const mode = item.stroke ? 'FD' : 'F';
        if (item.r) pdf.roundedRect(item.x, item.y, item.w, item.h, item.r, item.r, mode);
        else pdf.rect(item.x, item.y, item.w, item.h, mode);
        break;
      }
      case 'circle':
        pdf.setFillColor(item.fill);
        if (item.stroke) { pdf.setDrawColor(item.stroke); pdf.setLineWidth(.35); }
        pdf.circle(item.x, item.y, item.r, item.stroke ? 'FD' : 'F');
        break;
      case 'line':
        pdf.setDrawColor(item.color); pdf.setLineWidth(item.width);
        pdf.setLineDashPattern(item.dash ?? [], 0);
        pdf.line(item.x1, item.y1, item.x2, item.y2);
        pdf.setLineDashPattern([], 0);
        break;
      case 'text': {
        pdf.setFont('helvetica', item.bold ? 'bold' : 'normal');
        pdf.setFontSize(item.size); pdf.setTextColor(item.color);
        const align = item.anchor === 'middle' ? 'center' : item.anchor === 'end' ? 'right' : 'left';
        if (/[^\x20-\x7E]/.test(item.value)) {
          // The standard PDF fonts do not cover all scripts.
          const canvas = document.createElement('canvas'), ctx = canvas.getContext('2d');
          if (!ctx) throw new Error('Ticket text could not be prepared.');
          const scale = 4, pixels = item.size * 96 / 72;
          const font = (item.bold ? '700 ' : '400 ') + pixels + 'px "Segoe UI", sans-serif';
          ctx.font = font;
          canvas.width = Math.ceil(ctx.measureText(item.value).width * scale + 8);
          canvas.height = Math.ceil(pixels * 1.5 * scale);
          ctx.scale(scale, scale); ctx.font = font; ctx.fillStyle = item.color;
          ctx.fillText(item.value, 1, pixels * 1.08);
          const w = canvas.width / scale * 25.4 / 96, h = canvas.height / scale * 25.4 / 96;
          const x = item.x - (item.anchor === 'middle' ? w / 2 : item.anchor === 'end' ? w : 0);
          pdf.addImage(canvas.toDataURL('image/png'), 'PNG', x, item.y - h * .72, w, h, undefined, 'FAST');
        } else pdf.text(item.value, item.x, item.y, { align });
        break;
      }
      case 'logo':
        pdf.addImage(logo.data, 'PNG', item.x, item.y, item.w, item.h, undefined, 'FAST');
        break;
      case 'qr': {
        // Vector modules and a four-module quiet zone stay sharp in print.
        const unit = item.w / layout.qr.size;
        pdf.setFillColor('#FFFFFF'); pdf.rect(item.x, item.y, item.w, item.w, 'F');
        pdf.setFillColor('#000000');
        for (const run of layout.qr.runs) {
          pdf.rect(item.x + run.x * unit, item.y + run.y * unit, run.length * unit, unit, 'F');
        }
        break;
      }
    }
  }
  return pdf;
}

export async function downloadTicket(ticket: TicketData) {
  const logo = await loadLogo();
  const blob = renderTicketPdf(ticket, logo).output('blob');
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url; link.download = ticketFilename(ticket.reference);
  document.body.appendChild(link); link.click(); link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 30000);
}
