// electron-builder leaves out node_modules and dot-folders from extra
// resources, but the server needs both (.next, node_modules). Copy it whole.
const { cpSync, rmSync } = require("node:fs");
const path = require("node:path");

exports.default = async function afterPack(context) {
  const appName = `${context.packager.appInfo.productFilename}.app`;
  const dest = path.join(context.appOutDir, appName, "Contents", "Resources", "server");
  rmSync(dest, { recursive: true, force: true });
  cpSync(path.join(__dirname, "..", "server-bundle"), dest, { recursive: true, dereference: true });
  console.log(`  • copied server bundle  to=${dest}`);
};
