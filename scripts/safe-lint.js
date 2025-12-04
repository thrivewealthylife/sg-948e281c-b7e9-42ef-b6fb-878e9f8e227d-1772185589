#!/usr/bin/env node

const { spawn } = require("child_process");

// List of flags that Next.js lint doesn't support
const unsupportedFlags = ["--quiet", "-q"];

// Strip any unsupported flags from arguments
const args = process.argv.slice(2).filter((arg) => !unsupportedFlags.includes(arg));

// Always run `next lint` with --fix flag for consistency
if (!args.includes("--fix")) {
  args.push("--fix");
}

console.log("Running: npx next lint", args.join(" "));

const child = spawn("npx", ["next", "lint", ...args], {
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