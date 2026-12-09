import React from "react";

/**
 * Official UniGo Emblem Logo Component.
 * Faithfully vector-rendered from the official brand design:
 *   - Outer viewfinder framing brackets (navy #0f172a)
 *   - Fine dashed circular compass ring (slate #cbd5e1)
 *   - Bold rounded 'U' letterform (navy #0f172a)
 *   - Upward navigation chevron / compass arrow (brand orange #ea580c)
 *   - Transit location point dot (brand orange #ea580c)
 *
 * Fully scalable vector SVG with crisp rendering at any screen resolution.
 */
export const UniGoLogo = ({ size = 64, style = {}, className = "" }) => {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 120 120"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      style={{
        display: "inline-block",
        verticalAlign: "middle",
        flexShrink: 0,
        ...style,
      }}
      aria-label="UniGo Official Logo"
    >
      {/* 1. Four Viewfinder Corner Framing Brackets */}
      <g stroke="#0f172a" strokeWidth="4.2" strokeLinecap="square" fill="none">
        {/* Top-Left Corner */}
        <path d="M 38 24 L 24 24 L 24 38" />
        {/* Top-Right Corner */}
        <path d="M 82 24 L 96 24 L 96 38" />
        {/* Bottom-Left Corner */}
        <path d="M 24 82 L 24 96 L 38 96" />
        {/* Bottom-Right Corner */}
        <path d="M 96 82 L 96 96 L 82 96" />
      </g>

      {/* 2. Concentric Dashed Ring */}
      <circle
        cx="60"
        cy="60"
        r="35"
        stroke="#cbd5e1"
        strokeWidth="1.25"
        strokeDasharray="3 3"
        fill="none"
      />

      {/* 3. Bold Rounded 'U' Letterform */}
      <path
        d="M 44 36 L 44 74 A 16 16 0 0 0 76 74 L 76 36"
        stroke="#0f172a"
        strokeWidth="8.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      />

      {/* 4. Brand Orange Navigation Chevron / Upward Arrow */}
      <path
        d="M 60 41 L 73 65 L 60 59 L 47 65 Z"
        fill="#ea580c"
      />

      {/* 5. Brand Orange Location Pin Dot */}
      <circle
        cx="60"
        cy="77"
        r="3"
        fill="#ea580c"
      />
    </svg>
  );
};

export default UniGoLogo;
