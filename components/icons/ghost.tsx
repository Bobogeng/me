import * as React from "react";
import type { SVGProps } from "react";
import { memo } from "react";

const bodyPath =
  "m23.78,14.3c.15-.75.22-1.52.22-2.3,0-1.48-.27-2.9-.76-4.21-.98-2.62-2.85-4.8-5.24-6.18-1.77-1.02-3.81-1.6-6-1.6s-4.23.58-6,1.6C3.61,2.99,1.74,5.17.76,7.79c-.49,1.31-.76,2.73-.76,4.21,0,.79.08,1.56.22,2.3h23.55ZM15.02,5.4c.98-.82,2.43-.69,3.25.28s.69,2.43-.28,3.25-2.43.69-3.25-.28c-.82-.98-.69-2.43.28-3.25Zm-7.72-.53c1.27-.11,2.39.83,2.5,2.1.11,1.27-.83,2.39-2.1,2.5-1.27.11-2.39-.83-2.5-2.1s.83-2.39,2.1-2.5Z";

// ghost-tail-mask.svg — static clip shape (23.56px wide)
const maskPath =
  "m23.56,0s-.01.06-.02.09c-.11.52-.25,1.04-.42,1.54-.04.12-.09.24-.15.36-.44.96-1.3,1.64-2.19,1.7H2.78c-.96-.07-1.88-.82-2.28-1.89,0-.02-.01-.04-.02-.06C.29,1.21.13.65.02.09c-.01-.03-.01-.06-.02-.09h23.56Z";

// ghost-tail.svg — 3 wavy shapes that scroll behind the mask (9px per tile)
const tail1 =
  "m1.83,1.95c.4,1.06,1.41,1.75,2.54,1.74.05,0,.09,0,.14,0s.09,0,.14,0c1.13,0,2.14-.69,2.54-1.74.45-1.2,1.1-1.95,1.83-1.95H0c.72,0,1.38.75,1.83,1.95Z";
const tail2 =
  "m10.83,1.95c.4,1.06,1.41,1.75,2.54,1.74.05,0,.09,0,.14,0s.09,0,.14,0c1.13,0,2.14-.69,2.54-1.74.45-1.2,1.1-1.95,1.83-1.95h-9c.72,0,1.38.75,1.83,1.95Z";
const tail3 =
  "m19.83,1.95c.4,1.06,1.41,1.75,2.54,1.74.05,0,.09,0,.14,0s.09,0,.14,0c1.13,0,2.14-.69,2.54-1.74.45-1.2,1.1-1.95,1.83-1.95h-9c.72,0,1.38.75,1.83,1.95Z";

const SvgGhost = (props: SVGProps<SVGSVGElement>) => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    viewBox="0 0 24 18"
    width="1em"
    height="1em"
    aria-hidden="true"
    {...props}
  >
    {/* Static ghost body */}
    <path fill="currentColor" d={bodyPath} />

    {/* Static mask — single wavy shape at tail area */}
    <clipPath id="ghost-clip">
      <path d={maskPath} transform="translate(0.22, 14)" />
    </clipPath>

    {/* Scrolling tail behind the mask — 3 tiles duplicated at +9px offset */}
    <g clipPath="url(#ghost-clip)">
      {/* Background tail — 50% offset, subtle */}
      <g style={{ animation: "ghost-wave-bg 1s linear infinite" }} opacity="0.3">
        <path fill="currentColor" d={tail1} transform="translate(0, 14)" />
        <path fill="currentColor" d={tail2} transform="translate(0, 14)" />
        <path fill="currentColor" d={tail3} transform="translate(0, 14)" />
        <path fill="currentColor" d={tail1} transform="translate(9, 14)" />
        <path fill="currentColor" d={tail2} transform="translate(9, 14)" />
        <path fill="currentColor" d={tail3} transform="translate(9, 14)" />
        <path fill="currentColor" d={tail1} transform="translate(18, 14)" />
        <path fill="currentColor" d={tail2} transform="translate(18, 14)" />
        <path fill="currentColor" d={tail3} transform="translate(18, 14)" />
      </g>
      {/* Foreground tail */}
      <g style={{ animation: "ghost-wave 1s linear infinite" }}>
        <path fill="currentColor" d={tail1} transform="translate(0, 14)" />
        <path fill="currentColor" d={tail2} transform="translate(0, 14)" />
        <path fill="currentColor" d={tail3} transform="translate(0, 14)" />
        <path fill="currentColor" d={tail1} transform="translate(9, 14)" />
        <path fill="currentColor" d={tail2} transform="translate(9, 14)" />
        <path fill="currentColor" d={tail3} transform="translate(9, 14)" />
      </g>
    </g>
  </svg>
);
const Memo = memo(SvgGhost);
export default Memo;
