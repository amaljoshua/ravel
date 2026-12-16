"use client";

export function RavelLogo({ size = 26 }: { size?: number }) {
  return (
    <div className="inline-flex items-center gap-2.5 select-none">
      <svg
        width={size}
        height={size}
        viewBox="0 0 32 32"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        <rect
          width="32"
          height="32"
          rx="8"
          fill="#2F2F2F"
          stroke="rgba(255,255,255,0.12)"
          strokeWidth="1.25"
        />
        <path
          d="M9.5 9.5C9.5 8.67157 10.1716 8 11 8H18.5L22.5 12V22.5C22.5 23.3284 21.8284 24 21 24H11C10.1716 24 9.5 23.3284 9.5 22.5V9.5Z"
          stroke="#ECECEC"
          strokeWidth="1.65"
          strokeLinejoin="round"
        />
        <path
          d="M18 8V12.5H22.5"
          stroke="#ECECEC"
          strokeWidth="1.65"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M12.5 16.5H19.5M12.5 19.75H17"
          stroke="#9B9B9B"
          strokeWidth="1.5"
          strokeLinecap="round"
        />
      </svg>
      <span className="text-[16px] font-semibold tracking-tight text-[#ECECEC]">
        Ravel
      </span>
    </div>
  );
}
