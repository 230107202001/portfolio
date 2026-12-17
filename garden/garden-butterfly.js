// The thorax is the local origin. Each pair of wings pivots around the
// body axis, seen slightly from above and in front of the butterfly.
export function mountButterfly(parent) {
  parent.insertAdjacentHTML(
    'beforeend',
    `
    <svg class="garden-sulphur" viewBox="-90 -70 180 140" width="100%" height="100%"
         aria-hidden="true" focusable="false" xmlns="http://www.w3.org/2000/svg"
         fill="none" stroke-linecap="round" style="pointer-events:none">
      <style>
        .garden-sulphur g { transform-origin: 0 0; transform-box: view-box }
        .sulphur-hover {
          transform: translate(-7px,17px) rotate(22deg);
          animation: sulphur-hover 7.2s ease-in-out infinite;
        }
        @keyframes sulphur-hover {
          0%,100% { transform: translate(-7px,17px) rotate(22deg) }
          13% { transform: translate(-27px,7px) rotate(12deg) }
          22% { transform: translate(-22px,10px) rotate(19deg) }
          33%,46% { transform: translate(-14px,25px) rotate(30deg) }
          58% { transform: translate(6px,13px) rotate(15deg) }
          69% { transform: translate(13px,18px) rotate(26deg) }
          82% { transform: translate(-3px,11px) rotate(13deg) }
          91% { transform: translate(-7px,17px) rotate(22deg) }
        }
        .sulphur-near,.sulphur-far {
          transform: rotateY(18deg) rotateX(var(--fold));
          animation: sulphur-beat 3.6s ease-in-out infinite;
        }
        .sulphur-near { --fold: -36deg; --open: -92deg }
        .sulphur-far { --fold: 7deg; --open: 63deg }
        @keyframes sulphur-beat {
          0%,9%,18%,28%,39%,50%,62%,100% { transform: rotateY(18deg) rotateX(var(--fold)) }
          4%,13%,23%,33%,44%,55% { transform: rotateY(18deg) rotateX(var(--open)) }
          74% { transform: rotateY(18deg) rotateX(calc(var(--fold) * 1.2)) }
        }
      </style>
      <defs>
        <radialGradient id="sulphur-wash" cx=".52" cy=".64" r=".61">
          <stop stop-color="#fff9cc"/><stop offset=".65" stop-color="#ffed99"/>
          <stop offset="1" stop-color="#efb64f"/>
        </radialGradient>
        <g id="sulphur-wings" fill="url(#sulphur-wash)" stroke="#95642f" stroke-width="1.25">
          <path d="M-6 0C7 -17 37 -39 44 -18Q47 -11 42 -6Q42 -2 37 -1Q29 10 11 3Z"/>
          <path d="M-6 0C-15 -15 -30 -54 -11 -57C6 -60 27 -38 26 -28C24 -12 6 -6 -6 0Z"/>
          <path stroke-width=".9" stroke="#b48345" opacity=".65" fill="none"
                d="M-6 0Q-9 -22 -13 -52M-6 0Q1 -22 -3 -31L-9 -55M-3 -31L8 -47M-3 -31L20 -38
                   M-6 0Q8 -23 26 -27M-4 -2Q2 -10 21 -16M5 -4L37 -22M8 -2L44 -13M8 -1L39 -4M9 0L29 5"/>
          <path fill="#644127" stroke="none" d="M-19 -37Q-26 -68 2 -54L-6 -54L-3 -51L-9 -53L-7 -49Q-16 -56 -19 -37"/>
          <path stroke="#fffbe1" stroke-width="1.5" d="M-3 -7L-15 -44M0 -5L10 -17M16 1L32 4"/>
          <g fill="#92512b" stroke="none">
            <ellipse cx="11" cy="-29" rx="2.6" ry="3.2"/><circle cx="20" cy="-34" r="1.5"/>
            <circle cx="20" cy="-21" r="1"/><circle cx="36" cy="-9" r="1.8"/>
            <circle cx="31" cy="1" r="1.2"/><circle cx="42" cy="-15" r="1.3"/>
          </g>
        </g>
      </defs>
      <g class="sulphur-hover">
        <g class="sulphur-far" opacity=".86"><use href="#sulphur-wings"/></g>
        <path stroke="#5d402b" stroke-width="1.3" d="M-10 0Q-35 -7 -41 -26M-10 0Q-27 -3 -42 -12
              M-4 1L-8 6L-16 9M-1 1L2 5L-4 13M2 1L13 6L10 12"/>
        <path fill="#5b3920" d="M-12 0Q-6 -6 3 -3Q17 -2 26 2Q22 5 5 3Q-4 6 -12 0"/>
        <path stroke="#cd8a38" stroke-width="2" d="M4 0L20 2"/>
        <g class="sulphur-near"><use href="#sulphur-wings"/></g>
        <g fill="#462e1c">
          <circle cx="-11" cy="0" r="3.3"/><circle cx="-41" cy="-26" r="1.7"/><circle cx="-42" cy="-12" r="1.6"/>
        </g>
      </g>
    </svg>`,
  );
}
