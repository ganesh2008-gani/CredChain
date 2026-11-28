import crypto from 'node:crypto';
import QRCode from 'qrcode';

function escapePdfText(value) {
  return String(value || '')
    .replace(/\\/g, '\\\\')
    .replace(/\(/g, '\\(')
    .replace(/\)/g, '\\)')
    .replace(/[^\x20-\x7E]/g, ' ');
}

/**
 * Build canonical verification QR payload containing only the certificate identifier.
 * Never embeds sensitive student personal data (email, GPA/PII).
 */
export function buildCertificateQrPayload(certificateCode) {
  const cleanCode = String(certificateCode || '').trim().toUpperCase();
  return `credchain://verify?cert=${encodeURIComponent(cleanCode)}`;
}

/**
 * Compute a 0x-prefixed 32-byte SHA-256 hex digest for a Buffer or string.
 */
export function calculateSha256Hash(dataBuffer) {
  const buf = Buffer.isBuffer(dataBuffer) ? dataBuffer : Buffer.from(String(dataBuffer));
  const hex = crypto.createHash('sha256').update(buf).digest('hex');
  return `0x${hex}`;
}

function buildPdfQrVectorOps(qrPayload, originX = 438, originY = 435, totalSize = 116) {
  const qr = QRCode.create(qrPayload, { errorCorrectionLevel: 'M' });
  const moduleCount = qr.modules.size;
  const cellSize = Number((totalSize / moduleCount).toFixed(3));
  const ops = [
    'q',
    '1 1 1 rg',
    `${originX - 6} ${originY - 6} ${totalSize + 12} ${totalSize + 12} re f`,
    '0 0 0 rg',
  ];

  for (let row = 0; row < moduleCount; row += 1) {
    for (let col = 0; col < moduleCount; col += 1) {
      if (qr.modules.get(row, col)) {
        const x = Number((originX + col * cellSize).toFixed(3));
        const y = Number((originY + (moduleCount - 1 - row) * cellSize).toFixed(3));
        ops.push(`${x} ${y} ${cellSize} ${cellSize} re f`);
      }
    }
  }

  ops.push('Q');
  return ops;
}

/**
 * Generate a deterministic, valid PDF 1.4 binary for an academic certificate,
 * including a scannable deterministic vector QR code bound to its certificate ID.
 */
export function generateCertificatePdfBuffer(cert) {
  const qrPayload = buildCertificateQrPayload(cert.certificateCode);
  const lines = [
    { text: 'CREDCHAIN ACADEMIC CREDENTIAL', size: 18, y: 740 },
    { text: `Issuing Institution: ${cert.institutionName}`, size: 12, y: 705 },
    { text: `Certificate ID: ${cert.certificateCode}`, size: 12, y: 675 },
    { text: `Certificate Type: ${cert.certificateType}`, size: 12, y: 650 },
    { text: `Awarded To: ${cert.studentName} (${cert.studentCode})`, size: 13, y: 615 },
    { text: `Qualification: ${cert.degreeTitle}`, size: 13, y: 585 },
    { text: `Department: ${cert.department}`, size: 12, y: 558 },
    { text: `Grade / CGPA: ${cert.grade}`, size: 12, y: 533 },
    { text: `Graduation Date: ${cert.graduationDate}`, size: 12, y: 508 },
    { text: `Issued Timestamp: ${cert.issuedAt}`, size: 11, y: 483 },
    {
      text: 'Verify authenticity via CredChain QR or original PDF SHA-256.',
      size: 10,
      y: 430,
    },
    {
      text: qrPayload,
      size: 8,
      y: 414,
    },
  ];

  const qrOps = buildPdfQrVectorOps(qrPayload);
  const streamOps = [...qrOps, 'BT'];
  for (const item of lines) {
    streamOps.push(`/F1 ${item.size} Tf`);
    streamOps.push(`1 0 0 1 56 ${item.y} Tm`);
    streamOps.push(`(${escapePdfText(item.text)}) Tj`);
  }
  streamOps.push('ET');
  const streamContent = `${streamOps.join('\n')}\n`;

  const objects = [
    '1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n',
    '2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n',
    '3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>\nendobj\n',
    `4 0 obj\n<< /Length ${Buffer.byteLength(streamContent, 'utf8')} >>\nstream\n${streamContent}endstream\nendobj\n`,
    '5 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n',
  ];

  let pdf = '%PDF-1.4\n';
  const offsets = [0];
  for (const obj of objects) {
    offsets.push(Buffer.byteLength(pdf, 'utf8'));
    pdf += obj;
  }

  const xrefOffset = Buffer.byteLength(pdf, 'utf8');
  pdf += `xref\n0 ${objects.length + 1}\n`;
  pdf += '0000000000 65535 f \n';
  for (let i = 1; i < offsets.length; i += 1) {
    pdf += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`;
  }
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`;

  return Buffer.from(pdf, 'utf8');
}
