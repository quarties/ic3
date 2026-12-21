export const CSS = `
.ic3-row { align-items: flex-start !important; }
.ic3-cell { justify-content: flex-start !important; }
.ic3 { margin-top: 6px; font-size: 13px; line-height: 1.3; white-space: nowrap; }
.ic3[data-tip]:not([data-tip=""]) { cursor: help; }
.ic3-main { font-weight: 700; }
.ic3-sub { font-size: 12px; opacity: .8; }
.ic3[data-state="ok"] .ic3-main { color: #1a7f37; }
.ic3[data-state="special"] .ic3-main { color: #b35900; }
.ic3[data-state="none"] .ic3-main { color: #c62828; }
.ic3[data-state="loading"] { color: #777; font-style: italic; }
.ic3[data-state="nomap"] { color: #777; font-size: 12px; }
.ic3-tip {
  position: fixed; z-index: 2147483647; display: none; max-width: 360px;
  padding: 8px 10px; border-radius: 6px; background: #1f2933; color: #fff;
  font-size: 12px; line-height: 1.5; white-space: pre-line; pointer-events: none;
  box-shadow: 0 4px 12px rgba(0, 0, 0, .25);
}
.ic3-leg + .ic3-leg { border-top: 1px solid #4b5563; margin-top: 8px; padding-top: 8px; }
.ic3-title, .ic3-sec { font-weight: 700; }
.ic3-tip table { border-collapse: collapse; width: auto; margin: 0; }
.ic3-tip th, .ic3-tip td { padding: 0 0 0 12px; border: 0; background: none; color: #fff; font-size: 12px; line-height: 1.5; text-align: right; }
.ic3-tip th { font-weight: 400; opacity: .65; }
.ic3-tip tr > :first-child { padding-left: 8px; text-align: left; }
.ic3-items { padding-left: 8px; }
.ic3-time { margin-top: 8px; opacity: .65; text-align: right; }
`;

export function injectStyle(doc: Document = document): void {
  const style = doc.createElement('style');
  style.textContent = CSS;
  doc.head.appendChild(style);
}
