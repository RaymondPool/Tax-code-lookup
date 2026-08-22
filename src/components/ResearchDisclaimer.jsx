// client/src/components/ResearchDisclaimer.jsx
// Attach this to EVERY research result — not just a page footer.
// You're selling to licensed professionals whose work product carries real
// liability. The disclaimer needs to travel with the output, including exports.

export default function ResearchDisclaimer({ compact = false }) {
  if (compact) {
    return (
      <p style={compactStyle}>
        AI-generated research aid. Not tax or legal advice. Verify all citations
        against primary sources before relying on them.
      </p>
    );
  }

  return (
    <div style={boxStyle}>
      <p style={headingStyle}>Before you rely on this</p>
      <ul style={listStyle}>
        <li>
          This output is an AI-generated research aid, not tax or legal advice, and
          does not create an attorney-client or practitioner-client relationship.
        </li>
        <li>
          AI can misstate or fabricate citations. Verify every code section, regulation,
          and ruling against primary sources (IRC, Treasury Regulations, IRS guidance)
          before using it in client work product.
        </li>
        <li>
          Tax law changes frequently and varies by jurisdiction and taxpayer facts.
          Results may not reflect current law or your client's specific situation.
        </li>
        <li>
          You remain solely responsible for the professional judgment, accuracy, and
          compliance of any advice you give your clients.
        </li>
      </ul>
    </div>
  );
}

// Plain-text version for PDF/clipboard exports — the disclaimer must travel
// with the content when it leaves the app.
export const DISCLAIMER_TEXT = [
  'DISCLAIMER: This document contains AI-generated research output and does not',
  'constitute tax or legal advice. Citations must be independently verified against',
  'primary sources before use in client work product. Tax law varies by jurisdiction',
  'and changes frequently. The practitioner remains solely responsible for all',
  'professional judgment and advice provided to clients.',
].join(' ');

const boxStyle = {
  background: '#FFF8E6',
  border: '1px solid #F0D68A',
  borderRadius: 10,
  padding: '1rem 1.25rem',
  marginTop: '1.5rem',
  fontFamily: "'DM Sans', sans-serif",
};

const headingStyle = {
  margin: '0 0 0.5rem',
  fontWeight: 700,
  fontSize: '0.85rem',
  color: '#7A5B00',
  textTransform: 'uppercase',
  letterSpacing: '0.04em',
};

const listStyle = {
  margin: 0,
  paddingLeft: '1.1rem',
  color: '#4A4032',
  fontSize: '0.82rem',
  lineHeight: 1.55,
};

const compactStyle = {
  fontSize: '0.75rem',
  color: '#6B7280',
  fontStyle: 'italic',
  marginTop: '0.75rem',
  lineHeight: 1.4,
};
