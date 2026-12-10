
window.SABERPLUS_WHATSAPP = '213779382959';
document.addEventListener('DOMContentLoaded', () => {
  const link = document.createElement('a');
  link.className = 'whatsapp-float';
  link.href = 'https://wa.me/' + window.SABERPLUS_WHATSAPP;
  link.target = '_blank';
  link.rel = 'noopener noreferrer';
  link.textContent = 'تواصل معنا عبر WhatsApp';
  link.setAttribute('aria-label', 'تواصل معنا عبر WhatsApp');
  document.body.appendChild(link);
});
