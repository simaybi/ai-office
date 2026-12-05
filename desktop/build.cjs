const { execFileSync } = require("node:child_process");
const { createHash } = require("node:crypto");
const { createReadStream, createWriteStream } = require("node:fs");
const fs = require("node:fs/promises");
const { platform, arch, tmpdir } = require("node:os");
const path = require("node:path");
const { Readable } = require("node:stream");
const { pipeline } = require("node:stream/promises");
const { version } = require("./package.json");

const electron = "45.6.1";
const pythonRelease = "20261201";
const python = "3.13.18";
const certifi = "certifi-2026.11.20-py3-none-any.whl";
const certifiUrl = "https://files.pythonhosted.org/packages/6d/39/5eec3296860b94ac20bb8ed807725b88f6adfab3f343df592afd975f5f86/" + certifi;
const certifiHash = "7422df25243767b9877031a2248cb14d09ddac9beee846f4cef3d5c9191d488f";
const hostPython = platform() === "win32" ? "python" : "python3";
const project = path.resolve(__dirname, "..");
const cache = path.resolve(process.env.SIMAYBI_BUILD_CACHE || path.join(project, ".desktop-cache"));
const output = path.resolve(process.env.SIMAYBI_BUILD_OUT || path.join(project, "downloads"));
const targets = {
  "linux-x64": ["x86_64-unknown-linux-gnu", "6b9a3ca15bd1a14613d89ad374d7bd2e020e7a5ac7df2ad0159fd10d8605a182", "c0970f342bf3d1483195437015f1bb0d319478f6c3d210d538ed21e4222f6a3c"],
  "win32-x64": ["x86_64-pc-windows-msvc", "cf57a88854708ab4db73fbc025cad94bc690edf199302e64c6dcad5723417382", "e7677a96d51a3c6f4eb6b3d9fc68600f50720e31b9d9ce2f5afab1bbe091348d"],
  "darwin-arm64": ["aarch64-apple-darwin", "268742d897c489ab565f7d6d00079ddf27cf5960abae4901dfb9abe51a774474", "dc75a922132e76691ab5fbbbd35c57faf0f584752ceb047cdb1cd207b3711eec"],
  "darwin-x64": ["x86_64-apple-darwin", "da5273ffab2c8ea9dcade58c3f9fbf9df8cc43c7838b7d1e65b0a00b8c2e4e06", "038b5d278513e9044f99d6848cb6fbe1fdf86665fc6ac620e4f08e8956130352"],
};

function command(executable, args) {
  execFileSync(executable, args, { stdio: "inherit" });
}

async function digest(file) {
  const hash = createHash("sha256");
  for await (const chunk of createReadStream(file)) hash.update(chunk);
  return hash.digest("hex");
}

async function download(url, filename, checksum) {
  const file = path.join(cache, filename);
  if (await digest(file).catch(() => "") === checksum) return file;
  const part = file + ".part-" + process.pid;
  try {
    const response = await fetch(url, { signal: AbortSignal.timeout(300000) });
    if (!response.ok || !response.body) throw new Error(`İndirme başarısız (${response.status}): ${filename}`);
    await pipeline(Readable.fromWeb(response.body), createWriteStream(part, { flags: "wx" }));
    if (await digest(part) !== checksum) throw new Error(`Doğrulama özeti eşleşmedi: ${filename}`);
    await fs.rename(part, file);
    return file;
  } finally {
    await fs.rm(part, { force: true });
  }
}

async function copyServer(destination, trustWheel) {
  await fs.mkdir(destination, { recursive: true });
  for (const name of ["office_server.py", "office_events.py", "index.html", "ui"]) {
    await fs.cp(path.join(project, name), path.join(destination, name), { recursive: true });
  }
  await fs.copyFile(path.join(project, "LICENSE"), path.join(destination, "LICENSE"));
  await fs.mkdir(path.join(destination, "agents"));
  await fs.copyFile(path.join(project, "agents", "icerik-ekibi.json"), path.join(destination, "agents", "icerik-ekibi.json"));
  const roles = path.join(destination, ".claude", "agents");
  await fs.mkdir(roles, { recursive: true });
  for (const name of ["ofis-yonetici.md", "ofis-kalite-sorumlusu.md"]) {
    await fs.copyFile(path.join(project, ".claude", "agents", name), path.join(roles, name));
  }
  const trust = path.join(destination, "trust");
  await fs.mkdir(trust);
  command(hostPython, ["-c", [
    "from pathlib import Path",
    "from sys import argv",
    "from zipfile import ZipFile",
    "with ZipFile(argv[1]) as wheel:",
    "    Path(argv[2], 'cacert.pem').write_bytes(wheel.read('certifi/cacert.pem'))",
    "    name = next(name for name in wheel.namelist() if name.endswith('/LICENSE'))",
    "    Path(argv[2], 'CERTIFI-LICENSE').write_bytes(wheel.read(name))",
  ].join("\n"), trustWheel, trust]);
}

async function debian(build, targetFile, stage) {
  const root = path.join(stage, "deb");
  const control = path.join(root, "DEBIAN");
  const app = path.join(root, "opt", "simaybi-ofisim");
  const menu = path.join(root, "usr", "share", "applications");
  const icons = path.join(root, "usr", "share", "icons", "hicolor", "256x256", "apps");
  const bin = path.join(root, "usr", "bin");
  await Promise.all([control, menu, icons, bin, path.dirname(app)].map(dir => fs.mkdir(dir, { recursive: true })));
  await fs.rename(build, app);
  // Paketleyici geçici klasörden 0700 izinle çıkabilir; kurulum herkesin okuyup çalıştırabileceği izinlerle yapılmalı.
  await (async function open(dir) {
    for (const entry of await fs.readdir(dir, { withFileTypes: true })) {
      const file = path.join(dir, entry.name);
      if (entry.isSymbolicLink()) continue;
      if (entry.isDirectory()) await open(file);
      else if (entry.isFile()) await fs.chmod(file, (await fs.stat(file)).mode & 0o111 ? 0o755 : 0o644);
    }
    await fs.chmod(dir, 0o755);
  })(path.join(root, "opt"));
  await fs.chmod(path.join(app, "chrome-sandbox"), 0o4755);
  await fs.symlink("/opt/simaybi-ofisim/simaybi-ofisim", path.join(bin, "simaybi-ofisim"));
  await fs.copyFile(path.join(__dirname, "icon.png"), path.join(icons, "simaybi-ofisim.png"));
  await fs.copyFile(path.join(__dirname, "simaybi-ofisim.desktop"), path.join(menu, "simaybi-ofisim.desktop"));
  // Ubuntu 24.04+ profilsiz uygulamalarda ad alanı yetkisini kısıtlar; Codex/Gemini kum havuzu (bwrap) bu yüzden açılamaz.
  // VS Code'daki gibi "unconfined" bir profil yalnızca uygulamaya ad verir ve ad alanı açmasına izin verir.
  const armor = path.join(root, "etc", "apparmor.d");
  await fs.mkdir(armor, { recursive: true });
  await fs.writeFile(path.join(armor, "simaybi-ofisim"), [
    "# simaybi Ofisim: her şeye izin verir, yalnızca uygulamaya ad verir ve kum havuzu için ad alanı açmasına izin verir.",
    "abi <abi/4.0>,", "include <tunables/global>", "",
    "profile simaybi-ofisim /opt/simaybi-ofisim/simaybi-ofisim flags=(unconfined) {", "  userns,", "", "  include if exists <local/simaybi-ofisim>", "}", "",
  ].join("\n"));
  const reload = "if [ -d /sys/kernel/security/apparmor ] && command -v apparmor_parser >/dev/null 2>&1; then apparmor_parser -r -T -W /etc/apparmor.d/simaybi-ofisim || true; fi";
  await fs.writeFile(path.join(control, "postinst"), ["#!/bin/sh", "set -e", reload, "exit 0", ""].join("\n"), { mode: 0o755 });
  await fs.writeFile(path.join(control, "postrm"), ["#!/bin/sh", "set -e",
    'if [ "$1" = "purge" ] || [ "$1" = "remove" ]; then if command -v apparmor_parser >/dev/null 2>&1; then apparmor_parser -R /etc/apparmor.d/simaybi-ofisim 2>/dev/null || true; fi; fi',
    "exit 0", ""].join("\n"), { mode: 0o755 });
  await fs.chmod(path.join(control, "postinst"), 0o755);
  await fs.chmod(path.join(control, "postrm"), 0o755);
  await fs.writeFile(path.join(control, "control"), [
    "Package: simaybi-ofisim", `Version: ${version}`, "Architecture: amd64", "Section: utils", "Priority: optional",
    "Maintainer: simaybi Ofisim", "Depends: libgtk-3-0 | libgtk-3-0t64, libnss3, libgbm1, libasound2t64 | libasound2, libxss1, xdg-utils",
    "Description: simaybi Ofisim", " Yerel ve üç boyutlu ajan ofisi.", "",
  ].join("\n"));
  command("dpkg-deb", ["--root-owner-group", "-Zgzip", "-z4", "--build", root, targetFile]);
}

async function build(target) {
  const { packager } = await import("@electron/packager");
  const { flipFuses, FuseVersion, FuseV1Options } = await import("@electron/fuses");
  const [triple, pythonHash, electronHash] = targets[target];
  const [os, cpu] = target.split("-");
  const pythonArchive = `cpython-${python}+${pythonRelease}-${triple}-install_only_stripped.tar.gz`;
  const electronArchive = `electron-v${electron}-${target}.zip`;
  const pythonUrl = `https://github.com/astral-sh/python-build-standalone/releases/download/${pythonRelease}/${encodeURIComponent(pythonArchive)}`;
  const electronUrl = `https://github.com/electron/electron/releases/download/v${electron}/${electronArchive}`;
  console.log(`Paket hazırlanıyor · ${target}`);
  const [runtime, trustWheel] = await Promise.all([
    download(pythonUrl, pythonArchive, pythonHash), download(certifiUrl, certifi, certifiHash), download(electronUrl, electronArchive, electronHash),
  ]);
  const stage = await fs.mkdtemp(path.join(tmpdir(), "simaybi-package-"));
  try {
    const pythonDir = path.join(stage, "python");
    const serverDir = path.join(stage, "server");
    const electronOut = path.join(stage, "electron");
    await fs.mkdir(pythonDir);
    command("tar", ["-xf", runtime, "--strip-components=1", "-C", pythonDir]);
    await copyServer(serverDir, trustWheel);
    const [bundle] = await packager({
      dir: __dirname, name: "simaybi-ofisim", executableName: "simaybi-ofisim",
      electronVersion: electron, platform: os, arch: cpu, appVersion: version, appBundleId: "app.simaybi.ofisim",
      electronZipDir: cache, out: electronOut, asar: true, overwrite: true,
      extraResource: [serverDir],
      ...(os === "win32" ? { icon: path.join(__dirname, "icon.ico") } : {}),
      ...(os === "darwin" ? {
        icon: path.join(__dirname, "icon.icns"),
        extendInfo: {
          NSMicrophoneUsageDescription: "Ofisteki sesli komutlar için mikrofon erişimi.",
          NSSpeechRecognitionUsageDescription: "Sesli komutları yazıya çevirmek için konuşma tanıma.",
        },
      } : {}),
      ignore: [/^\/build\.cjs$/, /^\/archive\.py$/, /^\/simaybi-ofisim\.desktop$/],
    });
    const app = os === "darwin" ? path.join(bundle, "simaybi-ofisim.app") : bundle;
    const resources = os === "darwin" ? path.join(app, "Contents", "Resources") : path.join(app, "resources");
    await fs.cp(pythonDir, path.join(resources, "python"), { recursive: true, verbatimSymlinks: true });
    const electronBinary = path.join(bundle, os === "win32" ? "simaybi-ofisim.exe" : "simaybi-ofisim");
    await flipFuses(os === "darwin" ? app : electronBinary, {
      version: FuseVersion.V1,
      [FuseV1Options.RunAsNode]: false,
      [FuseV1Options.EnableNodeOptionsEnvironmentVariable]: false,
      [FuseV1Options.OnlyLoadAppFromAsar]: true,
    });
    const name = `simaybi-ofisim-${version}-${target}`;
    const isDeb = os === "linux" && platform() === "linux";
    const artifact = path.join(output, name + (isDeb ? ".deb" : ".zip"));
    const partial = artifact + ".part-" + process.pid;
    try {
      if (isDeb) {
        await debian(bundle, partial, stage);
      } else {
        if (os === "darwin" && process.env.SIMAYBI_MAC_SIGNER) {
          command(process.env.SIMAYBI_MAC_SIGNER, ["sign", app]);
        } else if (os === "darwin" && platform() === "darwin") {
          command("codesign", ["--force", "--deep", "--sign", "-", app]);
        }
        command(hostPython, [path.join(__dirname, "archive.py"), app, partial]);
      }
      await fs.rename(partial, artifact);
    } finally {
      await fs.rm(partial, { force: true });
    }
    console.log(`Hazır · ${name}`);
  } finally {
    await fs.rm(stage, { recursive: true, force: true });
  }
}

async function main() {
  const requested = process.argv.slice(2);
  const keys = requested.includes("all") ? Object.keys(targets) : requested.length ? [...new Set(requested)] : [`${platform()}-${arch()}`];
  if (keys.some(key => !Object.hasOwn(targets, key))) throw new Error("Hedef seç: " + Object.keys(targets).join(", "));
  await Promise.all([fs.mkdir(cache, { recursive: true }), fs.mkdir(output, { recursive: true })]);
  for (const key of keys) await build(key);
  await writeChecksums();
}

// downloads/ içindeki bu sürümün tüm paketleri için SHA256SUMS dosyasını yazar (sha256sum -c ile doğrulanır).
async function writeChecksums() {
  const prefix = `simaybi-ofisim-${version}-`;
  const files = (await fs.readdir(output)).filter(name => name.startsWith(prefix) && /\.(deb|zip)$/.test(name)).sort();
  const lines = [];
  for (const name of files) lines.push(`${await digest(path.join(output, name))}  ${name}`);
  await fs.writeFile(path.join(output, "SHA256SUMS"), lines.join("\n") + "\n");
  console.log(`SHA256SUMS yazıldı · ${files.length} paket`);
}

main().catch(error => {
  console.error(error.message);
  process.exitCode = 1;
});
