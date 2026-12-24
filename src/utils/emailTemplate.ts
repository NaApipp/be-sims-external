import { PricedInvoiceItem } from "./pricing";

export interface InvoiceReminderEmailInput {
  invoiceNumber: string;
  schoolName: string;
  picName: string;
  billingCycle: "yearly" | "monthly";
  dueDate: string;
  items: PricedInvoiceItem[];
  subtotal: number;
  discountPercent: number;
  taxPercent: number;
  tax: number;
  total: number;
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function formatRupiah(amount: number): string {
  const formatted = Math.round(amount)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  return `Rp ${formatted}`;
}

function formatDisplayDate(dateStr: string): string {
  const parsed = new Date(`${dateStr}T00:00:00+07:00`);
  if (Number.isNaN(parsed.getTime())) {
    return dateStr;
  }
  return new Intl.DateTimeFormat("id-ID", {
    timeZone: "Asia/Jakarta",
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(parsed);
}

/**
 * Membangun konten email pengingat tagihan SIMS dalam format HTML profesional beserta fallback plain text.
 */
export function buildInvoiceReminderEmail(input: InvoiceReminderEmailInput): {
  subject: string;
  html: string;
  text: string;
} {
  const subject = `Pengingat Tagihan SIMS — ${input.invoiceNumber} (${input.schoolName})`;
  const formattedDueDate = formatDisplayDate(input.dueDate);
  const cycleLabel =
    input.billingCycle === "yearly"
      ? `Tahunan (12 Bulan • Hemat ${input.discountPercent}%)`
      : "Bulanan";

  const itemRowsHtml = input.items
    .map(
      (item) => `
        <tr>
          <td style="padding:10px 0;border-bottom:1px solid #e2e8f0;color:#1e293b;font-size:14px;">
            ${escapeHtml(item.name)}
          </td>
          <td style="padding:10px 0;border-bottom:1px solid #e2e8f0;color:#0f172a;font-size:14px;font-weight:600;text-align:right;white-space:nowrap;">
            ${formatRupiah(item.amount)}
          </td>
        </tr>`,
    )
    .join("");

  const html = `<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(subject)}</title>
</head>
<body style="margin:0;padding:0;background-color:#f1f5f9;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#0f172a;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#f1f5f9;padding:32px 16px;">
    <tr>
      <td align="center">
        <table role="presentation" width="600" cellspacing="0" cellpadding="0" style="max-width:600px;width:100%;background-color:#ffffff;border-radius:12px;overflow:hidden;border:1px solid #e2e8f0;">
          <!-- Header -->
          <tr>
            <td style="background-color:#0f172a;padding:24px 32px;">
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0">
                <tr>
                  <td>
                    <div style="font-size:18px;font-weight:700;color:#ffffff;letter-spacing:0.2px;">SIMS Admin</div>
                    <div style="font-size:12px;color:#38bdf8;margin-top:2px;">Sistem Informasi Manajemen Sekolah</div>
                  </td>
                  <td align="right">
                    <span style="display:inline-block;background-color:#fef3c7;color:#92400e;font-size:12px;font-weight:600;padding:5px 12px;border-radius:999px;">
                      Menunggu Pembayaran
                    </span>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Greeting & Summary -->
          <tr>
            <td style="padding:28px 32px 8px 32px;">
              <p style="margin:0 0 12px 0;font-size:15px;line-height:1.6;color:#334155;">
                Yth. <strong>${escapeHtml(input.picName)}</strong>,
              </p>
              <p style="margin:0 0 20px 0;font-size:14px;line-height:1.6;color:#475569;">
                Berikut kami sampaikan pengingat tagihan layanan <strong>SIMS</strong> untuk <strong>${escapeHtml(input.schoolName)}</strong>. Mohon melakukan pembayaran sebelum tanggal jatuh tempo agar layanan sekolah Anda tetap berjalan lancar.
              </p>

              <!-- Info Card -->
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#f8fafc;border:1px solid #e2e8f0;border-radius:8px;margin-bottom:24px;">
                <tr>
                  <td style="padding:16px 20px;">
                    <table role="presentation" width="100%" cellspacing="0" cellpadding="0">
                      <tr>
                        <td style="padding-bottom:8px;font-size:12px;color:#64748b;">Nomor Invois</td>
                        <td style="padding-bottom:8px;font-size:12px;color:#64748b;" align="right">Jatuh Tempo</td>
                      </tr>
                      <tr>
                        <td style="font-size:15px;font-weight:700;color:#0f172a;">${escapeHtml(input.invoiceNumber)}</td>
                        <td style="font-size:15px;font-weight:700;color:#b45309;" align="right">${escapeHtml(formattedDueDate)}</td>
                      </tr>
                      <tr>
                        <td colspan="2" style="padding-top:10px;border-top:1px solid #e2e8f0;font-size:12px;color:#475569;">
                          Siklus Tagihan: <strong>${escapeHtml(cycleLabel)}</strong>
                        </td>
                      </tr>
                    </table>
                  </td>
                </tr>
              </table>

              <!-- Line Items -->
              <div style="font-size:12px;font-weight:700;text-transform:uppercase;letter-spacing:0.6px;color:#64748b;margin-bottom:8px;">
                Rincian Layanan &amp; Fitur
              </div>
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0">
                ${itemRowsHtml}
                <tr>
                  <td style="padding:12px 0 4px 0;font-size:13px;color:#64748b;">Subtotal Layanan</td>
                  <td style="padding:12px 0 4px 0;font-size:13px;color:#334155;text-align:right;">${formatRupiah(input.subtotal)}</td>
                </tr>
                <tr>
                  <td style="padding:4px 0 12px 0;font-size:13px;color:#64748b;border-bottom:1px solid #cbd5e1;">PPN (${input.taxPercent}%)</td>
                  <td style="padding:4px 0 12px 0;font-size:13px;color:#334155;text-align:right;border-bottom:1px solid #cbd5e1;">${formatRupiah(input.tax)}</td>
                </tr>
                <tr>
                  <td style="padding:14px 0 4px 0;font-size:15px;font-weight:700;color:#0f172a;">Total Tagihan</td>
                  <td style="padding:14px 0 4px 0;font-size:18px;font-weight:700;color:#2563eb;text-align:right;white-space:nowrap;">${formatRupiah(input.total)}</td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Footer Note -->
          <tr>
            <td style="padding:20px 32px 28px 32px;">
              <div style="background-color:#eff6ff;border-left:4px solid #2563eb;padding:12px 16px;border-radius:4px;font-size:13px;line-height:1.5;color:#1e3a8a;">
                Setelah melakukan pembayaran, harap konfirmasikan bukti transfer kepada tim admin SIMS dengan menyertakan nomor invois <strong>${escapeHtml(input.invoiceNumber)}</strong>.
              </div>
              <p style="margin:20px 0 0 0;font-size:12px;line-height:1.5;color:#94a3b8;text-align:center;">
                Email ini dikirim secara otomatis oleh sistem SIMS Admin. Apabila pembayaran sudah dilakukan, silakan abaikan pengingat ini.
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;

  const itemsText = input.items
    .map((item) => `- ${item.name}: ${formatRupiah(item.amount)}`)
    .join("\n");

  const text = [
    `Yth. ${input.picName},`,
    "",
    `Berikut pengingat tagihan layanan SIMS untuk ${input.schoolName}:`,
    `No. Invois   : ${input.invoiceNumber}`,
    `Siklus       : ${cycleLabel}`,
    `Jatuh Tempo  : ${formattedDueDate}`,
    "",
    "Rincian Layanan:",
    itemsText,
    "",
    `Subtotal     : ${formatRupiah(input.subtotal)}`,
    `PPN (${input.taxPercent}%)    : ${formatRupiah(input.tax)}`,
    `Total Tagihan: ${formatRupiah(input.total)}`,
    "",
    `Mohon melakukan pembayaran sebelum ${formattedDueDate} dan menyertakan nomor invois ${input.invoiceNumber} saat konfirmasi.`,
    "",
    "Terima kasih,",
    "Tim SIMS Admin",
  ].join("\n");

  return { subject, html, text };
}
