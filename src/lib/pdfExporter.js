import html2pdf from 'html2pdf.js';

const A4_WIDTH_PX = 794; // 210mm @ 96dpi

/**
 * Generates an exact, centered, unclipped A4 PDF from a specified HTML element ID.
 * Clones the node into an isolated, fixed-origin (0, 0) 794px white A4 surface so:
 * - Page scroll offsets (scrollX / scrollY) never shift the PDF to the right
 * - Parent flex/grid centering or overflow-x-auto containers never clip the right margin
 * - Dark mode (`html.dark`) never turns white CV paper into dark navy
 * - Exact 210mm A4 width fits cleanly with zero horizontal overflow
 *
 * @param {string} elementId - The ID of the HTML element to capture.
 * @param {string} filename - The desired filename for the downloaded PDF.
 */
export const exportPDF = async (elementId, filename = 'Ozgecmis.pdf') => {
  const source = document.getElementById(elementId);
  if (!source) {
    console.error(`Element with ID ${elementId} not found.`);
    if (window.toast) window.toast.error('PDF oluşturulamadı: Hedef alan bulunamadı.');
    return;
  }

  const safeFilename = String(filename || 'Ozgecmis.pdf')
    .replace(/[\\/:*?"<>|]+/g, '_')
    .trim();

  // Create an isolated off-screen A4 stage pinned to (0, 0) outside dark-mode overrides
  const host = document.createElement('div');
  host.setAttribute('data-pdf-export-host', 'true');
  Object.assign(host.style, {
    position: 'fixed',
    left: '0px',
    top: '0px',
    width: `${A4_WIDTH_PX}px`,
    minHeight: '1123px',
    backgroundColor: '#ffffff',
    color: '#1e293b',
    zIndex: '-1',
    opacity: '1',
    pointerEvents: 'none',
    overflow: 'visible',
    margin: '0',
    padding: '0',
    boxSizing: 'border-box'
  });

  const clone = source.cloneNode(true);
  clone.removeAttribute('id');
  clone.classList.add('pdf-export-mode');
  clone.classList.remove('shadow-2xl', 'shadow-xl', 'rounded-md', 'border');
  Object.assign(clone.style, {
    width: `${A4_WIDTH_PX}px`,
    maxWidth: `${A4_WIDTH_PX}px`,
    minWidth: `${A4_WIDTH_PX}px`,
    margin: '0',
    transform: 'none',
    position: 'relative',
    left: '0',
    top: '0',
    backgroundColor: '#ffffff',
    color: '#1e293b',
    boxShadow: 'none',
    borderRadius: '0',
    border: 'none',
    boxSizing: 'border-box'
  });

  host.appendChild(clone);
  document.body.appendChild(host);

  const htmlEl = document.documentElement;
  const wasDark = htmlEl.classList.contains('dark');
  if (wasDark) htmlEl.classList.remove('dark');

  const opt = {
    margin: 0,
    filename: safeFilename.toLowerCase().endsWith('.pdf') ? safeFilename : `${safeFilename}.pdf`,
    image: { type: 'jpeg', quality: 0.98 },
    html2canvas: {
      scale: 2,
      useCORS: true,
      allowTaint: false,
      logging: false,
      backgroundColor: '#ffffff',
      scrollX: 0,
      scrollY: 0,
      x: 0,
      y: 0,
      width: A4_WIDTH_PX,
      windowWidth: A4_WIDTH_PX
    },
    jsPDF: {
      unit: 'mm',
      format: 'a4',
      orientation: 'portrait',
      compress: true
    },
    pagebreak: { mode: ['css', 'legacy'] }
  };

  if (window.toast) window.toast.info('PDF hazırlanıyor, lütfen bekleyin...');

  try {
    // Allow layout & fonts to settle on the isolated A4 clone
    await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    await html2pdf().set(opt).from(clone).save();
    if (window.toast) window.toast.success('Özgeçmiş PDF başarıyla indirildi.');
  } catch (err) {
    console.error('PDF Generation Error:', err);
    if (window.toast) window.toast.error('PDF oluşturulurken bir hata oluştu.');
  } finally {
    if (wasDark) htmlEl.classList.add('dark');
    if (host.parentNode) host.parentNode.removeChild(host);
  }
};
