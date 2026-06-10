"use client";

import { useEffect, useRef } from "react";

export default function ConsoleTrademark() {
  const hasLogged = useRef(false);

  useEffect(() => {
    if (hasLogged.current) return;
    hasLogged.current = true;

    const art = [
      "",
      "██████╗  ██████╗ ██████╗  ██████╗  ██████╗ ███████╗███╗   ██╗ ██████╗",
      "██╔══██╗██╔═══██╗██╔══██╗██╔═══██╗██╔════╝ ██╔════╝████╗  ██║██╔════╝",
      "██████╔╝██║   ██║██████╔╝██║   ██║██║  ███╗█████╗  ██╔██╗ ██║██║  ███╗",
      "██╔══██╗██║   ██║██╔══██╗██║   ██║██║   ██║██╔══╝  ██║╚██╗██║██║   ██║",
      "██████╔╝╚██████╔╝██████╔╝╚██████╔╝╚██████╔╝███████╗██║ ╚████║╚██████╔╝",
      "╚═════╝  ╚═════╝ ╚═════╝  ╚═════╝  ╚═════╝ ╚══════╝╚═╝  ╚═══╝ ╚═════╝",
      "",
    ].join("\n");

    console.log(`%c${art}`, "color: #FF6600; font: bold 12px monospace; line-height: 1.4;");

    console.log(
      "%c  B O B O G E N G  %c  https://bobogeng.dev  ",
      "background-color: #FF6600; color: #000; font: 700 14px monospace; padding: 6px 10px; border-radius: 4px 0 0 4px;",
      "background-color: #1a1a1a; color: #FF6600; font: 500 14px monospace; padding: 6px 10px; border-radius: 0 4px 4px 0;"
    );
  }, []);

  return null;
}
