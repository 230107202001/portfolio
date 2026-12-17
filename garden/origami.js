// A folded swallow seen from above. Each copy owns its gradients, even while another is hidden.
export function swallow(slot) {
  const ref = (name) => 'url(#' + slot + '-' + name + ')';
  const ramp = (name, axis, colors) =>
    `<linearGradient id="${slot}-${name}" x1="${axis[0]}" y1="${axis[1]}" x2="${axis[2]}" y2="${axis[3]}">${colors.map(([at, ink]) => `<stop offset="${at}%" stop-color="#${ink}"/>`).join('')}</linearGradient>`;
  const foil = ref('foil'),
    night = ref('night'),
    porcelain = ref('paper'),
    ink = ref('ink');
  const grain = ref('grain');
  return `<svg class="paper-swallow" viewBox="0 0 248 178" aria-hidden="true" xmlns="http://www.w3.org/2000/svg">
    <defs>
      ${ramp('foil', '0011', [
        [0, '8c5420'],
        [20, 'e0aa55'],
        [36, 'fff0b1'],
        [58, 'c68c38'],
        [72, 'f5d790'],
        [100, '8f5b22'],
      ])}
      ${ramp('night', '0011', [
        [0, '314f83'],
        [42, '11295c'],
        [85, '061738'],
        [100, '324b76'],
      ])}
      ${ramp('ink', '0110', [
        [0, '0f244d'],
        [43, '1a397a'],
        [83, '466ca6'],
        [100, '10244c'],
      ])}
      ${ramp('paper', '1001', [
        [0, 'fffcf1'],
        [33, 'f6efd9'],
        [71, 'd7c9aa'],
        [100, 'a79a83'],
      ])}
      ${ramp('edge', '0100', [
        [0, '152e60'],
        [54, '4469a1'],
        [100, '7690ab'],
      ])}
      <pattern id="${slot}-grain" patternUnits="userSpaceOnUse" width="96" height="96">
        <image href="assets/grain.svg" width="96" height="96"/>
      </pattern>
    </defs>
    <g class="paper-fork">
      <path fill="${night}" d="M3 109L114 86 132 98 84 113Z"/>
      <path fill="${ink}" d="M3 109L100 97 114 86Z"/>
      <path fill="${porcelain}" d="M3 109L96 107 82 113Z"/>
      <path fill="${foil}" d="M3 109L90 102 105 104 75 106Z"/>
      <path fill="${night}" d="M27 169L90 104 128 94 107 119Z"/>
      <path fill="${ref('edge')}" d="M27 169L90 104 104 110Z"/>
      <path fill="${foil}" d="M27 169L100 111 93 120Z"/>
      <path fill="${grain}" opacity=".13" d="M3 109L114 86 132 98 107 119 27 169 85 113Z"/>
    </g>
    <g class="far-fold">
      <path fill="${night}" d="M19 7L112 21 166 65 131 93 101 71 70 45Z"/>
      <path fill="${ref('edge')}" d="M19 7L112 21 166 65 106 37Z"/>
      <path fill="${ink}" d="M19 7L97 35 124 62 66 43Z"/>
      <path fill="${porcelain}" d="M57 29L151 67 125 88 104 72Z"/>
      <path fill="#fdf9ec" d="M57 29L110 56 151 67Z"/>
      <path fill="#b8aca0" d="M57 29L126 71 104 72Z"/>
      <path fill="#132446" d="M91 66L162 69 123 94Z"/>
      <path fill="${foil}" d="M19 7L107 34 158 64 109 38Z"/>
      <path fill="none" stroke="#ecd793" stroke-width=".95" d="M39 13L109 30 143 52"/>
      <path fill="${grain}" opacity=".13" d="M19 7L112 21 166 65 131 93 91 66 99 66 70 45Z"/>
    </g>
    <g class="paper-keel">
      <path fill="${night}" d="M77 112L111 83 180 50 201 34 218 34 231 43 214 50 184 87 150 103 117 103Z"/>
      <path fill="${ink}" d="M78 110L111 83 187 49 152 76Z"/>
      <path fill="#091935" d="M78 110L128 88 152 76 182 62 111 103Z"/>
      <path fill="${porcelain}" d="M91 110L164 75 221 48 190 83 163 96 135 100Z"/>
      <path fill="#fff8e8" d="M131 99L190 67 221 48 190 83Z"/>
      <path fill="${foil}" d="M87 109L182 58 161 74Z"/>
      <path fill="${ink}" d="M163 69L184 46 201 34 218 34 231 43 209 47Z"/>
      <path fill="#091839" d="M184 59L211 38 231 43 209 47Z"/>
      <path fill="${foil}" d="M207 46L245 38 221 51Z"/>
      <path fill="#76502a" d="M245 38L221 51 221 47Z"/>
      <circle cx="212" cy="41.5" r="2.2" fill="#ffe2a0"/>
      <path fill="${foil}" d="M190 57L213 49 190 70 171 84Z"/>
      <path fill="${grain}" opacity=".105" d="M78 110L111 83 180 50 201 34 218 34 231 43 190 83 163 96Z"/>
    </g>
    <g class="near-fold">
      <path fill="${night}" d="M132 77L171 67 203 116 189 175 150 133 131 115 92 101Z"/>
      <path fill="${porcelain}" d="M91 101L132 77 171 67 158 103 146 128 132 115Z"/>
      <path fill="#fffbed" d="M91 101L132 77 171 67 136 93Z"/>
      <path fill="#b4a68c" d="M91 101L136 93 146 128 127 114Z"/>
      <path fill="${ref('edge')}" d="M171 67L203 116 189 175 178 116Z"/>
      <path fill="${night}" d="M171 67L178 116 189 175 146 128Z"/>
      <path fill="${ink}" d="M146 128L152 101 189 175Z"/>
      <path fill="${foil}" d="M171 67L178 115 189 175 174 118Z"/>
      <path fill="${foil}" d="M91 101L136 93 171 67 137 96Z"/>
      <path fill="none" stroke="#eddaac" opacity=".8" stroke-width="1" d="M178 84L186 115 189 166M158 117L181 159"/>
      <path fill="${grain}" opacity=".15" d="M132 77L171 67 203 116 189 175 150 133 131 115 92 101Z"/>
    </g>
  </svg>`;
}
