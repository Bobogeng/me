# Scripts

Utility scripts and configs for the project.

| Script         | Command     | Config           |
| -------------- | ----------- | ---------------- |
| Icon generator | `pnpm icon` | `svgr.config.js` |

## Icon Generator

Converts SVGs from `public/icons/` into React components in `components/icons/`.

```bash
# Generate all icons
pnpm icon

# Single file
pnpm svgr --config-file scripts/svgr.config.js public/icons/ghost.svg
```

### Adding a new icon

1. Drop the SVG into `public/icons/`
2. Run `pnpm icon`
3. Run `pnpm format` to clean up formatting
4. Import and use:

```tsx
import GhostIcon from "@/components/icons/Ghost";

<GhostIcon className="text-primary h-6 w-6" />;
```
