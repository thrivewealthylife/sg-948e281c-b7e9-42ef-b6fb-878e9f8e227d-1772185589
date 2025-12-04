#!/usr/bin/env node

const { spawn } = require("child_process");

// Strip any Next.js-unsupported flags like --quiet from arguments
const args = process.argv.slice(2).filter((arg) => arg !== "--quiet");

// Always run `next lint` with --fix flag for consistency
const child = spawn("npx", ["next", "lint", "--fix", ...args], {
  stdio: "inherit",
  shell: process.platform === "win32",
});

child.on("error", (error) => {
  console.error("Error running lint:", error);
  process.exit(1);
});

child.on("exit", (code) => {
  process.exit(code || 0);
});