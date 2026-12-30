// 24 distinct curated 16:9 desktop wallpaper artworks rendered as crisp local SVG data URLs.

function toSvgDataUrl(inner, defs = '') {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1280 720" width="1280" height="720" preserveAspectRatio="xMidYMid slice"><defs>${defs}</defs>${inner}</svg>`
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`
}

function starField(seed, count, maxY = 440, color = '#FFFFFF') {
  let s = seed
  const rand = () => {
    s = (s * 1664525 + 1013904223) % 4294967296
    return s / 4294967296
  }
  let out = ''
  for (let i = 0; i < count; i += 1) {
    const x = Math.round(rand() * 1280)
    const y = Math.round(rand() * maxY)
    const r = (rand() * 1.9 + 0.6).toFixed(1)
    const o = (rand() * 0.72 + 0.22).toFixed(2)
    out += `<circle cx="${x}" cy="${y}" r="${r}" fill="${color}" opacity="${o}"/>`
  }
  return out
}

function cityWindows(seed, buildings) {
  let s = seed
  const rand = () => {
    s = (s * 1103515245 + 12345) % 2147483648
    return s / 2147483648
  }
  let out = ''
  buildings.forEach(([x, y, w, h, color]) => {
    out += `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${color}"/>`
    for (let wy = y + 14; wy < y + h - 18; wy += 16) {
      for (let wx = x + 10; wx < x + w - 12; wx += 14) {
        if (rand() > 0.42) {
          const glow = rand() > 0.72 ? '#F6C76A' : rand() > 0.45 ? '#58E0C2' : '#7BA7F7'
          const op = (rand() * 0.55 + 0.28).toFixed(2)
          out += `<rect x="${wx}" y="${wy}" width="6" height="8" rx="1" fill="${glow}" opacity="${op}"/>`
        }
      }
    }
  })
  return out
}

export const ARTWORKS = {
  starryPeak: toSvgDataUrl(
    `<rect width="1280" height="720" fill="url(#sky)"/>
     ${starField(101, 130, 400, '#E2E8F0')}
     <ellipse cx="760" cy="180" rx="460" ry="70" transform="rotate(-14 760 180)" fill="url(#milky)" opacity="0.55"/>
     <circle cx="960" cy="152" r="56" fill="url(#moon)"/>
     <circle cx="960" cy="152" r="105" fill="#F6C76A" opacity="0.1"/>
     <path d="M0 490 L180 340 L340 430 L560 250 L740 390 L930 280 L1140 415 L1280 340 L1280 720 L0 720Z" fill="#13223E"/>
     <path d="M560 250 L628 338 L576 318 L540 346 L508 320Z" fill="#B8CAE8" opacity="0.82"/>
     <path d="M930 280 L988 355 L948 334 L916 362 L884 335Z" fill="#DCE6F7" opacity="0.72"/>
     <path d="M0 545 L220 420 L460 520 L690 400 L970 535 L1280 430 L1280 720 L0 720Z" fill="#0B1528"/>
     <rect y="560" width="1280" height="160" fill="url(#lake)"/>
     <path d="M900 590 Q960 600 1020 590 M870 618 Q960 630 1050 618 M915 648 Q960 656 1005 648" stroke="#F6C76A" stroke-width="2.5" opacity="0.45" fill="none" stroke-linecap="round"/>`,
    `<linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#071022"/><stop offset="55%" stop-color="#112447"/><stop offset="100%" stop-color="#1C3D63"/></linearGradient>
     <linearGradient id="milky" x1="0" y1="0" x2="1" y2="0"><stop offset="0%" stop-color="#58E0C2" stop-opacity="0"/><stop offset="50%" stop-color="#76C9E8" stop-opacity="0.65"/><stop offset="100%" stop-color="#F6C76A" stop-opacity="0"/></linearGradient>
     <radialGradient id="moon"><stop offset="0%" stop-color="#FFF3D1"/><stop offset="100%" stop-color="#F6C76A"/></radialGradient>
     <linearGradient id="lake" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#0F2644"/><stop offset="100%" stop-color="#070E1D"/></linearGradient>`
  ),

  auroraLake: toSvgDataUrl(
    `<rect width="1280" height="720" fill="url(#aSky)"/>
     ${starField(202, 110, 360, '#D7FBF2')}
     <path d="M-40 280 C180 120 380 340 620 180 C860 20 1080 280 1320 110 L1320 260 C1060 390 830 170 610 300 C380 420 180 230 -40 360Z" fill="url(#aur1)" opacity="0.62"/>
     <path d="M40 200 C280 40 490 250 760 110 C1000 -10 1120 200 1320 70 L1320 170 C1090 280 960 110 740 210 C490 330 270 150 40 290Z" fill="url(#aur2)" opacity="0.45"/>
     <path d="M0 470 L170 365 L350 440 L520 350 L740 465 L960 345 L1170 435 L1280 375 L1280 720 L0 720Z" fill="#0A1926"/>
     <rect y="505" width="1280" height="215" fill="url(#aLake)"/>
     <ellipse cx="640" cy="595" rx="440" ry="70" fill="#58E0C2" opacity="0.12"/>
     <path d="M0 540 L70 470 L95 540 L125 460 L155 545 L180 495 L205 555 L0 580Z" fill="#06101B"/>
     <path d="M1280 545 L1200 465 L1170 538 L1135 452 L1100 545 L1065 490 L1035 555 L1280 580Z" fill="#06101B"/>`,
    `<linearGradient id="aSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#04101C"/><stop offset="60%" stop-color="#0B2235"/><stop offset="100%" stop-color="#133A46"/></linearGradient>
     <linearGradient id="aur1" x1="0" y1="0" x2="1" y2="0"><stop offset="0%" stop-color="#22D3EE" stop-opacity="0.1"/><stop offset="40%" stop-color="#58E0C2"/><stop offset="75%" stop-color="#38BDF8"/><stop offset="100%" stop-color="#58E0C2" stop-opacity="0.1"/></linearGradient>
     <linearGradient id="aur2" x1="0" y1="0" x2="1" y2="0"><stop offset="0%" stop-color="#F6C76A" stop-opacity="0"/><stop offset="50%" stop-color="#58E0C2" stop-opacity="0.8"/><stop offset="100%" stop-color="#60A5FA" stop-opacity="0.1"/></linearGradient>
     <linearGradient id="aLake" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#0E303D"/><stop offset="100%" stop-color="#06121C"/></linearGradient>`
  ),

  goldenOcean: toSvgDataUrl(
    `<rect width="1280" height="720" fill="url(#gSky)"/>
     <circle cx="640" cy="390" r="170" fill="#F6C76A" opacity="0.16"/>
     <circle cx="640" cy="390" r="88" fill="url(#gSun)"/>
     <path d="M0 320 Q220 270 430 315 Q680 355 920 295 Q1110 250 1280 300 L1280 410 L0 410Z" fill="#293A5E" opacity="0.32"/>
     <rect y="410" width="1280" height="310" fill="url(#gSea)"/>
     <path d="M510 432 H770 M540 456 H740 M490 486 H790 M565 518 H715 M525 554 H755 M580 594 H700" stroke="#F6C76A" stroke-width="4" stroke-linecap="round" opacity="0.58"/>
     <path d="M0 570 Q320 510 640 575 Q960 635 1280 560 L1280 720 L0 720Z" fill="#0B1B31" opacity="0.6"/>
     <path d="M0 640 Q350 580 700 645 Q1020 695 1280 620 L1280 720 L0 720Z" fill="#071222"/>
     <path d="M220 385 Q240 340 275 385 L220 385Z" fill="#0E1D34"/>`,
    `<linearGradient id="gSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#13264B"/><stop offset="45%" stop-color="#3E4B78"/><stop offset="78%" stop-color="#C98A5C"/><stop offset="100%" stop-color="#F6C76A"/></linearGradient>
     <radialGradient id="gSun"><stop offset="0%" stop-color="#FFF7DC"/><stop offset="75%" stop-color="#F6C76A"/><stop offset="100%" stop-color="#EE9C52"/></radialGradient>
     <linearGradient id="gSea" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#284A73"/><stop offset="35%" stop-color="#142C4A"/><stop offset="100%" stop-color="#071224"/></linearGradient>`
  ),

  mistyForest: toSvgDataUrl(
    `<rect width="1280" height="720" fill="url(#fSky)"/>
     <circle cx="940" cy="180" r="140" fill="#58E0C2" opacity="0.09"/>
     <circle cx="940" cy="180" r="64" fill="#E6F5EF" opacity="0.72"/>
     <path d="M0 370 Q260 280 540 355 Q860 440 1280 300 L1280 720 L0 720Z" fill="#173837"/>
     <rect y="370" width="1280" height="120" fill="url(#mist1)"/>
     <path d="M0 470 Q340 375 680 465 Q980 545 1280 420 L1280 720 L0 720Z" fill="#0F2929"/>
     <path d="M120 720 L145 360 L170 720Z M240 720 L262 410 L285 720Z M380 720 L402 450 L424 720Z M1040 720 L1065 375 L1090 720Z M1150 720 L1178 330 L1205 720Z M930 720 L950 455 L970 720Z" fill="#091C1D"/>
     <path d="M145 350 L85 460 L205 460Z M145 410 L75 535 L215 535Z M1065 365 L1000 480 L1130 480Z M1065 425 L985 555 L1145 555Z M1178 315 L1110 435 L1246 435Z M1178 380 L1095 520 L1260 520Z" fill="#0B2223"/>
     <rect y="540" width="1280" height="180" fill="url(#mist2)"/>`,
    `<linearGradient id="fSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#0E262B"/><stop offset="55%" stop-color="#1E4B49"/><stop offset="100%" stop-color="#3C7A72"/></linearGradient>
     <linearGradient id="mist1" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#A7E8DC" stop-opacity="0"/><stop offset="50%" stop-color="#A7E8DC" stop-opacity="0.16"/><stop offset="100%" stop-color="#A7E8DC" stop-opacity="0"/></linearGradient>
     <linearGradient id="mist2" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#58E0C2" stop-opacity="0"/><stop offset="100%" stop-color="#071316" stop-opacity="0.88"/></linearGradient>`
  ),

  twilightCity: toSvgDataUrl(
    `<rect width="1280" height="720" fill="url(#cSky)"/>
     ${starField(303, 60, 260, '#FDE68A')}
     <ellipse cx="640" cy="430" rx="520" ry="120" fill="#F59E56" opacity="0.16"/>
     ${cityWindows(404, [
       [30, 320, 95, 300, '#101B33'],
       [115, 250, 82, 370, '#14223F'],
       [192, 360, 110, 260, '#0E1930'],
       [290, 210, 92, 410, '#162647'],
       [372, 290, 118, 330, '#0F1C36'],
       [480, 150, 106, 470, '#192B50'],
       [575, 265, 96, 355, '#12203B'],
       [662, 195, 115, 425, '#17284B'],
       [768, 285, 88, 335, '#101C36'],
       [848, 175, 104, 445, '#152546'],
       [942, 310, 112, 310, '#0E1A31'],
       [1044, 235, 98, 385, '#142341'],
       [1132, 340, 130, 280, '#0D172B']
     ])}
     <rect y="560" width="1280" height="160" fill="url(#river)"/>
     <path d="M0 578 H1280" stroke="#F6C76A" stroke-width="2" opacity="0.35"/>`,
    `<linearGradient id="cSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#0B1328"/><stop offset="52%" stop-color="#1D2C52"/><stop offset="86%" stop-color="#53496B"/><stop offset="100%" stop-color="#C98A5C"/></linearGradient>
     <linearGradient id="river" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#1D2B4A"/><stop offset="100%" stop-color="#080E1E"/></linearGradient>`
  ),

  twilightBridge: toSvgDataUrl(
    `<rect width="1280" height="720" fill="url(#bSky)"/>
     <circle cx="310" cy="210" r="54" fill="#F8E1B4" opacity="0.88"/>
     <rect y="470" width="1280" height="250" fill="url(#bSea)"/>
     <path d="M0 430 Q320 350 640 430 Q960 510 1280 420" stroke="#F6C76A" stroke-width="4" fill="none"/>
     <path d="M0 438 L1280 438" stroke="#CBD5E1" stroke-width="7"/>
     <path d="M210 210 L210 530 M640 160 L640 545 M1070 230 L1070 530" stroke="#182744" stroke-width="18"/>
     <path d="M210 220 Q425 415 640 175 Q855 415 1070 240" stroke="#58E0C2" stroke-width="3" fill="none" opacity="0.85"/>
     <path d="M0 385 Q105 380 210 220 M1070 240 Q1175 385 1280 390" stroke="#58E0C2" stroke-width="2.5" fill="none" opacity="0.72"/>
     <g stroke="#F6C76A" stroke-width="1.2" opacity="0.45">
       <line x1="280" y1="285" x2="280" y2="438"/><line x1="360" y1="330" x2="360" y2="438"/>
       <line x1="440" y1="335" x2="440" y2="438"/><line x1="520" y1="295" x2="520" y2="438"/>
       <line x1="760" y1="295" x2="760" y2="438"/><line x1="840" y1="335" x2="840" y2="438"/>
       <line x1="920" y1="330" x2="920" y2="438"/><line x1="1000" y1="285" x2="1000" y2="438"/>
     </g>
     <path d="M260 520 H360 M590 560 H690 M1020 530 H1120" stroke="#58E0C2" stroke-width="2.5" opacity="0.4" stroke-linecap="round"/>`,
    `<linearGradient id="bSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#091326"/><stop offset="65%" stop-color="#1A3256"/><stop offset="100%" stop-color="#2D4A6E"/></linearGradient>
     <linearGradient id="bSea" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#11243F"/><stop offset="100%" stop-color="#060E1C"/></linearGradient>`
  ),

  brutalistArch: toSvgDataUrl(
    `<rect width="1280" height="720" fill="#0F172A"/>
     <polygon points="0,0 540,0 380,720 0,720" fill="#182238"/>
     <polygon points="540,0 1280,0 1280,720 380,720" fill="#11192B"/>
     <polygon points="540,0 820,0 590,720 380,720" fill="url(#sunBeam)"/>
     <rect x="680" y="130" width="380" height="460" fill="#0C1322" stroke="rgba(246,199,106,0.22)" stroke-width="2"/>
     <path d="M740 590 V310 A130 130 0 0 1 1000 310 V590Z" fill="#16223C"/>
     <path d="M790 590 V340 A80 80 0 0 1 950 340 V590Z" fill="url(#archGlow)"/>
     <g stroke="rgba(203,213,225,0.12)" stroke-width="1">
       <line x1="0" y1="180" x2="1280" y2="180"/><line x1="0" y1="360" x2="1280" y2="360"/><line x1="0" y1="540" x2="1280" y2="540"/>
     </g>`,
    `<linearGradient id="sunBeam" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#F6C76A" stop-opacity="0.22"/><stop offset="100%" stop-color="#F6C76A" stop-opacity="0.02"/></linearGradient>
     <linearGradient id="archGlow" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#F6C76A" stop-opacity="0.72"/><stop offset="100%" stop-color="#273654" stop-opacity="0.2"/></linearGradient>`
  ),

  minimalBlue: toSvgDataUrl(
    `<rect width="1280" height="720" fill="#0B132B"/>
     <circle cx="960" cy="210" r="145" fill="none" stroke="rgba(88,224,194,0.22)" stroke-width="2"/>
     <circle cx="960" cy="210" r="92" fill="url(#mbOrb)"/>
     <circle cx="960" cy="210" r="195" fill="none" stroke="rgba(246,199,106,0.14)" stroke-width="1.5" stroke-dasharray="6 10"/>
     <path d="M0 510 C280 420 560 580 860 470 C1080 390 1190 430 1280 410 L1280 720 L0 720Z" fill="#132247"/>
     <path d="M0 565 C310 510 540 620 840 535 C1060 475 1180 515 1280 495 L1280 720 L0 720Z" fill="#182C5A"/>
     <path d="M0 625 C340 575 620 670 940 595 C1120 555 1210 585 1280 570 L1280 720 L0 720Z" fill="#0E1A36"/>
     <line x1="120" y1="150" x2="420" y2="150" stroke="rgba(246,199,106,0.45)" stroke-width="2"/>
     <line x1="120" y1="176" x2="290" y2="176" stroke="rgba(148,163,184,0.28)" stroke-width="1.5"/>`,
    `<linearGradient id="mbOrb" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#F6C76A"/><stop offset="100%" stop-color="#58E0C2"/></linearGradient>`
  ),

  solarEclipse: toSvgDataUrl(
    `<rect width="1280" height="720" fill="url(#ecBg)"/>
     <circle cx="640" cy="360" r="240" fill="url(#ecHalo)" opacity="0.65"/>
     <circle cx="640" cy="360" r="144" fill="none" stroke="url(#ecRing)" stroke-width="10"/>
     <circle cx="640" cy="360" r="136" fill="#070B16"/>
     <circle cx="745" cy="272" r="20" fill="#FFF7D6"/>
     <circle cx="745" cy="272" r="46" fill="#F6C76A" opacity="0.32"/>
     <line x1="0" y1="360" x2="1280" y2="360" stroke="rgba(246,199,106,0.12)" stroke-width="1"/>`,
    `<radialGradient id="ecBg" cx="50%" cy="50%" r="65%"><stop offset="0%" stop-color="#19233D"/><stop offset="100%" stop-color="#070B14"/></radialGradient>
     <radialGradient id="ecHalo" cx="50%" cy="50%" r="50%"><stop offset="48%" stop-color="#F6C76A" stop-opacity="0.5"/><stop offset="70%" stop-color="#58E0C2" stop-opacity="0.14"/><stop offset="100%" stop-color="#070B14" stop-opacity="0"/></radialGradient>
     <linearGradient id="ecRing" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#F6C76A"/><stop offset="55%" stop-color="#FFF0C4"/><stop offset="100%" stop-color="#58E0C2"/></linearGradient>`
  ),

  desertDunes: toSvgDataUrl(
    `<rect width="1280" height="720" fill="url(#dSky)"/>
     <circle cx="880" cy="220" r="76" fill="#F8E2B0" opacity="0.9"/>
     <circle cx="880" cy="220" r="135" fill="#F6C76A" opacity="0.12"/>
     <path d="M0 440 Q260 320 560 415 Q920 510 1280 355 L1280 720 L0 720Z" fill="#7D5435"/>
     <path d="M0 515 Q340 400 710 510 Q1000 585 1280 445 L1280 720 L0 720Z" fill="#A66D40"/>
     <path d="M0 580 Q410 475 840 605 Q1090 675 1280 560 L1280 720 L0 720Z" fill="#3D2618"/>
     <path d="M560 415 Q820 515 1180 465 L1280 560 L840 605 Z" fill="#C98A52" opacity="0.4"/>`,
    `<linearGradient id="dSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#1E1D33"/><stop offset="50%" stop-color="#5B4442"/><stop offset="100%" stop-color="#D99B5E"/></linearGradient>`
  ),

  coderGrid: toSvgDataUrl(
    `<rect width="1280" height="720" fill="#070D1B"/>
     <g stroke="rgba(88,224,194,0.12)" stroke-width="1">
       ${Array.from({ length: 16 }, (_, i) => `<line x1="${i * 86}" y1="0" x2="${i * 86}" y2="720"/>`).join('')}
       ${Array.from({ length: 9 }, (_, i) => `<line x1="0" y1="${i * 90}" x2="1280" y2="${i * 90}"/>`).join('')}
     </g>
     <path d="M0 540 L640 330 L1280 540" fill="none" stroke="rgba(88,224,194,0.35)" stroke-width="2"/>
     <path d="M0 640 L640 330 L1280 640 M180 720 L640 330 L1100 720 M420 720 L640 330 L860 720" stroke="rgba(56,189,248,0.22)" stroke-width="1.5"/>
     <rect x="270" y="150" width="740" height="310" rx="20" fill="rgba(13,22,42,0.88)" stroke="rgba(88,224,194,0.32)" stroke-width="2"/>
     <circle cx="308" cy="184" r="7" fill="#F06E7A"/>
     <circle cx="332" cy="184" r="7" fill="#F6C76A"/>
     <circle cx="356" cy="184" r="7" fill="#58E0C2"/>
     <g fill="none" stroke-width="8" stroke-linecap="round">
       <line x1="316" y1="238" x2="510" y2="238" stroke="#58E0C2" opacity="0.82"/>
       <line x1="530" y1="238" x2="660" y2="238" stroke="#F6C76A" opacity="0.82"/>
       <line x1="350" y1="278" x2="600" y2="278" stroke="#60A5FA" opacity="0.72"/>
       <line x1="350" y1="318" x2="780" y2="318" stroke="#94A3B8" opacity="0.55"/>
       <line x1="350" y1="358" x2="520" y2="358" stroke="#F6C76A" opacity="0.75"/>
       <line x1="540" y1="358" x2="710" y2="358" stroke="#58E0C2" opacity="0.7"/>
       <line x1="316" y1="398" x2="430" y2="398" stroke="#60A5FA" opacity="0.62"/>
     </g>
     <ellipse cx="640" cy="340" rx="460" ry="180" fill="#58E0C2" opacity="0.06"/>`,
    ``
  ),

  mechBlueprint: toSvgDataUrl(
    `<rect width="1280" height="720" fill="#0B1B33"/>
     <g stroke="rgba(125,180,255,0.12)" stroke-width="1">
       ${Array.from({ length: 21 }, (_, i) => `<line x1="${i * 64}" y1="0" x2="${i * 64}" y2="720"/>`).join('')}
       ${Array.from({ length: 12 }, (_, i) => `<line x1="0" y1="${i * 64}" x2="1280" y2="${i * 64}"/>`).join('')}
     </g>
     <g transform="translate(640,360)">
       <circle r="220" fill="none" stroke="#58E0C2" stroke-width="2" opacity="0.45"/>
       <circle r="185" fill="none" stroke="#F6C76A" stroke-width="1.5" stroke-dasharray="14 8" opacity="0.7"/>
       <circle r="130" fill="none" stroke="#CBD5E1" stroke-width="3" opacity="0.45"/>
       <circle r="76" fill="none" stroke="#58E0C2" stroke-width="5" opacity="0.78"/>
       <circle r="28" fill="#F6C76A" opacity="0.88"/>
       <line x1="-290" y1="0" x2="290" y2="0" stroke="rgba(246,199,106,0.3)" stroke-width="1.2"/>
       <line x1="0" y1="-290" x2="0" y2="290" stroke="rgba(246,199,106,0.3)" stroke-width="1.2"/>
       ${Array.from({ length: 12 }, (_, i) => `<rect x="-10" y="-156" width="20" height="32" rx="3" fill="#58E0C2" opacity="0.55" transform="rotate(${i * 30})"/>`).join('')}
     </g>
     <circle cx="240" cy="210" r="84" fill="none" stroke="rgba(88,224,194,0.32)" stroke-width="2"/>
     <circle cx="1040" cy="510" r="98" fill="none" stroke="rgba(246,199,106,0.28)" stroke-width="2"/>`,
    ``
  ),

  orbitalStation: toSvgDataUrl(
    `<rect width="1280" height="720" fill="url(#spBg)"/>
     ${starField(505, 160, 720, '#E2E8F0')}
     <circle cx="250" cy="820" r="560" fill="url(#planet)"/>
     <circle cx="250" cy="820" r="578" fill="none" stroke="#58E0C2" stroke-width="6" opacity="0.35"/>
     <g transform="translate(800,260) rotate(-18)">
       <rect x="-260" y="-6" width="520" height="12" rx="6" fill="#CBD5E1" opacity="0.85"/>
       <rect x="-220" y="-92" width="68" height="184" rx="4" fill="#1E4B8F" stroke="#58E0C2" stroke-width="2"/>
       <rect x="152" y="-92" width="68" height="184" rx="4" fill="#1E4B8F" stroke="#58E0C2" stroke-width="2"/>
       <rect x="-52" y="-28" width="104" height="56" rx="14" fill="#F1F5F9"/>
       <circle cx="0" cy="0" r="14" fill="#F6C76A"/>
     </g>`,
    `<radialGradient id="spBg" cx="75%" cy="20%" r="80%"><stop offset="0%" stop-color="#172A4E"/><stop offset="100%" stop-color="#050914"/></radialGradient>
     <radialGradient id="planet" cx="35%" cy="25%" r="70%"><stop offset="0%" stop-color="#38BDF8"/><stop offset="55%" stop-color="#1D4ED8"/><stop offset="100%" stop-color="#0B1938"/></radialGradient>`
  ),

  liquidGlass: toSvgDataUrl(
    `<rect width="1280" height="720" fill="#0B1120"/>
     <ellipse cx="320" cy="240" rx="340" ry="220" fill="#2563EB" opacity="0.28"/>
     <ellipse cx="920" cy="480" rx="360" ry="240" fill="#58E0C2" opacity="0.22"/>
     <ellipse cx="780" cy="180" rx="260" ry="180" fill="#F6C76A" opacity="0.2"/>
     <path d="M-40 430 C220 140 520 620 820 260 C1020 30 1160 320 1320 180" stroke="url(#lg1)" stroke-width="58" fill="none" stroke-linecap="round" opacity="0.7"/>
     <path d="M-60 560 C260 280 560 720 900 360 C1090 160 1200 410 1340 290" stroke="url(#lg2)" stroke-width="26" fill="none" stroke-linecap="round" opacity="0.82"/>
     <circle cx="960" cy="230" r="78" fill="rgba(255,255,255,0.06)" stroke="rgba(246,199,106,0.4)" stroke-width="2"/>`,
    `<linearGradient id="lg1" x1="0" y1="0" x2="1" y2="0"><stop offset="0%" stop-color="#1D4ED8"/><stop offset="48%" stop-color="#58E0C2"/><stop offset="100%" stop-color="#F6C76A"/></linearGradient>
     <linearGradient id="lg2" x1="0" y1="0" x2="1" y2="0"><stop offset="0%" stop-color="#58E0C2"/><stop offset="50%" stop-color="#F6C76A"/><stop offset="100%" stop-color="#8B7AE8"/></linearGradient>`
  ),

  prismViolet: toSvgDataUrl(
    `<rect width="1280" height="720" fill="#0F0E22"/>
     <polygon points="0,720 420,120 760,720" fill="url(#pv1)" opacity="0.58"/>
     <polygon points="480,720 820,80 1280,720" fill="url(#pv2)" opacity="0.52"/>
     <polygon points="640,140 880,540 400,540" fill="none" stroke="#F1F5F9" stroke-width="3" opacity="0.72"/>
     <line x1="0" y1="420" x2="520" y2="330" stroke="#F8FAFC" stroke-width="5" opacity="0.75"/>
     <polygon points="755,330 1280,210 1280,275" fill="#F6C76A" opacity="0.45"/>
     <polygon points="755,330 1280,275 1280,350" fill="#58E0C2" opacity="0.42"/>
     <polygon points="755,330 1280,350 1280,440" fill="#8B7AE8" opacity="0.5"/>`,
    `<linearGradient id="pv1" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#8B7AE8"/><stop offset="100%" stop-color="#1E1B4B"/></linearGradient>
     <linearGradient id="pv2" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#58E0C2"/><stop offset="100%" stop-color="#0F172A"/></linearGradient>`
  ),

  amberRipples: toSvgDataUrl(
    `<rect width="1280" height="720" fill="#13101B"/>
     ${Array.from({ length: 12 }, (_, i) => {
       const r = 60 + i * 54
       const col = i % 2 === 0 ? '#F6C76A' : '#E59554'
       const op = (0.72 - i * 0.05).toFixed(2)
       return `<ellipse cx="640" cy="360" rx="${r * 1.45}" ry="${r * 0.72}" fill="none" stroke="${col}" stroke-width="${3 - i * 0.14}" opacity="${op}"/>`
     }).join('')}
     <circle cx="640" cy="360" r="34" fill="#F6C76A"/>`,
    ``
  ),

  cloudTrain: toSvgDataUrl(
    `<rect width="1280" height="720" fill="url(#ctSky)"/>
     <circle cx="960" cy="175" r="72" fill="#FFF1D0" opacity="0.9"/>
     <path d="M0 540 C160 440 310 510 470 460 C630 410 780 510 980 465 C1120 430 1210 470 1280 450 L1280 720 L0 720Z" fill="#E8EEF8" opacity="0.82"/>
     <path d="M0 600 C210 525 460 630 720 560 C960 495 1140 570 1280 540 L1280 720 L0 720Z" fill="#B9C9E5" opacity="0.88"/>
     <line x1="0" y1="452" x2="1280" y2="452" stroke="#1F345C" stroke-width="5"/>
     <g>
       <rect x="240" y="388" width="180" height="58" rx="10" fill="#172544"/>
       <rect x="434" y="388" width="180" height="58" rx="10" fill="#172544"/>
       <rect x="628" y="388" width="210" height="58" rx="12" fill="#1E2F54"/>
       <g fill="#F6C76A">
         <rect x="262" y="404" width="28" height="22" rx="4"/><rect x="304" y="404" width="28" height="22" rx="4"/><rect x="346" y="404" width="28" height="22" rx="4"/>
         <rect x="456" y="404" width="28" height="22" rx="4"/><rect x="498" y="404" width="28" height="22" rx="4"/><rect x="540" y="404" width="28" height="22" rx="4"/>
         <rect x="652" y="404" width="28" height="22" rx="4"/><rect x="694" y="404" width="28" height="22" rx="4"/><rect x="736" y="404" width="28" height="22" rx="4"/>
       </g>
       <circle cx="834" cy="422" r="7" fill="#FFF7D6"/>
     </g>`,
    `<linearGradient id="ctSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#1E3A8A"/><stop offset="55%" stop-color="#4B78B8"/><stop offset="100%" stop-color="#F6C76A"/></linearGradient>`
  ),

  starryCabin: toSvgDataUrl(
    `<rect width="1280" height="720" fill="url(#scSky)"/>
     ${starField(606, 150, 380, '#F8FAFC')}
     <circle cx="280" cy="180" r="64" fill="#FDECC8"/>
     <path d="M0 500 Q340 420 680 480 Q980 530 1280 430 L1280 720 L0 720Z" fill="#10213A"/>
     <g transform="translate(860,340)">
       <polygon points="0,120 80,45 160,120" fill="#1C2E4E"/>
       <rect x="18" y="118" width="124" height="90" fill="#14223D"/>
       <rect x="54" y="142" width="48" height="36" rx="4" fill="#F6C76A"/>
       <rect x="112" y="64" width="18" height="40" fill="#1C2E4E"/>
       <circle cx="122" cy="42" r="10" fill="#CBD5E1" opacity="0.22"/>
       <circle cx="140" cy="22" r="14" fill="#CBD5E1" opacity="0.16"/>
     </g>
     <path d="M0 595 Q420 530 880 590 Q1120 620 1280 565 L1280 720 L0 720Z" fill="#091426"/>
     <polygon points="900,482 1040,545 810,565" fill="#F6C76A" opacity="0.14"/>`,
    `<linearGradient id="scSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#091224"/><stop offset="60%" stop-color="#19335A"/><stop offset="100%" stop-color="#2D4E75"/></linearGradient>`
  ),

  lanternFestival: toSvgDataUrl(
    `<rect width="1280" height="720" fill="url(#lfSky)"/>
     ${starField(707, 80, 420, '#FDE68A')}
     ${[
       [180, 210, 1.05], [320, 360, 0.72], [470, 170, 0.9], [640, 290, 1.35],
       [810, 165, 0.8], [940, 315, 1.15], [1080, 220, 0.95], [530, 440, 0.65],
       [760, 460, 0.58], [240, 470, 0.5], [1030, 445, 0.62]
     ].map(([x, y, s]) => `
       <g transform="translate(${x},${y}) scale(${s})">
         <circle r="44" fill="#F59E56" opacity="0.18"/>
         <path d="M-20 -26 Q0 -38 20 -26 L16 20 Q0 28 -16 20Z" fill="url(#lanBody)"/>
         <ellipse cx="0" cy="20" rx="14" ry="5" fill="#7C2D12" opacity="0.65"/>
         <circle cx="0" cy="14" r="5" fill="#FFF7D6"/>
       </g>`).join('')}
     <path d="M0 570 Q320 510 640 565 Q960 620 1280 545 L1280 720 L0 720Z" fill="#0B1325"/>`,
    `<linearGradient id="lfSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#111022"/><stop offset="55%" stop-color="#2D1F34"/><stop offset="100%" stop-color="#592F32"/></linearGradient>
     <linearGradient id="lanBody" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#E05A6D"/><stop offset="55%" stop-color="#F59E56"/><stop offset="100%" stop-color="#FDE68A"/></linearGradient>`
  ),

  chineseNewYear: toSvgDataUrl(
    `<rect width="1280" height="720" fill="url(#cnyBg)"/>
     <circle cx="640" cy="360" r="210" fill="#F6C76A" opacity="0.12"/>
     <circle cx="640" cy="360" r="150" fill="none" stroke="#F6C76A" stroke-width="2" opacity="0.45"/>
     <path d="M120 0 V180 M1160 0 V180 M310 0 V110 M970 0 V110" stroke="#F6C76A" stroke-width="3"/>
     <g transform="translate(120,235)"><ellipse rx="56" ry="68" fill="#D94350"/><rect x="-24" y="-74" width="48" height="12" rx="4" fill="#F6C76A"/><rect x="-20" y="64" width="40" height="10" rx="4" fill="#F6C76A"/><line x1="0" y1="74" x2="0" y2="132" stroke="#F6C76A" stroke-width="5"/></g>
     <g transform="translate(1160,235)"><ellipse rx="56" ry="68" fill="#D94350"/><rect x="-24" y="-74" width="48" height="12" rx="4" fill="#F6C76A"/><rect x="-20" y="64" width="40" height="10" rx="4" fill="#F6C76A"/><line x1="0" y1="74" x2="0" y2="132" stroke="#F6C76A" stroke-width="5"/></g>
     <path d="M0 540 Q320 470 640 540 Q960 610 1280 515 L1280 720 L0 720Z" fill="#2A0F1A"/>
     <path d="M470 430 L640 310 L810 430Z" fill="#1E0B14"/>
     <rect x="520" y="430" width="240" height="130" fill="#1E0B14"/>
     <rect x="612" y="472" width="56" height="88" fill="#F6C76A" opacity="0.65"/>`,
    `<linearGradient id="cnyBg" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#2A1118"/><stop offset="60%" stop-color="#561B26"/><stop offset="100%" stop-color="#8C2F39"/></linearGradient>`
  ),

  deepWhale: toSvgDataUrl(
    `<rect width="1280" height="720" fill="url(#dwBg)"/>
     <polygon points="320,0 560,0 780,720 400,720" fill="#58E0C2" opacity="0.06"/>
     <polygon points="680,0 900,0 1120,720 820,720" fill="#60A5FA" opacity="0.06"/>
     <g transform="translate(640,375) rotate(-8)">
       <path d="M-290 10 C-220 -95 40 -115 210 -20 C260 6 310 -12 340 -48 C320 2 318 32 348 72 C300 44 250 38 190 54 C20 102 -210 92 -290 10Z" fill="#0F2C4C" stroke="#58E0C2" stroke-width="2.5" stroke-opacity="0.5"/>
       <circle cx="-185" cy="14" r="5" fill="#F6C76A"/>
       <path d="M-120 35 C-60 52 20 55 95 42" stroke="#58E0C2" stroke-width="2" fill="none" opacity="0.45"/>
     </g>
     ${starField(808, 45, 700, '#58E0C2')}`,
    `<linearGradient id="dwBg" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#0B3B59"/><stop offset="55%" stop-color="#08203A"/><stop offset="100%" stop-color="#040D1B"/></linearGradient>`
  ),

  autumnDeer: toSvgDataUrl(
    `<rect width="1280" height="720" fill="url(#adBg)"/>
     <circle cx="640" cy="295" r="145" fill="#F6C76A" opacity="0.18"/>
     <circle cx="640" cy="295" r="78" fill="#FCE5B0" opacity="0.88"/>
     <path d="M0 490 Q320 420 640 485 Q960 545 1280 460 L1280 720 L0 720Z" fill="#182B2E"/>
     <g transform="translate(640,485)" fill="#0A1419">
       <ellipse cx="0" cy="-38" rx="46" ry="22"/>
       <rect x="-34" y="-30" width="9" height="62" rx="3"/><rect x="-12" y="-28" width="9" height="58" rx="3"/>
       <rect x="14" y="-28" width="9" height="60" rx="3"/><rect x="30" y="-32" width="9" height="62" rx="3"/>
       <path d="M-36 -42 L-62 -92 L-82 -102 L-60 -106 L-44 -76 L-30 -44Z"/>
       <path d="M-66 -98 L-86 -140 M-76 -120 L-98 -124 M-62 -102 L-48 -144 M-55 -124 L-38 -130" stroke="#0A1419" stroke-width="5" stroke-linecap="round"/>
     </g>
     <path d="M0 595 Q420 535 840 605 Q1090 645 1280 580 L1280 720 L0 720Z" fill="#0B171A"/>`,
    `<linearGradient id="adBg" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#1E2F3A"/><stop offset="52%" stop-color="#3E5D5C"/><stop offset="100%" stop-color="#C99663"/></linearGradient>`
  ),

  paperKoi: toSvgDataUrl(
    `<rect width="1280" height="720" fill="url(#pkBg)"/>
     <circle cx="640" cy="360" r="245" fill="none" stroke="rgba(246,199,106,0.2)" stroke-width="2"/>
     <circle cx="640" cy="360" r="195" fill="none" stroke="rgba(88,224,194,0.16)" stroke-width="1.5" stroke-dasharray="10 10"/>
     <g transform="translate(640,360)">
       <path d="M-150 -40 C-110 -150 40 -170 110 -70 C60 -60 15 -25 -10 25 C-60 25 -115 0 -150 -40Z" fill="#E05A6D"/>
       <path d="M150 40 C110 150 -40 170 -110 70 C-60 60 -15 25 10 -25 C60 -25 115 0 150 40Z" fill="#F6C76A"/>
       <circle cx="-118" cy="-42" r="5" fill="#0B1020"/>
       <circle cx="118" cy="42" r="5" fill="#0B1020"/>
     </g>`,
    `<radialGradient id="pkBg" cx="50%" cy="50%" r="65%"><stop offset="0%" stop-color="#173042"/><stop offset="100%" stop-color="#09131E"/></radialGradient>`
  ),

  inkBamboo: toSvgDataUrl(
    `<rect width="1280" height="720" fill="url(#ibBg)"/>
     <circle cx="910" cy="215" r="95" fill="#E6EEF5" opacity="0.24"/>
     <path d="M0 540 Q320 450 640 520 Q960 590 1280 490 L1280 720 L0 720Z" fill="#172830"/>
     <g stroke="#0E1C21" stroke-width="16" stroke-linecap="round">
       <line x1="210" y1="720" x2="255" y2="80"/>
       <line x1="330" y1="720" x2="310" y2="190"/>
       <line x1="1080" y1="720" x2="1030" y2="110"/>
     </g>
     <g fill="#58E0C2" opacity="0.34">
       <ellipse cx="305" cy="210" rx="58" ry="12" transform="rotate(-24 305 210)"/>
       <ellipse cx="290" cy="310" rx="50" ry="10" transform="rotate(18 290 310)"/>
       <ellipse cx="990" cy="260" rx="64" ry="12" transform="rotate(26 990 260)"/>
       <ellipse cx="1065" cy="360" rx="54" ry="10" transform="rotate(-18 1065 360)"/>
     </g>
     <path d="M0 640 Q420 570 840 650 Q1090 695 1280 615 L1280 720 L0 720Z" fill="#0B161B"/>`,
    `<linearGradient id="ibBg" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#1E2B33"/><stop offset="60%" stop-color="#2E4A4B"/><stop offset="100%" stop-color="#132226"/></linearGradient>`
  )
}
