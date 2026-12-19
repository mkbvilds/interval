// Builds the Next.js app as a standalone server and gathers everything it
// needs at runtime into desktop/server-bundle, which ships inside Interval.app.
import { execSync } from "node:child_process";
import { cpSync, existsSync, rmSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const app = path.resolve(here, "../../app");
const out = path.resolve(here, "../server-bundle");
const standalone = path.join(app, ".next/standalone");

console.log("› Building the app…");
execSync("npm run build", { cwd: app, stdio: "inherit" });
if (!existsSync(path.join(standalone, "server.js"))) {
  throw new Error("No .next/standalone/server.js: is output: 'standalone' set in next.config.ts?");
}

console.log("› Collecting the server bundle…");
rmSync(out, { recursive: true, force: true });
cpSync(standalone, out, { recursive: true, verbatimSymlinks: false, dereference: true });
cpSync(path.join(app, ".next/static"), path.join(out, ".next/static"), { recursive: true });
if (existsSync(path.join(app, "public"))) cpSync(path.join(app, "public"), path.join(out, "public"), { recursive: true });
cpSync(path.join(app, "drizzle"), path.join(out, "drizzle"), { recursive: true });
// The embedded database loads its WASM and data files at runtime; ship the whole package.
cpSync(path.join(app, "node_modules/@electric-sql/pglite"), path.join(out, "node_modules/@electric-sql/pglite"), {
  recursive: true,
  dereference: true,
});
// Never ship local data or env files.
for (const f of [".data", ".env", ".env.local", ".env.production"]) rmSync(path.join(out, f), { recursive: true, force: true });
console.log(`✓ Server bundle ready: ${out}`);
