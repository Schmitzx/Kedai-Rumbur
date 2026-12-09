export const formatIDR = (n) => (isNaN(n) ? 'Rp 0' : 'Rp ' + Number(n).toLocaleString('id-ID'));

// Server mengirim "YYYY-MM-DD HH:mm:ss" (WIB)
export const parseDate = (s) => (s ? new Date(String(s).replace(' ', 'T') + '+07:00') : null);

export function formatDateTime(s) {
  const d = parseDate(s);
  if (!d || isNaN(d)) return '-';
  return d.toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Jakarta' });
}

// Gambar cadangan (SVG inline) bila foto gagal dimuat / tidak ada internet
export const PLACEHOLDER_IMG =
  'data:image/svg+xml;utf8,' + encodeURIComponent(
    "<svg xmlns='http://www.w3.org/2000/svg' width='500' height='400'><rect width='100%' height='100%' fill='#F5EBE0'/>" +
    "<text x='50%' y='52%' font-size='96' text-anchor='middle' dominant-baseline='middle'>☕</text></svg>");
export const onImgError = (e) => { if (e.target.src !== PLACEHOLDER_IMG) e.target.src = PLACEHOLDER_IMG; };

export const isBeverage = (cat) => !/pastry|snack/i.test(cat || '');
export const PRICES = { LARGE: 5000, OAT_MILK: 6000, EXTRA_SHOT: 7000 };
