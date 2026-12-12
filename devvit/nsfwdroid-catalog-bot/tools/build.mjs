#!/usr/bin/env node

import esbuild from "esbuild";

const watch = process.argv.includes("--watch");

/** @type {import("esbuild").BuildOptions} */
const serverOpts = {
  bundle: true,
  logLevel: "info",
  sourcemap: "linked",
  entryPoints: ["src/server/index.js"],
  outfile: "dist/server/index.cjs",
  format: "cjs",
  platform: "node",
  target: "node22",
};

if (watch) {
  const ctx = await esbuild.context(serverOpts);
  await ctx.watch();
} else {
  await esbuild.build(serverOpts);
}