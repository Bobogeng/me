"use client";

import { useState } from "react";
import {
  RetroGitHubIcon,
  RetroLinkedInIcon,
  RetroYouTubeIcon,
} from "@/components/icons/retro-ui-icons";
import { RollingText } from "@/components/ui/rolling-text";
import type { SocialLink, SocialPlatform } from "@/lib/content/schema";

interface HeroSocialsProps {
  socials: readonly SocialLink[];
}

function PlatformIcon({ platform }: { platform: SocialPlatform }): React.JSX.Element | null {
  const iconClass =
    "size-3.5 shrink-0 text-text-secondary transition-colors duration-150 group-hover/social:text-accent-orange";
  switch (platform) {
    case "github":
      return <RetroGitHubIcon className={iconClass} />;
    case "linkedin":
      return <RetroLinkedInIcon className={iconClass} />;
    case "youtube":
      return <RetroYouTubeIcon className={iconClass} />;
    default:
      return null;
  }
}

export function HeroSocials({ socials }: HeroSocialsProps): React.JSX.Element {
  const [active, setActive] = useState<string | null>(null);
  const externalSocials = socials.filter((item) => item.platform !== "email");

  return (
    <ul className="flex flex-wrap items-center gap-5">
      {externalSocials.map((link) => (
        <li key={link.id} className="flex items-center">
          <a
            href={link.href}
            aria-label={`${link.label} (${link.handle})`}
            target="_blank"
            rel="noopener noreferrer"
            onMouseEnter={() => setActive(link.id)}
            onMouseLeave={() => setActive(null)}
            onFocus={() => setActive(link.id)}
            onBlur={() => setActive(null)}
            className="group/social text-text-secondary hover:text-foreground focus-visible:ring-accent-orange inline-flex items-center gap-2 rounded-sm font-mono text-xs leading-none transition-colors duration-150 outline-none focus-visible:ring-2"
          >
            <PlatformIcon platform={link.platform} />
            <RollingText
              text={link.label}
              hovered={active === link.id}
              className="leading-none"
              transition={{ duration: 0.28, delay: 0.02, ease: "easeInOut" }}
            />
          </a>
        </li>
      ))}
    </ul>
  );
}
