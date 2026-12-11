import Link from "next/link";

export default function RootNotFound(): React.JSX.Element {
  return (
    <html lang="en" className="dark h-full antialiased">
      <body className="flex min-h-full flex-col items-center justify-center bg-[#11100e] px-6 py-24 font-mono text-[#f7f4ee]">
        <div className="w-full max-w-md border border-[#3a3630] bg-[#181614] p-8">
          <p className="text-xs tracking-widest text-[#ff6600] uppercase">ERR-404 // SIGNAL LOST</p>
          <h1 className="mt-3 text-3xl font-semibold">404 · Page Not Found</h1>
          <p className="mt-3 text-sm leading-relaxed text-[#b8b1a6]">
            The requested route does not exist on bobogeng.com.
          </p>
          <div className="mt-6 flex gap-3">
            <Link
              href="/"
              className="border border-[#ff6600] bg-[#692700] px-4 py-2 text-xs text-[#f7f4ee] uppercase hover:bg-[#803000]"
            >
              Return Home (EN)
            </Link>
            <Link
              href="/id"
              className="border border-[#3a3630] px-4 py-2 text-xs text-[#b8b1a6] uppercase hover:border-[#ff6600] hover:text-[#f7f4ee]"
            >
              Beranda (ID)
            </Link>
          </div>
        </div>
      </body>
    </html>
  );
}
