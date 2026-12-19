import { useEffect, useMemo, useState } from 'react';
import { api, num } from '../api';
import { useLang } from '../i18n/LanguageContext';
import '../priceChart.css';

const W = 800;
const H = 300;
const PAD = { left: 52, right: 16, top: 16, bottom: 34 };

const shortDate = (iso, locale) =>
  new Date(iso + 'T00:00:00').toLocaleDateString(locale, { day: 'numeric', month: 'short' });

// Line chart of the market price of one crop over the last 30 days.
// refreshKey: change it to load the data again (used after the admin saves a price).
export default function PriceChart({ refreshKey = 0 }) {
  const { t, tCrop, locale } = useLang();
  const [rows, setRows] = useState([]);
  const [crop, setCrop] = useState('');
  const [hover, setHover] = useState(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    api('/prices/history?days=30')
      .then((data) => { setRows(data); setFailed(false); })
      .catch(() => setFailed(true));
  }, [refreshKey]);

  const crops = useMemo(() => [...new Set(rows.map((r) => r.crop_name))], [rows]);
  const active = crop && crops.includes(crop) ? crop : crops[0];
  const points = useMemo(
    () => rows.filter((r) => r.crop_name === active).map((r) => ({ date: r.price_date, price: num(r.price_per_kg) })),
    [rows, active]
  );

  if (failed) return <p className="empty">{t('tr.fail')}</p>;
  if (points.length < 2) {
    return <p className="empty">{t('tr.empty')}</p>;
  }

  const prices = points.map((p) => p.price);
  const lo = Math.min(...prices);
  const hi = Math.max(...prices);
  const span = hi - lo || 1;
  const yMin = lo - span * 0.15;
  const yMax = hi + span * 0.15;
  const x = (i) => PAD.left + (i * (W - PAD.left - PAD.right)) / (points.length - 1);
  const y = (v) => PAD.top + ((yMax - v) * (H - PAD.top - PAD.bottom)) / (yMax - yMin);

  const line = points.map((p, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(p.price).toFixed(1)}`).join(' ');
  const area = `${line} L${x(points.length - 1).toFixed(1)},${H - PAD.bottom} L${x(0).toFixed(1)},${H - PAD.bottom} Z`;
  const ticks = [0, 1, 2, 3].map((k) => yMin + ((yMax - yMin) * k) / 3);
  const xTicks = [0, Math.floor((points.length - 1) / 2), points.length - 1];

  const first = points[0].price;
  const last = points[points.length - 1].price;
  const change = ((last - first) / first) * 100;

  function move(e) {
    const box = e.currentTarget.getBoundingClientRect();
    const px = ((e.clientX - box.left) / box.width) * W;
    const i = Math.round(((px - PAD.left) / (W - PAD.left - PAD.right)) * (points.length - 1));
    setHover(Math.min(Math.max(i, 0), points.length - 1));
  }
  const h = hover === null ? null : points[hover];

  return (
    <div className="price-chart">
      <div className="chart-tabs" role="tablist" aria-label={t('tr.pick')}>
        {crops.map((c) => (
          <button
            key={c}
            role="tab"
            aria-selected={c === active}
            className={c === active ? 'chart-tab on' : 'chart-tab'}
            onClick={() => { setCrop(c); setHover(null); }}
          >
            {tCrop(c)}
          </button>
        ))}
      </div>

      <div className="chart-stats">
        <div><span>{t('tr.current')}</span><b>₹{last.toFixed(2)}</b></div>
        <div>
          <span>{t('tr.change', { n: points.length })}</span>
          <b className={change >= 0 ? 'up' : 'down'}>{change >= 0 ? '+' : ''}{change.toFixed(1)}%</b>
        </div>
        <div><span>{t('tr.high')}</span><b>₹{hi.toFixed(2)}</b></div>
        <div><span>{t('tr.low')}</span><b>₹{lo.toFixed(2)}</b></div>
      </div>

      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="chart-svg"
        role="img"
        aria-label={t('tr.aria', { crop: tCrop(active), n: points.length })}
        onMouseMove={move}
        onMouseLeave={() => setHover(null)}
      >
        {ticks.map((t) => (
          <g key={t}>
            <line x1={PAD.left} x2={W - PAD.right} y1={y(t)} y2={y(t)} className="grid" />
            <text x={PAD.left - 8} y={y(t) + 4} textAnchor="end" className="axis">₹{t.toFixed(0)}</text>
          </g>
        ))}
        {xTicks.map((i) => (
          <text key={i} x={x(i)} y={H - 10} textAnchor={i === 0 ? 'start' : i === points.length - 1 ? 'end' : 'middle'} className="axis">
            {shortDate(points[i].date, locale)}
          </text>
        ))}
        <path d={area} className="area" />
        <path d={line} className="line" />
        <circle cx={x(points.length - 1)} cy={y(last)} r="4" className="dot" />
        {h && (
          <g>
            <line x1={x(hover)} x2={x(hover)} y1={PAD.top} y2={H - PAD.bottom} className="cursor" />
            <circle cx={x(hover)} cy={y(h.price)} r="5" className="dot" />
            <g transform={`translate(${Math.min(Math.max(x(hover) - 75, PAD.left), W - PAD.right - 150)},${PAD.top})`}>
              <rect width="150" height="40" rx="6" className="tip" />
              <text x="10" y="17" className="tip-date">{shortDate(h.date, locale)}</text>
              <text x="10" y="33" className="tip-price">{t('tr.tip', { p: h.price.toFixed(2) })}</text>
            </g>
          </g>
        )}
      </svg>
      <p className="chart-note">{t('tr.hint')}</p>
    </div>
  );
}
