import type { ScanResult } from '@/types/scanner';

export function exportScanReportPDF(scanResult: ScanResult) {
  const printWindow = window.open('', '_blank');
  if (!printWindow) {
    alert('Please allow popups to export the PDF report.');
    return;
  }

  const scanDateFormatted = new Date(scanResult.scanDate).toLocaleString('en-US', {
    dateStyle: 'full',
    timeStyle: 'medium',
  });

  const getScoreColor = (score: number) => {
    if (score >= 80) return '#00d474';
    if (score >= 60) return '#1f6feb';
    if (score >= 40) return '#d29922';
    return '#da3633';
  };

  const getPriorityBadgeClass = (priority: string) => {
    switch (priority.toLowerCase()) {
      case 'critical': return 'background: #da3633; color: #ffffff;';
      case 'high': return 'background: #d29922; color: #000000;';
      case 'medium': return 'background: #1f6feb; color: #ffffff;';
      default: return 'background: #00d474; color: #000000;';
    }
  };

  const getFixGuide = (recId: string, category: string) => {
    if (recId.includes('hsts')) {
      return `
        <strong>Nginx:</strong> Add <code>add_header Strict-Transport-Security "max-age=31536000; includeSubDomains; preload" always;</code> inside your server block.<br/>
        <strong>Apache:</strong> Add <code>Header always set Strict-Transport-Security "max-age=31536000; includeSubDomains; preload"</code> to <code>httpd.conf</code>.<br/>
        <strong>Cloudflare:</strong> Enable "HTTP Strict Transport Security (HSTS)" under SSL/TLS settings.
      `;
    }
    if (recId.includes('csp')) {
      return `
        <strong>Nginx:</strong> Add <code>add_header Content-Security-Policy "default-src 'self'; script-src 'self' 'unsafe-inline'; object-src 'none';" always;</code>.<br/>
        <strong>Apache:</strong> Add <code>Header set Content-Security-Policy "default-src 'self';"</code>.<br/>
        <strong>Next.js/React:</strong> Configure headers in <code>next.config.js</code> under <code>headers()</code> configuration.
      `;
    }
    if (recId.includes('dmarc')) {
      return `
        <strong>DNS TXT Record:</strong><br/>
        Host/Name: <code>_dmarc.${scanResult.url.replace(/^https?:\/\//, '').split('/')[0]}</code><br/>
        Value: <code>v=DMARC1; p=reject; rua=mailto:dmarc-reports@${scanResult.url.replace(/^https?:\/\//, '').split('/')[0]}; pct=100</code>
      `;
    }
    if (recId.includes('spf')) {
      return `
        <strong>DNS TXT Record:</strong><br/>
        Host/Name: <code>@</code><br/>
        Value: <code>v=spf1 mx a include:_spf.google.com ~all</code> (adjust for your mail provider).
      `;
    }
    if (recId.includes('info-leak')) {
      return `
        <strong>Nginx:</strong> Add <code>server_tokens off;</code> to <code>nginx.conf</code>.<br/>
        <strong>Apache:</strong> Set <code>ServerTokens Prod</code> and <code>ServerSignature Off</code> in configuration.<br/>
        <strong>PHP / Express:</strong> Disable <code>X-Powered-By</code> in app settings or php.ini (<code>expose_php = Off</code>).
      `;
    }
    if (recId.includes('ssl')) {
      return `
        <strong>Certificate Renewal:</strong> Issue a new certificate using Let's Encrypt / Certbot:<br/>
        <code>sudo certbot --nginx -d ${scanResult.url.replace(/^https?:\/\//, '').split('/')[0]}</code><br/>
        Ensure port 443 listening configuration matches valid SSL chain files.
      `;
    }
    if (recId.includes('cookies')) {
      return `
        <strong>Web Server / Application:</strong> Update cookie flags when setting headers:<br/>
        <code>Set-Cookie: session=xyz; Secure; HttpOnly; SameSite=Strict</code>
      `;
    }
    if (recId.includes('xframe')) {
      return `
        <strong>Nginx:</strong> Add <code>add_header X-Frame-Options "SAMEORIGIN" always;</code>.<br/>
        <strong>Apache:</strong> Add <code>Header always append X-Frame-Options SAMEORIGIN</code>.
      `;
    }
    if (recId.includes('nosniff')) {
      return `
        <strong>Nginx:</strong> Add <code>add_header X-Content-Type-Options "nosniff" always;</code>.<br/>
        <strong>Apache:</strong> Add <code>Header set X-Content-Type-Options "nosniff"</code>.
      `;
    }
    return `Review server and application framework configurations related to ${category}. Ensure security best practices are applied.`;
  };

  const htmlContent = `
    <!DOCTYPE html>
    <html lang="en">
    <head>
      <meta charset="UTF-8" />
      <title>Security Audit Report - ${scanResult.url}</title>
      <style>
        @page {
          size: A4;
          margin: 15mm;
        }
        body {
          font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
          color: #1e293b;
          background: #ffffff;
          line-height: 1.5;
          font-size: 13px;
          margin: 0;
          padding: 20px;
        }
        .header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          border-bottom: 2px solid #0f172a;
          padding-bottom: 15px;
          margin-bottom: 20px;
        }
        .brand {
          font-size: 22px;
          font-weight: 800;
          color: #0f172a;
          letter-spacing: -0.5px;
        }
        .brand span {
          color: #2563eb;
        }
        .report-type {
          font-size: 11px;
          font-weight: 700;
          text-transform: uppercase;
          background: #eff6ff;
          color: #1d4ed8;
          padding: 4px 10px;
          border-radius: 4px;
          border: 1px solid #bfdbfe;
        }
        .meta-grid {
          display: grid;
          grid-template-columns: repeat(2, 1fr);
          gap: 15px;
          background: #f8fafc;
          border: 1px solid #e2e8f0;
          padding: 12px 16px;
          border-radius: 8px;
          margin-bottom: 25px;
        }
        .meta-item {
          font-size: 12px;
        }
        .meta-item strong {
          color: #475569;
          text-transform: uppercase;
          font-size: 10px;
          display: block;
          margin-bottom: 2px;
        }
        .score-box {
          display: flex;
          align-items: center;
          gap: 20px;
          background: #0f172a;
          color: #ffffff;
          padding: 20px;
          border-radius: 10px;
          margin-bottom: 25px;
        }
        .score-circle {
          width: 70px;
          height: 70px;
          border-radius: 50%;
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 26px;
          font-weight: 800;
          border: 4px solid ${getScoreColor(scanResult.overallScore)};
          background: rgba(255, 255, 255, 0.05);
        }
        .score-details h2 {
          margin: 0;
          font-size: 18px;
          font-weight: 700;
        }
        .score-details p {
          margin: 4px 0 0 0;
          font-size: 12px;
          color: #94a3b8;
        }
        .section-title {
          font-size: 15px;
          font-weight: 700;
          color: #0f172a;
          border-bottom: 1.5px solid #cbd5e1;
          padding-bottom: 6px;
          margin-top: 25px;
          margin-bottom: 12px;
          text-transform: uppercase;
          letter-spacing: 0.5px;
        }
        .ai-box {
          background: #f1f5f9;
          border-left: 4px solid #2563eb;
          padding: 12px 16px;
          border-radius: 0 6px 6px 0;
          font-size: 12px;
          line-height: 1.6;
          margin-bottom: 20px;
          color: #334155;
        }
        .rec-card {
          border: 1px solid #e2e8f0;
          border-radius: 8px;
          padding: 14px;
          margin-bottom: 14px;
          page-break-inside: avoid;
          background: #ffffff;
        }
        .rec-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 8px;
        }
        .rec-title {
          font-size: 13px;
          font-weight: 700;
          color: #0f172a;
        }
        .badge {
          font-size: 9px;
          font-weight: 800;
          text-transform: uppercase;
          padding: 3px 8px;
          border-radius: 4px;
          letter-spacing: 0.5px;
        }
        .rec-desc {
          font-size: 12px;
          color: #475569;
          margin-bottom: 10px;
        }
        .fix-box {
          background: #f8fafc;
          border: 1px solid #cbd5e1;
          border-radius: 6px;
          padding: 10px 12px;
          font-size: 11px;
          color: #1e293b;
        }
        .fix-box code {
          background: #e2e8f0;
          color: #0f172a;
          padding: 2px 5px;
          border-radius: 3px;
          font-family: monospace;
          font-size: 11px;
        }
        table {
          width: 100%;
          border-collapse: collapse;
          margin-bottom: 20px;
          font-size: 12px;
        }
        th, td {
          border: 1px solid #e2e8f0;
          padding: 8px 10px;
          text-align: left;
        }
        th {
          background: #f1f5f9;
          color: #334155;
          font-weight: 700;
          font-size: 11px;
          text-transform: uppercase;
        }
        .status-present {
          color: #16a34a;
          font-weight: 700;
        }
        .status-missing {
          color: #dc2626;
          font-weight: 700;
        }
        .footer {
          margin-top: 40px;
          border-top: 1px solid #e2e8f0;
          padding-top: 15px;
          text-align: center;
          font-size: 10px;
          color: #94a3b8;
        }
        @media print {
          body { padding: 0; }
          .no-print { display: none; }
        }
      </style>
    </head>
    <body>
      <div class="header">
        <div class="brand">Secure<span>Biz</span> Audit Report</div>
        <div class="report-type">Comprehensive Perimeter Scan</div>
      </div>

      <div class="meta-grid">
        <div class="meta-item">
          <strong>Target URL</strong>
          ${scanResult.url}
        </div>
        <div class="meta-item">
          <strong>Scan Timestamp</strong>
          ${scanDateFormatted}
        </div>
        <div class="meta-item">
          <strong>Scan Duration</strong>
          ${scanResult.duration} seconds
        </div>
        <div class="meta-item">
          <strong>Server / IP Info</strong>
          ${scanResult.serverInfo || 'N/A'}
        </div>
      </div>

      <div class="score-box">
        <div class="score-circle">
          ${scanResult.overallScore}
        </div>
        <div class="score-details">
          <h2>Security Posture Grade: ${
            scanResult.overallScore >= 80 ? 'Robust (A)' : scanResult.overallScore >= 60 ? 'Moderate (B/C)' : 'Critical Action Required (F)'
          }</h2>
          <p>Overall Risk Index: ${scanResult.riskScore}/100 | Total Security Issues Identified: ${scanResult.recommendations.length}</p>
        </div>
      </div>

      <div class="section-title">Executive AI Security Summary</div>
      <div class="ai-box">
        ${scanResult.aiSummary}
      </div>

      <div class="section-title">Security Flaws & Remediation Guide</div>
      ${
        scanResult.recommendations.length === 0
          ? '<p style="color: #16a34a; font-weight: 600;">No high or medium priority security flaws were detected on this target.</p>'
          : scanResult.recommendations.map(rec => `
            <div class="rec-card">
              <div class="rec-header">
                <div class="rec-title">${rec.title}</div>
                <span class="badge" style="${getPriorityBadgeClass(rec.priority)}">${rec.priority} PRIORITY</span>
              </div>
              <div class="rec-desc">${rec.description}</div>
              <div style="font-size: 10px; color: #64748b; margin-bottom: 8px;">
                <strong>Category:</strong> ${rec.category} | 
                <strong>Impact:</strong> ${rec.estimatedImpact} | 
                <strong>Est. Time to Fix:</strong> ${rec.timeToFix}
              </div>
              <div class="fix-box">
                <strong style="color: #2563eb; display: block; margin-bottom: 4px;">🛠 How to Fix:</strong>
                ${getFixGuide(rec.id, rec.category)}
              </div>
            </div>
          `).join('')
      }

      <div class="section-title">HTTP Security Headers Inspection</div>
      <table>
        <thead>
          <tr>
            <th>Header Name</th>
            <th>Status</th>
            <th>Severity</th>
            <th>Recommendation</th>
          </tr>
        </thead>
        <tbody>
          ${scanResult.securityHeaders.map(h => `
            <tr>
              <td><strong>${h.name}</strong></td>
              <td class="${h.status === 'present' ? 'status-present' : 'status-missing'}">${h.status.toUpperCase()}</td>
              <td>${h.severity.toUpperCase()}</td>
              <td>${h.status === 'present' ? (h.value ? `Value: ${h.value}` : 'Configured') : h.recommendation}</td>
            </tr>
          `).join('')}
        </tbody>
      </table>

      <div class="section-title">SSL / TLS Certificate Profile</div>
      <table>
        <thead>
          <tr>
            <th>Grade</th>
            <th>Subject</th>
            <th>Issuer Authority</th>
            <th>Validity / Days Left</th>
            <th>Algorithm & Fingerprint</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td><strong>${scanResult.ssl.grade}</strong> (${scanResult.ssl.status.toUpperCase()})</td>
            <td>${scanResult.ssl.subject}</td>
            <td>${scanResult.ssl.issuer}</td>
            <td>${scanResult.ssl.daysRemaining} days remaining</td>
            <td>${scanResult.ssl.algorithm} (${scanResult.ssl.keySize} bits)<br/><small>${scanResult.ssl.fingerprint}</small></td>
          </tr>
        </tbody>
      </table>

      ${
        scanResult.subdomains && scanResult.subdomains.length > 0 ? `
          <div class="section-title">Discovered Subdomains Attack Surface (${scanResult.subdomains.length})</div>
          <table>
            <thead>
              <tr><th>Subdomain Name</th><th>Discovery Source</th></tr>
            </thead>
            <tbody>
              ${scanResult.subdomains.map(s => `<tr><td>${s}</td><td>Certificate Transparency Logs (crt.sh)</td></tr>`).join('')}
            </tbody>
          </table>
        ` : ''
      }

      <div class="footer">
        Confidential Security Audit Report generated by SecureBiz AI Perimeter Scanner &bull; ${new Date().getFullYear()}<br/>
        This passive audit report provides security analysis based on publicly observable headers, DNS records, and SSL certificates.
      </div>

      <script>
        window.onload = function() {
          setTimeout(function() {
            window.print();
          }, 300);
        };
      </script>
    </body>
    </html>
  `;

  printWindow.document.open();
  printWindow.document.write(htmlContent);
  printWindow.document.close();
}
