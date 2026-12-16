"use client";

export function RavelLogo({ size = 28 }: { size?: number }) {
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
          fill="#131822"
          stroke="#1F2937"
          strokeWidth="1.5"
        />
        <path
          d="M9 9.5C9 8.67157 9.67157 8 10.5 8H18.5L23 12.5V22.5C23 23.3284 22.3284 24 21.5 24H10.5C9.67157 24 9 23.3284 9 22.5V9.5Z"
          stroke="#3B82F6"
          strokeWidth="1.75"
          strokeLinejoin="round"
        />
        <path
          d="M18 8V13H23"
          stroke="#3B82F6"
          strokeWidth="1.75"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M12.5 16.5H19.5M12.5 19.75H17"
          stroke="#F8FAFC"
          strokeWidth="1.6"
          strokeLinecap="round"
        />
      </svg>
      <span className="text-[17px] font-semibold tracking-tight text-[#F8FAFC]">
        Ravel
      </span>
    </div>
  );
}
