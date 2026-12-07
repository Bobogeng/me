import { readFile } from "node:fs/promises";
import path from "node:path";
import { deflateSync } from "node:zlib";

export interface OgFontDescriptor {
  name: string;
  data: ArrayBuffer;
  weight: 400 | 500 | 600 | 700;
  style: "normal";
}

let cachedFontsPromise: Promise<OgFontDescriptor[]> | null = null;

function toArrayBuffer(buf: Buffer): ArrayBuffer {
  return buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength) as ArrayBuffer;
}

/**
 * Loads local Doto, Geist, and Geist Mono WOFF fonts bundled under lib/og-fonts
 * using static literal paths so Next.js / Vercel output file tracing always includes them.
 */
export function loadOgFonts(): Promise<OgFontDescriptor[]> {
  if (!cachedFontsPromise) {
    cachedFontsPromise = Promise.all([
      readFile(path.join(process.cwd(), "lib/og-fonts/Doto-SemiBold.woff")),
      readFile(path.join(process.cwd(), "lib/og-fonts/Geist-Medium.woff")),
      readFile(path.join(process.cwd(), "lib/og-fonts/GeistMono-Regular.woff")),
      readFile(path.join(process.cwd(), "lib/og-fonts/GeistMono-SemiBold.woff")),
    ]).then(([dotoSemi, geistMed, monoReg, monoSemi]) => [
      { name: "Doto", data: toArrayBuffer(dotoSemi), weight: 600, style: "normal" },
      { name: "Geist", data: toArrayBuffer(geistMed), weight: 500, style: "normal" },
      { name: "Geist Mono", data: toArrayBuffer(monoReg), weight: 400, style: "normal" },
      { name: "Geist Mono", data: toArrayBuffer(monoSemi), weight: 600, style: "normal" },
    ]);
  }
  return cachedFontsPromise;
}

export interface OgShotAsset {
  dataUri: string;
  width: number;
  height: number;
  orientation: "portrait" | "landscape";
}

/** Reads pixel dimensions directly from a JPEG (SOF0/SOF2) or PNG (IHDR) buffer without native deps. */
function readImageDimensions(buf: Buffer, ext: string): { width: number; height: number } | null {
  if (ext === ".png" && buf.length >= 24 && buf.readUInt32BE(0) === 0x89504e47) {
    return { width: buf.readUInt32BE(16), height: buf.readUInt32BE(20) };
  }

  if (
    (ext === ".jpg" || ext === ".jpeg") &&
    buf.length >= 4 &&
    buf[0] === 0xff &&
    buf[1] === 0xd8
  ) {
    let offset = 2;
    while (offset + 9 < buf.length) {
      if (buf[offset] !== 0xff) {
        offset += 1;
        continue;
      }
      const marker = buf[offset + 1];
      // SOF0..SOF3, SOF5..SOF7, SOF9..SOF11, SOF13..SOF15
      const isSof =
        (marker >= 0xc0 && marker <= 0xc3) ||
        (marker >= 0xc5 && marker <= 0xc7) ||
        (marker >= 0xc9 && marker <= 0xcb) ||
        (marker >= 0xcd && marker <= 0xcf);
      if (isSof) {
        return {
          height: buf.readUInt16BE(offset + 5),
          width: buf.readUInt16BE(offset + 7),
        };
      }
      if (marker === 0xd9 || marker === 0xda) break;
      const segLen = buf.readUInt16BE(offset + 2);
      if (segLen < 2) break;
      offset += 2 + segLen;
    }
  }

  return null;
}

/**
 * Loads a project screenshot (`front` or `back`) into a Satori-compatible JPEG/PNG data URI
 * together with its exact natural dimensions & portrait/landscape orientation.
 */
export async function loadOgShotAsset(
  publicPath?: string,
  slot?: "front" | "back"
): Promise<OgShotAsset | null> {
  if (!publicPath || !publicPath.startsWith("/")) return null;
  const cleanRel = publicPath.replace(/^\/+/, "");
  const origAbs = path.join(process.cwd(), "public", cleanRel);
  const origExt = path.extname(cleanRel).toLowerCase();
  const dir = path.dirname(origAbs);

  const candidates: Array<{ absPath: string; ext: string }> = [];
  if (origExt === ".webp") {
    if (slot) candidates.push({ absPath: path.join(dir, `og-${slot}.jpg`), ext: ".jpg" });
    candidates.push({ absPath: path.join(dir, "og.jpg"), ext: ".jpg" });
  } else {
    candidates.push({ absPath: origAbs, ext: origExt });
  }

  for (const candidate of candidates) {
    try {
      const buf = await readFile(candidate.absPath);
      const mime =
        candidate.ext === ".png"
          ? "image/png"
          : candidate.ext === ".svg"
            ? "image/svg+xml"
            : candidate.ext === ".gif"
              ? "image/gif"
              : "image/jpeg";
      const dims = readImageDimensions(buf, candidate.ext) ?? { width: 720, height: 450 };
      const orientation: "portrait" | "landscape" =
        dims.width / Math.max(1, dims.height) < 0.72 ? "portrait" : "landscape";
      return {
        dataUri: `data:${mime};base64,${buf.toString("base64")}`,
        width: dims.width,
        height: dims.height,
        orientation,
      };
    } catch {
      continue;
    }
  }

  return null;
}

/**
 * Safely reads a local public/ image into a Satori-compatible base64 data URI.
 * Satori does not decode WebP, so `.webp` paths automatically resolve to their
 * pre-generated sibling `og.jpg` cover (or return null to render the CRT blueprint).
 */
export async function loadPublicImageDataUri(publicPath?: string): Promise<string | null> {
  const shot = await loadOgShotAsset(publicPath);
  return shot?.dataUri ?? null;
}

/**
 * Exact original Bobogeng Ghost SVG merged into a single continuous outer path
 * (dome + all 3 chunky tail lobes + 2 eye cutouts) so rasterizers never show
 * a horizontal antialiasing seam at y = 14.3 at any icon size.
 */
export function OgGhostMark({ size = 26 }: { size?: number }): React.JSX.Element {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 18"
      width={size}
      height={Math.round((size * 18) / 24)}
      fill="none"
    >
      <path
        d="M23.78,14.3c.15-.75.22-1.52.22-2.3,0-1.48-.27-2.9-.76-4.21-.98-2.62-2.85-4.8-5.24-6.18-1.77-1.02-3.81-1.6-6-1.6s-4.23.58-6,1.6C3.61,2.99,1.74,5.17.76,7.79c-.49,1.31-.76,2.73-.76,4.21,0,.79.08,1.56.22,2.3c0,.03,0,.06.02.09c.12.57.27,1.12.46,1.66,0,.02.01.04.02.06.86,2.3,4.09,2.28,5,0,.45-1.12,1.08-1.81,1.78-1.81c.72,0,1.38.75,1.83,1.95c.4,1.06,1.41,1.75,2.54,1.74.05,0,.09,0,.14,0s.09,0,.14,0c1.13,0,2.14-.69,2.54-1.74.45-1.2,1.1-1.95,1.81-1.95c.7,0,1.32.69,1.77,1.81.88,2.18,3.94,2.32,4.92.18.05-.12.1-.24.15-.36.17-.5.32-1.02.42-1.54,0-.03,0-.06.01-.09ZM15.02,5.4c.98-.82,2.43-.69,3.25.28s.69,2.43-.28,3.25-2.43.69-3.25-.28c-.82-.98-.69-2.43.28-3.25ZM7.3,4.87c1.27-.11,2.39.83,2.5,2.1.11,1.27-.83,2.39-2.1,2.5-1.27.11-2.39-.83-2.5-2.1s.83-2.39,2.1-2.5Z"
        fill="#ff6600"
      />
    </svg>
  );
}

export function OgCornerCrosshair({
  top,
  bottom,
  left,
  right,
}: {
  top?: number;
  bottom?: number;
  left?: number;
  right?: number;
}): React.JSX.Element {
  const posStyle: Record<string, string | number> = { position: "absolute" };
  if (top !== undefined) posStyle.top = top;
  if (bottom !== undefined) posStyle.bottom = bottom;
  if (left !== undefined) posStyle.left = left;
  if (right !== undefined) posStyle.right = right;

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 11 11"
      width="11"
      height="11"
      fill="none"
      style={posStyle}
    >
      <path d="M5.5 0V11M0 5.5H11" stroke="rgba(245, 240, 230, 0.44)" strokeWidth="1" />
      <rect x="4.5" y="4.5" width="2" height="2" fill="#ff6600" />
    </svg>
  );
}

export function OgMeridianGlobe({ size = 24 }: { size?: number }): React.JSX.Element {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="4 4 40 40"
      width={size}
      height={size}
      fill="none"
    >
      <circle cx="24" cy="24" r="19" stroke="rgba(245, 240, 230, 0.48)" strokeWidth="1.25" />
      <ellipse
        cx="24"
        cy="24"
        rx="11.5"
        ry="19"
        stroke="rgba(245, 240, 230, 0.42)"
        strokeWidth="1.15"
      />
      <ellipse
        cx="24"
        cy="24"
        rx="4.8"
        ry="19"
        stroke="rgba(245, 240, 230, 0.36)"
        strokeWidth="1.05"
      />
      <line x1="5" y1="24" x2="43" y2="24" stroke="rgba(245, 240, 230, 0.42)" strokeWidth="1.15" />
      <path
        d="M7.5 14.5C12.5 16.5 18 17.4 24 17.4C30 17.4 35.5 16.5 40.5 14.5"
        stroke="rgba(245, 240, 230, 0.36)"
        strokeWidth="1.05"
      />
      <path
        d="M7.5 33.5C12.5 31.5 18 30.6 24 30.6C30 30.6 35.5 31.5 40.5 33.5"
        stroke="rgba(245, 240, 230, 0.36)"
        strokeWidth="1.05"
      />
    </svg>
  );
}

export function OgOrbitalAxis({ size = 24 }: { size?: number }): React.JSX.Element {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="4 4 40 40"
      width={size}
      height={size}
      fill="none"
    >
      <ellipse
        cx="24"
        cy="24"
        rx="19"
        ry="7.2"
        stroke="rgba(245, 240, 230, 0.46)"
        strokeWidth="1.25"
      />
      <ellipse
        cx="24"
        cy="24"
        rx="7.2"
        ry="19"
        stroke="rgba(245, 240, 230, 0.46)"
        strokeWidth="1.25"
      />
      <circle cx="24" cy="24" r="2.2" fill="#ff6600" />
    </svg>
  );
}

export function OgRegistrationStar({ size = 14 }: { size?: number }): React.JSX.Element {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 36 36"
      width={size}
      height={size}
      fill="none"
    >
      <circle cx="18" cy="18" r="15.5" stroke="rgba(245, 240, 230, 0.45)" strokeWidth="1.2" />
      <path
        d="M18 3.5C18.9 12.2 23.8 17.1 32.5 18C23.8 18.9 18.9 23.8 18 32.5C17.1 23.8 12.2 18.9 3.5 18C12.2 17.1 17.1 12.2 18 3.5Z"
        fill="rgba(245, 240, 230, 0.45)"
      />
    </svg>
  );
}

export function OgSpecBarcode({
  width = 94,
  height = 16,
}: {
  width?: number;
  height?: number;
}): React.JSX.Element {
  const bars: ReadonlyArray<[number, number]> = [
    [0, 2],
    [4, 1],
    [7, 3],
    [12, 1],
    [15, 2],
    [19, 1],
    [22, 1],
    [26, 3],
    [31, 1],
    [34, 2],
    [38, 1],
    [41, 3],
    [46, 1],
    [49, 1],
    [52, 2],
    [56, 3],
    [61, 1],
    [64, 2],
    [68, 1],
    [71, 2],
    [75, 1],
    [78, 3],
    [83, 1],
    [86, 2],
    [90, 2],
  ];

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 92 18"
      width={width}
      height={height}
      preserveAspectRatio="none"
      fill="rgba(245, 240, 230, 0.36)"
    >
      {bars.map(([x, w]) => (
        <rect key={x} x={x} y={0} width={w} height={18} />
      ))}
    </svg>
  );
}

/**
 * Exact original transparent-knockout "PORTFOLIO / CONTENT RATED BY BOBOGENG" SVG.
 */
export function OgContentRatedBadge({ width = 96 }: { width?: number }): React.JSX.Element {
  const height = Math.round((width * 92) / 64);

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width={width}
      height={height}
      viewBox="0 0 64 92"
      fill="none"
    >
      <rect x="0.5" y="0.5" width="63" height="90.2178" stroke="#FF6600" />
      <path
        d="M4 12.26V5.16003H6.84C7.69333 5.16003 8.36 5.3667 8.84 5.78003C9.32667 6.19337 9.57 6.76003 9.57 7.48003C9.57 7.95337 9.46 8.3667 9.24 8.72003C9.02667 9.0667 8.71333 9.3367 8.3 9.53003C7.89333 9.7167 7.40667 9.81003 6.84 9.81003H5.52V12.26H4ZM5.52 8.53003H6.75C7.15 8.53003 7.46 8.44337 7.68 8.27003C7.9 8.09003 8.01 7.8267 8.01 7.48003C8.01 7.14003 7.9 6.88337 7.68 6.71003C7.46667 6.53003 7.15667 6.44003 6.75 6.44003H5.52V8.53003Z"
        fill="#FF6600"
      />
      <path
        d="M13.8988 12.42C13.1788 12.42 12.5588 12.27 12.0388 11.97C11.5254 11.67 11.1288 11.2433 10.8488 10.69C10.5754 10.1367 10.4388 9.48 10.4388 8.72C10.4388 7.96 10.5754 7.30333 10.8488 6.75C11.1288 6.19 11.5254 5.76 12.0388 5.46C12.5588 5.15333 13.1788 5 13.8988 5C14.6188 5 15.2354 5.15333 15.7488 5.46C16.2688 5.76 16.6654 6.19 16.9388 6.75C17.2188 7.30333 17.3588 7.96 17.3588 8.72C17.3588 9.48 17.2188 10.1367 16.9388 10.69C16.6654 11.2433 16.2688 11.67 15.7488 11.97C15.2354 12.27 14.6188 12.42 13.8988 12.42ZM13.8888 11.14C14.2888 11.14 14.6288 11.0467 14.9088 10.86C15.1954 10.6667 15.4121 10.39 15.5588 10.03C15.7121 9.67 15.7888 9.23333 15.7888 8.72C15.7888 8.20667 15.7121 7.77 15.5588 7.41C15.4121 7.04333 15.1954 6.76333 14.9088 6.57C14.6288 6.37667 14.2888 6.28 13.8888 6.28C13.4954 6.28 13.1588 6.37667 12.8788 6.57C12.5988 6.76333 12.3821 7.04333 12.2288 7.41C12.0821 7.77 12.0088 8.20667 12.0088 8.72C12.0088 9.23333 12.0821 9.67 12.2288 10.03C12.3821 10.39 12.5988 10.6667 12.8788 10.86C13.1654 11.0467 13.5021 11.14 13.8888 11.14Z"
        fill="#FF6600"
      />
      <path
        d="M18.2275 12.26V5.16003H21.3375C21.8575 5.16003 22.3075 5.2467 22.6875 5.42003C23.0742 5.59337 23.3708 5.84003 23.5775 6.16003C23.7842 6.47337 23.8875 6.8467 23.8875 7.28003C23.8875 7.6067 23.8175 7.8967 23.6775 8.15003C23.5442 8.40337 23.3575 8.61003 23.1175 8.77003C22.8842 8.93003 22.6142 9.03003 22.3075 9.07003L22.2775 8.98003C22.7508 8.98003 23.1108 9.08337 23.3575 9.29003C23.6042 9.49003 23.7442 9.80003 23.7775 10.22L23.9575 12.26H22.4075L22.2775 10.46C22.2575 10.1867 22.1708 9.9867 22.0175 9.86003C21.8708 9.7267 21.6175 9.66003 21.2575 9.66003H19.7475V12.26H18.2275ZM19.7475 8.39003H21.1675C21.5342 8.39003 21.8175 8.3067 22.0175 8.14003C22.2242 7.9667 22.3275 7.72337 22.3275 7.41003C22.3275 7.09003 22.2242 6.85003 22.0175 6.69003C21.8108 6.52337 21.5108 6.44003 21.1175 6.44003H19.7475V8.39003Z"
        fill="#FF6600"
      />
      <path
        d="M26.9463 12.26V6.44003H24.8263V5.16003H30.6063V6.44003H28.4763V12.26H26.9463Z"
        fill="#FF6600"
      />
      <path
        d="M31.475 12.26V5.16003H36.375V6.44003H32.155L32.995 5.57003V8.82003L32.155 8.16003H36.195V9.42003H32.155L32.995 8.76003V12.26H31.475Z"
        fill="#FF6600"
      />
      <path
        d="M40.7037 12.42C39.9837 12.42 39.3637 12.27 38.8437 11.97C38.3304 11.67 37.9337 11.2433 37.6537 10.69C37.3804 10.1367 37.2437 9.48 37.2437 8.72C37.2437 7.96 37.3804 7.30333 37.6537 6.75C37.9337 6.19 38.3304 5.76 38.8437 5.46C39.3637 5.15333 39.9837 5 40.7037 5C41.4237 5 42.0404 5.15333 42.5537 5.46C43.0737 5.76 43.4704 6.19 43.7437 6.75C44.0237 7.30333 44.1637 7.96 44.1637 8.72C44.1637 9.48 44.0237 10.1367 43.7437 10.69C43.4704 11.2433 43.0737 11.67 42.5537 11.97C42.0404 12.27 41.4237 12.42 40.7037 12.42ZM40.6937 11.14C41.0937 11.14 41.4337 11.0467 41.7137 10.86C42.0004 10.6667 42.2171 10.39 42.3637 10.03C42.5171 9.67 42.5937 9.23333 42.5937 8.72C42.5937 8.20667 42.5171 7.77 42.3637 7.41C42.2171 7.04333 42.0004 6.76333 41.7137 6.57C41.4337 6.37667 41.0937 6.28 40.6937 6.28C40.3004 6.28 39.9637 6.37667 39.6837 6.57C39.4037 6.76333 39.1871 7.04333 39.0337 7.41C38.8871 7.77 38.8137 8.20667 38.8137 8.72C38.8137 9.23333 38.8871 9.67 39.0337 10.03C39.1871 10.39 39.4037 10.6667 39.6837 10.86C39.9704 11.0467 40.3071 11.14 40.6937 11.14Z"
        fill="#FF6600"
      />
      <path
        d="M45.0325 12.26V5.16003H46.5525V11.85L45.7125 10.98H49.8225V12.26H45.0325Z"
        fill="#FF6600"
      />
      <path d="M50.6913 12.26V5.16003H52.2113V12.26H50.6913Z" fill="#FF6600" />
      <path
        d="M56.54 12.42C55.82 12.42 55.2 12.27 54.68 11.97C54.1667 11.67 53.77 11.2433 53.49 10.69C53.2167 10.1367 53.08 9.48 53.08 8.72C53.08 7.96 53.2167 7.30333 53.49 6.75C53.77 6.19 54.1667 5.76 54.68 5.46C55.2 5.15333 55.82 5 56.54 5C57.26 5 57.8767 5.15333 58.39 5.46C58.91 5.76 59.3067 6.19 59.58 6.75C59.86 7.30333 60 7.96 60 8.72C60 9.48 59.86 10.1367 59.58 10.69C59.3067 11.2433 58.91 11.67 58.39 11.97C57.8767 12.27 57.26 12.42 56.54 12.42ZM56.53 11.14C56.93 11.14 57.27 11.0467 57.55 10.86C57.8367 10.6667 58.0534 10.39 58.2 10.03C58.3534 9.67 58.43 9.23333 58.43 8.72C58.43 8.20667 58.3534 7.77 58.2 7.41C58.0534 7.04333 57.8367 6.76333 57.55 6.57C57.27 6.37667 56.93 6.28 56.53 6.28C56.1367 6.28 55.8 6.37667 55.52 6.57C55.24 6.76333 55.0234 7.04333 54.87 7.41C54.7234 7.77 54.65 8.20667 54.65 8.72C54.65 9.23333 54.7234 9.67 54.87 10.03C55.0234 10.39 55.24 10.6667 55.52 10.86C55.8067 11.0467 56.1434 11.14 56.53 11.14Z"
        fill="#FF6600"
      />
      <path
        d="M60 70.42H4V14.42H60V70.42ZM34.8052 23.9712C31.2043 23.5001 27.4587 23.9354 23.8619 25.4253C20.2651 26.9152 17.3094 29.2559 15.0963 32.1352C12.1097 36.0277 10.5212 40.8803 10.6939 45.8501C10.7803 48.335 11.3032 50.8519 12.3101 53.2827C12.8476 54.5801 13.5026 55.7906 14.2359 56.9106C14.2382 56.9161 14.2783 57.01 14.314 57.0512L14.3306 57.0444C14.9155 57.8989 15.536 58.6999 16.2154 59.4575C16.229 59.4902 16.2587 59.5165 16.2886 59.5424C19.2659 62.735 24.5571 60.505 24.5006 56.1411C24.4792 54.1294 24.9753 52.631 25.9713 52.0649L26.1763 51.9643L26.3052 51.9106C27.4751 51.5141 29.0178 52.2996 30.524 53.9116C31.9021 55.3802 34.0304 55.8256 35.8795 55.0405C35.9614 55.0066 36.0271 54.9797 36.109 54.9458C36.1911 54.9118 36.2573 54.8841 36.3394 54.8501C38.1952 54.0812 39.3851 52.2607 39.3277 50.2641C39.253 48.0606 39.7718 46.4211 40.8922 45.8676L40.9586 45.8413L40.9752 45.8344C42.1249 45.3582 43.6128 46.0696 45.1138 47.603C48.0423 50.5849 53.1633 48.7328 53.317 44.5512C53.3174 44.3203 53.3184 44.0889 53.3189 43.8579C53.258 42.9212 53.15 41.9653 52.9605 41.0434C52.9401 40.9941 52.9196 40.9442 52.9156 40.8882L52.9322 40.8813C52.6683 39.5476 52.2596 38.2355 51.7291 36.9546C50.7223 34.5239 49.3126 32.3753 47.6168 30.5571C44.2247 26.9206 39.6696 24.6118 34.8052 23.9712ZM19.4488 36.6049C21.4599 35.5603 23.9393 36.3429 24.984 38.354C26.0283 40.3649 25.2467 42.8434 23.2359 43.8882C21.2248 44.9328 18.7455 44.1511 17.7008 42.1401C16.6561 40.1291 17.4379 37.6497 19.4488 36.6049ZM32.4898 32.2231C33.5417 30.2099 36.0116 29.4369 38.0181 30.4721C40.0247 31.5074 40.8042 33.9938 39.7691 36.0005C38.7338 38.0071 36.2475 38.7875 34.2408 37.7524C32.2273 36.7007 31.4545 34.2298 32.4898 32.2231Z"
        fill="#FF6600"
      />
      <path
        d="M5.9647 76.7978C5.58317 76.7978 5.24293 76.7113 4.944 76.5382C4.649 76.3652 4.41693 76.1154 4.2478 75.7889C4.0826 75.4625 4 75.0711 4 74.6148C4 74.1704 4.08063 73.7849 4.2419 73.4584C4.40317 73.128 4.63327 72.8724 4.9322 72.6914C5.23113 72.5105 5.5812 72.42 5.9824 72.42C6.52913 72.42 6.95393 72.5557 7.2568 72.8271C7.5636 73.0946 7.76027 73.4781 7.8468 73.9776L6.9146 74.013C6.8674 73.7495 6.76513 73.545 6.6078 73.3994C6.45047 73.25 6.242 73.1752 5.9824 73.1752C5.7582 73.1752 5.56743 73.2342 5.4101 73.3522C5.25277 73.4702 5.1328 73.6374 5.0502 73.8537C4.9676 74.0701 4.9263 74.3238 4.9263 74.6148C4.9263 74.9098 4.9676 75.1655 5.0502 75.3818C5.13673 75.5942 5.25867 75.7575 5.416 75.8715C5.57333 75.9856 5.76017 76.0426 5.9765 76.0426C6.2597 76.0426 6.478 75.964 6.6314 75.8066C6.78873 75.6454 6.88707 75.4231 6.9264 75.1399L7.8645 75.1753C7.80943 75.5175 7.70127 75.8086 7.54 76.0485C7.37873 76.2885 7.16633 76.4733 6.9028 76.6031C6.6432 76.7329 6.3305 76.7978 5.9647 76.7978Z"
        fill="#FF6600"
      />
      <path
        d="M10.1059 76.7978C9.68111 76.7978 9.31531 76.7093 9.00851 76.5323C8.70565 76.3553 8.47161 76.1036 8.30641 75.7771C8.14515 75.4507 8.06451 75.0632 8.06451 74.6148C8.06451 74.1664 8.14515 73.779 8.30641 73.4525C8.47161 73.1221 8.70565 72.8684 9.00851 72.6914C9.31531 72.5105 9.68111 72.42 10.1059 72.42C10.5307 72.42 10.8945 72.5105 11.1974 72.6914C11.5042 72.8684 11.7382 73.1221 11.8995 73.4525C12.0647 73.779 12.1473 74.1664 12.1473 74.6148C12.1473 75.0632 12.0647 75.4507 11.8995 75.7771C11.7382 76.1036 11.5042 76.3553 11.1974 76.5323C10.8945 76.7093 10.5307 76.7978 10.1059 76.7978ZM10.1 76.0426C10.336 76.0426 10.5366 75.9876 10.7018 75.8774C10.8709 75.7634 10.9988 75.6001 11.0853 75.3877C11.1758 75.1753 11.221 74.9177 11.221 74.6148C11.221 74.312 11.1758 74.0543 11.0853 73.8419C10.9988 73.6256 10.8709 73.4604 10.7018 73.3463C10.5366 73.2323 10.336 73.1752 10.1 73.1752C9.86795 73.1752 9.66931 73.2323 9.50411 73.3463C9.33891 73.4604 9.21108 73.6256 9.12061 73.8419C9.03408 74.0543 8.99081 74.312 8.99081 74.6148C8.99081 74.9177 9.03408 75.1753 9.12061 75.3877C9.21108 75.6001 9.33891 75.7634 9.50411 75.8774C9.67325 75.9876 9.87188 76.0426 10.1 76.0426Z"
        fill="#FF6600"
      />
      <path
        d="M12.3473 76.7034V72.5144H13.3385L15.0023 75.4054V72.5144H15.8991V76.7034H14.8961L13.2441 73.9127V76.7034H12.3473Z"
        fill="#FF6600"
      />
      <path
        d="M17.3499 76.7034V73.2696H16.0991V72.5144H19.5093V73.2696H18.2526V76.7034H17.3499Z"
        fill="#FF6600"
      />
      <path
        d="M19.7093 76.7034V72.5144H22.6239V73.2696H20.6061V74.2313H22.5531V74.9747H20.6061V75.9482H22.6711V76.7034H19.7093Z"
        fill="#FF6600"
      />
      <path
        d="M22.8711 76.7034V72.5144H23.8623L25.5261 75.4054V72.5144H26.4229V76.7034H25.4199L23.7679 73.9127V76.7034H22.8711Z"
        fill="#FF6600"
      />
      <path
        d="M27.8737 76.7034V73.2696H26.6229V72.5144H30.0331V73.2696H28.7764V76.7034H27.8737Z"
        fill="#FF6600"
      />
      <path
        d="M32.2091 76.7034V72.5144H34.044C34.3508 72.5144 34.6163 72.5655 34.8405 72.6678C35.0687 72.7701 35.2437 72.9156 35.3656 73.1044C35.4876 73.2893 35.5485 73.5095 35.5485 73.7652C35.5485 73.9579 35.5072 74.129 35.4246 74.2785C35.346 74.428 35.2358 74.5499 35.0942 74.6443C34.9566 74.7387 34.7973 74.7977 34.6163 74.8213L34.5986 74.7682C34.8779 74.7682 35.0903 74.8292 35.2358 74.9511C35.3814 75.0691 35.464 75.252 35.4836 75.4998L35.5898 76.7034H34.6753L34.5986 75.6414C34.5868 75.4801 34.5357 75.3621 34.4452 75.2874C34.3587 75.2087 34.2092 75.1694 33.9968 75.1694H33.1059V76.7034H32.2091ZM33.1059 74.4201H33.9437C34.1601 74.4201 34.3272 74.3709 34.4452 74.2726C34.5672 74.1703 34.6281 74.0268 34.6281 73.8419C34.6281 73.6531 34.5672 73.5115 34.4452 73.4171C34.3233 73.3188 34.1463 73.2696 33.9142 73.2696H33.1059V74.4201Z"
        fill="#FF6600"
      />
      <path
        d="M35.7898 76.7034L37.3002 72.5144H38.3622L39.8726 76.7034H38.9404L38.6336 75.8125H37.0229L36.7161 76.7034H35.7898ZM37.2766 75.075H38.3858L37.8312 73.4584L37.2766 75.075Z"
        fill="#FF6600"
      />
      <path
        d="M41.3234 76.7034V73.2696H40.0726V72.5144H43.4828V73.2696H42.2261V76.7034H41.3234Z"
        fill="#FF6600"
      />
      <path
        d="M43.6828 76.7034V72.5144H46.5974V73.2696H44.5796V74.2313H46.5266V74.9747H44.5796V75.9482H46.6446V76.7034H43.6828Z"
        fill="#FF6600"
      />
      <path
        d="M46.8446 76.7034V72.5144H48.2901C48.9706 72.5144 49.4937 72.6973 49.8595 73.0631C50.2253 73.425 50.4082 73.9422 50.4082 74.6148C50.4082 75.2835 50.2273 75.7987 49.8654 76.1606C49.5075 76.5225 48.9942 76.7034 48.3255 76.7034H46.8446ZM47.7414 75.9482H48.2901C48.6953 75.9482 48.9942 75.84 49.1869 75.6237C49.3836 75.4034 49.4819 75.0652 49.4819 74.6089C49.4819 74.1526 49.3836 73.8163 49.1869 73.6C48.9942 73.3797 48.6953 73.2696 48.2901 73.2696H47.7414V75.9482Z"
        fill="#FF6600"
      />
      <path
        d="M52.5843 76.7034V72.5144H54.2127C54.7319 72.5144 55.1292 72.6068 55.4045 72.7917C55.6798 72.9726 55.8175 73.2598 55.8175 73.6531C55.8175 73.8262 55.7821 73.9776 55.7113 74.1074C55.6405 74.2333 55.5363 74.3336 55.3986 74.4083C55.2649 74.483 55.1016 74.5283 54.9089 74.544V74.5322C55.259 74.5558 55.5264 74.6581 55.7113 74.839C55.9001 75.016 55.9945 75.252 55.9945 75.547C55.9945 75.9364 55.8568 76.2275 55.5815 76.4202C55.3101 76.609 54.9207 76.7034 54.4133 76.7034H52.5843ZM53.4811 75.9718H54.372C54.5883 75.9718 54.7614 75.9285 54.8912 75.842C55.0249 75.7515 55.0918 75.6178 55.0918 75.4408C55.0918 75.2638 55.0249 75.1301 54.8912 75.0396C54.7614 74.9452 54.5883 74.898 54.372 74.898H53.4811V75.9718ZM53.4811 74.249H54.1891C54.4094 74.249 54.5844 74.2057 54.7142 74.1192C54.8479 74.0327 54.9148 73.9088 54.9148 73.7475C54.9148 73.5744 54.8499 73.4486 54.7201 73.3699C54.5942 73.2873 54.4172 73.246 54.1891 73.246H53.4811V74.249Z"
        fill="#FF6600"
      />
      <path
        d="M57.6518 76.7034V75.075L56.1945 72.5144H57.1857L58.1002 74.2018L59.0088 72.5144H60L58.5486 75.075V76.7034H57.6518Z"
        fill="#FF6600"
      />
      <path
        d="M4 86.0579V78.9579H6.76C7.64 78.9579 8.31333 79.1146 8.78 79.4279C9.24667 79.7346 9.48 80.2212 9.48 80.8879C9.48 81.1812 9.42 81.4379 9.3 81.6579C9.18 81.8712 9.00333 82.0412 8.77 82.1679C8.54333 82.2946 8.26667 82.3712 7.94 82.3979V82.3779C8.53333 82.4179 8.98667 82.5912 9.3 82.8979C9.62 83.1979 9.78 83.5979 9.78 84.0979C9.78 84.7579 9.54667 85.2512 9.08 85.5779C8.62 85.8979 7.96 86.0579 7.1 86.0579H4ZM5.52 84.8179H7.03C7.39667 84.8179 7.69 84.7446 7.91 84.5979C8.13667 84.4446 8.25 84.2179 8.25 83.9179C8.25 83.6179 8.13667 83.3912 7.91 83.2379C7.69 83.0779 7.39667 82.9979 7.03 82.9979H5.52V84.8179ZM5.52 81.8979H6.72C7.09333 81.8979 7.39 81.8246 7.61 81.6779C7.83667 81.5312 7.95 81.3212 7.95 81.0479C7.95 80.7546 7.84 80.5412 7.62 80.4079C7.40667 80.2679 7.10667 80.1979 6.72 80.1979H5.52V81.8979Z"
        fill="#FF6600"
      />
      <path
        d="M14.18 86.2179C13.46 86.2179 12.84 86.0679 12.32 85.7679C11.8067 85.4679 11.41 85.0412 11.13 84.4879C10.8567 83.9345 10.72 83.2779 10.72 82.5179C10.72 81.7579 10.8567 81.1012 11.13 80.5479C11.41 79.9879 11.8067 79.5579 12.32 79.2579C12.84 78.9512 13.46 78.7979 14.18 78.7979C14.9 78.7979 15.5167 78.9512 16.03 79.2579C16.55 79.5579 16.9467 79.9879 17.22 80.5479C17.5 81.1012 17.64 81.7579 17.64 82.5179C17.64 83.2779 17.5 83.9345 17.22 84.4879C16.9467 85.0412 16.55 85.4679 16.03 85.7679C15.5167 86.0679 14.9 86.2179 14.18 86.2179ZM14.17 84.9379C14.57 84.9379 14.91 84.8445 15.19 84.6579C15.4767 84.4645 15.6933 84.1879 15.84 83.8279C15.9933 83.4679 16.07 83.0312 16.07 82.5179C16.07 82.0045 15.9933 81.5679 15.84 81.2079C15.6933 80.8412 15.4767 80.5612 15.19 80.3679C14.91 80.1745 14.57 80.0779 14.17 80.0779C13.7767 80.0779 13.44 80.1745 13.16 80.3679C12.88 80.5612 12.6633 80.8412 12.51 81.2079C12.3633 81.5679 12.29 82.0045 12.29 82.5179C12.29 83.0312 12.3633 83.4679 12.51 83.8279C12.6633 84.1879 12.88 84.4645 13.16 84.6579C13.4467 84.8445 13.7833 84.9379 14.17 84.9379Z"
        fill="#FF6600"
      />
      <path
        d="M18.58 86.0579V78.9579H21.34C22.22 78.9579 22.8933 79.1146 23.36 79.4279C23.8267 79.7346 24.06 80.2212 24.06 80.8879C24.06 81.1812 24 81.4379 23.88 81.6579C23.76 81.8712 23.5833 82.0412 23.35 82.1679C23.1233 82.2946 22.8467 82.3712 22.52 82.3979V82.3779C23.1133 82.4179 23.5667 82.5912 23.88 82.8979C24.2 83.1979 24.36 83.5979 24.36 84.0979C24.36 84.7579 24.1267 85.2512 23.66 85.5779C23.2 85.8979 22.54 86.0579 21.68 86.0579H18.58ZM20.1 84.8179H21.61C21.9767 84.8179 22.27 84.7446 22.49 84.5979C22.7167 84.4446 22.83 84.2179 22.83 83.9179C22.83 83.6179 22.7167 83.3912 22.49 83.2379C22.27 83.0779 21.9767 82.9979 21.61 82.9979H20.1V84.8179ZM20.1 81.8979H21.3C21.6733 81.8979 21.97 81.8246 22.19 81.6779C22.4167 81.5312 22.53 81.3212 22.53 81.0479C22.53 80.7546 22.42 80.5412 22.2 80.4079C21.9867 80.2679 21.6867 80.1979 21.3 80.1979H20.1V81.8979Z"
        fill="#FF6600"
      />
      <path
        d="M28.76 86.2179C28.04 86.2179 27.42 86.0679 26.9 85.7679C26.3867 85.4679 25.99 85.0412 25.71 84.4879C25.4367 83.9345 25.3 83.2779 25.3 82.5179C25.3 81.7579 25.4367 81.1012 25.71 80.5479C25.99 79.9879 26.3867 79.5579 26.9 79.2579C27.42 78.9512 28.04 78.7979 28.76 78.7979C29.48 78.7979 30.0967 78.9512 30.61 79.2579C31.13 79.5579 31.5267 79.9879 31.8 80.5479C32.08 81.1012 32.22 81.7579 32.22 82.5179C32.22 83.2779 32.08 83.9345 31.8 84.4879C31.5267 85.0412 31.13 85.4679 30.61 85.7679C30.0967 86.0679 29.48 86.2179 28.76 86.2179ZM28.75 84.9379C29.15 84.9379 29.49 84.8445 29.77 84.6579C30.0567 84.4645 30.2733 84.1879 30.42 83.8279C30.5733 83.4679 30.65 83.0312 30.65 82.5179C30.65 82.0045 30.5733 81.5679 30.42 81.2079C30.2733 80.8412 30.0567 80.5612 29.77 80.3679C29.49 80.1745 29.15 80.0779 28.75 80.0779C28.3567 80.0779 28.02 80.1745 27.74 80.3679C27.46 80.5612 27.2433 80.8412 27.09 81.2079C26.9433 81.5679 26.87 82.0045 26.87 82.5179C26.87 83.0312 26.9433 83.4679 27.09 83.8279C27.2433 84.1879 27.46 84.4645 27.74 84.6579C28.0267 84.8445 28.3633 84.9379 28.75 84.9379Z"
        fill="#FF6600"
      />
      <path
        d="M36.44 86.2179C35.7533 86.2179 35.1667 86.0612 34.68 85.7479C34.1933 85.4345 33.8167 85.0012 33.55 84.4479C33.29 83.8879 33.16 83.2445 33.16 82.5179C33.16 81.8045 33.2933 81.1679 33.56 80.6079C33.8267 80.0479 34.21 79.6079 34.71 79.2879C35.2167 78.9612 35.8233 78.7979 36.53 78.7979C37.1433 78.7979 37.66 78.9012 38.08 79.1079C38.5067 79.3079 38.8467 79.5945 39.1 79.9679C39.3533 80.3412 39.53 80.7812 39.63 81.2879L38.06 81.3579C37.9867 80.9645 37.83 80.6545 37.59 80.4279C37.3567 80.1945 37.0067 80.0779 36.54 80.0779C36.1333 80.0779 35.7933 80.1845 35.52 80.3979C35.2533 80.6112 35.0533 80.9012 34.92 81.2679C34.7933 81.6345 34.73 82.0512 34.73 82.5179C34.73 82.9912 34.7933 83.4112 34.92 83.7779C35.0533 84.1379 35.2533 84.4212 35.52 84.6279C35.7933 84.8345 36.1433 84.9379 36.57 84.9379C36.8833 84.9379 37.1533 84.8745 37.38 84.7479C37.6133 84.6212 37.7933 84.4479 37.92 84.2279C38.0533 84.0079 38.1333 83.7579 38.16 83.4779H36.54V82.3679H39.65V86.0579H38.71L38.63 84.5379L38.81 84.6179C38.7433 84.9312 38.5967 85.2079 38.37 85.4479C38.1433 85.6879 37.8633 85.8779 37.53 86.0179C37.2033 86.1512 36.84 86.2179 36.44 86.2179Z"
        fill="#FF6600"
      />
      <path
        d="M40.59 86.0579V78.9579H45.53V80.2379H42.11V81.8679H45.41V83.1279H42.11V84.7779H45.61V86.0579H40.59Z"
        fill="#FF6600"
      />
      <path
        d="M46.55 86.0579V78.9579H48.23L51.05 83.8579V78.9579H52.57V86.0579H50.87L48.07 81.3279V86.0579H46.55Z"
        fill="#FF6600"
      />
      <path
        d="M56.79 86.2179C56.1033 86.2179 55.5167 86.0612 55.03 85.7479C54.5433 85.4345 54.1667 85.0012 53.9 84.4479C53.64 83.8879 53.51 83.2445 53.51 82.5179C53.51 81.8045 53.6433 81.1679 53.91 80.6079C54.1767 80.0479 54.56 79.6079 55.06 79.2879C55.5667 78.9612 56.1733 78.7979 56.88 78.7979C57.4933 78.7979 58.01 78.9012 58.43 79.1079C58.8567 79.3079 59.1967 79.5945 59.45 79.9679C59.7033 80.3412 59.88 80.7812 59.98 81.2879L58.41 81.3579C58.3367 80.9645 58.18 80.6545 57.94 80.4279C57.7067 80.1945 57.3567 80.0779 56.89 80.0779C56.4833 80.0779 56.1433 80.1845 55.87 80.3979C55.6033 80.6112 55.4033 80.9012 55.27 81.2679C55.1433 81.6345 55.08 82.0512 55.08 82.5179C55.08 82.9912 55.1433 83.4112 55.27 83.7779C55.4033 84.1379 55.6033 84.4212 55.87 84.6279C56.1433 84.8345 56.4933 84.9379 56.92 84.9379C57.2333 84.9379 57.5033 84.8745 57.73 84.7479C57.9633 84.6212 58.1433 84.4479 58.27 84.2279C58.4033 84.0079 58.4833 83.7579 58.51 83.4779H56.89V82.3679H60V86.0579H59.06L58.98 84.5379L59.16 84.6179C59.0933 84.9312 58.9467 85.2079 58.72 85.4479C58.4933 85.6879 58.2133 85.8779 57.88 86.0179C57.5533 86.1512 57.19 86.2179 56.79 86.2179Z"
        fill="#FF6600"
      />
    </svg>
  );
}

/**
 * Centered recessed hardware tick ruler rendered via crisp SVG rects (Satori-safe).
 */
export function OgTickRule({ width = 1114 }: { width?: number }): React.JSX.Element {
  const step = 12;
  const center = width / 2;
  const halfSteps = Math.floor(center / step);
  const ticks: number[] = [];
  for (let i = -halfSteps; i <= halfSteps; i++) {
    const x = Math.round(center + i * step);
    if (x > 2 && x < width - 2) ticks.push(x);
  }

  return (
    <svg xmlns="http://www.w3.org/2000/svg" width={width} height="6" viewBox={`0 0 ${width} 6`}>
      {ticks.map((x) => (
        <rect key={x} x={x} y={0} width={1} height={6} fill="rgba(245, 240, 230, 0.16)" />
      ))}
    </svg>
  );
}

/**
 * Crisp diagonal hatch lines for the left & right 42px outer architectural gutters (Satori-safe SVG).
 */
export function OgDiagonalGutters(): React.JSX.Element {
  const lines: number[] = [];
  for (let y = -44; y <= 674; y += 12) {
    lines.push(y);
  }

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="1200"
      height="630"
      viewBox="0 0 1200 630"
      style={{ position: "absolute", top: 0, left: 0 }}
    >
      {lines.map((y) => (
        <line
          key={`l-${y}`}
          x1="0"
          y1={y}
          x2="42"
          y2={y + 42}
          stroke="rgba(245, 240, 230, 0.08)"
          strokeWidth="1"
        />
      ))}
      {lines.map((y) => (
        <line
          key={`r-${y}`}
          x1="1158"
          y1={y}
          x2="1200"
          y2={y + 42}
          stroke="rgba(245, 240, 230, 0.08)"
          strokeWidth="1"
        />
      ))}
    </svg>
  );
}

/* -------------------------------------------------------------------------- */
/*  Exact @paper-design/shaders Simplex + Bayer 4x4 Graphite PNG Generator     */
/* -------------------------------------------------------------------------- */

const BAYER_4X4 = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5] as const;

const SIMPLEX_C0 = 0.211324865405187;
const SIMPLEX_C1 = 0.366025403784439;
const SIMPLEX_C2 = -0.577350269189626;
const SIMPLEX_C3 = 0.024390243902439;

const CRC32_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) {
      c = (c & 1) !== 0 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[n] = c >>> 0;
  }
  return table;
})();

function crc32(buf: Uint8Array): number {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c = CRC32_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

function pngChunk(type: string, data: Uint8Array): Buffer {
  const chunk = Buffer.allocUnsafe(12 + data.length);
  chunk.writeUInt32BE(data.length, 0);
  chunk.write(type, 4, 4, "ascii");
  chunk.set(data, 8);
  chunk.writeUInt32BE(crc32(chunk.subarray(4, 8 + data.length)), 8 + data.length);
  return chunk;
}

function encodeRgbPngDataUri(width: number, height: number, rawScanlines: Uint8Array): string {
  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const ihdr = Buffer.allocUnsafe(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // 8-bit depth
  ihdr[9] = 2; // RGB
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const compressed = deflateSync(rawScanlines, { level: 1 });
  const png = Buffer.concat([
    signature,
    pngChunk("IHDR", ihdr),
    pngChunk("IDAT", compressed),
    pngChunk("IEND", new Uint8Array(0)),
  ]);
  return `data:image/png;base64,${png.toString("base64")}`;
}

function glMod(a: number, b: number): number {
  return a - b * Math.floor(a / b);
}

function glFract(x: number): number {
  return x - Math.floor(x);
}

function permute289(x: number): number {
  return glMod((x * 34 + 1) * x, 289);
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

/**
 * Exact Ashima 2D Simplex Noise ported verbatim from @paper-design/shaders.
 */
function snoise2D(vx: number, vy: number): number {
  const dotVC = (vx + vy) * SIMPLEX_C1;
  let ix = Math.floor(vx + dotVC);
  let iy = Math.floor(vy + dotVC);
  const dotIC = (ix + iy) * SIMPLEX_C0;
  const x0x = vx - ix + dotIC;
  const x0y = vy - iy + dotIC;

  const i1x = x0x > x0y ? 1 : 0;
  const i1y = x0x > x0y ? 0 : 1;

  const x1x = x0x + SIMPLEX_C0 - i1x;
  const x1y = x0y + SIMPLEX_C0 - i1y;
  const x2x = x0x + SIMPLEX_C2;
  const x2y = x0y + SIMPLEX_C2;

  ix = glMod(ix, 289);
  iy = glMod(iy, 289);

  const p0 = permute289(permute289(iy) + ix);
  const p1 = permute289(permute289(iy + i1y) + ix + i1x);
  const p2 = permute289(permute289(iy + 1) + ix + 1);

  let m0 = Math.max(0.5 - (x0x * x0x + x0y * x0y), 0);
  let m1 = Math.max(0.5 - (x1x * x1x + x1y * x1y), 0);
  let m2 = Math.max(0.5 - (x2x * x2x + x2y * x2y), 0);
  m0 = m0 * m0 * m0 * m0;
  m1 = m1 * m1 * m1 * m1;
  m2 = m2 * m2 * m2 * m2;

  const xx0 = 2 * glFract(p0 * SIMPLEX_C3) - 1;
  const xx1 = 2 * glFract(p1 * SIMPLEX_C3) - 1;
  const xx2 = 2 * glFract(p2 * SIMPLEX_C3) - 1;

  const h0 = Math.abs(xx0) - 0.5;
  const h1 = Math.abs(xx1) - 0.5;
  const h2 = Math.abs(xx2) - 0.5;

  const a0 = xx0 - Math.floor(xx0 + 0.5);
  const a1 = xx1 - Math.floor(xx1 + 0.5);
  const a2 = xx2 - Math.floor(xx2 + 0.5);

  m0 *= 1.79284291400159 - 0.85373472095314 * (a0 * a0 + h0 * h0);
  m1 *= 1.79284291400159 - 0.85373472095314 * (a1 * a1 + h1 * h1);
  m2 *= 1.79284291400159 - 0.85373472095314 * (a2 * a2 + h2 * h2);

  const g0 = a0 * x0x + h0 * x0y;
  const g1 = a1 * x1x + h1 * x1y;
  const g2 = a2 * x2x + h2 * x2y;

  return 130 * (m0 * g0 + m1 * g1 + m2 * g2);
}

const shaderDataUriCache = new Map<string, string>();

function getSimplexBayerDataUri(
  width: number,
  height: number,
  variant: "home" | "project"
): string {
  const key = `${width}x${height}:${variant}`;
  const cached = shaderDataUriCache.get(key);
  if (cached) return cached;

  /* Exact live Hero shader parameters (DitherBackdrop: simplex, 4x4, scale 0.8, #847f78 on #11100e) */
  const pxSize = 3;
  const scale = 0.8;
  const t = variant === "home" ? 0.8 : 2.1;
  const blocksX = Math.ceil(width / pxSize);
  const blocksY = Math.ceil(height / pxSize);
  const onGrid = new Uint8Array(blocksX * blocksY);

  for (let by = 0; by < blocksY; by++) {
    const py = (by + 0.5) * pxSize - 0.5 * height;
    const uvy = (-py / scale + 0.5) * 0.001;
    const bayerRow = (by & 3) << 2;
    const rowIdx = by * blocksX;

    for (let bx = 0; bx < blocksX; bx++) {
      const px = (bx + 0.5) * pxSize - 0.5 * width;
      const uvx = (px / scale + 0.5) * 0.001;

      const noise =
        0.5 * snoise2D(uvx, uvy - 0.3 * t) + 0.5 * snoise2D(2 * uvx, 2 * uvy + 0.32 * t);
      const shape = smoothstep(0.3, 0.9, 0.5 + 0.5 * noise);
      const bayer = BAYER_4X4[bayerRow + (bx & 3)] / 16 - 0.5;
      onGrid[rowIdx + bx] = shape + bayer >= 0.5 ? 1 : 0;
    }
  }

  /* Base surface #11100e blended with #847f78 at 0.48 opacity + exact Hero focal vignette & bottom fade */
  const baseR = 17;
  const baseG = 16;
  const baseB = 14;
  const fgR = 132;
  const fgG = 127;
  const fgB = 120;
  const fgAlpha = 0.48;

  const vigCx = variant === "home" ? 0.38 : 0.28;
  const vigCy = 0.5;
  const vigRx = variant === "home" ? 0.74 : 0.68;
  const vigRy = variant === "home" ? 0.68 : 0.72;
  const bottomFadeH = 92;

  const rowStride = 1 + width * 3;
  const raw = new Uint8Array(height * rowStride);

  for (let y = 0; y < height; y++) {
    const by = Math.floor(y / pxSize);
    const gridRowOffset = by * blocksX;
    const rawRowOffset = y * rowStride;
    raw[rawRowOffset] = 0; // PNG filter: None

    const ny = y / height;
    const dy = (ny - vigCy) / vigRy;
    const dy2 = dy * dy;
    const bottomFade = y > height - bottomFadeH ? (y - (height - bottomFadeH)) / bottomFadeH : 0;
    const scanMul = (y & 3) === 0 ? 0.88 : 1;

    for (let x = 0; x < width; x++) {
      const bx = Math.floor(x / pxSize);
      let r = baseR;
      let g = baseG;
      let b = baseB;

      if (onGrid[gridRowOffset + bx] === 1) {
        const nx = x / width;
        const dx = (nx - vigCx) / vigRx;
        const dist = Math.sqrt(dx * dx + dy2);

        let vigOverlay = 0.24;
        if (dist <= 0.52) {
          vigOverlay = 0.9 - 0.26 * (dist / 0.52);
        } else if (dist < 1) {
          vigOverlay = 0.64 - 0.4 * ((dist - 0.52) / 0.48);
        }

        const effectiveAlpha = fgAlpha * (1 - vigOverlay) * (1 - bottomFade);
        r = baseR + (fgR - baseR) * effectiveAlpha;
        g = baseG + (fgG - baseG) * effectiveAlpha;
        b = baseB + (fgB - baseB) * effectiveAlpha;
      }

      const p = rawRowOffset + 1 + x * 3;
      raw[p] = Math.round(r * scanMul);
      raw[p + 1] = Math.round(g * scanMul);
      raw[p + 2] = Math.round(b * scanMul);
    }
  }

  const uri = encodeRgbPngDataUri(width, height, raw);
  shaderDataUriCache.set(key, uri);
  return uri;
}

/**
 * Full-bleed monochrome graphite Bayer 4x4 simplex-noise shader backdrop matched 1:1
 * to the live WebGL Hero (DitherBackdrop), rasterized to a crisp cached PNG with
 * zero edge cutoff seams and subtle CRT scanlines.
 */
export function OgBayerDotBackdrop({
  width = 1114,
  height = 430,
  variant = "home",
}: {
  width?: number;
  height?: number;
  variant?: "home" | "project";
}): React.JSX.Element {
  const dataUri = getSimplexBayerDataUri(width, height, variant);

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={dataUri}
      alt=""
      width={width}
      height={height}
      style={{
        position: "absolute",
        top: 0,
        left: 0,
        width: "100%",
        height: "100%",
        objectFit: "cover",
      }}
    />
  );
}

/**
 * Technical 24px drafting grid for project blueprint monitor preview (Satori-safe SVG).
 */
export function OgBlueprintGrid({
  width = 418,
  height = 302,
}: {
  width?: number;
  height?: number;
}): React.JSX.Element {
  const vLines: number[] = [];
  const hLines: number[] = [];
  for (let x = 22; x < width; x += 22) vLines.push(x);
  for (let y = 22; y < height; y += 22) hLines.push(y);

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      style={{ position: "absolute", top: 0, left: 0 }}
    >
      {vLines.map((x) => (
        <line
          key={`vx-${x}`}
          x1={x}
          y1="0"
          x2={x}
          y2={height}
          stroke="rgba(245, 240, 230, 0.05)"
          strokeWidth="1"
        />
      ))}
      {hLines.map((y) => (
        <line
          key={`hy-${y}`}
          x1="0"
          y1={y}
          x2={width}
          y2={y}
          stroke="rgba(245, 240, 230, 0.05)"
          strokeWidth="1"
        />
      ))}
    </svg>
  );
}

/**
 * Subtle CRT horizontal phosphor scanlines rendered via crisp SVG rects (100% Satori-safe).
 */
export function OgScanlineOverlay({
  width = 450,
  height = 304,
}: {
  width?: number;
  height?: number;
}): React.JSX.Element {
  const rows: number[] = [];
  for (let y = 0; y < height; y += 4) rows.push(y);

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      style={{ position: "absolute", top: 0, left: 0 }}
    >
      {rows.map((y) => (
        <rect key={y} x={0} y={y} width={width} height={1} fill="rgba(11, 10, 9, 0.22)" />
      ))}
    </svg>
  );
}

const OG_PILLAR_ICON_PATHS: Record<
  string,
  { viewBox: string; width: number; height: number; d: string }
> = {
  "NEXT.JS": {
    viewBox: "0 0 24 24",
    width: 13,
    height: 13,
    d: "M18.665 21.978C16.758 23.255 14.465 24 12 24 5.377 24 0 18.623 0 12S5.377 0 12 0s12 5.377 12 12c0 3.583-1.574 6.801-4.067 9.001L9.219 7.2H7.2v9.596h1.615V9.251l9.85 12.727Zm-3.332-8.533 1.6 2.061V7.2h-1.6v6.245Z",
  },
  LARAVEL: {
    viewBox: "0 0 24 24",
    width: 13,
    height: 13,
    d: "M23.642 5.43a.364.364 0 01.014.1v5.149c0 .135-.073.26-.189.326l-4.323 2.49v4.934a.378.378 0 01-.188.326L9.93 23.949a.316.316 0 01-.066.027c-.008.002-.016.008-.024.01a.348.348 0 01-.192 0c-.011-.002-.02-.008-.03-.012-.02-.008-.042-.014-.062-.025L.533 18.755a.376.376 0 01-.189-.326V2.974c0-.033.005-.066.014-.098.003-.012.01-.02.014-.032a.369.369 0 01.023-.058c.004-.013.015-.022.023-.033l.033-.045c.012-.01.025-.018.037-.027.014-.012.027-.024.041-.034H.53L5.043.05a.375.375 0 01.375 0L9.93 2.647h.002c.015.01.027.021.04.033l.038.027c.013.014.02.03.033.045.008.011.02.021.025.033.01.02.017.038.024.058.003.011.01.021.013.032.01.031.014.064.014.098v9.652l3.76-2.164V5.527c0-.033.004-.066.013-.098.003-.01.01-.02.013-.032a.487.487 0 01.024-.059c.007-.012.018-.02.025-.033.012-.015.021-.03.033-.043.012-.012.025-.02.037-.028.014-.01.026-.023.041-.032h.001l4.513-2.598a.375.375 0 01.375 0l4.513 2.598c.016.01.027.021.042.031.012.01.025.018.036.028.013.014.022.03.034.044.008.012.019.021.024.033.011.02.018.04.024.06.006.01.012.021.015.032zm-.74 5.032V6.179l-1.578.908-2.182 1.256v4.283zm-4.51 7.75v-4.287l-2.147 1.225-6.126 3.498v4.325zM1.093 3.624v14.588l8.273 4.761v-4.325l-4.322-2.445-.002-.003H5.04c-.014-.01-.025-.021-.04-.031-.011-.01-.024-.018-.035-.027l-.001-.002c-.013-.012-.021-.025-.031-.04-.01-.011-.021-.022-.028-.036h-.002c-.008-.014-.013-.031-.02-.047-.006-.016-.014-.027-.018-.043a.49.49 0 01-.008-.057c-.002-.014-.006-.027-.006-.041V5.789l-2.18-1.257zM5.23.81L1.47 2.974l3.76 2.164 3.758-2.164zm1.956 13.505l2.182-1.256V3.624l-1.58.91-2.182 1.255v9.435zm11.581-10.95l-3.76 2.163 3.76 2.163 3.759-2.164zm-.376 4.978L16.21 7.087 14.63 6.18v4.283l2.182 1.256 1.58.908zm-8.65 9.654l5.514-3.148 2.756-1.572-3.757-2.163-4.323 2.489-3.941 2.27z",
  },
  FLUTTER: {
    viewBox: "0 0 24 24",
    width: 13,
    height: 13,
    d: "M14.314 0L2.3 12 6 15.7 21.684.013h-7.357zm.014 11.072L7.857 17.53l6.47 6.47H21.7l-6.46-6.468 6.46-6.46h-7.37z",
  },
  "ODOO 19": {
    viewBox: "0 7.7 24 9.2",
    width: 22,
    height: 9,
    d: "M21.1002 15.7957c-1.6015 0-2.8997-1.2983-2.8997-2.8998s1.2983-2.8997 2.8997-2.8997c1.6015 0 2.8998 1.2982 2.8998 2.8997 0 1.5999-1.2979 2.8998-2.8998 2.8998zm0-1.2c.9388.0006 1.7003-.7601 1.7008-1.6989.0004-.9388-.7602-1.7003-1.699-1.7007h-.0018c-.9388.0004-1.6994.7619-1.699 1.7007.0005.9381.761 1.6985 1.699 1.699zm-6.0655 1.2c-1.6014 0-2.8997-1.2983-2.8997-2.8998s1.2983-2.8997 2.8997-2.8997c1.6015 0 2.8998 1.2982 2.8998 2.8997 0 1.5999-1.2999 2.8998-2.8998 2.8998zm0-1.2c.9389.0006 1.7003-.7601 1.7008-1.6989.0005-.9388-.7602-1.7003-1.699-1.7007h-.0018c-.9388.0004-1.6994.7619-1.699 1.7007.0005.9381.761 1.6985 1.699 1.699zM11.865 12.858c0 1.6199-1.2979 2.9378-2.8977 2.9378s-2.8998-1.314-2.8998-2.9358 1.1799-2.8597 2.8998-2.8597c.6359 0 1.2239.134 1.6998.484v-1.68a.6.6 0 0 1 1.2 0v4.0537h-.002zm-2.8977 1.7399c.9388.0005 1.7002-.7602 1.7007-1.699.0005-.9388-.7602-1.7003-1.699-1.7007h-.0017c-.9389.0004-1.6995.7619-1.699 1.7007.0004.9381.7608 1.6985 1.699 1.699zm-6.0675 1.1979C1.2983 15.7957 0 14.4974 0 12.8959s1.2983-2.8997 2.8998-2.8997 2.8997 1.2982 2.8997 2.8997c0 1.5999-1.2999 2.8998-2.8997 2.8998zm0-1.2c.9388.0006 1.7002-.7601 1.7007-1.699.0005-.9387-.7602-1.7002-1.699-1.7006h-.0017c-.9388.0004-1.6995.7619-1.699 1.7007.0004.9381.7608 1.6985 1.699 1.699z",
  },
  TAURI: {
    viewBox: "0 0 24 24",
    width: 13,
    height: 13,
    d: "M13.912 0a8.72 8.72 0 0 0-8.308 6.139c1.05-.515 2.18-.845 3.342-.976 2.415-3.363 7.4-3.412 9.88-.097 2.48 3.315 1.025 8.084-2.883 9.45a6.131 6.131 0 0 1-.3 2.762 8.72 8.72 0 0 0 3.01-1.225A8.72 8.72 0 0 0 13.913 0zm.082 6.451a2.284 2.284 0 1 0-.15 4.566 2.284 2.284 0 0 0 .15-4.566zm-5.629.27a8.72 8.72 0 0 0-3.031 1.235 8.72 8.72 0 1 0 13.06 9.9131 10.173 10.174 0 0 1-3.343.965 6.125 6.125 0 1 1-7.028-9.343 6.114 6.115 0 0 1 .342-2.772zm1.713 6.27a2.284 2.284 0 0 0-2.284 2.283 2.284 2.284 0 0 0 2.284 2.284 2.284 2.284 0 0 0 2.284-2.284 2.284 2.284 0 0 0-2.284-2.284z",
  },
};

/**
 * Brand SVG glyph for Hero core stack pillars inside Satori OG cards.
 */
export function OgCorePillarIcon({ name }: { name: string }): React.JSX.Element | null {
  const icon = OG_PILLAR_ICON_PATHS[name];
  if (!icon) return null;

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width={icon.width}
      height={icon.height}
      viewBox={icon.viewBox}
      fill="rgba(245, 240, 230, 0.78)"
    >
      <path d={icon.d} />
    </svg>
  );
}
