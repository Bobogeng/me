/** @type {import('@svgr/core').Config} */
module.exports = {
  icon: true,
  memo: true,
  prettier: false,
  // Disable SVGO — it merges paths and strips groups we need for animation
  svgo: false,
  replaceAttrValues: {
    "#FF6600": "currentColor",
    "#ff6600": "currentColor",
    "#FF6A00": "currentColor",
    "#ff6a00": "currentColor",
    "#F60": "currentColor",
    "#f60": "currentColor",
    "#F6A00": "currentColor",
    "#f6a00": "currentColor",
  },
  svgProps: {
    "aria-hidden": "true",
  },
  typescript: true,
  outDir: "./components/icons",
};
