// Ad-hoc signs the built app so macOS will open it. It's a personal build:
// no Apple Developer account needed, and it never leaves this Mac.
import { execSync } from "node:child_process";
import { readdirSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const dist = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../dist");
const dir = readdirSync(dist).find((d) => d.startsWith("mac"));
const appPath = path.join(dist, dir, "Interval.app");
execSync(`codesign --force --deep --sign - "${appPath}"`, { stdio: "inherit" });
console.log(`✓ Built ${appPath}`);
