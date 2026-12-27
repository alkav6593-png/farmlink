import { useState } from 'react';
import { useLang } from '../i18n/LanguageContext';
import { mspData, mspSeasons } from '../mspData';
import useChartWidth from '../useChartWidth';
import '../priceChart.css';

// Bar chart of the official support price (MSP) of one crop over the last seasons
export default function MspHistory() {
  const { t, tCrop, locale } = useLang();
  const [boxRef, W] = useChartWidth();
  const [slug, setSlug] = useState(mspData[0].slug);
  const crop = mspData.find((c) => c.slug === slug);

  // Sizes follow the width of the box, so the chart fits every screen
  const small = W < 520;
  const H = small ? 240 : 280;
  const PAD = { left: small ? 48 : 56, right: 12, top: 16, bottom: 34 };

  const max = Math.max(...crop.values);
  const min = Math.min(...crop.values);
  const top = max * 1.08;
  const bottom = Math.max(0, min * 0.7);
  const slot = (W - PAD.left - PAD.right) / crop.values.length;
  const barW = Math.min(90, slot * 0.55);
  const y = (v) => PAD.top + ((top - v) * (H - PAD.top - PAD.bottom)) / (top - bottom);
  const ticks = [0, 1, 2, 3].map((k) => bottom + ((top - bottom) * k) / 3);
  const fmt = (v) => v.toLocaleString(locale);

  const first = crop.values[0];
  const last = crop.values[crop.values.length - 1];
  const change = ((last - first) / first) * 100;

  return (
    <div className="price-chart">
      <div className="chart-tabs" role="tablist" aria-label={t('tr.pick')}>
        {mspData.map((c) => (
          <button
            key={c.slug}
            role="tab"
            aria-selected={c.slug === slug}
            className={c.slug === slug ? 'chart-tab on' : 'chart-tab'}
            onClick={() => setSlug(c.slug)}
          >
            {c.note === 'paddy' ? t('msp.paddy') : tCrop(c.name)}
          </button>
        ))}
      </div>

      <div className="chart-stats">
        <div><span>{mspSeasons[mspSeasons.length - 1]}</span><b>₹{fmt(last)}</b></div>
        <div><span>{mspSeasons[0]}</span><b>₹{fmt(first)}</b></div>
        <div>
          <span>{t('msp.change', { season: mspSeasons[0] })}</span>
          <b className="up">+{change.toFixed(1)}%</b>
        </div>
        <div><span>{t('msp.season')}</span><b>{crop.slug === 'wheat' || crop.slug === 'chickpea' ? 'Rabi' : 'Kharif'}</b></div>
      </div>

      <p className="chart-title">{t('msp.perQ')}</p>
      <div ref={boxRef} className="chart-box">
        <svg
          width={W}
          height={H}
          viewBox={`0 0 ${W} ${H}`}
          className="chart-svg"
          role="img"
          aria-label={`${tCrop(crop.name)}: ${t('msp.perQ')}`}
        >
          {ticks.map((v) => (
            <g key={v}>
              <line x1={PAD.left} x2={W - PAD.right} y1={y(v)} y2={y(v)} className="grid" />
              <text x={PAD.left - 6} y={y(v) + 4} textAnchor="end" className="axis">{fmt(Math.round(v))}</text>
            </g>
          ))}
          {crop.values.map((v, i) => {
            const cx = PAD.left + slot * i + slot / 2;
            return (
              <g key={mspSeasons[i]}>
                <rect x={cx - barW / 2} y={y(v)} width={barW} height={H - PAD.bottom - y(v)} rx="3" className="bar" />
                <text x={cx} y={y(v) - 6} textAnchor="middle" className="bar-value">{fmt(v)}</text>
                <text x={cx} y={H - 10} textAnchor="middle" className="axis">{mspSeasons[i]}</text>
              </g>
            );
          })}
        </svg>
      </div>
      <p className="chart-note">{t('msp.none')} {t('msp.source')}</p>
    </div>
  );
}
