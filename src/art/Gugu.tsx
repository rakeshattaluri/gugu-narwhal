import { useEffect, useState } from 'react';
import { onTalking } from '../services/speech';

export type Mood = 'idle' | 'happy' | 'thinking' | 'sad';

/** Gugu the Narwhal: rainbow body, golden sparkly horn, small golden heart on her back. */
export function Gugu({ mood = 'idle', size = 220 }: { mood?: Mood; size?: number }) {
  const [talking, setTalking] = useState(false);
  useEffect(() => onTalking(setTalking), []);

  return (
    <svg
      className={`gugu gugu-${mood}`}
      width={size}
      height={size * 0.75}
      viewBox="0 0 320 240"
      role="img"
      aria-label="Gugu the Narwhal"
    >
      <defs>
        <linearGradient id="gugu-rainbow" x1="0" y1="0" x2="1" y2="0.3">
          <stop offset="0" stopColor="#ff7aa2" />
          <stop offset="0.2" stopColor="#ffab5e" />
          <stop offset="0.4" stopColor="#ffe45e" />
          <stop offset="0.6" stopColor="#7ee081" />
          <stop offset="0.8" stopColor="#5cb8ff" />
          <stop offset="1" stopColor="#b48cff" />
        </linearGradient>
        <linearGradient id="gugu-gold" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#fff3b0" />
          <stop offset="0.5" stopColor="#ffd43b" />
          <stop offset="1" stopColor="#e8a200" />
        </linearGradient>
        <radialGradient id="gugu-belly" cx="0.5" cy="0.3" r="0.7">
          <stop offset="0" stopColor="#ffffff" stopOpacity="0.75" />
          <stop offset="1" stopColor="#ffffff" stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* tail */}
      <path d="M250 135 Q285 120 300 90 Q292 125 310 150 Q282 150 252 150 Z" fill="url(#gugu-rainbow)" stroke="#8a5cf6" strokeWidth="3" />

      {/* body */}
      <path
        d="M70 135 C70 80 140 65 200 80 C245 92 265 120 255 145 C245 175 190 185 140 182 C95 180 70 165 70 135 Z"
        fill="url(#gugu-rainbow)" stroke="#8a5cf6" strokeWidth="3"
      />
      <ellipse cx="150" cy="160" rx="65" ry="18" fill="url(#gugu-belly)" />

      {/* golden heart on her back */}
      <path
        className="gugu-heart"
        d="M172 80 c-4 -9 -18 -7 -17 3 c1 7 10 12 17 18 c7 -6 16 -11 17 -18 c1 -10 -13 -12 -17 -3 Z"
        fill="url(#gugu-gold)" stroke="#c98a00" strokeWidth="2"
      />

      {/* flipper */}
      <path className="gugu-flipper" d="M140 165 Q150 200 125 205 Q128 185 120 170 Z" fill="#b48cff" stroke="#8a5cf6" strokeWidth="3" />

      {/* golden sparkly horn */}
      <g className="gugu-horn">
        <path d="M82 108 L10 40 L94 96 Z" fill="url(#gugu-gold)" stroke="#c98a00" strokeWidth="2.5" strokeLinejoin="round" />
        <path d="M30 58 L40 56 M48 72 L60 69 M66 86 L78 82" stroke="#c98a00" strokeWidth="2" />
      </g>
      <g className="gugu-sparkles" fill="#fff8c4" stroke="#ffd43b" strokeWidth="1">
        <path d="M22 30 l3 7 l7 3 l-7 3 l-3 7 l-3 -7 l-7 -3 l7 -3 Z" />
        <path d="M60 50 l2 5 l5 2 l-5 2 l-2 5 l-2 -5 l-5 -2 l5 -2 Z" />
        <path d="M8 62 l2 4 l4 2 l-4 2 l-2 4 l-2 -4 l-4 -2 l4 -2 Z" />
      </g>

      {/* face */}
      {mood === 'happy' ? (
        <path d="M100 118 q8 -10 16 0" stroke="#2b2b2b" strokeWidth="4" fill="none" strokeLinecap="round" />
      ) : (
        <g>
          <circle cx="108" cy="118" r="8" fill="#2b2b2b" />
          <circle cx="111" cy="115" r="3" fill="#fff" />
        </g>
      )}
      <ellipse cx="95" cy="140" rx="9" ry="5" fill="#ff8fab" opacity="0.7" />
      {talking ? (
        <ellipse className="gugu-mouth-talk" cx="88" cy="146" rx="7" ry="5" fill="#c2255c" />
      ) : mood === 'sad' || mood === 'thinking' ? (
        <path d="M80 148 q8 -3 16 0" stroke="#2b2b2b" strokeWidth="3" fill="none" strokeLinecap="round" />
      ) : (
        <path d="M78 142 q10 10 20 0" stroke="#2b2b2b" strokeWidth="3" fill="none" strokeLinecap="round" />
      )}
    </svg>
  );
}
