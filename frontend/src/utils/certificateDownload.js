/**
 * Generate and download a standalone, printable HTML summary for a student certificate.
 * Clearly marks demo/unverified status when blockchain verification is not yet active.
 */
export function downloadCertificateFile(certificate, studentProfile) {
  const safeId = certificate.id.replace(/[^a-zA-Z0-9_-]/g, '_');
  const htmlContent = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <title>${certificate.id} - CredChain Certificate Summary</title>
    <style>
      body {
        font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
        background: #f8fafc;
        color: #0f172a;
        margin: 0;
        padding: 40px 20px;
      }
      .card {
        max-width: 760px;
        margin: 0 auto;
        background: #ffffff;
        border: 2px solid #1e293b;
        border-radius: 16px;
        padding: 40px;
      }
      .badge {
        display: inline-block;
        background: #fef3c7;
        color: #92400e;
        border: 1px solid #f59e0b;
        padding: 4px 10px;
        border-radius: 999px;
        font-size: 12px;
        font-weight: 700;
      }
      h1 {
        margin: 16px 0 4px;
        font-size: 26px;
        color: #060b18;
      }
      .sub {
        color: #475569;
        margin: 0 0 24px;
      }
      .grid {
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 16px;
        border-top: 1px solid #e2e8f0;
        border-bottom: 1px solid #e2e8f0;
        padding: 20px 0;
        margin: 20px 0;
      }
      .label {
        font-size: 11px;
        text-transform: uppercase;
        letter-spacing: 0.06em;
        color: #64748b;
        margin-bottom: 4px;
      }
      .value {
        font-size: 14px;
        font-weight: 600;
        word-break: break-all;
      }
      .mono {
        font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
      }
      .notice {
        background: #f1f5f9;
        border-radius: 10px;
        padding: 14px 16px;
        font-size: 13px;
        color: #334155;
      }
    </style>
  </head>
  <body>
    <div class="card">
      <span class="badge">DEMO CERTIFICATE SUMMARY · NOT VERIFIED ON-CHAIN</span>
      <h1>${certificate.title}</h1>
      <p class="sub">Issued by ${certificate.institution} (${certificate.issuerCode})</p>

      <div class="grid">
        <div>
          <div class="label">Recipient</div>
          <div class="value">${studentProfile.fullName} (${studentProfile.id})</div>
        </div>
        <div>
          <div class="label">Certificate ID</div>
          <div class="value mono">${certificate.id}</div>
        </div>
        <div>
          <div class="label">Category</div>
          <div class="value">${certificate.category}</div>
        </div>
        <div>
          <div class="label">Issued Date &amp; Grade</div>
          <div class="value">${certificate.issuedDate} · ${certificate.grade}</div>
        </div>
        <div>
          <div class="label">Verification Status</div>
          <div class="value">${certificate.verificationLabel}</div>
        </div>
        <div>
          <div class="label">Demo Transaction Hash</div>
          <div class="value mono">${certificate.blockchainDemo.txHash}</div>
        </div>
        <div>
          <div class="label">Demo IPFS CID</div>
          <div class="value mono">${certificate.blockchainDemo.ipfsCid}</div>
        </div>
        <div>
          <div class="label">Target Network</div>
          <div class="value">${certificate.blockchainDemo.network}</div>
        </div>
      </div>

      <div class="notice">
        <strong>CredChain Notice:</strong> ${certificate.verificationNote}
      </div>
    </div>
  </body>
</html>`;

  const blob = new Blob([htmlContent], { type: 'text/html;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `${safeId}-credchain-demo-certificate.html`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
