import { useEffect, useMemo, useState } from 'react';
import { api, num } from '../api';
import { useLang } from '../i18n/LanguageContext';
import useChartWidth from '../useChartWidth';
import '../priceChart.css';

// Month keys such as "2026-11" for the 12 months ending at the newest price date, oldest first
function lastTwelveMonths(asOf) {
  const now = asOf ? new Date(asOf + 'T00:00:00') : new Date();
  const keys = [];
  for (let i = 11; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    keys.push(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`);
  }
  return keys;
}
const yearBefore = (key) => `${Number(key.slice(0, 4)) - 1}${key.slice(4)}`;

// Shows how the market price of a crop moved over the last 12 months, next to the same
// months a year earlier. Reloads by itself every minute.
// The data comes only from the price_history table (real mandi data once imported).
export default function MarketAnalysis() {
  const { t, tCrop, locale } = useLang();
  const [boxRef, W] = useChartWidth();
  const [crops, setCrops] = useState([]);
  const [crop, setCrop] = useState('');
  const [data, setData] = useState(null);
  const [failed, setFailed] = useState(false);
  const [hover, setHover] = useState(null);

  useEffect(() => {
    api('/prices/crops')
      .then((list) => setCrops(list))
      .catch(() => setFailed(true));
  }, []);
  const active = crop && crops.includes(crop) ? crop : crops[0];

  useEffect(() => {
    if (!active) return undefined;
    let stop = false;
    const load = () =>
      api('/prices/analysis?crop=' + encodeURIComponent(active))
        .then((d) => { if (!stop) { setData(d); setFailed(false); } })
        .catch(() => { if (!stop) setFailed(true); });
    load();
    const timer = setInterval(load, 60000);   // check again every minute
    return () => { stop = true; clearInterval(timer); };
  }, [active]);

  const months = useMemo(() => lastTwelveMonths(data && data.as_of), [data]);
  const byMonth = useMemo(() => {
    const map = {};
    (data ? data.monthly : []).forEach((m) => { map[m.month] = num(m.price); });
    return map;
  }, [data]);

  // What to show instead of the chart, if anything
  let message = '';
  if (failed && !data) message = t('an.fail');
  else if (!data || !data.latest || data.monthly.length < 2) message = t('an.empty');

  // Sizes follow the width of the box, so the chart fits every screen
  const small = W < 520;
  const H = small ? 240 : 300;
  const PAD = { left: small ? 44 : 52, right: 12, top: 16, bottom: 34 };

  let head = null;
  let chart = null;
  if (!message) {
    const now = months.map((k) => byMonth[k]);
    const before = months.map((k) => byMonth[yearBefore(k)]);
    const all = [...now, ...before].filter((v) => v !== undefined);
    const lo = Math.min(...all);
    const hi = Math.max(...all);
    const span = hi - lo || 1;
    const yMin = lo - span * 0.15;
    const yMax = hi + span * 0.15;
    const x = (i) => PAD.left + (i * (W - PAD.left - PAD.right)) / 11;
    const y = (v) => PAD.top + ((yMax - v) * (H - PAD.top - PAD.bottom)) / (yMax - yMin);
    const ticks = [0, 1, 2, 3].map((k) => yMin + ((yMax - yMin) * k) / 3);

    // A line that skips months without data
    const path = (series) => {
      let d = ''; let pen = false;
      series.forEach((v, i) => {
        if (v === undefined) { pen = false; return; }
        d += `${pen ? 'L' : 'M'}${x(i).toFixed(1)},${y(v).toFixed(1)} `;
        pen = true;
      });
      return d.trim();
    };

    const monthName = (key) =>
      new Date(Number(key.slice(0, 4)), Number(key.slice(5)) - 1, 1).toLocaleDateString(locale, { month: 'short' });

    const latest = num(data.latest.price);
    const change = data.avg30 && data.avg30_last_year
      ? ((num(data.avg30) - num(data.avg30_last_year)) / num(data.avg30_last_year)) * 100
      : null;

    const move = (e) => {
      const box = e.currentTarget.getBoundingClientRect();
      const px = ((e.clientX - box.left) / box.width) * W;
      const i = Math.round(((px - PAD.left) / (W - PAD.left - PAD.right)) * 11);
      setHover(Math.min(Math.max(i, 0), 11));
    };
    const tipW = 160;

    head = (
      <>
        <div className="chart-tabs" role="tablist" aria-label={t('tr.pick')}>
          {crops.map((c) => (
            <button
              key={c}
              role="tab"
              aria-selected={c === active}
              className={c === active ? 'chart-tab on' : 'chart-tab'}
              onClick={() => { setCrop(c); setData(null); setHover(null); }}
            >
              {tCrop(c)}
            </button>
          ))}
        </div>

        <div className="chart-stats five">
          <div><span>{t('an.current')}</span><b>₹{latest.toFixed(2)}</b></div>
          <div><span>{t('an.avg30')}</span><b>₹{data.avg30 ? num(data.avg30).toFixed(2) : '-'}</b></div>
          <div>
            <span>{t('an.vsLast')}</span>
            {change === null ? <b>-</b> : (
              <b className={change >= 0 ? 'up' : 'down'}>{change >= 0 ? '+' : ''}{change.toFixed(1)}%</b>
            )}
          </div>
          <div><span>{t('an.high')}</span><b>₹{num(data.high12).toFixed(2)}</b></div>
          <div><span>{t('an.low')}</span><b>₹{num(data.low12).toFixed(2)}</b></div>
        </div>

        <p className="chart-title">{t('an.monthly')}</p>
        <div className="chart-legend">
          <span><i className="swatch now" />{t('an.thisYear')}</span>
          <span><i className="swatch before" />{t('an.lastYear')}</span>
        </div>
      </>
    );

    chart = (
      <svg
        width={W}
        height={H}
        viewBox={`0 0 ${W} ${H}`}
        className="chart-svg"
        role="img"
        aria-label={`${tCrop(active)}: ${t('an.monthly')}`}
        onMouseMove={move}
        onMouseLeave={() => setHover(null)}
      >
        {ticks.map((v) => (
          <g key={v}>
            <line x1={PAD.left} x2={W - PAD.right} y1={y(v)} y2={y(v)} className="grid" />
            <text x={PAD.left - 6} y={y(v) + 4} textAnchor="end" className="axis">₹{v.toFixed(0)}</text>
          </g>
        ))}
        {months.map((k, i) => (small && i % 2 === 1 ? null : (
          <text key={k} x={x(i)} y={H - 10} textAnchor="middle" className="axis">{monthName(k)}</text>
        )))}
        <path d={path(before)} className="line before" />
        <path d={path(now)} className="line" />
        {now.map((v, i) => v !== undefined && <circle key={i} cx={x(i)} cy={y(v)} r="3" className="dot small" />)}
        {hover !== null && (
          <g>
            <line x1={x(hover)} x2={x(hover)} y1={PAD.top} y2={H - PAD.bottom} className="cursor" />
            <g transform={`translate(${Math.min(Math.max(x(hover) - tipW / 2, PAD.left), W - PAD.right - tipW)},${PAD.top})`}>
              <rect width={tipW} height="58" rx="6" className="tip" />
              <text x="10" y="17" className="tip-date">{monthName(months[hover])} {months[hover].slice(0, 4)}</text>
              <text x="10" y="35" className="tip-price">{now[hover] !== undefined ? t('tr.tip', { p: now[hover].toFixed(2) }) : '-'}</text>
              <text x="10" y="51" className="tip-date">
                {monthName(months[hover])} {yearBefore(months[hover]).slice(0, 4)}: {before[hover] !== undefined ? `₹${before[hover].toFixed(2)}` : '-'}
              </text>
            </g>
          </g>
        )}
      </svg>
    );
  }

  return (
    <div className="price-chart">
      {message ? <p className="empty">{message}</p> : head}
      {/* This box always exists, so its width can be measured */}
      <div ref={boxRef} className="chart-box">{chart}</div>
      {!message && (
        <p className={data.is_sample ? 'chart-note sample' : 'chart-note'}>
          {data.is_sample ? t('an.sample') : t('an.real')} {t('an.asof', { date: data.as_of })}
        </p>
      )}
    </div>
  );
}
