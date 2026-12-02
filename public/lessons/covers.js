"use strict";
// The lessons' cover art, shared by the library (/lessons) and the teacher's public page (/faiza): a small drawing of what
// each lesson does, keyed by its theme, and the background each theme's cover sits on. A card gets class "t-<theme>"
// and a ".cover" box holding COVERS[theme].
(() => {
  if (document.getElementById("covers-css")) return;
  const css = `
.t-lab .cover { background: linear-gradient(135deg, #e6f6f3, #c7ebe5); }
.t-paper .cover { background: #f6eedf; }
.t-night .cover { background: radial-gradient(120% 120% at 80% 0%, #24386e, #14244d 45%, #0b1530); }
.t-blueprint .cover { background: #1f4f8f; }
.t-sadu .cover { background: #f1e6d3; }
.t-robot .cover { background: #e3ecec; }
.t-puzzle .cover { background: #f4ead9; }
.t-vault .cover { background: linear-gradient(160deg, #24394c, #1a2a39 55%, #142130); }
.t-bridge .cover { background: linear-gradient(180deg, #f3efe8 0 70%, #cfe0f2 70%); }
.t-circuit .cover { background: linear-gradient(160deg, #123a2e, #0f2f26 55%, #0b241d); }
.t-pearl .cover { background: linear-gradient(180deg, #cfe9f5 0 42%, #0f4c6b 42%, #072a3c); }
.t-river .cover { background: linear-gradient(180deg, #c9dca6 0 34%, #cfe8fb 34% 72%, #ead9a8 72%); }
.t-tent .cover { background: linear-gradient(180deg, #f39a63 0, #f7c58a 70%, #e8c98e 70%); }
.t-gps .cover { background: linear-gradient(160deg, #20242c, #2b3140); }
.t-mosaic .cover { background: linear-gradient(145deg, #2a183b, #4c265c 58%, #d97706); }
.t-radar .cover { background: linear-gradient(160deg, #07131e, #0d2638 65%, #0f3a4a); }
.t-eid .cover { background: linear-gradient(170deg, #1a1f4d, #14183a 55%, #0d1029); }
.t-fountain .cover { background: linear-gradient(180deg, #22275e 0, #7d4373 62%, #d9785e 78%, #123a5c 78%); }
.t-shop .cover { background: linear-gradient(160deg, #1f5c55, #17463f 60%, #12352f); }
.t-airport .cover { background: radial-gradient(120% 120% at 90% 0%, #24406f, #14213d 55%, #0c1528); }
.t-rail .cover { background: linear-gradient(160deg, #3b2a1e, #22303f 60%, #121c27); }
.t-farm .cover { background: linear-gradient(160deg, #2f5d3a, #1e3d27 60%, #132a1b); }
.t-launch .cover { background: radial-gradient(120% 120% at 85% 0%, #2a3f73, #13203d 55%, #0a1226); }
.t-factory .cover { background: radial-gradient(120% 120% at 85% 0%, #1d6b7a, #0f4c5c 55%, #08303a); }
.t-stadium .cover { background: radial-gradient(120% 120% at 85% 0%, #2f8a4c, #14532d 55%, #0b3019); }
.t-equip .cover { background: radial-gradient(120% 120% at 85% 0%, #334155, #1f2937 55%, #0b1220); }
.t-pool .cover { background: radial-gradient(120% 120% at 85% 0%, #0e7490, #155e75 55%, #082f3a); }
.t-reserve .cover { background: radial-gradient(120% 120% at 85% 0%, #9a3412, #431407 55%, #1c0a03); }
.t-road .cover { background: radial-gradient(120% 120% at 85% 0%, #6d28d9, #2e1065 55%, #1a0638); }
.t-bus .cover { background: radial-gradient(120% 120% at 85% 0%, #0e7490, #164e63 55%, #082f3a); }
.t-phone .cover { background: radial-gradient(120% 120% at 85% 0%, #047857, #064e3b 55%, #022c22); }
.t-detective .cover { background: radial-gradient(120% 120% at 85% 0%, #57534e, #292524 55%, #1c1917); }
.t-scale .cover { background: radial-gradient(120% 120% at 85% 0%, #a16207, #422006 55%, #1c0f02); }
.t-fabric .cover { background: radial-gradient(120% 120% at 85% 0%, #be185d, #500724 55%, #2a0414); }
.t-crossroads .cover { background: radial-gradient(120% 120% at 85% 0%, #0f766e, #134e4a 55%, #042f2e); }
.t-railway .cover { background: radial-gradient(120% 120% at 85% 0%, #475569, #1e293b 55%, #0f172a); }
.t-scaffold .cover { background: radial-gradient(120% 120% at 85% 0%, #c2410c, #7c2d12 55%, #431407); }
.t-mountainroad .cover { background: radial-gradient(120% 120% at 85% 0%, #0e7490, #164e63 55%, #082f3a); }
.t-phoneplan .cover { background: radial-gradient(120% 120% at 85% 0%, #6d28d9, #4c1d95 55%, #2e1065); }
.t-workshop .cover { background: radial-gradient(120% 120% at 85% 0%, #15803d, #14532d 55%, #052e16); }
.t-kitchen .cover { background: radial-gradient(120% 120% at 85% 0%, #0f766e, #134e4a 55%, #042f2e); }
.t-glasstable .cover { background: radial-gradient(120% 120% at 85% 0%, #4f46e5, #312e81 55%, #1e1b4b); }
.t-lifeguard .cover { background: radial-gradient(120% 120% at 85% 0%, #0369a1, #0c4a6e 55%, #082f49); }
.t-sale .cover { background: radial-gradient(120% 120% at 85% 0%, #be185d, #831843 55%, #500724); }
.t-threads .cover { background: radial-gradient(120% 120% at 85% 0%, #b45309, #78350f 55%, #451a03); }
.t-garage .cover { background: radial-gradient(120% 120% at 85% 0%, #0f766e, #134e4a 55%, #042f2e); }
.t-honey .cover { background: radial-gradient(120% 120% at 85% 0%, #a16207, #713f12 55%, #422006); }
.t-court .cover { background: radial-gradient(120% 120% at 85% 0%, #c2410c, #7c2d12 55%, #431407); }
.t-tools .cover { background: radial-gradient(120% 120% at 85% 0%, #4338ca, #312e81 55%, #1e1b4b); }
.t-board .cover { background: radial-gradient(120% 120% at 85% 0%, #0369a1, #075985 55%, #0c2a3e); }
.t-gem .cover { background: radial-gradient(120% 120% at 85% 0%, #6d28d9, #4c1d95 55%, #2e1065); }
.t-juice .cover { background: radial-gradient(120% 120% at 85% 0%, #0f766e, #134e4a 55%, #042f2e); }
.t-exchange .cover { background: radial-gradient(120% 120% at 85% 0%, #1e40af, #1e3a8a 55%, #0b1640); }
.t-clock .cover { background: radial-gradient(120% 120% at 85% 0%, #92400e, #78350f 55%, #2a1306); }
.t-blocks .cover { background: radial-gradient(120% 120% at 85% 0%, #4338ca, #312e81 55%, #110f33); }
.t-golden .cover { background: radial-gradient(120% 120% at 85% 0%, #047857, #064e3b 55%, #021c15); }
.t-studio .cover { background: radial-gradient(120% 120% at 85% 0%, #7e22ce, #581c87 55%, #1e0a30); }
.t-park .cover { background: radial-gradient(120% 120% at 85% 0%, #ea580c, #9a3412 55%, #2a0f05); }
.t-oasis .cover { background: radial-gradient(120% 120% at 85% 0%, #15803d, #14532d 55%, #05160b); }
.t-highway .cover { background: radial-gradient(120% 120% at 85% 0%, #0f766e, #134e4a 55%, #041615); }
.t-gift .cover { background: radial-gradient(120% 120% at 85% 0%, #be185d, #831843 55%, #22040f); }
.t-patrol .cover { background: radial-gradient(120% 120% at 85% 0%, #1d4ed8, #1e3a8a 55%, #050d24); }
.t-seesaw .cover { background: radial-gradient(120% 120% at 85% 0%, #4d7c0f, #365314 55%, #0d1604); }
.t-campaign .cover { background: radial-gradient(120% 120% at 85% 0%, #6d28d9, #4c1d95 55%, #12062b); }
.t-carpark .cover { background: radial-gradient(120% 120% at 85% 0%, #0e7490, #164e63 55%, #04161c); }
.t-parade .cover { background: radial-gradient(120% 120% at 85% 0%, #15803d, #14532d 55%, #04140a); }
.t-windfarm .cover { background: radial-gradient(120% 120% at 85% 0%, #0369a1, #0c4a6e 55%, #03131f); }
.t-beach .cover { background: radial-gradient(120% 120% at 85% 0%, #b45309, #78350f 55%, #1c0d02); }
.t-mashrabiya .cover { background: radial-gradient(120% 120% at 85% 0%, #7e22ce, #4c1d95 55%, #13062a); }
.t-darkroom .cover { background: radial-gradient(120% 120% at 85% 0%, #b91c1c, #7f1d1d 55%, #1a0505); }
.t-scouts .cover { background: radial-gradient(120% 120% at 85% 0%, #3f6212, #365314 55%, #111a05); }
.t-track .cover { background: radial-gradient(120% 120% at 85% 0%, #c2410c, #9a3412 55%, #1c0a03); }
.t-mail .cover { background: radial-gradient(120% 120% at 85% 0%, #0369a1, #075985 55%, #03141f); }
.t-swing .cover { background: radial-gradient(120% 120% at 85% 0%, #7c3aed, #5b21b6 55%, #160a2e); }
.t-pegs .cover { background: radial-gradient(120% 120% at 85% 0%, #0f766e, #115e59 55%, #04201d); }
.t-dominoes .cover { background: radial-gradient(120% 120% at 85% 0%, #b45309, #78350f 55%, #1c1005); }
.t-wheel .cover { background: radial-gradient(120% 120% at 85% 0%, #be185d, #831843 55%, #1f0612); }
.t-hoop .cover { background: radial-gradient(120% 120% at 85% 0%, #7c3aed, #5b21b6 55%, #13072b); }
.t-arch .cover { background: radial-gradient(120% 120% at 85% 0%, #c2410c, #9a3412 55%, #1f0b03); }
.t-chain .cover { background: radial-gradient(120% 120% at 85% 0%, #0e7490, #155e75 55%, #04161c); }
.t-camera .cover { background: radial-gradient(120% 120% at 85% 0%, #be123c, #9f1239 55%, #1f050b); }
.t-cake .cover { background: radial-gradient(120% 120% at 85% 0%, #a16207, #854d0e 55%, #1c1003); }
.t-tower .cover { background: radial-gradient(120% 120% at 85% 0%, #4338ca, #3730a3 55%, #0c0a24); }
.t-tailor .cover { background: radial-gradient(120% 120% at 85% 0%, #0f766e, #134e4a 55%, #042f2e); }
.t-photo .cover { background: radial-gradient(120% 120% at 85% 0%, #7e22ce, #581c87 55%, #1e0a2e); }
.t-spinner .cover { background: radial-gradient(120% 120% at 85% 0%, #be123c, #881337 55%, #2a0610); }
.t-slips .cover { background: radial-gradient(120% 120% at 85% 0%, #1d4ed8, #1e3a8a 55%, #0a1230); }
.t-camels .cover { background: radial-gradient(120% 120% at 85% 0%, #c2410c, #7c2d12 55%, #1f0a03); }
.t-parasail .cover { background: radial-gradient(120% 120% at 85% 0%, #0284c7, #075985 55%, #082f49); }
.t-sundial .cover { background: radial-gradient(120% 120% at 85% 0%, #ca8a04, #854d0e 55%, #2a1a04); }
.t-mars .cover { background: radial-gradient(120% 120% at 85% 0%, #dc2626, #7f1d1d 55%, #1f0606); }
.t-bubbles .cover { background: radial-gradient(120% 120% at 85% 0%, #0d9488, #134e4a 55%, #042f2e); }
.t-bicycle .cover { background: radial-gradient(120% 120% at 85% 0%, #65a30d, #365314 55%, #1a2e05); }
.t-waves .cover { background: radial-gradient(120% 120% at 85% 0%, #6366f1, #312e81 55%, #1e1b4b); }
.t-books .cover { background: radial-gradient(120% 120% at 85% 0%, #0891b2, #164e63 55%, #083344); }
.t-ferris .cover { background: radial-gradient(120% 120% at 85% 0%, #c026d3, #701a75 55%, #2e0531); }
.t-meter .cover { background: radial-gradient(120% 120% at 85% 0%, #16a34a, #14532d 55%, #052e16); }
.t-clinic .cover { background: radial-gradient(120% 120% at 85% 0%, #e11d48, #881337 55%, #3f0712); }
.t-coupon .cover { background: radial-gradient(120% 120% at 85% 0%, #ea580c, #7c2d12 55%, #2a0f05); }
.t-fishing .cover { background: radial-gradient(120% 120% at 85% 0%, #0d9488, #134e4a 55%, #042f2e); }
.t-press .cover { background: radial-gradient(120% 120% at 85% 0%, #475569, #1e293b 55%, #0b1120); }
.t-library .cover { background: radial-gradient(120% 120% at 85% 0%, #a16207, #713f12 55%, #2b1806); }
.t-tickets .cover { background: radial-gradient(120% 120% at 85% 0%, #9333ea, #581c87 55%, #200733); }
.t-hive .cover { background: radial-gradient(120% 120% at 85% 0%, #d97706, #92400e 55%, #2a1503); }
.t-petri .cover { background: radial-gradient(120% 120% at 85% 0%, #0d9488, #115e59 55%, #042f2e); }
.t-quake .cover { background: radial-gradient(120% 120% at 85% 0%, #78716c, #44403c 55%, #0c0a09); }
.t-ph .cover { background: radial-gradient(120% 120% at 85% 0%, #7c3aed, #4c1d95 55%, #1e0b3d); }
.t-tornado .cover { background: radial-gradient(120% 120% at 85% 0%, #475569, #1e293b 55%, #020617); }
.t-radio .cover { background: radial-gradient(120% 120% at 85% 0%, #be123c, #881337 55%, #2a0612); }
.t-lamp .cover { background: radial-gradient(120% 120% at 85% 0%, #ca8a04, #713f12 55%, #1f1405); }
.t-sprinkler .cover { background: radial-gradient(120% 120% at 85% 0%, #16a34a, #14532d 55%, #05200f); }
.t-dish .cover { background: radial-gradient(120% 120% at 85% 0%, #4f46e5, #312e81 55%, #0d0b2a); }
.t-orbit .cover { background: radial-gradient(120% 120% at 85% 0%, #7c3aed, #3b0764 55%, #12031f); }
.t-lightning .cover { background: radial-gradient(120% 120% at 85% 0%, #0284c7, #1e293b 55%, #020617); }
.t-comet .cover { background: radial-gradient(120% 120% at 85% 0%, #0d9488, #134e4a 55%, #021412); }
.t-pitch .cover { background: radial-gradient(120% 120% at 85% 0%, #16a34a, #166534 55%, #052e16); }
.t-cockpit .cover { background: radial-gradient(120% 120% at 85% 0%, #0ea5e9, #0369a1 55%, #0c1e3a); }
.t-trolley .cover { background: radial-gradient(120% 120% at 85% 0%, #f97316, #c2410c 55%, #3b1405); }
.t-cablecar .cover { background: radial-gradient(120% 120% at 85% 0%, #14b8a6, #0f766e 55%, #062a2a); }
.t-giftbox .cover { background: radial-gradient(120% 120% at 85% 0%, #e11d48, #9f1239 55%, #2a0612); }
.t-atc .cover { background: radial-gradient(120% 120% at 85% 0%, #22c55e, #15803d 55%, #031a0c); }
.t-voltage .cover { background: radial-gradient(120% 120% at 85% 0%, #eab308, #a16207 55%, #1f1503); }
.t-ballot .cover { background: radial-gradient(120% 120% at 85% 0%, #0d9488, #115e59 55%, #04201e); }
.t-motocross .cover { background: radial-gradient(120% 120% at 85% 0%, #ea580c, #9a3412 55%, #1c0d04); }
.t-drugtrial .cover { background: radial-gradient(120% 120% at 85% 0%, #7c3aed, #5b21b6 55%, #160a2e); }
.t-prizewheel .cover { background: radial-gradient(120% 120% at 85% 0%, #db2777, #9d174d 55%, #2a0716); }
.t-datefactory .cover { background: radial-gradient(120% 120% at 85% 0%, #b45f2b, #7c3a14 55%, #1f0f06); }
.t-volleyball .cover { background: radial-gradient(120% 120% at 85% 0%, #2563eb, #1e3a8a 55%, #060d26); }
.t-polevault .cover { background: radial-gradient(120% 120% at 85% 0%, #0891b2, #155e75 55%, #041b22); }
.t-cateye .cover { background: radial-gradient(120% 120% at 85% 0%, #65a30d, #3f6212 55%, #0d1a03); }
.t-skydive .cover { background: radial-gradient(120% 120% at 85% 0%, #0284c7, #075985 55%, #03131f); }
.t-coaster .cover { background: radial-gradient(120% 120% at 85% 0%, #e11d48, #9f1239 55%, #22040c); }
.t-granite .cover { background: radial-gradient(120% 120% at 85% 0%, #78716c, #44403c 55%, #120f0e); }
.t-balloon .cover { background: radial-gradient(120% 120% at 85% 0%, #ea580c, #9a3412 55%, #1c0a03); }
.cover svg { position: absolute; inset: 0; width: 100%; height: 100%; direction: ltr; }`;
  document.head.insertAdjacentHTML("beforeend", `<style id="covers-css">${css}</style>`);
})();

const COVERS = {
  balloon: `<svg viewBox="0 0 300 150" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <rect width="300" height="150" fill="#1c0a03"/>
    <path d="M150 14 C112 14 96 44 104 70 C110 88 132 100 140 112 H160 C168 100 190 88 196 70 C204 44 188 14 150 14 Z" fill="#ea580c"/>
    <path d="M150 14 C138 30 134 70 140 112 H160 C166 70 162 30 150 14 Z" fill="#facc15"/>
    <path d="M140 112 L142 124 M160 112 L158 124" stroke="#fdba74" stroke-width="2"/><rect x="140" y="124" width="20" height="14" rx="2" fill="#9a3412"/>
    <path d="M226 60 V130" stroke="#fdba74" stroke-width="2" stroke-dasharray="4 5"/><rect x="221" y="128" width="10" height="4" fill="#fdba74"/>
  </svg>`,
  granite: `<svg viewBox="0 0 300 150" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <rect width="300" height="150" fill="#120f0e"/>
    <path d="M40 130 V40 H80 V48 H120 V64 H160 V88 H200 V120 H240 V130 Z" fill="#f59e0b" fill-opacity=".35" stroke="#fcd34d" stroke-width="2"/>
    <path d="M80 48 V130 M120 64 V130 M160 88 V130 M200 120 V130" stroke="#fcd34d" stroke-width="2"/>
    <path d="M40 40 Q140 40 240 130" fill="none" stroke="#d6d3d1" stroke-width="4"/>
    <line x1="30" y1="130" x2="270" y2="130" stroke="#d6d3d1" stroke-width="2"/>
  </svg>`,
  coaster: `<svg viewBox="0 0 300 150" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <rect width="300" height="150" fill="#22040c"/>
    <path d="M0 130 Q40 130 70 70 T140 40 Q180 40 200 100 T300 60" fill="none" stroke="#e11d48" stroke-width="6"/>
    <path d="M70 70 V150 M140 40 V150 M200 100 V150 M260 70 V150" stroke="#9f1239" stroke-width="3"/>
    <line x1="110" y1="48" x2="170" y2="36" stroke="#38bdf8" stroke-width="3"/><rect x="128" y="30" width="22" height="12" rx="3" fill="#38bdf8" transform="rotate(-8 139 36)"/>
  </svg>`,
  skydive: `<svg viewBox="0 0 300 150" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <rect width="300" height="150" fill="#03131f"/>
    <path d="M90 60 Q150 0 210 60 Z" fill="#f472b6"/><path d="M110 60 Q130 22 150 60 Z M150 60 Q170 22 190 60 Z" fill="#fde047"/>
    <path d="M92 60 L146 112 M208 60 L154 112 M130 60 L148 112 M170 60 L152 112" stroke="#7dd3fc" stroke-width="1.5"/>
    <circle cx="150" cy="112" r="6" fill="#7dd3fc"/><path d="M150 118 V134 M150 124 L140 130 M150 124 L160 130" stroke="#7dd3fc" stroke-width="4" stroke-linecap="round"/>
  </svg>`,
  cateye: `<svg viewBox="0 0 300 150" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <rect width="300" height="150" fill="#0d1a03"/>
    <path d="M40 75 Q100 20 140 75 Q100 130 40 75 Z" fill="#a3e635"/><ellipse cx="90" cy="75" rx="7" ry="40" fill="#0d1a03"/>
    <path d="M160 75 Q200 20 260 75 Q200 130 160 75 Z" fill="#a3e635"/><ellipse cx="210" cy="75" rx="7" ry="40" fill="#0d1a03"/>
    <circle cx="96" cy="60" r="4" fill="#fff"/><circle cx="216" cy="60" r="4" fill="#fff"/>
  </svg>`,
  polevault: `<svg viewBox="0 0 300 150" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <rect width="300" height="150" fill="#041b22"/>
    <rect x="60" y="40" width="6" height="100" fill="#67e8f9"/><rect x="234" y="40" width="6" height="100" fill="#67e8f9"/>
    <rect x="60" y="40" width="180" height="6" fill="#fb923c"/><rect x="96" y="40" width="18" height="6" fill="#fff"/><rect x="150" y="40" width="18" height="6" fill="#fff"/><rect x="204" y="40" width="18" height="6" fill="#fff"/>
    <path d="M40 140 Q120 120 150 28" stroke="#fde68a" stroke-width="4" fill="none"/>
    <circle cx="160" cy="22" r="7" fill="#fb923c"/><path d="M158 28 L178 34 L196 30" stroke="#fb923c" stroke-width="5" fill="none" stroke-linecap="round"/>
  </svg>`,
  volleyball: `<svg viewBox="0 0 300 150" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <rect width="300" height="150" fill="#060d26"/>
    <rect x="20" y="70" width="260" height="34" fill="none" stroke="#93c5fd" stroke-width="2"/>
    <path d="M20 78.5 H280 M20 87 H280 M20 95.5 H280 M46 70 V104 M72 70 V104 M98 70 V104 M124 70 V104 M150 70 V104 M176 70 V104 M202 70 V104 M228 70 V104 M254 70 V104" stroke="#93c5fd" stroke-width="1" opacity=".6"/>
    <rect x="18" y="64" width="264" height="7" fill="#facc15"/><line x1="18" y1="64" x2="18" y2="140" stroke="#facc15" stroke-width="4"/><line x1="282" y1="64" x2="282" y2="140" stroke="#facc15" stroke-width="4"/>
    <circle cx="190" cy="36" r="20" fill="#facc15"/><path d="M172 30 Q190 40 208 30 M178 50 Q186 30 200 18 M186 56 Q200 38 208 44" stroke="#2563eb" stroke-width="3" fill="none"/>
  </svg>`,
  datefactory: `<svg viewBox="0 0 300 150" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <rect width="300" height="150" fill="#1f0f06"/>
    <path d="M20 132 C90 132 110 30 150 30 S210 132 280 132 Z" fill="#7c3a14"/>
    <path d="M20 132 C90 132 110 30 150 30 S210 132 280 132" fill="none" stroke="#f5b98a" stroke-width="4"/>
    <line x1="150" y1="30" x2="150" y2="132" stroke="#a3e635" stroke-width="3" stroke-dasharray="6 5"/>
    <ellipse cx="118" cy="112" rx="9" ry="14" fill="#b45f2b"/><ellipse cx="150" cy="104" rx="9" ry="14" fill="#b45f2b"/><ellipse cx="182" cy="112" rx="9" ry="14" fill="#b45f2b"/>
  </svg>`,
  prizewheel: `<svg viewBox="0 0 300 150" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <rect width="300" height="150" fill="#2a0716"/>
    <circle cx="150" cy="80" r="58" fill="#be185d" stroke="#fde047" stroke-width="5"/>
    <path d="M150 80 L150 22 A58 58 0 0 1 200 51 Z M150 80 L208 80 A58 58 0 0 1 179 130 Z M150 80 L121 130 A58 58 0 0 1 92 80 Z M150 80 L100 51 A58 58 0 0 1 150 22 Z" fill="#f472b6"/>
    <path d="M150 80 L200 51 A58 58 0 0 1 208 80 Z" fill="#fde047"/>
    <circle cx="150" cy="80" r="10" fill="#fde047"/><path d="M150 8 l-9 10 h18 Z" fill="#fde047" transform="rotate(180 150 13)"/>
  </svg>`,
  drugtrial: `<svg viewBox="0 0 300 150" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <rect width="300" height="150" fill="#160a2e"/>
    <path d="M132 18 H168 V58 L200 124 Q204 134 192 134 H108 Q96 134 100 124 L132 58 Z" fill="#5b21b6" stroke="#c4b5fd" stroke-width="4" stroke-linejoin="round"/>
    <path d="M118 96 H182 L196 124 Q199 130 192 130 H108 Q101 130 104 124 Z" fill="#86efac"/>
    <rect x="44" y="70" width="44" height="20" rx="10" fill="#7c3aed" transform="rotate(-30 66 80)"/><rect x="66" y="70" width="22" height="20" rx="10" fill="#86efac" transform="rotate(-30 66 80)"/>
    <rect x="214" y="84" width="44" height="20" rx="10" fill="#c4b5fd" transform="rotate(25 236 94)"/>
  </svg>`,
  motocross: `<svg viewBox="0 0 300 150" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <rect width="300" height="150" fill="#1c0d04"/>
    <path d="M0 128 Q75 96 150 118 T300 104 V150 H0 Z" fill="#9a3412"/>
    <circle cx="110" cy="100" r="18" fill="none" stroke="#fdba74" stroke-width="6"/><circle cx="190" cy="100" r="18" fill="none" stroke="#fdba74" stroke-width="6"/>
    <path d="M110 100 L140 70 H170 L190 100 M140 70 L132 58 H120 M158 70 L150 52 H170" stroke="#ea580c" stroke-width="6" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
    <rect x="232" y="22" width="40" height="28" fill="#fff"/><path d="M232 22h10v7h-10zM252 22h10v7h-10zM242 29h10v7h-10zM262 29h10v7h-10zM232 36h10v7h-10zM252 36h10v7h-10zM242 43h10v7h-10zM262 43h10v7h-10z" fill="#1c0d04"/>
  </svg>`,
  ballot: `<svg viewBox="0 0 300 150" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <rect width="300" height="150" fill="#04201e"/>
    <rect x="95" y="60" width="110" height="75" rx="8" fill="#0f766e"/><rect x="130" y="56" width="40" height="8" rx="3" fill="#04201e"/>
    <rect x="132" y="18" width="36" height="46" rx="3" fill="#fdba74" transform="rotate(-8 150 40)"/>
    <path d="M139 38 l7 7 l14 -16" stroke="#04201e" stroke-width="4" fill="none" transform="rotate(-8 150 40)"/>
  </svg>`,
  voltage: `<svg viewBox="0 0 300 150" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <rect width="300" height="150" fill="#1f1503"/>
    <path d="M150 20 L235 140 H65 Z" fill="#eab308" stroke="#1f1503" stroke-width="6" stroke-linejoin="round"/>
    <path d="M158 55 L135 100 H155 L142 130 L172 85 H152 L166 55 Z" fill="#1f1503"/>
  </svg>`,
  atc: `<svg viewBox="0 0 300 150" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <rect width="300" height="150" fill="#031a0c"/>
    <g fill="none" stroke="#15803d" stroke-width="1.5"><circle cx="150" cy="75" r="25"/><circle cx="150" cy="75" r="50"/><circle cx="150" cy="75" r="75"/><path d="M60 75 H240 M150 0 V150"/></g>
    <path d="M150 75 L210 25 A75 75 0 0 1 225 75 Z" fill="#22c55e" opacity=".35"/>
    <circle cx="196" cy="45" r="5" fill="#bef264"/><circle cx="110" cy="105" r="5" fill="#bef264"/>
  </svg>`,
  giftbox: `<svg viewBox="0 0 300 150" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <rect width="300" height="150" fill="#2a0612"/>
    <path d="M95 60 L185 60 L215 40 L125 40 Z" fill="#fda4af"/><path d="M95 60 L185 60 L185 130 L95 130 Z" fill="#e11d48"/><path d="M185 60 L215 40 L215 110 L185 130 Z" fill="#9f1239"/>
    <path d="M140 60 V130 M155 40 L140 60" stroke="#fde047" stroke-width="8"/><path d="M200 50 V120" stroke="#fde047" stroke-width="7"/>
    <path d="M155 40 q-22 -26 -6 -30 q12 2 6 30 q8 -26 22 -22 q10 8 -22 22" fill="#fde047"/>
  </svg>`,
  cablecar: `<svg viewBox="0 0 300 150" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <rect width="300" height="150" fill="#062a2a"/>
    <path d="M0 150 L70 70 L120 110 L190 40 L300 150 Z" fill="#0f766e"/>
    <path d="M10 30 L290 95" stroke="#ccfbf1" stroke-width="3"/>
    <path d="M150 62 V74" stroke="#ccfbf1" stroke-width="2"/><rect x="134" y="74" width="32" height="24" rx="5" fill="#fca5a5"/>
    <rect x="139" y="79" width="9" height="8" fill="#062a2a"/><rect x="152" y="79" width="9" height="8" fill="#062a2a"/>
  </svg>`,
  trolley: `<svg viewBox="0 0 300 150" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <rect width="300" height="150" fill="#3b1405"/>
    <path d="M60 40 H90 L110 105 H220 L238 55 H98" fill="none" stroke="#fdba74" stroke-width="6" stroke-linejoin="round"/>
    <g stroke="#fdba74" stroke-width="2" opacity=".6"><path d="M130 55 V105 M160 55 V105 M190 55 V105 M104 80 H229"/></g>
    <circle cx="125" cy="122" r="9" fill="#fde68a"/><circle cx="205" cy="122" r="9" fill="#fde68a"/>
    <path d="M20 10 L70 38" stroke="#f87171" stroke-width="5"/><path d="M70 38 L55 36 M70 38 L62 25" stroke="#f87171" stroke-width="5" stroke-linecap="round"/>
  </svg>`,
  cockpit: `<svg viewBox="0 0 300 150" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <rect width="300" height="150" fill="#0c1e3a"/>
    <g stroke="#1e3a5f" stroke-width="1"><path d="M0 30 H300 M0 60 H300 M0 90 H300 M0 120 H300 M60 0 V150 M120 0 V150 M180 0 V150 M240 0 V150"/></g>
    <path d="M40 120 L190 50" stroke="#38bdf8" stroke-width="5"/><path d="M190 50 L250 50" stroke="#fbbf24" stroke-width="5"/>
    <path d="M40 120 L250 50" stroke="#f87171" stroke-width="4" stroke-dasharray="9 6"/>
    <path d="M250 50 L233 44 M250 50 L236 60" stroke="#f87171" stroke-width="4" stroke-linecap="round"/>
    <path d="M178 40 l18 10 l-18 10 l4 -10 z" fill="#e0f2fe"/>
  </svg>`,
  pitch: `<svg viewBox="0 0 300 150" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <rect width="300" height="150" fill="#166534"/>
    <g fill="#15803d"><rect x="0" width="40" height="150"/><rect x="80" width="40" height="150"/><rect x="160" width="40" height="150"/><rect x="240" width="40" height="150"/></g>
    <path d="M200 30 H285 V95 H200" fill="none" stroke="#fff" stroke-width="4"/>
    <path d="M50 125 L190 55" stroke="#fef08a" stroke-width="5"/><path d="M190 55 L172 56 M190 55 L180 70" stroke="#fef08a" stroke-width="5" stroke-linecap="round"/>
    <circle cx="44" cy="128" r="9" fill="#fff" stroke="#052e16" stroke-width="2"/>
  </svg>`,
  comet: `<svg viewBox="0 0 300 150" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <rect width="300" height="150" fill="#021412"/>
    <circle cx="150" cy="80" r="14" fill="#fbbf24"/>
    <ellipse cx="135" cy="80" rx="60" ry="34" fill="none" stroke="#5eead4" stroke-width="2.5"/>
    <path d="M300 10 Q120 80 300 150" fill="none" stroke="#99f6e4" stroke-width="2.5" stroke-dasharray="6 5"/>
    <path d="M40 30 L80 52" stroke="#99f6e4" stroke-width="6" stroke-linecap="round" opacity=".5"/><circle cx="84" cy="54" r="6" fill="#fff"/>
  </svg>`,
  lightning: `<svg viewBox="0 0 300 150" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <rect width="300" height="150" fill="#020617"/>
    <path d="M60 20 Q150 95 240 20 M60 130 Q150 55 240 130" fill="none" stroke="#7dd3fc" stroke-width="4"/>
    <path d="M168 10 L150 62 L166 62 L146 112" fill="none" stroke="#fde047" stroke-width="6" stroke-linejoin="round"/>
    <circle cx="150" cy="22" r="6" fill="#0284c7"/><circle cx="150" cy="128" r="6" fill="#0284c7"/>
  </svg>`,
  orbit: `<svg viewBox="0 0 300 150" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <rect width="300" height="150" fill="#12031f"/>
    <ellipse cx="150" cy="75" rx="110" ry="52" fill="none" stroke="#ddd6fe" stroke-width="3"/>
    <circle cx="190" cy="75" r="16" fill="#fbbf24"/>
    <circle cx="70" cy="40" r="9" fill="#7c3aed" stroke="#fff" stroke-width="2"/>
    <g fill="#fff"><circle cx="30" cy="20" r="1.5"/><circle cx="260" cy="130" r="1.5"/><circle cx="240" cy="18" r="1.2"/><circle cx="50" cy="128" r="1.2"/></g>
  </svg>`,
  dish: `<svg viewBox="0 0 300 150" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <rect width="300" height="150" fill="#0d0b2a"/>
    <path d="M70 30 Q150 190 230 30" fill="none" stroke="#c7d2fe" stroke-width="6"/>
    <g stroke="#a5b4fc" stroke-width="2" stroke-dasharray="4 5"><path d="M100 0 V62 L150 70"/><path d="M200 0 V62 L150 70"/><path d="M150 0 V70"/></g>
    <circle cx="150" cy="70" r="7" fill="#4f46e5" stroke="#fff" stroke-width="2"/>
    <path d="M150 110 V145 M130 145 H170" stroke="#c7d2fe" stroke-width="5"/>
  </svg>`,
  sprinkler: `<svg viewBox="0 0 300 150" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <rect width="300" height="150" fill="#14532d"/>
    <rect y="125" width="300" height="25" fill="#16a34a"/>
    <path d="M60 122 Q130 10 230 122" fill="none" stroke="#7dd3fc" stroke-width="4" stroke-dasharray="2 8" stroke-linecap="round"/>
    <path d="M60 122 Q110 50 170 122" fill="none" stroke="#bbf7d0" stroke-width="4" stroke-dasharray="2 8" stroke-linecap="round"/>
    <rect x="52" y="112" width="16" height="14" rx="3" fill="#bbf7d0"/>
  </svg>`,
  lamp: `<svg viewBox="0 0 300 150" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <rect width="300" height="150" fill="#1f1405"/>
    <path d="M90 20 L140 20 L160 60 L70 60 Z" fill="#ca8a04"/>
    <path d="M70 60 L160 60 L230 140 L10 140 Z" fill="#fef08a" opacity=".35"/>
    <rect x="40" y="128" width="170" height="10" fill="#fde047"/>
    <path d="M115 20 v-14 M115 6 h60 v120" fill="none" stroke="#a16207" stroke-width="5"/>
  </svg>`,
  radio: `<svg viewBox="0 0 300 150" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <rect width="300" height="150" fill="#881337"/>
    <rect x="70" y="22" width="40" height="66" rx="20" fill="#fecdd3"/>
    <path d="M58 64 a32 32 0 0 0 64 0" fill="none" stroke="#fecdd3" stroke-width="5"/><path d="M90 96 v26 M72 124 h36" stroke="#fecdd3" stroke-width="5"/>
    <g fill="#fda4af"><rect x="170" y="90" width="12" height="40"/><rect x="190" y="70" width="12" height="60"/><rect x="210" y="45" width="12" height="85"/><rect x="230" y="25" width="12" height="105"/><rect x="250" y="60" width="12" height="70"/></g>
  </svg>`,
  tornado: `<svg viewBox="0 0 300 150" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <rect width="300" height="150" fill="#1e293b"/>
    <g fill="none" stroke="#bae6fd" stroke-width="5" stroke-linecap="round"><path d="M70 22 h120"/><path d="M82 44 h96"/><path d="M96 66 h70"/><path d="M108 88 h46"/><path d="M118 110 h26"/><path d="M126 130 h10"/></g>
    <path d="M200 140 Q 215 60 290 40" fill="none" stroke="#fde68a" stroke-width="4"/>
  </svg>`,
  ph: `<svg viewBox="0 0 300 150" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <rect width="300" height="150" fill="#4c1d95"/>
    <g><rect x="20" y="110" width="37" height="16" fill="#dc2626"/><rect x="57" y="110" width="37" height="16" fill="#f97316"/><rect x="94" y="110" width="37" height="16" fill="#eab308"/><rect x="131" y="110" width="37" height="16" fill="#22c55e"/><rect x="168" y="110" width="37" height="16" fill="#0ea5e9"/><rect x="205" y="110" width="37" height="16" fill="#6366f1"/><rect x="242" y="110" width="37" height="16" fill="#a855f7"/></g>
    <path d="M128 20 h44 v14 h-6 v30 l26 40 h-84 l26 -40 v-30 h-6 z" fill="#ede9fe" opacity=".9"/>
    <path d="M118 90 l18 -26 h28 l18 26 z" fill="#f0abfc"/>
  </svg>`,
  quake: `<svg viewBox="0 0 300 150" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <rect width="300" height="150" fill="#292524"/>
    <path d="M0 75 L60 75 L70 60 L80 92 L90 40 L100 112 L110 25 L120 120 L130 52 L140 96 L150 66 L160 82 L175 75 L300 75" fill="none" stroke="#fca5a5" stroke-width="4" stroke-linejoin="round"/>
    <path d="M200 140 Q 215 60 290 40" fill="none" stroke="#fde68a" stroke-width="4"/>
  </svg>`,
  petri: `<svg viewBox="0 0 300 150" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <rect width="300" height="150" fill="#115e59"/>
    <circle cx="95" cy="78" r="54" fill="#0d9488" stroke="#a7f3d0" stroke-width="4"/>
    <g fill="#a7f3d0"><circle cx="80" cy="64" r="6"/><circle cx="96" cy="70" r="6"/><circle cx="110" cy="88" r="6"/><circle cx="84" cy="92" r="6"/><circle cx="104" cy="58" r="5"/><circle cx="70" cy="80" r="5"/><circle cx="120" cy="72" r="5"/></g>
    <path d="M170 130 Q 230 125 255 90 T 290 12" fill="none" stroke="#a7f3d0" stroke-width="5"/>
  </svg>`,
  hive: `<svg viewBox="0 0 300 150" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <rect width="300" height="150" fill="#92400e"/>
    <g fill="#d97706" stroke="#fde68a" stroke-width="3"><polygon points="60,40 80,28 100,40 100,64 80,76 60,64"/><polygon points="100,64 120,52 140,64 140,88 120,100 100,88"/><polygon points="60,88 80,76 100,88 100,112 80,124 60,112"/><polygon points="140,40 160,28 180,40 180,64 160,76 140,64"/></g>
    <path d="M190 135 Q 230 128 255 95 T 290 10" fill="none" stroke="#fde047" stroke-width="5"/>
    <g><ellipse cx="232" cy="52" rx="13" ry="9" fill="#fbbf24"/><rect x="226" y="44" width="4" height="16" fill="#1c1917"/><rect x="234" y="44" width="4" height="16" fill="#1c1917"/><ellipse cx="228" cy="40" rx="8" ry="5" fill="#fff" opacity=".8"/></g>
  </svg>`,
  tickets: `<svg viewBox="0 0 300 150" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <rect width="300" height="150" fill="#581c87"/>
    <path d="M30 140L270 10" stroke="#d8b4fe" stroke-width="2" stroke-dasharray="6 5"/>
    <g transform="rotate(-12 110 80)"><rect x="60" y="55" width="100" height="50" rx="8" fill="#fde68a"/><circle cx="60" cy="80" r="9" fill="#581c87"/><circle cx="160" cy="80" r="9" fill="#581c87"/><path d="M128 60L128 100" stroke="#581c87" stroke-width="2" stroke-dasharray="4 4"/></g>
    <g transform="rotate(-62 200 70)"><rect x="150" y="45" width="100" height="50" rx="8" fill="#f0abfc"/><circle cx="150" cy="70" r="9" fill="#581c87"/><circle cx="250" cy="70" r="9" fill="#581c87"/></g>
  </svg>`,
  library: `<svg viewBox="0 0 300 150" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <rect width="300" height="150" fill="#713f12"/>
    <g fill="#2b1806"><rect x="0" y="62" width="300" height="8"/><rect x="0" y="132" width="300" height="8"/></g>
    <g><rect x="30" y="20" width="14" height="42" fill="#fde68a"/><rect x="46" y="26" width="12" height="36" fill="#15803d"/><rect x="60" y="18" width="16" height="44" fill="#1d4ed8"/><rect x="78" y="28" width="12" height="34" fill="#be123c"/><rect x="200" y="90" width="14" height="42" fill="#fde68a"/><rect x="216" y="96" width="12" height="36" fill="#1d4ed8"/><rect x="230" y="88" width="16" height="44" fill="#15803d"/></g>
    <g fill="none" stroke="#fde68a" stroke-width="4"><circle cx="150" cy="95" r="18"/><circle cx="110" cy="95" r="18"/></g>
  </svg>`,
  press: `<svg viewBox="0 0 300 150" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <rect width="300" height="150" fill="#1e293b"/>
    <path d="M40 30Q90 140 140 30" fill="none" stroke="#94a3b8" stroke-width="3" stroke-dasharray="6 5"/>
    <path d="M150 50Q190 140 230 50" fill="none" stroke="#fbbf24" stroke-width="5"/>
    <path d="M140 80L165 80M158 73L166 80L158 87" stroke="#fbbf24" stroke-width="3" fill="none"/>
    <rect x="0" y="128" width="300" height="10" fill="#334155"/><g fill="#fbbf24"><circle cx="30" cy="133" r="4"/><circle cx="110" cy="133" r="4"/><circle cx="190" cy="133" r="4"/><circle cx="270" cy="133" r="4"/></g>
  </svg>`,
  fishing: `<svg viewBox="0 0 300 150" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <rect width="300" height="150" fill="#134e4a"/>
    <path d="M0 110Q40 100 75 110T150 110T225 110T300 110L300 150L0 150Z" fill="#042f2e"/>
    <path d="M20 95L60 70L100 45L130 40L160 60L190 75L220 75L250 55L280 62" fill="none" stroke="#fde68a" stroke-width="4" stroke-linejoin="round"/>
    <circle cx="130" cy="40" r="7" fill="#fde68a"/>
    <path d="M195 120Q215 108 235 120Q215 132 195 120ZM235 120L248 112L248 128Z" fill="#5eead4"/>
  </svg>`,
  coupon: `<svg viewBox="0 0 300 150" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <rect width="300" height="150" fill="#7c2d12"/>
    <g fill="none" stroke="#fde68a" stroke-width="5" stroke-linecap="round"><path d="M30 120L90 120M90 95L150 95M150 70L210 70M210 40L270 40"/></g>
    <g fill="#fde68a"><circle cx="30" cy="120" r="6"/><circle cx="90" cy="95" r="6"/><circle cx="150" cy="70" r="6"/><circle cx="210" cy="40" r="6"/></g>
    <g fill="#7c2d12" stroke="#fde68a" stroke-width="3"><circle cx="90" cy="120" r="5"/><circle cx="150" cy="95" r="5"/><circle cx="210" cy="70" r="5"/></g>
  </svg>`,
  clinic: `<svg viewBox="0 0 300 150" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <rect width="300" height="150" fill="#881337"/>
    <path d="M0 90L90 90L105 60L120 120L140 30L158 105L172 90L300 90" fill="none" stroke="#fecdd3" stroke-width="4" stroke-linejoin="round"/>
    <g fill="#fff"><rect x="224" y="20" width="44" height="14" rx="3"/><rect x="239" y="5" width="14" height="44" rx="3"/></g>
  </svg>`,
  meter: `<svg viewBox="0 0 300 150" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <rect width="300" height="150" fill="#14532d"/>
    <rect x="95" y="22" width="110" height="106" rx="14" fill="#052e16" stroke="#86efac" stroke-width="3"/>
    <rect x="110" y="38" width="80" height="26" rx="4" fill="#dcfce7"/>
    <g fill="#14532d" font-family="monospace" font-size="18" font-weight="700"><text x="116" y="57">04250</text></g>
    <path d="M150 112L150 86M150 86A26 26 0 0 1 176 112" fill="none" stroke="#fde047" stroke-width="3"/>
    <path d="M150 112L168 94" stroke="#fde047" stroke-width="4" stroke-linecap="round"/>
    <path d="M40 120L60 90L52 90L70 60" fill="none" stroke="#fde047" stroke-width="5" stroke-linejoin="round"/>
  </svg>`,
  ferris: `<svg viewBox="0 0 300 150" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <rect width="300" height="150" fill="#701a75"/>
    <g stroke="#f5d0fe" stroke-width="2" fill="none"><circle cx="150" cy="68" r="52"/><path d="M150 16L150 120M98 68L202 68M113 31L187 105M187 31L113 105"/></g>
    <path d="M150 68L118 150M150 68L182 150" stroke="#fde68a" stroke-width="4"/>
    <g fill="#fde68a"><circle cx="150" cy="16" r="6"/><circle cx="202" cy="68" r="6"/><circle cx="98" cy="68" r="6"/><circle cx="187" cy="31" r="6"/><circle cx="113" cy="31" r="6"/><circle cx="187" cy="105" r="6"/><circle cx="113" cy="105" r="6"/></g>
  </svg>`,
  books: `<svg viewBox="0 0 300 150" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <rect width="300" height="150" fill="#164e63"/>
    <rect x="215" y="0" width="14" height="150" fill="#0e7490"/>
    <rect x="0" y="132" width="300" height="18" fill="#083344"/>
    <path d="M150 132L215 22" stroke="#fde68a" stroke-width="8" stroke-linecap="round"/>
    <g><rect x="160" y="96" width="9" height="22" fill="#f59e0b" transform="rotate(30 165 107)"/><rect x="172" y="76" width="9" height="22" fill="#be123c" transform="rotate(30 177 87)"/><rect x="184" y="56" width="9" height="22" fill="#cffafe" transform="rotate(30 189 67)"/></g>
    <path d="M215 22A40 40 0 0 0 198 52" fill="none" stroke="#fff" stroke-width="2"/>
  </svg>`,
  waves: `<svg viewBox="0 0 300 150" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <rect width="300" height="150" fill="#312e81"/>
    <path d="M0 75Q18 20 37 75T75 75T112 75T150 75T187 75T225 75T262 75T300 75" fill="none" stroke="#fde68a" stroke-width="4"/>
    <path d="M0 75Q37 45 75 75T150 75T225 75T300 75" fill="none" stroke="#a5b4fc" stroke-width="3" opacity=".8"/>
    <path d="M0 75L300 75" stroke="#e0e7ff" stroke-width="1" opacity=".4"/>
  </svg>`,
  bicycle: `<svg viewBox="0 0 300 150" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <rect width="300" height="150" fill="#365314"/>
    <g fill="none" stroke="#ecfccb" stroke-width="4"><circle cx="80" cy="100" r="34"/><circle cx="220" cy="100" r="34"/><path d="M80 100L135 100L190 55L220 100M135 100L115 55L190 55M110 50L125 50M190 55L185 40L200 40"/></g>
    <circle cx="135" cy="100" r="12" fill="none" stroke="#fde68a" stroke-width="3"/><path d="M135 100L143 86" stroke="#fde68a" stroke-width="4" stroke-linecap="round"/>
  </svg>`,
  bubbles: `<svg viewBox="0 0 300 150" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <rect width="300" height="150" fill="#134e4a"/>
    <rect width="300" height="22" fill="#5eead4" opacity=".35"/>
    <path d="M40 22L60 14L90 14L100 22Z" fill="#e2e8f0"/>
    <ellipse cx="150" cy="95" rx="30" ry="11" fill="#fde68a"/><rect x="146" y="80" width="10" height="8" fill="#fde68a"/>
    <path d="M70 22L150 95L240 128" stroke="#fde68a" stroke-width="2.5" stroke-dasharray="6 4" fill="none"/>
    <path d="M220 132L262 120L270 132Z" fill="#042f2e"/>
    <g fill="none" stroke="#ccfbf1" stroke-width="1.5"><circle cx="120" cy="60" r="4"/><circle cx="128" cy="48" r="3"/><circle cx="122" cy="38" r="2"/></g>
  </svg>`,
  mars: `<svg viewBox="0 0 300 150" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <rect width="300" height="150" fill="#7f1d1d"/>
    <circle cx="150" cy="200" r="150" fill="#b45309" opacity=".55"/>
    <g fill="#451a03" opacity=".55"><ellipse cx="70" cy="110" rx="18" ry="7"/><ellipse cx="230" cy="105" rx="22" ry="8"/><ellipse cx="160" cy="70" rx="14" ry="5"/></g>
    <path d="M70 110L230 105L160 70Z" fill="none" stroke="#fde68a" stroke-width="2.5" stroke-dasharray="6 4"/>
    <circle cx="250" cy="28" r="10" fill="#fdba74"/>
  </svg>`,
  sundial: `<svg viewBox="0 0 300 150" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <rect width="300" height="150" fill="#854d0e"/>
    <circle cx="250" cy="30" r="16" fill="#fde047"/>
    <ellipse cx="140" cy="100" rx="95" ry="32" fill="#fef9c3" opacity=".9"/>
    <g stroke="#854d0e" stroke-width="2" opacity=".6"><path d="M140 100L60 100M140 100L70 84M140 100L90 74M140 100L115 69M140 100L165 69M140 100L190 74M140 100L210 84M140 100L220 100"/></g>
    <path d="M140 100L140 55L168 100Z" fill="#a16207"/>
    <path d="M140 100L92 120" stroke="#2a1a04" stroke-width="6" stroke-linecap="round" opacity=".7"/>
  </svg>`,
  parasail: `<svg viewBox="0 0 300 150" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <rect width="300" height="150" fill="#075985"/>
    <path d="M0 118Q25 110 50 118T100 118T150 118T200 118T250 118T300 118L300 150L0 150Z" fill="#38bdf8" opacity=".5"/>
    <path d="M58 112L96 112L90 122L62 122Z" fill="#e2e8f0"/>
    <path d="M92 110L215 52" stroke="#fde68a" stroke-width="2.5"/>
    <path d="M190 40A30 30 0 0 1 250 40Z" fill="#f97316"/><path d="M190 40L215 62L250 40" stroke="#fff" stroke-width="1.5" fill="none"/>
    <path d="M215 52L215 112" stroke="#fde68a" stroke-width="2" stroke-dasharray="5 4"/>
  </svg>`,
  camels: `<svg viewBox="0 0 300 150" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <rect width="300" height="150" fill="#7c2d12"/>
    <path d="M0 125Q75 105 150 125T300 120L300 150L0 150Z" fill="#fed7aa" opacity=".35"/>
    <g fill="none" stroke-width="5"><circle cx="125" cy="75" r="45" stroke="#fed7aa"/><circle cx="180" cy="75" r="45" stroke="#fdba74"/></g>
    <path d="M140 95Q150 70 165 95Q170 80 182 82L190 70L196 74L188 88L186 105M146 100L144 118M178 100L180 118" stroke="#1f0a03" stroke-width="5" fill="none" stroke-linecap="round"/>
  </svg>`,
  slips: `<svg viewBox="0 0 300 150" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <rect width="300" height="150" fill="#1e3a8a"/>
    <path d="M95 40Q85 135 150 135Q215 135 205 40" fill="rgba(255,255,255,.1)" stroke="#bfdbfe" stroke-width="3"/><path d="M88 40L212 40" stroke="#bfdbfe" stroke-width="4" stroke-linecap="round"/>
    <g stroke="#0a1230" stroke-width="1.5"><rect x="110" y="60" width="34" height="20" rx="4" fill="#3b82f6"/><rect x="152" y="60" width="34" height="20" rx="4" fill="#facc15"/><rect x="110" y="88" width="34" height="20" rx="4" fill="#facc15"/><rect x="152" y="88" width="34" height="20" rx="4" fill="#facc15"/><rect x="225" y="25" width="34" height="20" rx="4" fill="#3b82f6" transform="rotate(20 242 35)"/></g>
  </svg>`,
  spinner: `<svg viewBox="0 0 300 150" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <rect width="300" height="150" fill="#881337"/>
    <circle cx="150" cy="78" r="58" fill="#facc15"/><path d="M150 78L150 20A58 58 0 0 1 208 78Z" fill="#a855f7"/><path d="M150 78L208 78A58 58 0 0 1 150 136Z" fill="#3b82f6"/><path d="M150 78L150 136A58 58 0 0 1 100 107Z" fill="#22c55e"/>
    <path d="M150 78L182 40" stroke="#111827" stroke-width="6" stroke-linecap="round"/><circle cx="150" cy="78" r="8" fill="#111827"/>
  </svg>`,
  photo: `<svg viewBox="0 0 300 150" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <rect width="300" height="150" fill="#581c87"/>
    <rect x="95" y="40" width="110" height="75" rx="12" fill="#1e0a2e" stroke="#e9d5ff" stroke-width="3"/><circle cx="150" cy="78" r="24" fill="#7e22ce" stroke="#e9d5ff" stroke-width="3"/><circle cx="150" cy="78" r="10" fill="#e9d5ff"/><rect x="115" y="30" width="30" height="12" rx="3" fill="#e9d5ff"/>
    <g fill="#d8b4fe"><circle cx="40" cy="70" r="10"/><circle cx="250" cy="70" r="10"/><circle cx="270" cy="105" r="10"/><circle cx="25" cy="105" r="10"/></g>
  </svg>`,
  tailor: `<svg viewBox="0 0 300 150" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <rect width="300" height="150" fill="#134e4a"/>
    <path d="M150 30L180 40L215 60L200 80L185 72L185 135L115 135L115 72L100 80L85 60L120 40Z" fill="#f8fafc" stroke="#99f6e4" stroke-width="3"/>
    <path d="M150 30L150 135" stroke="#99f6e4" stroke-width="2" stroke-dasharray="5 5"/>
    <g fill="#5eead4"><circle cx="40" cy="40" r="6"/><circle cx="40" cy="75" r="6"/><circle cx="40" cy="110" r="6"/></g>
    <path d="M40 40L70 75M40 75L70 75M40 110L70 75" stroke="#99f6e4" stroke-width="2"/>
  </svg>`,
  tower: `<svg viewBox="0 0 300 150" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <rect width="300" height="150" fill="#3730a3"/>
    <g fill="none" stroke="#c7d2fe" stroke-width="3"><circle cx="150" cy="80" r="25"/><circle cx="150" cy="80" r="45" opacity=".7"/><circle cx="150" cy="80" r="65" opacity=".4"/></g>
    <path d="M150 80L138 140M150 80L162 140M142 120L158 120" stroke="#fde68a" stroke-width="4"/>
  </svg>`,
  cake: `<svg viewBox="0 0 300 150" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <rect width="300" height="150" fill="#854d0e"/>
    <path d="M90 105A80 80 0 0 1 210 105Z" fill="#fde68a" stroke="#fef3c7" stroke-width="5"/>
    <line x1="150" y1="105" x2="150" y2="42" stroke="#be185d" stroke-width="4"/>
    <line x1="80" y1="105" x2="220" y2="105" stroke="#fff" stroke-width="5"/>
  </svg>`,
  camera: `<svg viewBox="0 0 300 150" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <rect width="300" height="150" fill="#9f1239"/>
    <circle cx="200" cy="75" r="42" fill="#fff1f2" stroke="#fecdd3" stroke-width="6"/>
    <g stroke="#fde68a" stroke-width="4"><line x1="50" y1="75" x2="194" y2="34"/><line x1="50" y1="75" x2="194" y2="116"/></g>
    <rect x="22" y="58" width="36" height="34" rx="6" fill="#1f2937"/>
  </svg>`,
  chain: `<svg viewBox="0 0 300 150" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <rect width="300" height="150" fill="#155e75"/>
    <circle cx="105" cy="75" r="45" fill="#ecfeff" stroke="#a5f3fc" stroke-width="6"/>
    <circle cx="215" cy="75" r="20" fill="#ecfeff" stroke="#a5f3fc" stroke-width="6"/>
    <g stroke="#fbbf24" stroke-width="5"><line x1="113" y1="31" x2="219" y2="55"/><line x1="113" y1="119" x2="219" y2="95"/></g>
  </svg>`,
  arch: `<svg viewBox="0 0 300 150" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <rect width="300" height="150" fill="#9a3412"/>
    <path d="M60 140A90 90 0 0 1 240 140" fill="#fff7ed" stroke="#fed7aa" stroke-width="8"/>
    <g stroke-width="4" fill="none"><path d="M75 140L120 62L225 140" stroke="#2563eb"/><path d="M75 140L170 56L225 140" stroke="#16a34a"/><path d="M75 140L210 85L225 140" stroke="#eab308"/></g>
  </svg>`,
  hoop: `<svg viewBox="0 0 300 150" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <rect width="300" height="150" fill="#5b21b6"/>
    <circle cx="150" cy="75" r="60" fill="#f5f3ff" stroke="#c4b5fd" stroke-width="8"/>
    <polygon points="150,15 202,45 202,105 150,135 98,105 98,45" fill="none" stroke="#7c3aed" stroke-width="3"/>
    <g stroke="#f472b6" stroke-width="3"><line x1="150" y1="35" x2="150" y2="115"/><line x1="115" y1="55" x2="185" y2="95"/><line x1="185" y1="55" x2="115" y2="95"/></g>
  </svg>`,
  wheel: `<svg viewBox="0 0 300 150" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <rect width="300" height="150" fill="#831843"/>
    <circle cx="150" cy="70" r="55" fill="none" stroke="#fbcfe8" stroke-width="4"/>
    <g stroke="#fbcfe8" stroke-width="1.5"><line x1="95" y1="70" x2="205" y2="70"/><line x1="150" y1="15" x2="150" y2="125"/><line x1="111" y1="31" x2="189" y2="109"/><line x1="189" y1="31" x2="111" y2="109"/></g>
    <g fill="#fbbf24"><circle cx="95" cy="70" r="7"/><circle cx="205" cy="70" r="7"/><circle cx="150" cy="15" r="7"/><circle cx="150" cy="125" r="7"/><circle cx="111" cy="31" r="7"/><circle cx="189" cy="109" r="7"/><circle cx="189" cy="31" r="7"/><circle cx="111" cy="109" r="7"/></g>
    <path d="M150 70L120 150M150 70L180 150" stroke="#fde68a" stroke-width="4"/>
  </svg>`,
  dominoes: `<svg viewBox="0 0 300 150" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <rect width="300" height="150" fill="#78350f"/>
    <g fill="#1f2937" stroke="#fde68a" stroke-width="2"><rect x="30" y="50" width="22" height="80" rx="3" transform="rotate(-60 41 130)"/><rect x="80" y="50" width="22" height="80" rx="3" transform="rotate(-35 91 130)"/><rect x="130" y="50" width="22" height="80" rx="3" transform="rotate(-12 141 130)"/><rect x="180" y="50" width="22" height="80" rx="3"/><rect x="230" y="50" width="22" height="80" rx="3"/></g>
    <g fill="#fde68a"><circle cx="191" cy="70" r="3"/><circle cx="191" cy="110" r="3"/><circle cx="241" cy="70" r="3"/><circle cx="241" cy="100" r="3"/><circle cx="241" cy="115" r="3"/></g>
  </svg>`,
  pegs: `<svg viewBox="0 0 300 150" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <rect width="300" height="150" fill="#115e59"/>
    <g fill="#99f6e4"><circle cx="150" cy="22" r="4"/><circle cx="135" cy="42" r="4"/><circle cx="165" cy="42" r="4"/><circle cx="120" cy="62" r="4"/><circle cx="150" cy="62" r="4"/><circle cx="180" cy="62" r="4"/><circle cx="105" cy="82" r="4"/><circle cx="135" cy="82" r="4"/><circle cx="165" cy="82" r="4"/><circle cx="195" cy="82" r="4"/></g>
    <g fill="#5eead4"><rect x="85" y="128" width="16" height="10"/><rect x="113" y="110" width="16" height="28"/><rect x="141" y="100" width="16" height="38"/><rect x="169" y="110" width="16" height="28"/><rect x="197" y="128" width="16" height="10"/></g>
    <circle cx="150" cy="8" r="6" fill="#fde68a"/>
  </svg>`,
  swing: `<svg viewBox="0 0 300 150" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <rect width="300" height="150" fill="#5b21b6"/>
    <path d="M60 140L110 10H190L240 140" fill="none" stroke="#ddd6fe" stroke-width="5"/>
    <g stroke="#c4b5fd" stroke-width="2"><line x1="140" y1="12" x2="118" y2="100"/><line x1="160" y1="12" x2="182" y2="100"/></g>
    <rect x="112" y="98" width="76" height="8" rx="3" fill="#fde68a"/>
    <path d="M70 120Q150 150 230 120" fill="none" stroke="#fde68a" stroke-dasharray="5 5" stroke-width="2"/>
  </svg>`,
  mail: `<svg viewBox="0 0 300 150" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <rect width="300" height="150" fill="#075985"/>
    <g fill="#e0f2fe" stroke="#075985" stroke-width="1.5"><rect x="130" y="12" width="40" height="26" rx="3"/><rect x="40" y="62" width="30" height="20" rx="2"/><rect x="95" y="62" width="30" height="20" rx="2"/><rect x="150" y="62" width="30" height="20" rx="2"/><rect x="205" y="62" width="30" height="20" rx="2"/><rect x="250" y="62" width="30" height="20" rx="2"/></g>
    <g fill="#bae6fd" opacity=".7"><circle cx="20" cy="120" r="4"/><circle cx="40" cy="120" r="4"/><circle cx="60" cy="120" r="4"/><circle cx="80" cy="120" r="4"/><circle cx="100" cy="120" r="4"/><circle cx="120" cy="120" r="4"/><circle cx="140" cy="120" r="4"/><circle cx="160" cy="120" r="4"/><circle cx="180" cy="120" r="4"/><circle cx="200" cy="120" r="4"/><circle cx="220" cy="120" r="4"/><circle cx="240" cy="120" r="4"/><circle cx="260" cy="120" r="4"/><circle cx="280" cy="120" r="4"/></g>
  </svg>`,
  track: `<svg viewBox="0 0 300 150" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <rect width="300" height="150" fill="#9a3412"/>
    <g fill="none" stroke="#fed7aa" stroke-width="2"><rect x="30" y="25" width="240" height="100" rx="50"/><rect x="45" y="40" width="210" height="70" rx="35"/><rect x="60" y="55" width="180" height="40" rx="20"/></g>
    <g fill="#fde68a"><circle cx="90" cy="125" r="5"/><circle cx="150" cy="125" r="5"/><circle cx="210" cy="125" r="5"/></g>
  </svg>`,
  scouts: `<svg viewBox="0 0 300 150" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <rect width="300" height="150" fill="#365314"/>
    <g fill="#d9f99d"><path d="M150 30l10 16h-20z"/><path d="M130 62l10 16h-20zM170 62l10 16h-20z"/><path d="M110 94l10 16h-20zM150 94l10 16h-20zM190 94l10 16h-20z"/><path d="M90 126l10 16h-20zM130 126l10 16h-20zM170 126l10 16h-20zM210 126l10 16h-20z"/></g>
    <line x1="150" y1="6" x2="150" y2="30" stroke="#fde68a" stroke-width="2"/><path d="M150 6h16l-4 5 4 5h-16z" fill="#fbbf24"/>
  </svg>`,
  darkroom: `<svg viewBox="0 0 300 150" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <rect width="300" height="150" fill="#7f1d1d"/><circle cx="150" cy="18" r="9" fill="#facc15"/>
    <g stroke="#fecaca" stroke-width="2" stroke-dasharray="6 4"><line x1="150" y1="18" x2="60" y2="135"/><line x1="150" y1="18" x2="240" y2="135"/></g>
    <rect x="128" y="45" width="44" height="7" fill="#fca5a5"/><rect x="60" y="132" width="180" height="10" fill="#f8fafc"/>
  </svg>`,
  mashrabiya: `<svg viewBox="0 0 300 150" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <rect width="300" height="150" fill="#f3e8ff"/>
    <g fill="#7e22ce" opacity=".9"><polygon points="150,25 163,57 196,49 178,78 205,100 171,104 168,138 150,110 132,138 129,104 95,100 122,78 104,49 137,57"/></g>
    <g stroke="#dc2626" stroke-width="2" stroke-dasharray="6 4"><line x1="150" y1="10" x2="150" y2="145"/><line x1="80" y1="80" x2="220" y2="80"/></g>
  </svg>`,
  beach: `<svg viewBox="0 0 300 150" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <rect width="300" height="150" fill="#fde68a"/><path d="M0 0 H300 V30 Q 225 44 150 30 T 0 30 Z" fill="#38bdf8"/>
    <g fill="#b45309"><ellipse cx="50" cy="70" rx="12" ry="7"/><ellipse cx="110" cy="100" rx="12" ry="7"/><ellipse cx="170" cy="70" rx="12" ry="7"/><ellipse cx="230" cy="100" rx="12" ry="7"/></g>
    <line x1="0" y1="85" x2="300" y2="85" stroke="#dc2626" stroke-width="2" stroke-dasharray="6 5"/>
  </svg>`,
  windfarm: `<svg viewBox="0 0 300 150" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <rect width="300" height="150" fill="#bae6fd"/><rect y="128" width="300" height="22" fill="#86efac"/>
    <g stroke="#f8fafc" stroke-width="5" stroke-linecap="round"><line x1="150" y1="60" x2="150" y2="130"/></g>
    <g fill="#f8fafc" stroke="#94a3b8"><path d="M150 60 L146 14 L154 14 Z"/><path d="M150 60 L192 80 L188 87 Z"/><path d="M150 60 L108 80 L112 87 Z"/></g><circle cx="150" cy="60" r="5" fill="#0369a1"/>
    <path d="M200 40 A 56 56 0 0 0 150 4" fill="none" stroke="#dc2626" stroke-width="2.5" stroke-dasharray="5 4"/>
  </svg>`,
  parade: `<svg viewBox="0 0 300 150" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <rect width="300" height="150" fill="#16a34a"/><g stroke="#f8fafc" stroke-width="2" opacity=".6"><line x1="0" y1="40" x2="300" y2="40"/><line x1="0" y1="110" x2="300" y2="110"/></g>
    <g fill="#14532d"><circle cx="50" cy="60" r="7"/><circle cx="70" cy="60" r="7"/><circle cx="60" cy="80" r="7"/></g>
    <g fill="#fef08a"><circle cx="200" cy="50" r="7"/><circle cx="220" cy="50" r="7"/><circle cx="210" cy="70" r="7"/></g>
    <g stroke="#dc2626" stroke-width="2.5" stroke-dasharray="6 4"><line x1="50" y1="60" x2="200" y2="50"/><line x1="60" y1="80" x2="210" y2="70"/></g>
  </svg>`,
  carpark: `<svg viewBox="0 0 300 150" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <rect width="300" height="150" fill="#cffafe"/><rect y="92" width="300" height="20" fill="#475569"/><line x1="0" y1="102" x2="300" y2="102" stroke="#f8fafc" stroke-dasharray="12 8" stroke-width="2"/>
    <rect x="40" y="30" width="60" height="44" rx="4" fill="#0e7490"/><rect x="200" y="36" width="60" height="38" rx="4" fill="#f59e0b"/>
    <g stroke="#dc2626" stroke-width="2.5" fill="none"><path d="M70 74 L150 102 L230 74"/><path d="M70 130 L150 102" stroke-dasharray="5 4"/></g><circle cx="150" cy="102" r="6" fill="#dc2626"/>
  </svg>`,
  campaign: `<svg viewBox="0 0 300 150" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <rect width="300" height="150" fill="#ede9fe"/><rect y="118" width="300" height="32" fill="#86efac"/>
    <path d="M128 70 h44 l-6 52 h-32 Z" fill="#6d28d9"/><rect x="122" y="62" width="56" height="9" rx="3" fill="#4c1d95"/>
    <path d="M150 84 l9 15 h-18 Z" fill="none" stroke="#ede9fe" stroke-width="3"/>
    <path d="M20 40 C 80 40, 120 30, 280 22" stroke="#16a34a" stroke-width="3" fill="none"/><line x1="0" y1="18" x2="300" y2="18" stroke="#dc2626" stroke-dasharray="6 5"/>
  </svg>`,
  seesaw: `<svg viewBox="0 0 300 150" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <rect width="300" height="150" fill="#ecfccb"/><rect y="120" width="300" height="30" fill="#65a30d"/>
    <polygon points="134,120 166,120 150,96" fill="#475569"/><rect x="40" y="88" width="220" height="9" rx="4" fill="#b45309" transform="rotate(-6 150 92)"/>
    <circle cx="66" cy="70" r="16" fill="#3b82f6"/><circle cx="226" cy="64" r="12" fill="#f97316"/>
  </svg>`,
  patrol: `<svg viewBox="0 0 300 150" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <rect width="300" height="150" fill="#1e3a8a"/><path d="M0 100 Q 25 88 50 100 T 100 100 T 150 100 T 200 100 T 250 100 T 300 100 V150 H0 Z" fill="#2563eb"/>
    <path d="M120 96 L190 96 L180 110 L128 110 Z" fill="#f8fafc"/><rect x="146" y="80" width="22" height="16" fill="#fb7185"/>
    <path d="M10 130 C 80 40, 200 30, 290 28" stroke="#fde68a" stroke-width="3" fill="none"/><line x1="0" y1="24" x2="300" y2="24" stroke="#fde68a" stroke-dasharray="6 5"/>
  </svg>`,
  gift: `<svg viewBox="0 0 300 150" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <rect width="300" height="150" fill="#fce7f3"/><path d="M20 20 C 40 120, 120 135, 290 138" stroke="#be185d" stroke-width="5" fill="none"/>
    <rect x="170" y="40" width="70" height="56" fill="#be185d"/><rect x="200" y="40" width="10" height="56" fill="#fbbf24"/><rect x="164" y="30" width="82" height="16" fill="#db2777"/><rect x="200" y="30" width="10" height="16" fill="#fbbf24"/>
  </svg>`,
  highway: `<svg viewBox="0 0 300 150" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <rect width="300" height="150" fill="#fcd9a0"/><path d="M-10 120 C 80 60, 200 140, 310 40" stroke="#334155" stroke-width="18" fill="none"/>
    <path d="M-10 120 C 80 60, 200 140, 310 40" stroke="#fde68a" stroke-width="2" stroke-dasharray="10 8" fill="none"/>
    <circle cx="40" cy="30" r="14" fill="#f97316"/><rect x="120" y="88" width="26" height="12" rx="4" fill="#0f766e"/>
  </svg>`,
  oasis: `<svg viewBox="0 0 300 150" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <rect width="300" height="120" fill="#bbf7d0"/><rect y="120" width="300" height="30" fill="#fcd9a0"/>
    <rect x="30" y="56" width="56" height="48" rx="7" fill="#334155"/><circle cx="86" cy="80" r="9" fill="#93c5fd"/>
    <line x1="230" y1="122" x2="230" y2="36" stroke="#78350f" stroke-width="7"/>
    <g stroke="#15803d" stroke-width="5" fill="none" stroke-linecap="round"><path d="M230 36 q-30 4 -40 26 M230 36 q30 4 40 26 M230 36 q-16 -12 -34 -4 M230 36 q16 -12 34 -4"/></g>
    <g stroke="#dc2626" stroke-width="2" stroke-dasharray="5 4"><line x1="230" y1="36" x2="40" y2="98"/><line x1="230" y1="122" x2="40" y2="66"/></g>
  </svg>`,
  park: `<svg viewBox="0 0 300 150" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <circle cx="245" cy="38" r="16" fill="#fed7aa"/><rect x="0" y="118" width="300" height="32" fill="#9a3412"/>
    <g stroke="#fdba74" stroke-width="3" fill="none"><path d="M40 118 V40 M56 118 V40"/><path d="M48 40 C 90 30, 100 110, 150 100 S 210 60, 260 118"/></g>
    <polygon points="48,40 48,118 170,118" fill="rgba(0,0,0,.25)"/><line x1="210" y1="118" x2="210" y2="98" stroke="#fff" stroke-width="3"/><polygon points="210,98 210,118 228,118" fill="rgba(0,0,0,.25)"/>
  </svg>`,
  studio: `<svg viewBox="0 0 300 150" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <rect x="0" y="22" width="300" height="106" fill="#18181b"/><g fill="#f5f5f4"><rect x="8" y="28" width="10" height="7" rx="2"/><rect x="8" y="115" width="10" height="7" rx="2"/><rect x="30" y="28" width="10" height="7" rx="2"/><rect x="30" y="115" width="10" height="7" rx="2"/><rect x="52" y="28" width="10" height="7" rx="2"/><rect x="52" y="115" width="10" height="7" rx="2"/><rect x="74" y="28" width="10" height="7" rx="2"/><rect x="74" y="115" width="10" height="7" rx="2"/><rect x="96" y="28" width="10" height="7" rx="2"/><rect x="96" y="115" width="10" height="7" rx="2"/><rect x="118" y="28" width="10" height="7" rx="2"/><rect x="118" y="115" width="10" height="7" rx="2"/><rect x="140" y="28" width="10" height="7" rx="2"/><rect x="140" y="115" width="10" height="7" rx="2"/><rect x="162" y="28" width="10" height="7" rx="2"/><rect x="162" y="115" width="10" height="7" rx="2"/><rect x="184" y="28" width="10" height="7" rx="2"/><rect x="184" y="115" width="10" height="7" rx="2"/><rect x="206" y="28" width="10" height="7" rx="2"/><rect x="206" y="115" width="10" height="7" rx="2"/><rect x="228" y="28" width="10" height="7" rx="2"/><rect x="228" y="115" width="10" height="7" rx="2"/><rect x="250" y="28" width="10" height="7" rx="2"/><rect x="250" y="115" width="10" height="7" rx="2"/><rect x="272" y="28" width="10" height="7" rx="2"/><rect x="272" y="115" width="10" height="7" rx="2"/><rect x="294" y="28" width="10" height="7" rx="2"/><rect x="294" y="115" width="10" height="7" rx="2"/></g>
    <rect x="30" y="44" width="80" height="64" fill="#bae6fd"/><ellipse cx="70" cy="80" rx="19" ry="17" fill="#fdba74"/><rect x="130" y="40" width="120" height="72" fill="#bae6fd"/><ellipse cx="190" cy="80" rx="29" ry="19" fill="#fdba74"/>
  </svg>`,
  golden: `<svg viewBox="0 0 300 150" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <rect x="40" y="20" width="178" height="110" fill="none" stroke="#fcd34d" stroke-width="4"/><rect x="40" y="20" width="110" height="110" fill="#fbbf24" stroke="#78350f" stroke-width="2"/>
    <rect x="150" y="20" width="68" height="68" fill="#f59e0b" stroke="#78350f" stroke-width="2"/><rect x="176" y="88" width="42" height="42" fill="#fcd34d" stroke="#78350f" stroke-width="2"/>
    <path d="M40 130 A110 110 0 0 1 150 20 A68 68 0 0 1 218 88 A42 42 0 0 1 176 130" fill="none" stroke="#064e3b" stroke-width="4"/>
  </svg>`,
  blocks: `<svg viewBox="0 0 300 150" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <g stroke="#1e1b4b" stroke-width="2"><rect x="30" y="80" width="30" height="30" fill="#2dd4bf"/><rect x="60" y="80" width="30" height="30" fill="#f59e0b"/><rect x="30" y="50" width="30" height="30" fill="#f59e0b"/><rect x="60" y="50" width="30" height="30" fill="#2dd4bf"/>
    <rect x="120" y="20" width="30" height="30" fill="#a5b4fc"/><rect x="120" y="50" width="30" height="30" fill="#2dd4bf"/><rect x="120" y="80" width="30" height="30" fill="#f59e0b"/><rect x="150" y="50" width="30" height="30" fill="#f59e0b"/><rect x="150" y="80" width="30" height="30" fill="#a5b4fc"/>
    <polygon points="210,60 240,45 270,60 240,75" fill="#fcd34d"/><polygon points="210,60 240,75 240,110 210,95" fill="#0d9488"/><polygon points="240,75 270,60 270,95 240,110" fill="#14b8a6"/></g>
  </svg>`,
  clock: `<svg viewBox="0 0 300 150" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <rect x="110" y="6" width="80" height="150" rx="12" fill="#5b3418" stroke="#fbbf77" stroke-width="3"/><circle cx="150" cy="36" r="20" fill="#fef3c7" stroke="#b45309" stroke-width="3"/>
    <line x1="150" y1="60" x2="172" y2="128" stroke="#fbbf24" stroke-width="3"/><circle cx="172" cy="128" r="10" fill="#fbbf24"/>
    <path d="M20 130 Q30 70 60 60 T100 40" fill="none" stroke="#fde68a" stroke-width="3" opacity=".7"/><path d="M200 130 C215 80 240 70 290 62" fill="none" stroke="#fde68a" stroke-width="3" opacity=".7"/>
  </svg>`,
  exchange: `<svg viewBox="0 0 300 150" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <line x1="40" y1="140" x2="260" y2="10" stroke="#fde68a" stroke-width="2" stroke-dasharray="6 5"/>
    <rect x="40" y="60" width="90" height="46" rx="6" fill="#16a34a" transform="rotate(-12 85 83)"/><rect x="170" y="40" width="90" height="46" rx="6" fill="#2563eb" transform="rotate(10 215 63)"/>
    <g font-family="Times New Roman" font-size="24" fill="#fff" font-weight="700"><text x="72" y="92" transform="rotate(-12 85 83)">SR</text><text x="206" y="72" transform="rotate(10 215 63)">$</text></g>
    <path d="M140 60 q15 -18 30 0" fill="none" stroke="#fde68a" stroke-width="3"/><path d="M170 100 q-15 18 -30 0" fill="none" stroke="#fde68a" stroke-width="3"/>
  </svg>`,
  juice: `<svg viewBox="0 0 300 150" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <rect y="104" width="300" height="12" fill="#334155"/>
    <rect x="60" y="56" width="56" height="44" rx="8" fill="#f97316"/><rect x="176" y="56" width="56" height="44" rx="8" fill="#a855f7"/>
    <g fill="#fde68a" stroke="#fff" stroke-width="2"><rect x="18" y="74" width="22" height="30" rx="5"/><rect x="134" y="74" width="22" height="30" rx="5"/><rect x="252" y="74" width="22" height="30" rx="5"/></g>
    <g font-family="Times New Roman" font-size="20" fill="#fff" font-style="italic"><text x="80" y="84">g</text><text x="197" y="84">f</text></g>
  </svg>`,
  gem: `<svg viewBox="0 0 300 150" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <rect width="300" height="150" fill="#2e1065"/>
    <polygon points="150,14 215,75 150,136 85,75" fill="#6d28d9" stroke="#ede9fe" stroke-width="5" stroke-linejoin="round"/>
    <line x1="150" y1="14" x2="150" y2="136" stroke="#f0abfc" stroke-width="3"/><line x1="85" y1="75" x2="215" y2="75" stroke="#f0abfc" stroke-width="3"/>
    <path d="M150 75 h10 v-10 h-10" fill="none" stroke="#fff" stroke-width="2"/>
  </svg>`,
  board: `<svg viewBox="0 0 300 150" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <rect width="300" height="150" fill="#0c2a3e"/>
    <line x1="150" y1="0" x2="150" y2="22" stroke="#7dd3fc" stroke-width="2"/>
    <rect x="85" y="22" width="130" height="95" rx="3" fill="#075985" stroke="#e0f2fe" stroke-width="6"/>
    <line x1="88" y1="25" x2="212" y2="114" stroke="#4ade80" stroke-width="3"/><line x1="212" y1="25" x2="88" y2="114" stroke="#4ade80" stroke-width="3"/>
  </svg>`,
  tools: `<svg viewBox="0 0 300 150" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <rect width="300" height="150" fill="#1e1b4b"/>
    <rect x="70" y="105" width="160" height="30" rx="4" fill="#4338ca"/>
    <line x1="90" y1="105" x2="130" y2="50" stroke="#f472b6" stroke-width="6" stroke-linecap="round"/><line x1="190" y1="105" x2="230" y2="50" stroke="#f472b6" stroke-width="6" stroke-linecap="round"/>
    <rect x="110" y="38" width="140" height="16" rx="4" fill="#a5b4fc"/>
  </svg>`,
  court: `<svg viewBox="0 0 300 150" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <rect width="300" height="150" fill="#431407"/>
    <rect x="200" y="20" width="10" height="130" fill="#57534e"/>
    <polygon points="200,40 200,90 110,105 110,55" fill="none" stroke="#fb923c" stroke-width="6" stroke-linejoin="round"/>
    <rect x="60" y="30" width="60" height="42" rx="4" fill="#fff" stroke="#fb923c" stroke-width="3"/>
    <ellipse cx="90" cy="80" rx="22" ry="6" fill="none" stroke="#ef4444" stroke-width="4"/>
  </svg>`,
  honey: `<svg viewBox="0 0 300 150" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <rect width="300" height="150" fill="#422006"/>
    <g fill="#a16207" stroke="#facc15" stroke-width="3">
      <polygon points="150,30 176,45 176,75 150,90 124,75 124,45"/><polygon points="202,60 228,75 228,105 202,120 176,105 176,75"/><polygon points="98,60 124,75 124,105 98,120 72,105 72,75"/>
      <polygon points="150,90 176,105 176,135 150,150 124,135 124,105"/>
    </g>
    <polygon points="150,30 176,45 176,75 150,90 124,75 124,45" fill="#facc15"/>
  </svg>`,
  garage: `<svg viewBox="0 0 300 150" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <rect width="300" height="150" fill="#042f2e"/>
    <rect x="0" y="128" width="300" height="22" fill="#134e4a"/>
    <circle cx="210" cy="62" r="34" fill="#1c1917" stroke="#94a3b8" stroke-width="6"/><circle cx="210" cy="62" r="12" fill="#94a3b8"/>
    <line x1="90" y1="122" x2="200" y2="122" stroke="#94a3b8" stroke-width="7" stroke-linecap="round"/>
    <line x1="90" y1="122" x2="150" y2="62" stroke="#f472b6" stroke-width="7" stroke-linecap="round"/><line x1="200" y1="122" x2="150" y2="62" stroke="#60a5fa" stroke-width="7" stroke-linecap="round"/>
    <circle cx="90" cy="122" r="7" fill="#fff" stroke="#14b8a6" stroke-width="3"/>
  </svg>`,
  threads: `<svg viewBox="0 0 300 150" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <rect width="300" height="150" fill="#451a03"/>
    <rect x="30" y="20" width="240" height="110" rx="26" fill="#78350f" stroke="#fbbf24" stroke-width="2" stroke-dasharray="6 5"/>
    <line x1="70" y1="112" x2="230" y2="112" stroke="#fbbf24" stroke-width="6" stroke-linecap="round"/>
    <line x1="70" y1="112" x2="130" y2="40" stroke="#f472b6" stroke-width="6" stroke-linecap="round"/><line x1="230" y1="112" x2="130" y2="40" stroke="#60a5fa" stroke-width="6" stroke-linecap="round"/>
    <circle cx="130" cy="40" r="7" fill="#fff" stroke="#f59e0b" stroke-width="3"/>
  </svg>`,
  sale: `<svg viewBox="0 0 300 150" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <rect width="300" height="150" fill="#3b0a2a"/>
    <path d="M70 30 h90 l40 40 l-40 40 h-90 z" fill="#f472b6" stroke="#fff" stroke-width="3"/><circle cx="175" cy="70" r="7" fill="#3b0a2a"/>
    <text x="115" y="84" text-anchor="middle" font-size="38" font-weight="700" fill="#fff" font-family="sans-serif">25%</text>
    <line x1="215" y1="30" x2="275" y2="120" stroke="#fde047" stroke-width="6"/><line x1="275" y1="30" x2="215" y2="120" stroke="#fde047" stroke-width="6"/>
  </svg>`,
  lifeguard: `<svg viewBox="0 0 300 150" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <rect width="300" height="150" fill="#0c4a6e"/>
    <path d="M0 40 q40 -8 80 0 t80 0 t80 0 t80 0 M0 80 q40 -8 80 0 t80 0 t80 0 t80 0 M0 120 q40 -8 80 0 t80 0 t80 0 t80 0" fill="none" stroke="rgba(186,230,253,.25)" stroke-width="3"/>
    <polygon points="110,30 40,128 262,128" fill="rgba(255,255,255,.08)"/>
    <line x1="40" y1="128" x2="262" y2="128" stroke="#fb923c" stroke-width="5"/><line x1="110" y1="30" x2="40" y2="128" stroke="#2dd4bf" stroke-width="4"/><line x1="110" y1="30" x2="262" y2="128" stroke="#c4b5fd" stroke-width="4"/>
    <rect x="101" y="6" width="18" height="26" rx="3" fill="#ef4444" stroke="#fff" stroke-width="2"/><circle cx="40" cy="128" r="8" fill="#fde047"/><circle cx="262" cy="128" r="8" fill="#fde047"/>
  </svg>`,
  glasstable: `<svg viewBox="0 0 300 150" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <rect width="300" height="150" fill="#1e1b4b"/>
    <polygon points="55,110 255,110 120,18" fill="rgba(165,243,252,.25)" stroke="#a5f3fc" stroke-width="3"/>
    <path d="M55 110 L187 64 M255 110 L87 64 M120 18 L155 110" stroke="#c4b5fd" stroke-width="2" stroke-dasharray="6 4"/>
    <circle cx="143" cy="79" r="6" fill="#f43f5e" stroke="#fff" stroke-width="2"/>
    <rect x="137" y="118" width="12" height="26" fill="#94a3b8"/><rect x="118" y="140" width="50" height="6" rx="3" fill="#94a3b8"/>
  </svg>`,
  kitchen: `<svg viewBox="0 0 300 150" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <rect width="300" height="150" fill="#16343a"/>
    <path d="M0 15 H300 M0 45 H300 M0 75 H300 M0 105 H300 M0 135 H300 M15 0 V150 M45 0 V150 M75 0 V150 M105 0 V150 M135 0 V150 M165 0 V150 M195 0 V150 M225 0 V150 M255 0 V150 M285 0 V150" stroke="rgba(255,255,255,.07)"/>
    <polygon points="60,128 250,128 170,24" fill="rgba(255,255,255,.06)" stroke="#f1f5f9" stroke-width="3"/>
    <circle cx="166" cy="92" r="31" fill="#be123c" opacity=".9"/>
    <rect x="47" y="115" width="26" height="26" rx="5" fill="#38bdf8"/><rect x="237" y="115" width="26" height="26" rx="5" fill="#f97316"/><rect x="157" y="11" width="26" height="26" rx="5" fill="#e2e8f0"/>
  </svg>`,
  workshop: `<svg viewBox="0 0 300 150" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <rect width="300" height="150" fill="#7c4a24"/>
    <path d="M0 30 q75 8 150 0 t150 0 M0 75 q75 8 150 0 t150 0 M0 120 q75 8 150 0 t150 0" fill="none" stroke="#5b3418" stroke-width="3" opacity=".6"/>
    <line x1="0" y1="45" x2="300" y2="45" stroke="#f5deb3" stroke-width="9"/><line x1="0" y1="105" x2="300" y2="105" stroke="#f5deb3" stroke-width="9"/>
    <line x1="100" y1="160" x2="200" y2="-10" stroke="#d6a96c" stroke-width="7"/>
    <path d="M174 45 L204 45 A30 30 0 0 0 189 19 Z" fill="#facc15" opacity=".85"/><path d="M139 105 L169 105 A30 30 0 0 0 154 79 Z" fill="#facc15" opacity=".85"/>
  </svg>`,
  phoneplan: `<svg viewBox="0 0 300 150" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <rect width="300" height="150" fill="#2e1065"/>
    <rect x="112" y="14" width="76" height="130" rx="12" fill="#1e1b4b" stroke="#a78bfa" stroke-width="3"/>
    <line x1="124" y1="120" x2="176" y2="60" stroke="#f59e0b" stroke-width="4"/><line x1="124" y1="106" x2="176" y2="70" stroke="#a78bfa" stroke-width="4"/>
    <g fill="#22c55e"><rect x="200" y="96" width="10" height="16" rx="2"/><rect x="214" y="84" width="10" height="28" rx="2"/><rect x="228" y="70" width="10" height="42" rx="2"/><rect x="242" y="56" width="10" height="56" rx="2"/></g>
  </svg>`,
  mountainroad: `<svg viewBox="0 0 300 150" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <rect width="300" height="150" fill="#164e63"/>
    <path d="M0 150 L70 60 L120 95 L190 30 L300 110 L300 150 Z" fill="#334155"/>
    <path d="M20 150 L110 112 L60 88 L160 66 L120 48 L210 30" fill="none" stroke="#64748b" stroke-width="12" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M20 150 L110 112 L60 88 L160 66 L120 48 L210 30" fill="none" stroke="#facc15" stroke-width="2" stroke-dasharray="8 7"/>
    <rect x="232" y="22" width="46" height="40" rx="5" fill="#f8fafc" stroke="#dc2626" stroke-width="4"/><text x="255" y="48" font-size="15" font-weight="700" text-anchor="middle" fill="#0f172a">6%</text>
  </svg>`,
  scaffold: `<svg viewBox="0 0 300 150" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <rect width="300" height="150" fill="#1e293b"/>
    <rect x="30" y="0" width="8" height="150" fill="#64748b"/><rect x="262" y="0" width="8" height="150" fill="#64748b"/>
    <rect x="0" y="40" width="300" height="12" fill="#b45309"/><rect x="0" y="100" width="300" height="12" fill="#b45309"/>
    <line x1="95" y1="160" x2="205" y2="-10" stroke="#ea580c" stroke-width="9" stroke-linecap="round"/>
    <path d="M157 46 L187 46 A30 30 0 0 0 173 21 Z" fill="#fbbf24" opacity=".85"/><path d="M118 106 L148 106 A30 30 0 0 0 134 81 Z" fill="#fbbf24" opacity=".85"/>
  </svg>`,
  railway: `<svg viewBox="0 0 300 150" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <rect width="300" height="150" fill="#1f2937"/>
    <g fill="#78350f"><rect x="6" y="40" width="8" height="70" rx="2"/><rect x="28" y="40" width="8" height="70" rx="2"/><rect x="50" y="40" width="8" height="70" rx="2"/><rect x="72" y="40" width="8" height="70" rx="2"/><rect x="94" y="40" width="8" height="70" rx="2"/><rect x="116" y="40" width="8" height="70" rx="2"/><rect x="138" y="40" width="8" height="70" rx="2"/><rect x="160" y="40" width="8" height="70" rx="2"/><rect x="182" y="40" width="8" height="70" rx="2"/><rect x="204" y="40" width="8" height="70" rx="2"/><rect x="226" y="40" width="8" height="70" rx="2"/><rect x="248" y="40" width="8" height="70" rx="2"/><rect x="270" y="40" width="8" height="70" rx="2"/><rect x="292" y="40" width="8" height="70" rx="2"/></g>
    <line x1="110" y1="170" x2="200" y2="-20" stroke="#64748b" stroke-width="30"/><line x1="110" y1="170" x2="200" y2="-20" stroke="#f8fafc" stroke-width="2" stroke-dasharray="10 9"/>
    <line x1="0" y1="46" x2="300" y2="46" stroke="#e2e8f0" stroke-width="4"/><line x1="0" y1="104" x2="300" y2="104" stroke="#e2e8f0" stroke-width="4"/>
    <path d="M166 46 L196 46 A30 30 0 0 0 179 19 Z" fill="#fbbf24" opacity=".8"/><path d="M138 104 L108 104 A30 30 0 0 0 125 131 Z" fill="#fbbf24" opacity=".8"/>
  </svg>`,
  crossroads: `<svg viewBox="0 0 300 150" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <rect width="300" height="150" fill="#1e293b"/>
    <line x1="0" y1="80" x2="300" y2="80" stroke="#64748b" stroke-width="30"/><line x1="60" y1="170" x2="240" y2="-10" stroke="#64748b" stroke-width="30"/>
    <line x1="0" y1="80" x2="300" y2="80" stroke="#f8fafc" stroke-width="2" stroke-dasharray="10 9"/><line x1="60" y1="170" x2="240" y2="-10" stroke="#f8fafc" stroke-width="2" stroke-dasharray="10 9"/>
    <path d="M180 80 A30 30 0 0 0 171 59" stroke="#fbbf24" stroke-width="4" fill="none"/><path d="M120 80 A30 30 0 0 0 129 101" stroke="#fbbf24" stroke-width="4" fill="none"/>
  </svg>`,
  fabric: `<svg viewBox="0 0 300 150" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <defs><pattern id="cf" width="14" height="14" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="14" height="14" fill="#be185d"/><rect width="7" height="14" fill="#db2777"/></pattern></defs>
    <rect x="30" y="40" width="240" height="46" rx="4" fill="url(#cf)"/>
    <line x1="190" y1="30" x2="190" y2="96" stroke="#fff" stroke-width="3" stroke-dasharray="5 4"/>
    <rect x="16" y="100" width="268" height="30" rx="5" fill="#fde68a" stroke="#a16207"/>
    <g stroke="#713f12" stroke-width="1.5"><line x1="30" y1="100" x2="30" y2="112"/><line x1="42" y1="100" x2="42" y2="107"/><line x1="54" y1="100" x2="54" y2="112"/><line x1="66" y1="100" x2="66" y2="107"/><line x1="78" y1="100" x2="78" y2="112"/><line x1="90" y1="100" x2="90" y2="107"/><line x1="102" y1="100" x2="102" y2="112"/><line x1="114" y1="100" x2="114" y2="107"/><line x1="126" y1="100" x2="126" y2="112"/><line x1="138" y1="100" x2="138" y2="107"/><line x1="150" y1="100" x2="150" y2="112"/><line x1="162" y1="100" x2="162" y2="107"/><line x1="174" y1="100" x2="174" y2="112"/><line x1="186" y1="100" x2="186" y2="107"/><line x1="198" y1="100" x2="198" y2="112"/><line x1="210" y1="100" x2="210" y2="107"/><line x1="222" y1="100" x2="222" y2="112"/><line x1="234" y1="100" x2="234" y2="107"/><line x1="246" y1="100" x2="246" y2="112"/><line x1="258" y1="100" x2="258" y2="107"/><line x1="270" y1="100" x2="270" y2="112"/></g>
  </svg>`,
  scale: `<svg viewBox="0 0 300 150" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <path d="M130 140 L170 140 L160 130 L140 130Z" fill="#ca8a04"/><line x1="150" y1="130" x2="150" y2="34" stroke="#ca8a04" stroke-width="6" stroke-linecap="round"/>
    <line x1="62" y1="34" x2="238" y2="34" stroke="#facc15" stroke-width="7" stroke-linecap="round"/><circle cx="150" cy="34" r="7" fill="#fef08a"/>
    <g stroke="#fde68a" stroke-width="1.5"><path d="M62 34 L30 86 M62 34 L94 86 M238 34 L206 86 M238 34 L270 86"/></g>
    <path d="M24 86 Q62 104 100 86Z M200 86 Q238 104 276 86Z" fill="#eab308"/>
    <text x="62" y="80" font-family="Times New Roman" font-size="18" fill="#fff" text-anchor="middle" font-style="italic">x</text>
    <text x="238" y="80" font-family="Times New Roman" font-size="18" fill="#fff" text-anchor="middle">−18</text>
  </svg>`,
  detective: `<svg viewBox="0 0 300 150" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <g transform="rotate(-4 80 70)"><rect x="40" y="30" width="80" height="90" rx="6" fill="#f5e6c8"/><circle cx="80" cy="62" r="18" fill="#3b2a14"/><rect x="56" y="88" width="48" height="6" rx="3" fill="#3b2a14" opacity=".5"/></g>
    <g transform="rotate(5 210 70)"><rect x="170" y="28" width="80" height="90" rx="6" fill="#f5e6c8"/><circle cx="210" cy="60" r="18" fill="#3b2a14"/><path d="M182 40 L238 104 M238 40 L182 104" stroke="#dc2626" stroke-width="6" stroke-linecap="round" opacity=".85"/></g>
    <path d="M80 30 Q145 8 210 28" stroke="#dc2626" stroke-width="2" fill="none"/><circle cx="80" cy="30" r="5" fill="#dc2626"/><circle cx="210" cy="28" r="5" fill="#dc2626"/>
    <circle cx="140" cy="118" r="16" fill="none" stroke="#fde68a" stroke-width="4"/><line x1="152" y1="130" x2="166" y2="144" stroke="#fde68a" stroke-width="5" stroke-linecap="round"/>
  </svg>`,
  phone: `<svg viewBox="0 0 300 150" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <rect x="96" y="14" width="108" height="124" rx="16" fill="#052e22" stroke="#34d399" stroke-opacity=".5"/>
    <rect x="106" y="24" width="88" height="34" rx="8" fill="#0b3d2e"/><text x="150" y="46" font-family="Times New Roman" font-size="17" fill="#fde68a" text-anchor="middle" font-style="italic">p → q</text>
    <g fill="#a7f3d0" fill-opacity=".8">${[0, 1, 2].map(r => [0, 1, 2].map(c => `<circle cx="${122 + c * 28}" cy="${76 + r * 20}" r="7"/>`).join("")).join("")}</g>
    <g stroke="#fde68a" stroke-width="3" fill="none" stroke-linecap="round" opacity=".7"><path d="M222 50 q12 14 0 28"/><path d="M232 42 q20 22 0 44"/></g>
  </svg>`,
  bus: `<svg viewBox="0 0 300 150" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <rect x="30" y="22" width="150" height="96" rx="10" fill="#0b1a1f" stroke="#22d3ee" stroke-opacity=".5"/>
    <g font-family="IBM Plex Sans Arabic" font-size="15" fill="#fde68a"><text x="48" y="46">8:30</text><text x="48" y="66">9:10</text><text x="48" y="86">9:50</text><text x="48" y="106" fill="#fff">؟</text></g>
    <g font-size="11" fill="#67e8f9" font-family="IBM Plex Sans Arabic"><text x="110" y="66">+40</text><text x="110" y="86">+40</text></g>
    <rect x="195" y="70" width="90" height="42" rx="10" fill="#facc15"/><rect x="203" y="78" width="20" height="14" rx="3" fill="#0b1a1f" opacity=".7"/><rect x="229" y="78" width="20" height="14" rx="3" fill="#0b1a1f" opacity=".7"/><rect x="255" y="78" width="20" height="14" rx="3" fill="#0b1a1f" opacity=".7"/>
    <circle cx="215" cy="114" r="7" fill="#0b1a1f"/><circle cx="265" cy="114" r="7" fill="#0b1a1f"/>
  </svg>`,
  road: `<svg viewBox="0 0 300 150" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <circle cx="230" cy="52" r="22" fill="#fbbf24" fill-opacity=".85"/>
    <path d="M0 105 L60 80 L110 96 L170 70 L230 92 L300 78 L300 150 L0 150 Z" fill="#4c1d95" fill-opacity=".7"/>
    <path d="M120 150 L150 100 L160 100 L200 150 Z" fill="#27272a"/>
    <g stroke="#fbbf24" stroke-width="3"><line x1="157" y1="106" x2="158" y2="114"/><line x1="160" y1="122" x2="162" y2="134"/><line x1="165" y1="140" x2="167" y2="150"/></g>
    <g font-family="Times New Roman" font-size="20" fill="#ede9fe"><text x="18" y="40">X = A</text><text x="70" y="30" font-size="13">−1</text><text x="88" y="40">B</text></g>
  </svg>`,
  reserve: `<svg viewBox="0 0 300 150" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <g stroke="#fff" stroke-opacity=".12">${[30, 60, 90, 120].map(y => `<line x1="0" y1="${y}" x2="300" y2="${y}"/>`).join("")}${[40, 80, 120, 160, 200, 240, 280].map(x => `<line x1="${x}" y1="0" x2="${x}" y2="150"/>`).join("")}</g>
    <path d="M80 120 L200 30 L250 110 Z" fill="#f59e0b" fill-opacity=".35" stroke="#fbbf24" stroke-width="3" stroke-linejoin="round"/>
    <g><circle cx="80" cy="120" r="6" fill="#fbbf24"/><circle cx="200" cy="30" r="6" fill="#fb7185"/><circle cx="250" cy="110" r="6" fill="#7dd3fc"/></g>
    <g font-family="Times New Roman" font-size="20" fill="#fde68a"><text x="18" y="50">| a  b |</text><text x="18" y="76">| c  d |</text></g>
  </svg>`,
  pool: `<svg viewBox="0 0 300 150" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <g stroke-width="5" stroke-dasharray="6 6">${[40, 75, 110].map(y => `<line x1="0" y1="${y}" x2="300" y2="${y}" stroke="#fca5a5" stroke-opacity=".7"/>`).join("")}</g>
    <g font-family="Times New Roman" font-size="22" fill="#e0f2fe"><text x="30" y="64">[ 4 7 3 ]</text><text x="128" y="64">·</text><text x="146" y="64">[ 7 4 2 ]</text><text x="236" y="64" fill="#fb923c">= 62</text></g>
    <path d="M190 100 q10 -10 20 0 t20 0 t20 0" stroke="#fde68a" stroke-width="3" fill="none"/>
    <circle cx="180" cy="98" r="6" fill="#fde68a"/>
  </svg>`,
  equip: `<svg viewBox="0 0 300 150" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <path d="M0 138 L300 138" stroke="#fbbf24" stroke-width="10" stroke-dasharray="14 14"/>
    <g fill="#fbbf24"><rect x="150" y="70" width="80" height="40" rx="6"/><rect x="200" y="48" width="30" height="26" rx="4"/><circle cx="168" cy="116" r="12" fill="#111827" stroke="#fbbf24" stroke-width="4"/><circle cx="214" cy="116" r="12" fill="#111827" stroke="#fbbf24" stroke-width="4"/></g>
    <path d="M150 80 L100 40 L70 70" stroke="#fde68a" stroke-width="6" fill="none" stroke-linecap="round"/>
    <g font-family="Times New Roman" font-size="20" fill="#fde68a"><text x="22" y="40">[ 2  5 ]</text><text x="40" y="70">+</text><text x="22" y="100">[ 1  3 ]</text></g>
  </svg>`,
  stadium: `<svg viewBox="0 0 300 150" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <path d="M70 22 L62 128 M230 22 L238 128" stroke="#e3f3e8" stroke-width="3" fill="none"/>
    <path d="M70 22 L80 22 M70 128 L80 128 M230 22 L220 22 M230 128 L220 128" stroke="#e3f3e8" stroke-width="3"/>
    <g>${[0, 1, 2].map(i => [0, 1, 2, 3].map(j => `<rect x="${92 + j * 32}" y="${32 + i * 32}" width="22" height="20" rx="5" fill="${i === 1 && j === 2 ? "#fcd34d" : "#e3f3e8"}" fill-opacity="${i === 1 && j === 2 ? 1 : .3}"/>`).join("")).join("")}</g>
    <text x="255" y="60" fill="#fcd34d" font-family="Times New Roman" font-style="italic" font-size="22">a<tspan font-size="13" dy="6">23</tspan></text>
  </svg>`,
  factory: `<svg viewBox="0 0 300 150" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <path d="M60 130 L60 60 L150 40 L230 70 L230 130 Z" fill="#6fc7cf" fill-opacity=".25" stroke="#a8d5cf" stroke-width="2"/>
    <line x1="20" y1="150" x2="190" y2="0" stroke="#ffd166" stroke-width="3" stroke-dasharray="9 7"/>
    <line x1="60" y1="150" x2="230" y2="0" stroke="#ffd166" stroke-opacity=".45" stroke-width="3" stroke-dasharray="9 7"/>
    <g fill="#e0f0ee">${[[60, 60], [150, 40], [230, 70], [230, 130], [60, 130]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="5"/>`).join("")}</g>
    <circle cx="60" cy="130" r="8" fill="#2fbf71"/>
    <g transform="translate(250 22)" fill="#e0f0ee" fill-opacity=".85"><path d="M0 0 L10 -6 L18 0 L18 22 L0 22 Z"/><rect x="5" y="8" width="8" height="14" fill="#0f4c5c"/></g>
  </svg>`,
  launch: `<svg viewBox="0 0 300 150" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <g fill="#fff" fill-opacity=".6">${[[20, 20], [60, 40], [110, 15], [170, 30], [230, 12], [280, 45], [40, 70], [260, 80]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="1.4"/>`).join("")}</g>
    <path d="M120 150 L120 60 L250 60 L250 150 Z" fill="#ffb703" fill-opacity=".22"/>
    <path d="M120 150 L120 60 M250 150 L250 60 M100 60 L270 60" stroke="#ffb703" stroke-width="3" fill="none"/>
    <g transform="translate(185 112)"><path d="M0 -44 C 12 -30, 12 -10, 9 4 L -9 4 C -12 -10, -12 -30, 0 -44 Z" fill="#e9eef7"/><circle cx="0" cy="-22" r="5" fill="#3a86ff"/><path d="M-9 -4 L-18 8 L-9 4 Z M9 -4 L18 8 L9 4 Z" fill="#e8486a"/><path d="M-5 5 L0 22 L5 5 Z" fill="#ffb703"/></g>
  </svg>`,
  farm: `<svg viewBox="0 0 300 150" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <path d="M0 150 L0 40 L300 120 L300 150 Z" fill="#6fd394" fill-opacity=".25"/>
    <line x1="0" y1="40" x2="300" y2="120" stroke="#f4d35e" stroke-width="4" stroke-dasharray="12 8"/>
    <g fill="#e9d8a6">${Array.from({length: 7}, (_, i) => `<rect x="${12 + i * 44}" y="${40 + (12 + i * 44) * 80 / 300 - 14}" width="5" height="22" rx="1.5"/>`).join("")}</g>
    <g><ellipse cx="70" cy="118" rx="14" ry="9" fill="#fff"/><circle cx="84" cy="112" r="6" fill="#3b3b3b"/><ellipse cx="150" cy="132" rx="12" ry="8" fill="#fff"/><circle cx="162" cy="127" r="5" fill="#3b3b3b"/></g>
    <g><ellipse cx="230" cy="62" rx="12" ry="8" fill="#fff" fill-opacity=".85"/><circle cx="242" cy="57" r="5" fill="#3b3b3b"/></g>
    <circle cx="255" cy="28" r="12" fill="#f4d35e" fill-opacity=".85"/>
  </svg>`,
  rail: `<svg viewBox="0 0 300 150" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <g stroke="#ffffff" stroke-opacity=".08">${Array.from({length: 13}, (_, i) => `<line x1="${i * 25}" y1="0" x2="${i * 25}" y2="150"/>`).join("")}</g>
    <polyline points="20,110 90,110" fill="none" stroke="#f4b860" stroke-width="5" stroke-linecap="round"/>
    <circle cx="90" cy="110" r="5" fill="#22303f" stroke="#f4b860" stroke-width="3"/>
    <polyline points="90,80 150,50" fill="none" stroke="#6fd3c1" stroke-width="5" stroke-linecap="round"/>
    <circle cx="90" cy="80" r="5" fill="#6fd3c1"/>
    <polyline points="160,40 200,90 240,40" fill="none" stroke="#f08a8a" stroke-width="5" stroke-linejoin="round" stroke-linecap="round"/>
    <g fill="#e9d8a6"><rect x="40" y="96" width="34" height="12" rx="3"/><circle cx="48" cy="111" r="3"/><circle cx="66" cy="111" r="3"/></g>
    <g stroke="#e9d8a6" stroke-opacity=".5" stroke-width="2">${Array.from({length: 12}, (_, i) => `<line x1="${15 + i * 24}" y1="132" x2="${25 + i * 24}" y2="132"/>`).join("")}</g>
    <line x1="0" y1="128" x2="300" y2="128" stroke="#e9d8a6" stroke-opacity=".6" stroke-width="2"/>
    <line x1="0" y1="136" x2="300" y2="136" stroke="#e9d8a6" stroke-opacity=".6" stroke-width="2"/>
  </svg>`,
  airport: `<svg viewBox="0 0 300 150" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <rect x="18" y="18" width="150" height="114" rx="10" fill="#0b111d" stroke="#2c3d5c" stroke-width="2"/>
    ${[0, 1, 2].map(k => `<rect x="28" y="${30 + k * 34}" width="44" height="24" rx="4" fill="#182437"/><text x="50" y="${47 + k * 34}" font-family="Courier New, monospace" font-weight="700" font-size="13" fill="#ffd166" text-anchor="middle">SV${k + 1}</text><rect x="114" y="${30 + k * 34}" width="44" height="24" rx="4" fill="#182437"/><text x="136" y="${47 + k * 34}" font-family="Courier New, monospace" font-weight="700" font-size="13" fill="#7fe0c4" text-anchor="middle">${"ABC"[k]}</text>`).join("")}
    <path d="M72 42 C 95 42, 92 110, 114 110 M72 76 C 95 76, 92 42, 114 42 M72 110 C 95 110, 92 76, 114 76" fill="none" stroke="#ffd166" stroke-width="2.4"/>
    <g transform="translate(232 62) rotate(-28)" fill="#e8eef9"><path d="M-40 0 C -30 -6, 30 -6, 42 0 C 30 6, -30 6, -40 0z"/><path d="M-4 -3 L -18 -34 L -8 -34 L 14 -3z M-4 3 L -18 34 L -8 34 L 14 3z M-36 -2 L -44 -14 L -38 -14 L -28 -2z"/></g>
    ${[0, 1, 2, 3, 4, 5].map(k => `<circle cx="${190 + k * 18}" cy="128" r="3.5" fill="#ffd166"/>`).join("")}</svg>`,
  shop: `<svg viewBox="0 0 300 150" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <rect x="18" y="14" width="190" height="122" rx="12" fill="#2c6f66"/><rect x="138" y="22" width="62" height="106" rx="9" fill="#6a4f8a"/>
    <ellipse cx="78" cy="78" rx="56" ry="52" fill="#3b8277"/><ellipse cx="84" cy="88" rx="40" ry="38" fill="#4c968a"/><ellipse cx="88" cy="98" rx="26" ry="25" fill="#62a99c"/><ellipse cx="90" cy="104" rx="14" ry="13" fill="#7dbcae"/>
    <g font-family="Times New Roman, serif" font-weight="700" font-size="13" fill="#fff" text-anchor="middle"><text x="78" y="38">Q</text><text x="84" y="61">Z</text><text x="88" y="82">W</text><text x="90" y="108">N</text><text x="169" y="40">I</text></g>
    <g transform="translate(236 62) rotate(-8)"><rect x="-30" y="-22" width="60" height="44" rx="6" fill="#d7b17c"/><rect x="-5" y="-22" width="10" height="44" fill="#b98f57"/><text x="0" y="7" font-family="Times New Roman, serif" font-size="18" fill="#2d1f0e" text-anchor="middle">√2</text></g>
    <g transform="translate(252 112) rotate(6)"><rect x="-24" y="-16" width="48" height="32" rx="5" fill="#e8c38f"/><text x="0" y="6" font-family="Times New Roman, serif" font-size="15" fill="#2d1f0e" text-anchor="middle">¾</text></g>
    <rect x="0" y="142" width="300" height="8" fill="#b9824a"/></svg>`,
  lab: `<svg viewBox="0 0 300 150" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <g stroke="#0f766e" stroke-opacity=".12">${Array.from({ length: 16 }, (_, k) => `<line x1="${k * 20}" y1="0" x2="${k * 20}" y2="150"/>`).join("")}${Array.from({ length: 8 }, (_, k) => `<line x1="0" y1="${k * 20}" x2="300" y2="${k * 20}"/>`).join("")}</g>
    <rect x="150" y="40" width="70" height="70" rx="6" fill="#0f766e"/><rect x="226" y="40" width="22" height="70" rx="4" fill="#14b8a6"/><rect x="150" y="116" width="70" height="20" rx="4" fill="#14b8a6"/><rect x="226" y="116" width="22" height="20" rx="4" fill="#f59e0b"/>
    <text x="185" y="82" font-family="serif" font-style="italic" font-size="24" fill="#fff" text-anchor="middle">x²</text>
    <text x="60" y="95" font-family="serif" font-size="30" fill="#0d3f3d" text-anchor="middle">(x+1)²</text></svg>`,
  paper: `<svg viewBox="0 0 300 150" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <rect x="40" y="26" width="170" height="104" fill="#fffaf0" stroke="#d6c4a1" transform="rotate(-4 125 78)"/>
    <path d="M60 64 h120" stroke="#b45309" stroke-width="2" stroke-dasharray="7 6" transform="rotate(-4 125 78)"/>
    <text x="118" y="104" font-family="serif" font-size="22" fill="#7c2d12" text-anchor="middle" transform="rotate(-4 125 78)">x²−6x−20 ÷ (x+2)</text>
    <g transform="translate(232 54) rotate(25)"><circle cx="0" cy="0" r="11" fill="none" stroke="#7c2d12" stroke-width="4"/><circle cx="0" cy="30" r="11" fill="none" stroke="#7c2d12" stroke-width="4"/>
      <path d="M8 6 L48 30 M8 24 L48 2" stroke="#57534e" stroke-width="5" stroke-linecap="round"/></g></svg>`,
  night: `<svg viewBox="0 0 300 150" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    ${Array.from({ length: 34 }, (_, k) => `<circle cx="${(k * 89) % 300}" cy="${(k * 37) % 150}" r="${k % 3 ? 0.9 : 1.6}" fill="#fff" opacity="${k % 2 ? .5 : .9}"/>`).join("")}
    <line x1="0" y1="92" x2="300" y2="92" stroke="#9fb0d0" stroke-opacity=".4"/>
    <path d="M10 150 C 60 -10, 110 10, 150 92 S 240 190, 290 0" fill="none" stroke="#a78bfa" stroke-width="4" stroke-linecap="round"/>
    <circle cx="150" cy="92" r="6" fill="#4fd1c5"/><circle cx="63" cy="92" r="6" fill="#4fd1c5"/><circle cx="246" cy="92" r="6" fill="#4fd1c5"/></svg>`,
  blueprint: `<svg viewBox="0 0 300 150" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <g stroke="#fff" stroke-opacity=".1">${Array.from({ length: 31 }, (_, k) => `<line x1="${k * 10}" y1="0" x2="${k * 10}" y2="150"/>`).join("")}${Array.from({ length: 16 }, (_, k) => `<line x1="0" y1="${k * 10}" x2="300" y2="${k * 10}"/>`).join("")}</g>
    <line x1="20" y1="120" x2="280" y2="120" stroke="#7dd3fc" stroke-width="3"/>
    <line x1="170" y1="30" x2="170" y2="120" stroke="#fb923c" stroke-width="3" stroke-dasharray="6 5"/>
    <path d="M170 106 h14 v14" fill="none" stroke="#fff" stroke-width="2"/>
    <path d="M120 120 A 52 52 0 0 1 220 120" fill="none" stroke="#fff" stroke-opacity=".55" stroke-width="1.5"/>
    <circle cx="170" cy="30" r="6" fill="#fb923c"/><text x="182" y="34" font-family="serif" font-style="italic" font-size="18" fill="#fff">P</text></svg>`,
  sadu: `<svg viewBox="0 0 300 150" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    ${[0, 128].map(y => `<rect x="0" y="${y}" width="300" height="22" fill="#2b1a14"/>` + Array.from({ length: 22 }, (_, k) => `<polygon points="${k * 14 - 7},${y + 2} ${k * 14 + 7},${y + 2} ${k * 14},${y + 20}" fill="${k % 2 ? "#c27a0e" : "#b3261e"}"/>`).join("")).join("")}
    <polygon points="40,110 110,110 75,40" fill="#b3261e" stroke="#2b1a14" stroke-width="2.5"/>
    <polygon points="125,110 205,110 125,50" fill="#2b1a14"/><path d="M125 98 h12 v12" fill="none" stroke="#fffaf1" stroke-width="2"/>
    <polygon points="215,110 290,110 230,75" fill="#c27a0e" stroke="#2b1a14" stroke-width="2.5"/></svg>`,
  robot: `<svg viewBox="0 0 300 150" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    ${Array.from({ length: 14 }, (_, i) => Array.from({ length: 7 }, (_, j) => `<circle cx="${i * 22 + 8}" cy="${j * 22 + 8}" r="1.4" fill="#0a7c78" fill-opacity=".35"/>`).join("")).join("")}
    <polygon points="60,122 250,122 170,28" fill="#d2efeb" stroke="#55707a" stroke-width="3" stroke-dasharray="9 7" stroke-linejoin="round"/>
    <path d="M60 122 L88 122 A28 28 0 0 0 81.3 103.8 Z" fill="#0a7c78"/><path d="M250 122 L222 122 A28 28 0 0 1 228.5 103.8 Z" fill="#b86e00"/>
    <path d="M170 28 L152.6 49.4 A28 28 0 0 0 187.1 50.2 Z" fill="#c0265e"/>
    <g transform="translate(118 74) rotate(-49)"><rect x="-17" y="-14" width="34" height="28" rx="7" fill="#b86e00" stroke="#10242c" stroke-width="2.5"/><rect x="2" y="-9" width="11" height="18" rx="3" fill="#fff"/><circle cx="8" cy="-4" r="2.4" fill="#0a7c78"/><circle cx="8" cy="4" r="2.4" fill="#0a7c78"/></g></svg>`,
  puzzle: `<svg viewBox="0 0 300 150" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    ${Array.from({ length: 12 }, (_, i) => Array.from({ length: 6 }, (_, j) => `<circle cx="${i * 26 + 10}" cy="${j * 26 + 10}" r="1.2" fill="#c99a5f" fill-opacity=".6"/>`).join("")).join("")}
    <rect x="160" y="18" width="124" height="116" rx="16" fill="#3a2e22" fill-opacity=".14"/>
    <polygon points="178,104 262,112 214,40" fill="#3a2e22"/>
    <g transform="translate(92 80) rotate(-28)"><polygon points="-44,24 40,32 -8,-40" fill="#cfc8f7" stroke="#4c3fc4" stroke-width="3" stroke-linejoin="round"/>
      <circle cx="-26" cy="14" r="5" fill="#d9480f"/><circle cx="24" cy="20" r="5" fill="#2b8a3e"/><circle cx="-4" cy="-20" r="5" fill="#ae3ec9"/></g>
    <path d="M128 52 C 148 30, 170 34, 182 50" fill="none" stroke="#7a6650" stroke-width="2" stroke-dasharray="5 5"/></svg>`,
  bridge: `<svg viewBox="0 0 300 150" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <rect x="0" y="96" width="300" height="8" fill="#56636f"/>
    <path d="M10 96 L40 40 L70 96 L100 40 L130 96 L160 40 L190 96 L220 40 L250 96 L280 40 L290 96 M40 40 H280" fill="none" stroke="#b23a0e" stroke-width="6" stroke-linejoin="round" stroke-linecap="round"/>
    ${[40, 100, 160, 220, 280].map(x => `<circle cx="${x}" cy="40" r="4.5" fill="#fbfaf7" stroke="#1d2125" stroke-width="2"/>`).join("")}
    <rect x="0" y="0" width="300" height="9" fill="#f5b700"/><path d="M0 0 L9 9 M20 0 L29 9 M40 0 L49 9 M60 0 L69 9 M80 0 L89 9 M100 0 L109 9 M120 0 L129 9 M140 0 L149 9 M160 0 L169 9 M180 0 L189 9 M200 0 L209 9 M220 0 L229 9 M240 0 L249 9 M260 0 L269 9 M280 0 L289 9" stroke="#1d2125" stroke-width="7"/>
    <text x="150" y="134" text-anchor="middle" fill="#1864ab" font-family="IBM Plex Mono, monospace" font-weight="600" font-size="20">SSS · SAS</text></svg>`,
  tent: `<svg viewBox="0 0 300 150" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <circle cx="250" cy="34" r="14" fill="#fff6d8"/><path d="M0 128 Q 80 116 150 126 T 300 122 V150 H0Z" fill="#d9ad6b"/>
    <polygon points="90,126 210,126 150,22" fill="#f6ead2" stroke="#2a2118" stroke-width="3" stroke-linejoin="round"/>
    <path d="M100 112 L150 34 L200 112" fill="none" stroke="#a0441c" stroke-width="3" stroke-dasharray="10 6"/>
    <path d="M136 126 L150 96 L164 126Z" fill="#2a2118"/>
    <line x1="116" y1="70" x2="128" y2="78" stroke="#1864ab" stroke-width="3.5"/><line x1="184" y1="70" x2="172" y2="78" stroke="#1864ab" stroke-width="3.5"/>
    <path d="M112 126 A 22 22 0 0 0 102 109" fill="none" stroke="#e67700" stroke-width="3"/><path d="M188 126 A 22 22 0 0 1 198 109" fill="none" stroke="#e67700" stroke-width="3"/></svg>`,
  gps: `<svg viewBox="0 0 300 150" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <rect x="40" y="12" width="220" height="126" rx="14" fill="#dfeee0"/>
    <path d="M60 12V138M100 12V138M140 12V138M180 12V138M220 12V138M40 45H260M40 80H260M40 115H260" stroke="#1d2433" stroke-opacity=".12"/>
    <polygon points="90,40 110,112 200,122" fill="rgba(91,60,196,.18)" stroke="#5b3cc4" stroke-width="3" stroke-linejoin="round"/>
    <g fill="#e03131"><path d="M90 40c-3-6-8-9-8-15a8 8 0 0 1 16 0c0 6-5 9-8 15z"/><path d="M110 112c-3-6-8-9-8-15a8 8 0 0 1 16 0c0 6-5 9-8 15z"/><path d="M200 122c-3-6-8-9-8-15a8 8 0 0 1 16 0c0 6-5 9-8 15z"/></g>
    <text x="230" y="60" text-anchor="middle" fill="#5b3cc4" font-family="IBM Plex Mono, monospace" font-weight="600" font-size="15">(x, y)</text></svg>`,
  mosaic: `<svg viewBox="0 0 300 150" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <defs><linearGradient id="mg1" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f59e0b"/><stop offset="1" stop-color="#b45309"/></linearGradient>
    <linearGradient id="mg2" x1="0" y1="1" x2="1" y2="0"><stop offset="0" stop-color="#0ea5e9"/><stop offset="1" stop-color="#1d4ed8"/></linearGradient></defs>
    <rect width="300" height="150" fill="#1e102b"/>
    <polygon points="150,16 68,132 150,132" fill="url(#mg1)" fill-opacity=".86" stroke="#fde68a" stroke-width="2.5"/>
    <polygon points="150,16 150,132 232,132" fill="url(#mg2)" fill-opacity=".84" stroke="#fde68a" stroke-width="2.5"/>
    <line x1="150" y1="16" x2="150" y2="132" stroke="#fef3c7" stroke-width="2" stroke-dasharray="5 4"/>
    <line x1="104" y1="74" x2="114" y2="82" stroke="#fef3c7" stroke-width="3"/><line x1="196" y1="74" x2="186" y2="82" stroke="#fef3c7" stroke-width="3"/>
    <path d="M90 132 A 22 22 0 0 0 82 114" fill="none" stroke="#fde047" stroke-width="3"/><path d="M210 132 A 22 22 0 0 1 218 114" fill="none" stroke="#fde047" stroke-width="3"/></svg>`,
  radar: `<svg viewBox="0 0 300 150" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <rect width="300" height="150" fill="#071521"/>
    <g stroke="#22d3ee" stroke-opacity=".18" fill="none"><circle cx="150" cy="75" r="24"/><circle cx="150" cy="75" r="48"/><circle cx="150" cy="75" r="72"/><line x1="40" y1="75" x2="260" y2="75"/><line x1="150" y1="5" x2="150" y2="145"/></g>
    <polygon points="150,75 215,75 150,30" fill="rgba(34,211,238,.2)" stroke="#38bdf8" stroke-width="2.5" stroke-linejoin="round"/>
    <g fill="#22d3ee"><circle cx="150" cy="75" r="4.5"/><circle cx="215" cy="75" r="4.5"/><circle cx="150" cy="30" r="4.5"/></g>
    <text x="234" y="40" text-anchor="middle" fill="#67e8f9" font-family="IBM Plex Mono, monospace" font-weight="600" font-size="13">(2a, 2b)</text></svg>`,
  river: `<svg viewBox="0 0 300 150" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <path d="M0 58 Q 75 50 150 58 T 300 56 M0 82 Q 75 74 150 82 T 300 80" fill="none" stroke="#4dabf7" stroke-width="2" opacity=".7"/>
    <polygon points="70,122 230,122 150,30" fill="rgba(11,114,133,.16)" stroke="#0b7285" stroke-width="3" stroke-linejoin="round"/>
    <path d="M92 122 A 22 22 0 0 0 86 106" fill="none" stroke="#d97706" stroke-width="3"/><path d="M208 122 A 22 22 0 0 1 214 106 M203 122 A 27 27 0 0 1 210 102" fill="none" stroke="#c2255c" stroke-width="3"/>
    <line x1="150" y1="30" x2="150" y2="2" stroke="#1f2328" stroke-width="3"/><path d="M150 2 l 22 7 l -22 7 z" fill="#e03131"/>
    <text x="150" y="144" text-anchor="middle" fill="#1f2328" font-family="IBM Plex Mono, monospace" font-weight="600" font-size="15">ASA · AAS</text></svg>`,
  circuit: `<svg viewBox="0 0 300 150" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <g fill="none" stroke="#f0a35e" stroke-width="2.5" opacity=".7"><path d="M0 30 H80 L100 50 H190 L210 30 H300"/><path d="M0 128 H70 L90 108 H300"/></g>
    ${[40, 85, 130, 175].map((x, k) => `<rect x="${x}" y="62" width="38" height="34" rx="7" fill="#e6efe9" fill-opacity=".14" stroke="#e6efe9" stroke-width="1.5"/><text x="${x + 19}" y="85" text-anchor="middle" fill="#e6efe9" font-family="Times New Roman, serif" font-size="16">${[3, 10, 40, 165][k]}</text>`).join("")}
    <circle cx="245" cy="79" r="22" fill="#4ade80" fill-opacity=".25" stroke="#4ade80" stroke-width="3"/><text x="245" y="85" text-anchor="middle" fill="#4ade80" font-family="Times New Roman, serif" font-weight="700" font-size="18">0</text></svg>`,
  eid: `<svg viewBox="0 0 300 150" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <path d="M0 14 Q 150 54 300 14" fill="none" stroke="#6b6f9a" stroke-width="1.5"/>
    ${[20, 55, 90, 125, 160, 195, 230, 265].map((x, k) => { const y = 14 + 40 * (1 - ((x - 150) / 150) ** 2) * .98; return `<circle cx="${x}" cy="${y + 5}" r="5" fill="${["#ff6b9a", "#ffd43b", "#69db7c", "#74c0fc"][k % 4]}"/>`; }).join("")}
    <circle cx="210" cy="96" r="36" fill="none" stroke="#6b6f9a" stroke-width="1.5" stroke-dasharray="4 5"/>
    <line x1="210" y1="96" x2="210" y2="64" stroke="#ffd36b" stroke-width="4" stroke-linecap="round"/><circle cx="210" cy="60" r="7" fill="#fff6d8" stroke="#ffd36b" stroke-width="3"/>
    <text x="90" y="112" text-anchor="middle" fill="#ffd36b" font-family="Times New Roman, serif" font-style="italic" font-size="26">a + bi</text>
    <text x="252" y="102" fill="#e6e4f7" font-family="Times New Roman, serif" font-style="italic" font-size="15">i² = −1</text></svg>`,
  fountain: `<svg viewBox="0 0 300 150" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <path d="M110 117 Q 165 -70 220 117" fill="none" stroke="#9be7fb" stroke-width="4" opacity=".95"/>
    <line x1="0" y1="62" x2="300" y2="62" stroke="#ffd43b" stroke-width="2" stroke-dasharray="6 5"/>
    <circle cx="131" cy="62" r="5" fill="#69db7c"/><circle cx="199" cy="62" r="5" fill="#69db7c"/>
    <text x="30" y="40" fill="#fff" font-family="Times New Roman, serif" font-style="italic" font-size="17">b² − 4ac</text></svg>`,
  pearl: `<svg viewBox="0 0 300 150" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <path d="M0 63 Q 15 59 30 63 T 60 63 T 90 63 T 120 63 T 150 63 T 180 63 T 210 63 T 240 63 T 270 63 T 300 63" fill="none" stroke="#fff" stroke-width="2" opacity=".8"/>
    <path d="M20 0 C 50 150, 90 120, 120 63 S 175 -20, 200 63 S 260 140, 290 0" fill="none" stroke="#ffd59a" stroke-width="3.5"/>
    <defs><radialGradient id="lpg" cx=".35" cy=".3"><stop offset="0" stop-color="#fff"/><stop offset=".45" stop-color="#f1e8d8"/><stop offset="1" stop-color="#bfae92"/></radialGradient></defs>
    ${[38, 120, 200, 268].map(x => `<circle cx="${x}" cy="63" r="8" fill="url(#lpg)"/>`).join("")}</svg>`,
  vault: `<svg viewBox="0 0 300 150" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <rect x="150" y="16" width="124" height="118" rx="18" fill="#3d5a73"/><rect x="158" y="24" width="108" height="102" rx="12" fill="none" stroke="#fff" stroke-opacity=".3" stroke-width="2"/>
    <g transform="translate(212 75)"><circle r="30" fill="none" stroke="#fff" stroke-width="5"/><path d="M0 -36V36M-36 0H36M-25 -25L25 25M25 -25L-25 25" stroke="#fff" stroke-width="4" stroke-linecap="round"/><circle r="9" fill="#e6b75e"/></g>
    <g transform="translate(40 62) rotate(-18)"><circle cx="14" cy="14" r="12" fill="none" stroke="#e6b75e" stroke-width="6"/><path d="M26 14h62M74 14v12M84 14v10" fill="none" stroke="#e6b75e" stroke-width="6" stroke-linecap="round"/></g>
    <text x="60" y="122" fill="#e6b75e" font-family="Times New Roman, serif" font-style="italic" font-size="20">x⁴ − 5x² + 4 = 0</text></svg>`,
};
