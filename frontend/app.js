const escapeHtml = value => String(value).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const form = document.querySelector('#reservation-form');
const list = document.querySelector('#reservation-list');
const message = document.querySelector('#message');

async function loadReservations() {
  const response = await fetch('/api/reservations');
  const reservations = await response.json();
  list.innerHTML = reservations.length
    ? reservations.map(item => `<li>#${item.id} — ${escapeHtml(item.guest_name)}, kamar ${escapeHtml(item.room_number)}, ${item.check_in} s.d. ${item.check_out}</li>`).join('')
    : '<li>Belum ada reservasi.</li>';
}

form.addEventListener('submit', async event => {
  event.preventDefault();
  const payload = Object.fromEntries(new FormData(form).entries());
  const response = await fetch('/api/reservations', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });
  const result = await response.json();
  message.textContent = response.ok ? 'Reservasi berhasil disimpan.' : result.error;
  if (response.ok) {
    form.reset();
    await loadReservations();
  }
});

loadReservations().catch(() => { message.textContent = 'Gagal memuat data reservasi.'; });
