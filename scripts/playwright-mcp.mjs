#!/usr/bin/env node
/**
 * Starts the Playwright MCP server (`npx @playwright/mcp@latest`) with the flags the machine needs.
 *
 * On your own computer it runs exactly as the README command does: your installed Chrome, a visible
 * window. In the Claude Code cloud container there is no Chrome and no display, but Playwright's
 * Chromium is pre-installed at /opt/pw-browsers/chromium, so there it runs headless on that build,
 * without the sandbox the container cannot provide, and with software WebGL so the 3D viewer draws.
 *
 * Registered in .mcp.json; nothing else calls this.
 */
import { spawn } from "node:child_process";
import { existsSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const CLOUD_CHROMIUM = "/opt/pw-browsers/chromium";
const args = ["@playwright/mcp@latest"];

if (existsSync(CLOUD_CHROMIUM)) {
  const config = {
    browser: {
      launchOptions: {
        executablePath: CLOUD_CHROMIUM,
        headless: true,
        chromiumSandbox: false,
        args: ["--use-gl=swiftshader", "--enable-unsafe-swiftshader"],
      },
    },
  };
  const file = join(mkdtempSync(join(tmpdir(), "playwright-mcp-")), "config.json");
  writeFileSync(file, JSON.stringify(config));
  args.push("--config", file);
}

args.push(...process.argv.slice(2));

const child = spawn(process.platform === "win32" ? "npx.cmd" : "npx", args, { stdio: "inherit" });
child.on("exit", (code, signal) => process.exit(code ?? (signal ? 1 : 0)));
for (const sig of ["SIGINT", "SIGTERM"]) process.on(sig, () => child.kill(sig));
