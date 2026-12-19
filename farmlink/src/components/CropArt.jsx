import { useState } from 'react';

// Shows the photo /crops/<slug>.jpg if you added one to the "public/crops" folder.
// If the photo is missing, it shows a drawn picture of the crop instead.

const BG = {
  wheat: '#F3E9C6',
  rice: '#E4EFD8',
  soybean: '#E6F0D2',
  chickpea: '#F4E8D2',
  tomato: '#F7E1DA',
  onion: '#EEE3EC',
};

// point on a quadratic curve, t from 0 to 1
const q = (p0, p1, p2, t) => [
  (1 - t) * (1 - t) * p0[0] + 2 * (1 - t) * t * p1[0] + t * t * p2[0],
  (1 - t) * (1 - t) * p0[1] + 2 * (1 - t) * t * p1[1] + t * t * p2[1],
];

function Wheat() {
  const Ear = ({ x, y, r }) => (
    <g transform={`translate(${x} ${y}) rotate(${r})`}>
      <line x1="0" y1="0" x2="0" y2="190" stroke="#B08A35" strokeWidth="4" strokeLinecap="round" />
      {[0, 1, 2, 3, 4, 5, 6].map((i) => (
        <g key={i}>
          <ellipse cx="-8" cy={12 + i * 16} rx="6.5" ry="12" fill="#E2B93B" transform={`rotate(-24 -8 ${12 + i * 16})`} />
          <ellipse cx="8" cy={12 + i * 16} rx="6.5" ry="12" fill="#D4A62E" transform={`rotate(24 8 ${12 + i * 16})`} />
          <line x1="-9" y1={6 + i * 16} x2="-17" y2={-18 + i * 16} stroke="#C89B2C" strokeWidth="1.5" />
          <line x1="9" y1={6 + i * 16} x2="17" y2={-18 + i * 16} stroke="#C89B2C" strokeWidth="1.5" />
        </g>
      ))}
      <ellipse cx="0" cy="-4" rx="6" ry="13" fill="#E8C24E" />
      <line x1="0" y1="-14" x2="0" y2="-38" stroke="#C89B2C" strokeWidth="1.5" />
    </g>
  );
  return (
    <>
      <ellipse cx="200" cy="248" rx="270" ry="46" fill="#DCC77F" />
      <path d="M95 240 Q120 190 170 168" stroke="#8FA45A" strokeWidth="9" fill="none" strokeLinecap="round" />
      <path d="M305 240 Q285 195 238 172" stroke="#8FA45A" strokeWidth="9" fill="none" strokeLinecap="round" />
      <Ear x={120} y={52} r={-9} />
      <Ear x={200} y={38} r={0} />
      <Ear x={282} y={52} r={9} />
    </>
  );
}

function Rice() {
  const stems = [
    { p0: [120, 245], p1: [110, 70], p2: [215, 62] },
    { p0: [250, 245], p1: [255, 90], p2: [335, 100] },
  ];
  return (
    <>
      <rect y="205" width="400" height="35" fill="#BFD9E0" />
      <rect y="214" width="400" height="26" fill="#A9CBD6" />
      {[40, 80, 330, 365].map((x, i) => (
        <path key={i} d={`M${x} 215 Q${x + 8} 150 ${x + 38} 128`} stroke="#6FA05A" strokeWidth="7" fill="none" strokeLinecap="round" />
      ))}
      {stems.map((s, k) => (
        <g key={k}>
          <path d={`M${s.p0} Q${s.p1} ${s.p2}`} stroke="#6A9A4E" strokeWidth="5" fill="none" strokeLinecap="round" />
          {Array.from({ length: 13 }).map((_, i) => {
            const t = 0.5 + i * 0.04;
            const [x, y] = q(s.p0, s.p1, s.p2, t);
            const side = i % 2 ? 1 : -1;
            return (
              <ellipse key={i} cx={x + side * 5} cy={y + 8 + (i % 3) * 3} rx="4.5" ry="9" fill={i % 2 ? '#E9DFA6' : '#DCCF86'} transform={`rotate(${side * 18} ${x} ${y})`} />
            );
          })}
        </g>
      ))}
      <path d="M190 245 Q205 170 262 135" stroke="#7DAF62" strokeWidth="7" fill="none" strokeLinecap="round" />
    </>
  );
}

function Soybean() {
  const Leaf = ({ x, y, r }) => (
    <g transform={`translate(${x} ${y}) rotate(${r})`}>
      <ellipse cx="0" cy="-26" rx="17" ry="28" fill="#5E9A47" />
      <ellipse cx="-26" cy="-6" rx="15" ry="25" fill="#6BA94F" transform="rotate(-48 -26 -6)" />
      <ellipse cx="26" cy="-6" rx="15" ry="25" fill="#549040" transform="rotate(48 26 -6)" />
      <line x1="0" y1="0" x2="0" y2="-48" stroke="#437A32" strokeWidth="2" />
    </g>
  );
  return (
    <>
      <ellipse cx="200" cy="250" rx="260" ry="40" fill="#CFDDB0" />
      <Leaf x={62} y={86} r={-12} />
      <Leaf x={340} y={78} r={14} />
      {/* open pod with beans */}
      <g transform="translate(70 160) rotate(-6)">
        <rect x="0" y="0" width="150" height="48" rx="24" fill="#8CB65A" />
        <rect x="8" y="9" width="134" height="30" rx="15" fill="#A8CB74" />
        {[34, 75, 116].map((x) => (
          <circle key={x} cx={x} cy="24" r="14" fill="#E3D58F" />
        ))}
        {[34, 75, 116].map((x) => (
          <circle key={x + 'h'} cx={x - 4} cy="19" r="4" fill="#F1E8B8" />
        ))}
      </g>
      {/* closed pods */}
      <g transform="translate(240 142) rotate(10)">
        <path d="M0 14 Q22 -6 52 8 Q82 -4 112 18 Q92 44 56 34 Q24 46 0 14Z" fill="#6FA350" />
        <path d="M10 16 Q24 4 50 12 Q80 2 100 18" stroke="#8DBE66" strokeWidth="3" fill="none" />
      </g>
      <g transform="translate(262 196) rotate(-4)">
        <path d="M0 14 Q20 -4 48 8 Q76 -2 100 16 Q82 40 50 32 Q22 42 0 14Z" fill="#5F9445" />
      </g>
      {[[40, 222], [160, 226], [196, 214], [230, 228]].map(([x, y], i) => (
        <ellipse key={i} cx={x} cy={y} rx="10" ry="8.5" fill="#E3D58F" />
      ))}
    </>
  );
}

function Chickpea() {
  const rows = [
    [[150, 190], [184, 192], [218, 192], [252, 190]],
    [[134, 168], [168, 170], [202, 169], [236, 170], [270, 168]],
    [[122, 146], [154, 148], [186, 147], [218, 148], [250, 147], [282, 148]],
    [[142, 125], [172, 126], [202, 125], [232, 126], [262, 125]],
    [[164, 104], [194, 104], [224, 104], [254, 105]],
    [[186, 84], [216, 83], [244, 84]],
  ];
  const shades = ['#D9B676', '#CDA763', '#E0C284'];
  let n = 0;
  return (
    <>
      <ellipse cx="200" cy="230" rx="190" ry="26" fill="#E4D2AE" />
      <path d="M52 215 Q70 150 120 120" stroke="#7EA55A" strokeWidth="5" fill="none" strokeLinecap="round" />
      {[[70, 175, -30], [88, 148, 10], [104, 128, -50], [60, 200, 20]].map(([x, y, r], i) => (
        <ellipse key={i} cx={x} cy={y} rx="12" ry="19" fill="#74A152" transform={`rotate(${r} ${x} ${y})`} />
      ))}
      {rows.map((row, ri) =>
        row.map(([x, y], i) => {
          const s = shades[n++ % 3];
          return (
            <g key={`${ri}-${i}`}>
              <circle cx={x} cy={y} r="17" fill={s} />
              <path d={`M${x - 11} ${y - 12} q-2 -8 5 -9`} stroke="#B58F4E" strokeWidth="2.4" fill="none" strokeLinecap="round" />
              <circle cx={x + 5} cy={y - 5} r="4" fill="#F0DDB0" opacity="0.8" />
            </g>
          );
        })
      )}
      <circle cx="318" cy="205" r="16" fill="#D9B676" />
      <circle cx="342" cy="214" r="16" fill="#CDA763" />
      <circle cx="108" cy="214" r="15" fill="#E0C284" />
    </>
  );
}

function Tomato() {
  const T = ({ x, y, r }) => (
    <g>
      <circle cx={x} cy={y} r={r} fill="#D63C2B" />
      <circle cx={x} cy={y} r={r} fill="url(#tomShade)" />
      <ellipse cx={x - r * 0.35} cy={y - r * 0.4} rx={r * 0.22} ry={r * 0.12} fill="#F28C7C" transform={`rotate(-30 ${x - r * 0.35} ${y - r * 0.4})`} />
      <g transform={`translate(${x} ${y - r * 0.82})`} fill="#3E7D32">
        {[0, 72, 144, 216, 288].map((a) => (
          <ellipse key={a} cx="0" cy="-8" rx="4.5" ry="12" transform={`rotate(${a + 20})`} />
        ))}
        <rect x="-2" y="-18" width="4" height="12" fill="#2F6226" />
      </g>
    </g>
  );
  return (
    <>
      <defs>
        <radialGradient id="tomShade" cx="0.35" cy="0.3" r="0.9">
          <stop offset="0" stopColor="#ffffff" stopOpacity="0.08" />
          <stop offset="1" stopColor="#7A1209" stopOpacity="0.35" />
        </radialGradient>
      </defs>
      <ellipse cx="200" cy="250" rx="250" ry="38" fill="#E8C9BE" />
      <path d="M30 70 Q150 30 260 62 T390 52" stroke="#4E8A3C" strokeWidth="7" fill="none" strokeLinecap="round" />
      {[[70, 56], [180, 50], [310, 66]].map(([x, y], i) => (
        <ellipse key={i} cx={x} cy={y} rx="14" ry="26" fill="#5B9A47" transform={`rotate(${i % 2 ? 50 : -50} ${x} ${y})`} />
      ))}
      <T x={118} y={152} r={52} />
      <T x={236} y={166} r={58} />
      <T x={330} y={150} r={38} />
    </>
  );
}

function Onion() {
  const Bulb = ({ x, y, s, c1, c2 }) => (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <path d="M0 -62 Q10 -34 38 -22 Q62 4 46 38 Q30 64 0 64 Q-30 64 -46 38 Q-62 4 -38 -22 Q-10 -34 0 -62Z" fill={c1} />
      <path d="M0 -58 Q-18 -2 -2 62" stroke={c2} strokeWidth="3" fill="none" />
      <path d="M0 -58 Q24 2 14 60" stroke={c2} strokeWidth="3" fill="none" />
      <path d="M-4 -58 Q-34 -6 -28 46" stroke={c2} strokeWidth="2.5" fill="none" />
      <path d="M0 -62 Q-4 -80 6 -92" stroke="#B89A64" strokeWidth="5" fill="none" strokeLinecap="round" />
      {[-14, -6, 2, 10, 18].map((rx) => (
        <line key={rx} x1={rx} y1="62" x2={rx * 1.5} y2="76" stroke="#E7DCC4" strokeWidth="2" strokeLinecap="round" />
      ))}
    </g>
  );
  return (
    <>
      <ellipse cx="200" cy="250" rx="250" ry="38" fill="#DCCBD9" />
      <Bulb x={120} y={150} s={1.05} c1="#9B3F7C" c2="#C77BA6" />
      <Bulb x={238} y={160} s={1.2} c1="#A8487F" c2="#D08BB0" />
      {/* cut half */}
      <g transform="translate(335 178)">
        <ellipse cx="0" cy="0" rx="44" ry="50" fill="#F4ECF3" stroke="#A8487F" strokeWidth="5" />
        <ellipse cx="0" cy="0" rx="32" ry="38" fill="none" stroke="#D6A9C8" strokeWidth="3" />
        <ellipse cx="0" cy="0" rx="21" ry="26" fill="none" stroke="#D6A9C8" strokeWidth="3" />
        <ellipse cx="0" cy="0" rx="10" ry="13" fill="none" stroke="#D6A9C8" strokeWidth="3" />
      </g>
    </>
  );
}

const art = { wheat: Wheat, rice: Rice, soybean: Soybean, chickpea: Chickpea, tomato: Tomato, onion: Onion };

export default function CropArt({ slug, name }) {
  const [noPhoto, setNoPhoto] = useState(false);
  const Art = art[slug];

  if (!noPhoto) {
    return (
      <img
        className="crop-photo-img"
        src={`/crops/${slug}.jpg`}
        alt={name}
        loading="lazy"
        onError={() => setNoPhoto(true)}
      />
    );
  }

  return (
    <svg className="crop-art" viewBox="0 0 400 240" role="img" aria-label={name} preserveAspectRatio="xMidYMid slice">
      <rect width="400" height="240" fill={BG[slug] || '#EEF2EE'} />
      {Art && <Art />}
    </svg>
  );
}
