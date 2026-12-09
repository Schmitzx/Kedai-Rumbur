/** Pembantu kecil untuk Express: error berstatus + pembungkus async. */
class HttpError extends Error {
  constructor(status, message) { super(message); this.status = status; }
}
const wrap = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
const int = (v, def = 0) => { const n = parseInt(v, 10); return Number.isFinite(n) ? n : def; };
const num = (v, def = 0) => { const n = Number(v); return Number.isFinite(n) ? n : def; };
module.exports = { HttpError, wrap, int, num };
