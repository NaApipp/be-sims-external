import { PricedInvoiceItem } from "./pricing";

export interface InvoicePdfInput {
  number: string;
  schoolName: string;
  npsn?: string;
  picName?: string;
  picEmail?: string;
  billingCycle: string;
  issuedDate: string;
  dueDate: string;
  status: string;
  items: PricedInvoiceItem[];
  subtotal: number;
  discountPercent: number;
  taxPercent: number;
  tax: number;
  total: number;
}

function escapePdfText(text: string): string {
  return text
    .replace(/[^\x20-\x7E]/g, " ")
    .replace(/\\/g, "\\\\")
    .replace(/\(/g, "\\(")
    .replace(/\)/g, "\\)");
}

function formatRupiah(amount: number): string {
  const formatted = Math.round(amount)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  return `Rp ${formatted}`;
}

/**
 * Menghasilkan buffer PDF 1.4 valid untuk invois tagihan SIMS tanpa dependensi eksternal.
 */
export function generateInvoicePdfBuffer(invoice: InvoicePdfInput): Buffer {
  const commands: string[] = [];

  const drawText = (
    x: number,
    y: number,
    text: string,
    font: "F1" | "F2" = "F1",
    size = 10,
  ) => {
    commands.push(
      `BT /${font} ${size} Tf 1 0 0 1 ${x} ${y} Tm (${escapePdfText(text)}) Tj ET`,
    );
  };

  const drawLine = (x1: number, y1: number, x2: number, y2: number) => {
    commands.push(`${x1} ${y1} m ${x2} ${y2} l S`);
  };

  commands.push("0.7 w 0.82 0.84 0.88 RG");

  // Header
  drawText(50, 790, "SIMS ADMIN - INVOIS TAGIHAN", "F2", 16);
  drawText(50, 772, `No. Invois: ${invoice.number}`, "F2", 11);
  drawText(420, 772, `Status: ${invoice.status.toUpperCase()}`, "F2", 11);
  drawLine(50, 760, 545, 760);

  // School & Invoice metadata
  let y = 738;
  drawText(50, y, "Ditagihkan Kepada:", "F2", 10);
  drawText(340, y, "Detail Tagihan:", "F2", 10);
  y -= 16;
  drawText(50, y, invoice.schoolName, "F2", 11);
  drawText(340, y, `Tanggal Terbit : ${invoice.issuedDate}`, "F1", 10);
  y -= 15;
  if (invoice.npsn) {
    drawText(50, y, `NPSN: ${invoice.npsn}`, "F1", 10);
  }
  drawText(340, y, `Jatuh Tempo    : ${invoice.dueDate}`, "F1", 10);
  y -= 15;
  if (invoice.picName) {
    drawText(50, y, `PIC: ${invoice.picName}`, "F1", 10);
  }
  const cycleLabel =
    invoice.billingCycle === "yearly"
      ? `Tahunan (12 Bln - Diskon ${invoice.discountPercent}%)`
      : "Bulanan";
  drawText(340, y, `Siklus         : ${cycleLabel}`, "F1", 10);
  if (invoice.picEmail) {
    y -= 15;
    drawText(50, y, `Email: ${invoice.picEmail}`, "F1", 10);
  }

  // Table header
  y -= 28;
  drawLine(50, y + 14, 545, y + 14);
  drawText(50, y, "Rincian Layanan & Fitur Custom", "F2", 10);
  drawText(350, y, "Tipe", "F2", 10);
  drawText(435, y, "Nominal", "F2", 10);
  drawLine(50, y - 8, 545, y - 8);

  y -= 26;
  for (const item of invoice.items) {
    if (y < 120) break;
    drawText(50, y, item.name.slice(0, 52), "F1", 10);
    drawText(
      350,
      y,
      item.type === "one_time" ? "Sekali Bayar" : "Langganan",
      "F1",
      9,
    );
    drawText(435, y, formatRupiah(item.amount), "F1", 10);
    y -= 20;
  }

  // Totals
  y -= 6;
  drawLine(50, y + 12, 545, y + 12);
  y -= 6;
  drawText(330, y, "Subtotal Layanan", "F1", 10);
  drawText(435, y, formatRupiah(invoice.subtotal), "F1", 10);
  y -= 18;
  drawText(330, y, `PPN (${invoice.taxPercent}%)`, "F1", 10);
  drawText(435, y, formatRupiah(invoice.tax), "F1", 10);
  y -= 10;
  drawLine(330, y, 545, y);
  y -= 18;
  drawText(330, y, "Total Tagihan", "F2", 12);
  drawText(435, y, formatRupiah(invoice.total), "F2", 12);

  drawText(
    50,
    60,
    "Dokumen ini diterbitkan secara otomatis oleh sistem SIMS Admin.",
    "F1",
    8,
  );

  const streamContent = commands.join("\n");
  const streamLength = Buffer.byteLength(streamContent, "utf8");

  const objects: string[] = [
    "1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n",
    "2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n",
    "3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 4 0 R /F2 5 0 R >> >> /Contents 6 0 R >>\nendobj\n",
    "4 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n",
    "5 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>\nendobj\n",
    `6 0 obj\n<< /Length ${streamLength} >>\nstream\n${streamContent}\nendstream\nendobj\n`,
  ];

  const header = "%PDF-1.4\n";
  const offsets: number[] = [0];
  let body = header;

  for (const obj of objects) {
    offsets.push(Buffer.byteLength(body, "utf8"));
    body += obj;
  }

  const xrefStart = Buffer.byteLength(body, "utf8");
  let xref = `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  for (let i = 1; i <= objects.length; i++) {
    xref += `${String(offsets[i]).padStart(10, "0")} 00000 n \n`;
  }
  xref += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefStart}\n%%EOF\n`;

  return Buffer.from(body + xref, "utf8");
}
