import './MultiverseCollisionBackground.css';

/**
 * Atmospheric collision layer for the home hero.
 * Desktop uses the detailed SVG composition; mobile gets a purpose-built
 * square composition so the two worlds remain inside the narrow viewport.
 * The live Three.js portal remains untouched beneath the transparent center.
 */
export function MultiverseCollisionBackground() {
  return (
    <div className="multiverse-collision" aria-hidden="true">
      <svg
        className="multiverse-collision__scene"
        viewBox="0 0 1600 900"
        preserveAspectRatio="xMidYMid slice"
        focusable="false"
      >
        <defs>
          <radialGradient id="mv-left-atmosphere" cx="34%" cy="34%" r="72%">
            <stop offset="0" stopColor="#d8f5ff" stopOpacity=".9" />
            <stop offset=".18" stopColor="#55c9ff" stopOpacity=".78" />
            <stop offset=".58" stopColor="#1765a9" />
            <stop offset=".86" stopColor="#07152f" />
            <stop offset="1" stopColor="#020611" />
          </radialGradient>
          <radialGradient id="mv-right-atmosphere" cx="35%" cy="30%" r="76%">
            <stop offset="0" stopColor="#ffe6d1" stopOpacity=".88" />
            <stop offset=".2" stopColor="#ff875d" stopOpacity=".82" />
            <stop offset=".58" stopColor="#a52e38" />
            <stop offset=".86" stopColor="#32101f" />
            <stop offset="1" stopColor="#080610" />
          </radialGradient>
          <radialGradient id="mv-left-rim" cx="50%" cy="50%" r="50%">
            <stop offset=".72" stopColor="#56cfff" stopOpacity="0" />
            <stop offset=".91" stopColor="#56cfff" stopOpacity=".06" />
            <stop offset="1" stopColor="#9be7ff" stopOpacity=".88" />
          </radialGradient>
          <radialGradient id="mv-right-rim" cx="50%" cy="50%" r="50%">
            <stop offset=".72" stopColor="#ff765e" stopOpacity="0" />
            <stop offset=".91" stopColor="#ff765e" stopOpacity=".08" />
            <stop offset="1" stopColor="#ffc09a" stopOpacity=".9" />
          </radialGradient>
          <linearGradient id="mv-barrier" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#66d9ff" stopOpacity="0" />
            <stop offset=".28" stopColor="#8ceaff" stopOpacity=".9" />
            <stop offset=".5" stopColor="#fff" />
            <stop offset=".72" stopColor="#ff9b86" stopOpacity=".9" />
            <stop offset="1" stopColor="#ff765e" stopOpacity="0" />
          </linearGradient>
          <filter id="mv-planet-noise" x="-15%" y="-15%" width="130%" height="130%">
            <feTurbulence type="fractalNoise" baseFrequency=".72" numOctaves="3" seed="12" />
            <feColorMatrix type="saturate" values="0" />
            <feComponentTransfer>
              <feFuncA type="table" tableValues="0 .28" />
            </feComponentTransfer>
            <feBlend in="SourceGraphic" mode="soft-light" />
          </filter>
          <filter id="mv-cloud-noise" x="-20%" y="-20%" width="140%" height="140%">
            <feTurbulence type="fractalNoise" baseFrequency=".018 .055" numOctaves="2" seed="7" />
            <feColorMatrix values="1 0 0 0 .3  0 1 0 0 .45  0 0 1 0 .6  0 0 0 .34 0" />
            <feGaussianBlur stdDeviation="1.8" />
          </filter>
          <filter id="mv-energy-glow" x="-100%" y="-30%" width="300%" height="160%">
            <feGaussianBlur stdDeviation="13" result="blur" />
            <feMerge><feMergeNode in="blur" /><feMergeNode in="SourceGraphic" /></feMerge>
          </filter>
          <clipPath id="mv-left-clip"><circle cx="0" cy="0" r="254" /></clipPath>
          <clipPath id="mv-right-clip"><circle cx="0" cy="0" r="254" /></clipPath>
        </defs>

        <g transform="translate(235 455)">
          <g className="mv-planet mv-planet--left">
            <circle r="278" fill="#2dbfff" opacity=".12" filter="url(#mv-energy-glow)" />
            <circle r="260" fill="url(#mv-left-rim)" />
            <g clipPath="url(#mv-left-clip)">
              <circle r="254" fill="url(#mv-left-atmosphere)" />
              <path d="M-250 -65 Q-190 -130 -120 -90 T5 -118 T145 -80 T255 -110 L260 -35 Q170 -8 95 -40 T-50 -20 T-250 -10Z" fill="#b5eaff" opacity=".2" filter="url(#mv-cloud-noise)" />
              <path d="M-255 58 Q-180 5 -100 48 T35 26 T170 60 T255 24 L260 105 Q155 82 75 112 T-90 104 T-255 125Z" fill="#e2f8ff" opacity=".22" filter="url(#mv-cloud-noise)" />
              <path d="M-170 -190 Q-90 -145 -118 -80 T-62 22 T-125 178" fill="none" stroke="#b4ecff" strokeWidth="19" opacity=".2" filter="url(#mv-cloud-noise)" />
              <path d="M70 -250 Q15 -150 88 -90 T120 35 T185 185" fill="none" stroke="#e1f8ff" strokeWidth="14" opacity=".17" filter="url(#mv-cloud-noise)" />
              <circle r="254" fill="transparent" filter="url(#mv-planet-noise)" opacity=".34" />
              <ellipse cx="-42" cy="-12" rx="232" ry="244" fill="none" stroke="#a7e8ff" strokeWidth="2" opacity=".16" />
            </g>
            <circle r="254" fill="none" stroke="#8cddff" strokeWidth="3" opacity=".62" />
          </g>
        </g>

        <g transform="translate(1365 455)">
          <g className="mv-planet mv-planet--right">
            <circle r="278" fill="#ff725f" opacity=".13" filter="url(#mv-energy-glow)" />
            <circle r="260" fill="url(#mv-right-rim)" />
            <g clipPath="url(#mv-right-clip)">
              <circle r="254" fill="url(#mv-right-atmosphere)" />
              <path d="M-250 -82 Q-160 -142 -82 -90 T48 -118 T180 -70 T255 -108 L260 -28 Q160 -2 74 -38 T-80 -18 T-255 -4Z" fill="#ffd4bd" opacity=".22" filter="url(#mv-cloud-noise)" />
              <path d="M-255 72 Q-180 10 -100 48 T35 28 T170 58 T255 22 L260 112 Q155 88 75 118 T-90 108 T-255 130Z" fill="#ffe0cb" opacity=".2" filter="url(#mv-cloud-noise)" />
              <path d="M-165 -190 Q-90 -145 -118 -80 T-62 22 T-125 178" fill="none" stroke="#ffd0b5" strokeWidth="20" opacity=".18" filter="url(#mv-cloud-noise)" />
              <path d="M70 -250 Q15 -150 88 -90 T120 35 T185 185" fill="none" stroke="#ffe3d0" strokeWidth="15" opacity=".16" filter="url(#mv-cloud-noise)" />
              <circle r="254" fill="transparent" filter="url(#mv-planet-noise)" opacity=".35" />
              <ellipse cx="-42" cy="-12" rx="232" ry="244" fill="none" stroke="#ffc5a8" strokeWidth="2" opacity=".14" />
            </g>
            <circle r="254" fill="none" stroke="#ffb395" strokeWidth="3" opacity=".62" />
          </g>
        </g>

        <g className="mv-dimensional-barrier">
          <ellipse cx="800" cy="455" rx="42" ry="310" fill="#9deaff" opacity=".1" filter="url(#mv-energy-glow)" />
          <path d="M800 100 L786 185 L812 250 L790 318 L817 390 L790 454 L811 520 L786 590 L808 665 L796 790" fill="none" stroke="url(#mv-barrier)" strokeWidth="5" filter="url(#mv-energy-glow)" />
          <path d="M800 180 L748 255 L790 310 M805 330 L856 390 L810 442 M793 480 L742 550 L789 615 M805 570 L858 638 L808 700" fill="none" stroke="#b5f1ff" strokeWidth="2.5" opacity=".75" />
          <path d="M800 180 L748 255 L790 310 M805 330 L856 390 L810 442 M793 480 L742 550 L789 615 M805 570 L858 638 L808 700" fill="none" stroke="#ffad91" strokeWidth="1" opacity=".65" transform="translate(3 0)" />
          <circle cx="800" cy="455" r="94" fill="none" stroke="#b5eaff" strokeWidth="1.5" opacity=".22" className="mv-energy-ring" />
          <circle cx="800" cy="455" r="138" fill="none" stroke="#ff9d86" strokeWidth="1" opacity=".16" className="mv-energy-ring mv-energy-ring--slow" />
        </g>
      </svg>

      <div className="multiverse-collision__mobile">
        <div className="mv-mobile-planet mv-mobile-planet--blue"><span /></div>
        <div className="mv-mobile-planet mv-mobile-planet--red"><span /></div>
        <div className="mv-mobile-barrier"><i /><b /></div>
      </div>
      <div className="multiverse-collision__vignette" />
      <div className="multiverse-collision__dust" />
    </div>
  );
}
