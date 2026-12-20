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
              <path d="M-174 -164 L-135 -190 -94 -181 -72 -153 -43 -143 -30 -112 -48 -86 -34 -56 -58 -32 -66 5 -95 22 -108 54 -140 49 -154 20 -181 8 -190 -30 -215 -54 -204 -96Z" fill="#79b9a4" opacity=".7" />
              <path d="M25 -194 L58 -178 75 -148 111 -137 132 -104 111 -76 122 -47 98 -18 89 12 58 28 34 6 40 -24 17 -48 24 -82 3 -108Z" fill="#5eaa9b" opacity=".72" />
              <path d="M-22 76 L13 57 48 67 72 96 60 128 28 150 -6 135 -28 109Z" fill="#4c9588" opacity=".7" />
              <path d="M-185 -38 Q-110 -76 -48 -38 T75 -34 T190 -62 M-184 38 Q-104 0 -32 31 T100 22 T190 4 M-130 128 Q-50 88 30 118 T170 91" fill="none" stroke="#d9f7ff" strokeWidth="12" opacity=".24" />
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
              <path d="M-180 -160 L-143 -188 -102 -177 -80 -150 -50 -139 -36 -108 -55 -81 -40 -52 -64 -28 -72 8 -101 25 -114 56 -146 51 -160 22 -188 10 -198 -28 -222 -52 -212 -94Z" fill="#c68c6d" opacity=".68" />
              <path d="M22 -195 L56 -180 74 -150 110 -138 132 -106 111 -78 122 -48 98 -19 88 12 57 29 33 7 39 -23 16 -47 23 -81 2 -108Z" fill="#b9745c" opacity=".72" />
              <path d="M-24 78 L12 58 47 69 72 97 59 129 28 151 -7 136 -29 110Z" fill="#a85e50" opacity=".68" />
              <path d="M-188 -40 Q-110 -78 -48 -39 T76 -35 T192 -64 M-186 39 Q-104 1 -32 32 T100 23 T190 5 M-132 129 Q-50 89 30 119 T170 92" fill="none" stroke="#ffe2cf" strokeWidth="12" opacity=".22" />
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

      <svg className="multiverse-collision__mobile" viewBox="0 0 390 844" preserveAspectRatio="xMidYMid slice" focusable="false">
        <defs>
          <radialGradient id="mv-m-blue" cx="32%" cy="27%" r="76%">
            <stop offset="0" stopColor="#b9efff" />
            <stop offset=".18" stopColor="#3e9dc8" />
            <stop offset=".48" stopColor="#15527d" />
            <stop offset=".78" stopColor="#082039" />
            <stop offset="1" stopColor="#020914" />
          </radialGradient>
          <radialGradient id="mv-m-red" cx="30%" cy="25%" r="78%">
            <stop offset="0" stopColor="#ffe0c6" />
            <stop offset=".18" stopColor="#e77a57" />
            <stop offset=".5" stopColor="#8c3038" />
            <stop offset=".8" stopColor="#3b1424" />
            <stop offset="1" stopColor="#090611" />
          </radialGradient>
          <radialGradient id="mv-m-blue-rim">
            <stop offset=".82" stopColor="#45c9ff" stopOpacity="0" />
            <stop offset=".94" stopColor="#5bcfff" stopOpacity=".16" />
            <stop offset="1" stopColor="#b9f0ff" stopOpacity=".9" />
          </radialGradient>
          <radialGradient id="mv-m-red-rim">
            <stop offset=".82" stopColor="#ff8066" stopOpacity="0" />
            <stop offset=".94" stopColor="#ff8066" stopOpacity=".18" />
            <stop offset="1" stopColor="#ffd0ad" stopOpacity=".9" />
          </radialGradient>
          <linearGradient id="mv-m-blue-shadow" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#fff" stopOpacity=".2" />
            <stop offset=".48" stopColor="#07172a" stopOpacity="0" />
            <stop offset="1" stopColor="#000" stopOpacity=".82" />
          </linearGradient>
          <linearGradient id="mv-m-red-shadow" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#fff" stopOpacity=".18" />
            <stop offset=".5" stopColor="#170a15" stopOpacity=".08" />
            <stop offset="1" stopColor="#000" stopOpacity=".82" />
          </linearGradient>
          <clipPath id="mv-m-blue-clip"><circle r="164" /></clipPath>
          <clipPath id="mv-m-red-clip"><circle r="164" /></clipPath>
          <filter id="mv-m-glow" x="-80%" y="-80%" width="260%" height="260%">
            <feGaussianBlur stdDeviation="12" />
          </filter>
        </defs>

        <g className="mv-mobile-world mv-mobile-world--blue" transform="translate(46 584)">
          <circle r="178" fill="#37bfff" opacity=".22" filter="url(#mv-m-glow)" />
          <circle r="171" fill="url(#mv-m-blue-rim)" />
          <g clipPath="url(#mv-m-blue-clip)">
            <circle r="164" fill="url(#mv-m-blue)" />
            <path d="M-150 -92 L-112 -126 -74 -118 -58 -91 -28 -83 -12 -55 -31 -31 -20 -3 -45 13 -57 42 -92 49 -109 27 -132 15 -142 -19 -163 -42Z" fill="#76b9a5" opacity=".72" />
            <path d="M18 -140 L54 -126 71 -98 105 -85 119 -51 95 -26 104 2 81 24 68 56 36 64 16 39 22 8 -2 -12 7 -43 -12 -68Z" fill="#5eaa9b" opacity=".72" />
            <path d="M-4 72 L27 57 58 68 76 96 64 127 34 145 3 130 -18 105Z" fill="#4e9b8e" opacity=".68" />
            <path d="M-170 -42 Q-98 -78 -44 -37 T68 -34 T170 -58 M-168 30 Q-95 -3 -28 28 T93 18 T170 2 M-120 112 Q-42 78 30 106 T150 84" fill="none" stroke="#d6f4ff" strokeWidth="10" opacity=".3" />
            <circle r="164" fill="url(#mv-m-blue-shadow)" />
          </g>
          <circle r="164" fill="none" stroke="#9ce7ff" strokeWidth="2" opacity=".75" />
        </g>

        <g className="mv-mobile-world mv-mobile-world--red" transform="translate(344 584)">
          <circle r="178" fill="#ff785f" opacity=".2" filter="url(#mv-m-glow)" />
          <circle r="171" fill="url(#mv-m-red-rim)" />
          <g clipPath="url(#mv-m-red-clip)">
            <circle r="164" fill="url(#mv-m-red)" />
            <path d="M-154 -85 L-126 -121 -91 -111 -72 -81 -42 -72 -28 -42 -48 -13 -36 13 -61 35 -72 67 -105 72 -126 46 -147 30 -159 -8Z" fill="#c58b69" opacity=".66" />
            <path d="M10 -143 L43 -131 61 -102 96 -91 115 -59 94 -32 106 -3 83 25 72 55 40 67 17 43 20 12 -3 -10 4 -44 -17 -72Z" fill="#bb765c" opacity=".7" />
            <path d="M-10 79 L21 62 54 72 73 99 62 128 32 146 0 132 -21 106Z" fill="#a96150" opacity=".68" />
            <path d="M-170 -40 Q-98 -76 -44 -35 T68 -32 T170 -56 M-168 32 Q-95 0 -28 30 T93 20 T170 4 M-120 114 Q-42 80 30 108 T150 86" fill="none" stroke="#ffe4d0" strokeWidth="10" opacity=".25" />
            <circle r="164" fill="url(#mv-m-red-shadow)" />
          </g>
          <circle r="164" fill="none" stroke="#ffc19e" strokeWidth="2" opacity=".75" />
        </g>

        <g className="mv-mobile-rift">
          <path d="M195 330 L187 397 202 448 190 506 204 564 192 625 201 691" fill="none" stroke="#a5edff" strokeWidth="2" opacity=".8" />
          <path d="M195 330 L187 397 202 448 190 506 204 564 192 625 201 691" fill="none" stroke="#ff9a80" strokeWidth="1" opacity=".8" transform="translate(3 0)" />
          <circle cx="195" cy="518" r="64" fill="none" stroke="#b5edff" strokeWidth="1.5" opacity=".36" />
        </g>
      </svg>
      <div className="multiverse-collision__vignette" />
      <div className="multiverse-collision__dust" />
    </div>
  );
}
