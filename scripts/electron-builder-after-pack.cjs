const { execFileSync } = require("node:child_process");
const path = require("node:path");
const { pathToFileURL } = require("node:url");

module.exports = async function afterPack(context) {
  if (context.electronPlatformName !== "darwin") {
    return;
  }

  const productFilename = context.packager.appInfo.productFilename;
  const appPath = path.join(context.appOutDir, `${productFilename}.app`);
  const asarPath = path.join(appPath, "Contents", "Resources", "app.asar");
  const inspectModuleUrl = pathToFileURL(
    path.join(__dirname, "inspect-packaged-js.mjs"),
  ).href;
  const { assertJavaScriptGraph, inspectAsar } = await import(inspectModuleUrl);
  const problems = inspectAsar(asarPath, context.packager.projectDir);
  assertJavaScriptGraph(problems, asarPath);

  // Packaging invalidates Electron's own signature, and macOS calls such a
  // download damaged. Seal it locally; a Developer ID signature, when there is
  // one, replaces this afterwards.
  execFileSync("codesign", ["--force", "--deep", "--sign", "-", appPath], {
    stdio: "inherit",
  });
};
