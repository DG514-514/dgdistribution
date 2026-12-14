'use strict';

// Seller enquiries are emailed here through FormSubmit (free, no account).
const CONTACT_EMAIL = 'sales@dgdistribution.ca';
const FORM_ENDPOINT = `https://formsubmit.co/ajax/${CONTACT_EMAIL}`;

document.addEventListener('DOMContentLoaded', () => {
  // Phone menu
  const btn = document.querySelector('.menu-btn');
  const nav = document.getElementById('nav');
  btn.addEventListener('click', () => {
    const open = nav.classList.toggle('open');
    btn.setAttribute('aria-expanded', String(open));
  });
  nav.addEventListener('click', (e) => {
    if (e.target.closest('a')) { nav.classList.remove('open'); btn.setAttribute('aria-expanded', 'false'); }
  });

  document.querySelectorAll('[data-year]').forEach((el) => { el.textContent = new Date().getFullYear(); });

  // Seller form: sent by email; falls back to the visitor's email app if that fails
  const form = document.getElementById('sell-form');
  const msg = form.querySelector('.form-msg');
  const submit = form.querySelector('button[type="submit"]');
  const label = submit.textContent;
  const show = (text, kind) => { msg.textContent = text; msg.className = `form-msg ${kind}`; msg.hidden = false; };
  const validEmail = (v) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim());

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const d = Object.fromEntries(new FormData(form));
    if (d._honey) return; // bots fill the hidden field
    if (!d.name.trim()) { show('Please enter your name.', 'err'); form.elements.name.focus(); return; }
    if (!d.company.trim()) { show('Please enter your company name.', 'err'); form.company.focus(); return; }
    if (!validEmail(d.email)) { show('Please enter a valid email address.', 'err'); form.email.focus(); return; }
    const fields = {
      'Inquiry type': 'SELLER — has stock to sell',
      Name: d.name, Company: d.company, Email: d.email, 'Phone / WhatsApp': d.phone,
      'Brands & categories available': d.brands, 'Quantity & location': d.volume, Message: d.message,
    };
    const subject = `Seller inquiry — ${d.company || d.name}`;
    submit.disabled = true;
    submit.textContent = 'Sending…';
    // Don't leave the visitor on "Sending…" if FormSubmit is slow: give up after 15 seconds
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 15000);
    try {
      const res = await fetch(FORM_ENDPOINT, {
        method: 'POST',
        signal: ctrl.signal,
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({ ...fields, _subject: subject, _replyto: d.email, _template: 'table', _captcha: 'false' }),
      });
      const out = await res.json().catch(() => ({}));
      if (!res.ok || String(out.success) === 'false') throw new Error(out.message || 'Send failed');
      form.reset();
      show('Thank you. Your details have been sent, and our team will be in touch shortly.', 'ok');
    } catch {
      const body = Object.entries(fields).filter(([, v]) => v).map(([k, v]) => `${k}: ${v}`).join('\n');
      show('We couldn’t send the form just now, so we’re opening your email app instead.', 'err');
      window.location.href = `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    } finally {
      clearTimeout(timer);
      submit.disabled = false;
      submit.textContent = label;
    }
  });
});
