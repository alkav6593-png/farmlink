// Small helpers used by the route files.

// Lets us write "async" routes without try/catch in every route.
const wrap = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

// Whole number greater than 0, otherwise null
function positiveInt(value) {
  const n = Number(value);
  return Number.isInteger(n) && n > 0 ? n : null;
}

// Number greater than 0 (max 2 decimals are kept by MySQL), otherwise null
function positiveNumber(value) {
  const n = Number(value);
  return Number.isFinite(n) && n > 0 ? n : null;
}

const text = (value) => (typeof value === 'string' ? value.trim() : '');

const CATEGORIES = ['Grains', 'Pulses & Oilseeds', 'Vegetables'];

module.exports = { wrap, positiveInt, positiveNumber, text, CATEGORIES };
