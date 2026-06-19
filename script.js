/**
 * =====================================================
 * FOOTBALL FAN ALLEGIANCE SWITCH — script.js
 * ─────────────────────────────────────────────────────
 * Features:
 *   • Signature pad (canvas)
 *   • Form validation
 *   • Google Sheets integration via Apps Script
 *   • PDF download (jsPDF)
 *   • Dark mode toggle
 *   • Submission timestamp
 * =====================================================
 */

/* =====================================================
   ██  CONFIGURATION  ██
   ─────────────────────────────────────────────────────
   STEP 1: Paste your Google Apps Script Web App URL
   here after deploying (see README / instructions).
   ===================================================== */
const GOOGLE_SCRIPT_URL = 'https://script.google.com/macros/s/AKfycbyD5Kmq5pmT501U8wGrLA-3IyoMs_wMlXY84_dPiY0yEExCRl9jEXDtE6d_VmT1Z-qhXg/exec';

/* =====================================================
   DOM REFS
   ===================================================== */
const form         = document.getElementById('switchForm');
const submitBtn    = document.getElementById('submitBtn');
const btnText      = submitBtn.querySelector('.btn-text');
const btnSpinner   = submitBtn.querySelector('.btn-spinner');
const successOverlay = document.getElementById('successOverlay');
const newFormBtn   = document.getElementById('newFormBtn');
const downloadPdf  = document.getElementById('downloadPdf');
const sigCanvas    = document.getElementById('sigCanvas');
const sigClear     = document.getElementById('sigClear');
const reasonTA     = document.getElementById('reason');
const reasonCount  = document.getElementById('reasonCount');
const darkToggle   = document.getElementById('darkToggle');
const toggleIcon   = darkToggle.querySelector('.toggle-icon');
const footerYear   = document.getElementById('footerYear');

/* =====================================================
   FOOTER YEAR
   ===================================================== */
footerYear.textContent = new Date().getFullYear();

/* =====================================================
   DARK MODE
   ===================================================== */
const savedTheme = localStorage.getItem('fan-theme') || 'light';
applyTheme(savedTheme);

function applyTheme(theme) {
  document.documentElement.setAttribute('data-theme', theme);
  toggleIcon.textContent = theme === 'dark' ? '☀️' : '🌙';
  localStorage.setItem('fan-theme', theme);
}

darkToggle.addEventListener('click', () => {
  const current = document.documentElement.getAttribute('data-theme');
  applyTheme(current === 'dark' ? 'light' : 'dark');
});

/* =====================================================
   SIGNATURE PAD
   ===================================================== */
let isDrawing  = false;
let sigUsed    = false;
const ctx      = sigCanvas.getContext('2d');

// Resize canvas to actual pixel width for crisp output
function resizeCanvas() {
  const ratio  = window.devicePixelRatio || 1;
  const width  = sigCanvas.offsetWidth;
  const height = sigCanvas.offsetHeight;
  sigCanvas.width  = width  * ratio;
  sigCanvas.height = height * ratio;
  ctx.scale(ratio, ratio);
  ctx.strokeStyle = getComputedStyle(document.documentElement)
    .getPropertyValue('--text-primary').trim() || '#0F172A';
  ctx.lineWidth   = 2.2;
  ctx.lineCap     = 'round';
  ctx.lineJoin    = 'round';
}
resizeCanvas();
window.addEventListener('resize', resizeCanvas);

function getPos(e) {
  const rect = sigCanvas.getBoundingClientRect();
  const src  = e.touches ? e.touches[0] : e;
  return {
    x: src.clientX - rect.left,
    y: src.clientY - rect.top,
  };
}

sigCanvas.addEventListener('mousedown',  e => { isDrawing = true; ctx.beginPath(); const p = getPos(e); ctx.moveTo(p.x, p.y); });
sigCanvas.addEventListener('mousemove',  e => { if (!isDrawing) return; sigUsed = true; const p = getPos(e); ctx.lineTo(p.x, p.y); ctx.stroke(); });
sigCanvas.addEventListener('mouseup',    ()=> { isDrawing = false; });
sigCanvas.addEventListener('mouseleave', ()=> { isDrawing = false; });
sigCanvas.addEventListener('touchstart', e => { e.preventDefault(); isDrawing = true; ctx.beginPath(); const p = getPos(e); ctx.moveTo(p.x, p.y); }, { passive: false });
sigCanvas.addEventListener('touchmove',  e => { e.preventDefault(); if (!isDrawing) return; sigUsed = true; const p = getPos(e); ctx.lineTo(p.x, p.y); ctx.stroke(); }, { passive: false });
sigCanvas.addEventListener('touchend',   ()=> { isDrawing = false; });

sigClear.addEventListener('click', () => {
  ctx.clearRect(0, 0, sigCanvas.width, sigCanvas.height);
  sigUsed = false;
  clearFieldError('errSig', sigCanvas.closest('.field-group'));
});

/* =====================================================
   CHARACTER COUNT
   ===================================================== */
reasonTA.addEventListener('input', () => {
  reasonCount.textContent = `${reasonTA.value.length} / 1000`;
});

/* =====================================================
   VALIDATION HELPERS
   ===================================================== */
function showError(errId, parentEl, message) {
  const el = document.getElementById(errId);
  if (el) el.textContent = message;
  if (parentEl) parentEl.classList.add('field-error');
}

function clearFieldError(errId, parentEl) {
  const el = document.getElementById(errId);
  if (el) el.textContent = '';
  if (parentEl) parentEl.classList.remove('field-error');
}

function clearAllErrors() {
  document.querySelectorAll('.err-msg').forEach(el => el.textContent = '');
  document.querySelectorAll('.field-error').forEach(el => el.classList.remove('field-error'));
}

function validateForm() {
  clearAllErrors();
  let valid = true;

  // Full Name
  const name = document.getElementById('fullName');
  if (!name.value.trim()) {
    showError('errFullName', name.closest('.field-group'), 'Full name is required.');
    valid = false;
  }

  // Date of Birth
  const dob = document.getElementById('dob');
  if (!dob.value) {
    showError('errDob', dob.closest('.field-group'), 'Date of birth is required.');
    valid = false;
  }

  // Previous Allegiance
  const prev = document.getElementById('prevAllegiance');
  if (!prev.value) {
    showError('errPrev', prev.closest('.field-group'), 'Select your previous allegiance.');
    valid = false;
  }

  // New Allegiance
  const nw = document.getElementById('newAllegiance');
  if (!nw.value) {
    showError('errNew', nw.closest('.field-group'), 'Select your new allegiance.');
    valid = false;
  }

  // Allegiance same check
  if (prev.value && nw.value && prev.value === nw.value) {
    showError('errNew', nw.closest('.field-group'), 'New allegiance must differ from previous.');
    valid = false;
  }

  // Date of Switch
  const sd = document.getElementById('switchDate');
  if (!sd.value) {
    showError('errSwitchDate', sd.closest('.field-group'), 'Date of switch is required.');
    valid = false;
  }

  // Reason
  if (reasonTA.value.trim().length < 20) {
    showError('errReason', reasonTA.closest('.field-group'), 'Please provide at least 20 characters.');
    valid = false;
  }

  // Signature
  if (!sigUsed) {
    showError('errSig', sigCanvas.closest('.field-group'), 'Please sign the form.');
    valid = false;
  }

  // Checkbox
  const cb = document.getElementById('confirm');
  if (!cb.checked) {
    showError('errConfirm', cb.closest('.form-row'), 'You must confirm the declaration.');
    valid = false;
  }

  return valid;
}

/* =====================================================
   COLLECT FORM DATA
   ===================================================== */
function collectData() {
  const ts = new Date().toLocaleString('en-GB', { dateStyle: 'full', timeStyle: 'medium' });
  document.getElementById('timestamp').value = ts;

  return {
    timestamp:       ts,
    fullName:        document.getElementById('fullName').value.trim(),
    dob:             document.getElementById('dob').value,
    prevAllegiance:  document.getElementById('prevAllegiance').value,
    newAllegiance:   document.getElementById('newAllegiance').value,
    switchDate:      document.getElementById('switchDate').value,
    reason:          reasonTA.value.trim(),
    signature:       sigCanvas.toDataURL('image/png'),
  };
}

/* =====================================================
   GOOGLE SHEETS SUBMIT
   ===================================================== */
async function sendToGoogleSheets(data) {
  // If no URL configured, skip silently (dev mode)
  if (!GOOGLE_SCRIPT_URL || GOOGLE_SCRIPT_URL === 'YOUR_GOOGLE_APPS_SCRIPT_URL_HERE') {
    console.warn('⚠️  Google Script URL not configured — skipping sheet submission.');
    return true;
  }

  // We send as URL-encoded form data to avoid CORS preflight
  const body = new URLSearchParams();
  Object.entries(data).forEach(([k, v]) => {
    // Don't send large base64 image to Sheets (optional: remove this if you want it)
    if (k !== 'signature') body.append(k, v);
  });

  try {
    const res = await fetch(GOOGLE_SCRIPT_URL, {
      method: 'POST',
      body,
      // no-cors avoids CORS errors with Apps Script redirect; response is opaque
      mode: 'no-cors',
    });
    return true;
  } catch (err) {
    console.error('Google Sheets error:', err);
    return false;
  }
}

/* =====================================================
   PDF DOWNLOAD
   ===================================================== */
function downloadAsPdf(data) {
  if (!window.jspdf) {
    alert('PDF library not loaded. Check your internet connection.');
    return;
  }
  const { jsPDF } = window.jspdf;
  const doc = new jsPDF({ unit: 'mm', format: 'a4' });

  // --- Colors ---
  const BLUE     = [26, 86, 219];
  const DARK     = [15, 58, 140];
  const MUTED    = [100, 116, 139];
  const GREEN    = [0, 156, 59];
  const SKY      = [45, 127, 193];

  // Header stripe
  doc.setFillColor(...BLUE);
  doc.rect(0, 0, 210, 12, 'F');

  // Title
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(22);
  doc.setTextColor(...DARK);
  doc.text('REGISTRATION FORM', 105, 30, { align: 'center' });

  doc.setFontSize(11);
  doc.setTextColor(...MUTED);
  doc.text('Fan Allegiance Switch — Official Document', 105, 38, { align: 'center' });

  // Divider
  doc.setDrawColor(...BLUE);
  doc.setLineWidth(0.5);
  doc.line(20, 42, 190, 42);

  // Field rows
  const fields = [
    ['Full Name',           data.fullName],
    ['Date of Birth',       data.dob],
    ['Previous Allegiance', data.prevAllegiance],
    ['New Allegiance',      data.newAllegiance],
    ['Date of Switch',      data.switchDate],
    ['Reason For Switch',   data.reason],
    ['Submission Time',     data.timestamp],
  ];

  let y = 52;
  fields.forEach(([label, value]) => {
    doc.setFontSize(8.5);
    doc.setTextColor(...MUTED);
    doc.setFont('helvetica', 'bold');
    doc.text(label.toUpperCase(), 20, y);
    y += 5;
    doc.setFontSize(11);
    doc.setTextColor(20, 30, 50);
    doc.setFont('helvetica', 'normal');
    const lines = doc.splitTextToSize(value || '—', 170);
    doc.text(lines, 20, y);
    y += lines.length * 6 + 4;
    doc.setDrawColor(220, 230, 240);
    doc.line(20, y - 1, 190, y - 1);
  });

  // Signature image
  y += 4;
  doc.setFontSize(8.5);
  doc.setTextColor(...MUTED);
  doc.setFont('helvetica', 'bold');
  doc.text('SIGNATURE', 20, y);
  y += 4;
  try {
    doc.addImage(data.signature, 'PNG', 20, y, 90, 22);
  } catch(e) { /* signature embed failed silently */ }
  y += 28;

  // Declaration
  doc.setFontSize(8.5);
  doc.setTextColor(...MUTED);
  doc.setFont('helvetica', 'italic');
  doc.text('I solemnly declare that I am switching my football allegiance of my own free will.', 20, y, { maxWidth: 170 });

  // Footer stripe
  doc.setFillColor(...BLUE);
  doc.rect(0, 285, 210, 12, 'F');
  doc.setFontSize(8);
  doc.setTextColor(255, 255, 255);
  doc.text('Fan Allegiance Registry — fanswitch.github.io', 105, 292, { align: 'center' });

  const filename = `fan-switch-${data.fullName.replace(/\s+/g, '-').toLowerCase()}.pdf`;
  doc.save(filename);
}

/* =====================================================
   FORM SUBMIT
   ===================================================== */
form.addEventListener('submit', async (e) => {
  e.preventDefault();

  if (!validateForm()) {
    // Scroll to first error
    const firstErr = form.querySelector('.field-error');
    if (firstErr) firstErr.scrollIntoView({ behavior: 'smooth', block: 'center' });
    return;
  }

  // Loading state
  btnText.textContent = 'Submitting…';
  btnSpinner.hidden   = false;
  submitBtn.disabled  = true;

  const data = collectData();

  // Send to Google Sheets
  const ok = await sendToGoogleSheets(data);

  // Reset button
  btnText.textContent = 'Submit Registration';
  btnSpinner.hidden   = true;
  submitBtn.disabled  = false;

  // Show success — dynamically update based on selected allegiances
  const ts       = data.timestamp;
  const newTeam  = data.newAllegiance  || 'your new team';
  const prevTeam = data.prevAllegiance || 'your previous team';

  // Update the paragraph text dynamically
  const successPara = successOverlay.querySelector('p');
  successPara.innerHTML =
    'Your allegiance switch from <strong style="color:var(--brazil)">' + prevTeam + '</strong> ' +
    'has been officially recorded.<br/>' +
    'Welcome to the <strong style="color:var(--argentina)">' + newTeam + '</strong> fanbase!';

  document.getElementById('successTs').textContent = 'Submitted at ' + ts;
  successOverlay.style.display = 'flex';
});

/* =====================================================
   "Submit Another" BUTTON
   ===================================================== */
newFormBtn.addEventListener('click', () => {
  form.reset();
  ctx.clearRect(0, 0, sigCanvas.width, sigCanvas.height);
  sigUsed = false;
  reasonCount.textContent = '0 / 1000';
  clearAllErrors();
  successOverlay.style.display = 'none';
});

/* =====================================================
   PDF DOWNLOAD BUTTON
   ===================================================== */
downloadPdf.addEventListener('click', () => {
  if (!validateForm()) {
    alert('Please fill in all required fields before downloading PDF.');
    return;
  }
  downloadAsPdf(collectData());
});
