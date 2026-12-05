const { app, BrowserWindow, Menu, dialog, ipcMain, session, shell } = require("electron");

// Uygulama menüsü ve sistem iletişim kutuları. Anahtar Türkçe metindir.
let language = "tr";
const words = {
  en: { "Ajanın çalışacağı proje klasörünü seç": "Choose the project folder the agent will work in", "Geri al": "Undo", "Yinele": "Redo", "Kes": "Cut", "Kopyala": "Copy", "Yapıştır": "Paste", "Tümünü seç": "Select all", "Ofis": "Office", "Bağlantı dosyası klasörünü aç": "Open connection file folder", "Masaüstüne kısayol ekle": "Add desktop shortcut",
    "Yenile": "Reload", "Çıkış": "Quit", "Düzenle": "Edit", "Klasör açılamadı": "Could not open the folder",
    "Bağlantı dosyası açılamadı": "Could not open the connection file", "Kısayol masaüstüne eklendi.": "Shortcut added to the desktop.",
    "Kısayol eklenemedi": "Could not add the shortcut", "Ofis başlatılamadı": "Could not start the office",
    "Ofis bağlantısı kesildi": "Office connection lost", "Yerel sunucu kapandı. Ofisi yeniden aç.": "The local server stopped. Reopen the office.",
    "Ajanların bulunduğu proje klasörünü seç": "Choose the project folder that contains the agents" },
  de: { "Ajanın çalışacağı proje klasörünü seç": "Projektordner auswählen, in dem der Agent arbeitet", "Geri al": "Rückgängig", "Yinele": "Wiederholen", "Kes": "Ausschneiden", "Kopyala": "Kopieren", "Yapıştır": "Einfügen", "Tümünü seç": "Alles auswählen", "Ofis": "Büro", "Bağlantı dosyası klasörünü aç": "Ordner der Verbindungsdatei öffnen", "Masaüstüne kısayol ekle": "Verknüpfung auf dem Desktop anlegen",
    "Yenile": "Neu laden", "Çıkış": "Beenden", "Düzenle": "Bearbeiten", "Klasör açılamadı": "Ordner konnte nicht geöffnet werden",
    "Bağlantı dosyası açılamadı": "Verbindungsdatei konnte nicht geöffnet werden", "Kısayol masaüstüne eklendi.": "Verknüpfung wurde auf dem Desktop angelegt.",
    "Kısayol eklenemedi": "Verknüpfung konnte nicht angelegt werden", "Ofis başlatılamadı": "Büro konnte nicht gestartet werden",
    "Ofis bağlantısı kesildi": "Verbindung zum Büro unterbrochen", "Yerel sunucu kapandı. Ofisi yeniden aç.": "Der lokale Server wurde beendet. Öffne das Büro erneut.",
    "Ajanların bulunduğu proje klasörünü seç": "Projektordner mit den Agenten auswählen" },
  fr: { "Ajanın çalışacağı proje klasörünü seç": "Choisir le dossier de projet où l’agent travaillera", "Geri al": "Annuler", "Yinele": "Rétablir", "Kes": "Couper", "Kopyala": "Copier", "Yapıştır": "Coller", "Tümünü seç": "Tout sélectionner", "Ofis": "Bureau", "Bağlantı dosyası klasörünü aç": "Ouvrir le dossier du fichier de connexion", "Masaüstüne kısayol ekle": "Ajouter un raccourci sur le bureau",
    "Yenile": "Recharger", "Çıkış": "Quitter", "Düzenle": "Édition", "Klasör açılamadı": "Impossible d’ouvrir le dossier",
    "Bağlantı dosyası açılamadı": "Impossible d’ouvrir le fichier de connexion", "Kısayol masaüstüne eklendi.": "Le raccourci a été ajouté au bureau.",
    "Kısayol eklenemedi": "Impossible d’ajouter le raccourci", "Ofis başlatılamadı": "Impossible de démarrer le bureau",
    "Ofis bağlantısı kesildi": "Connexion au bureau perdue", "Yerel sunucu kapandı. Ofisi yeniden aç.": "Le serveur local s’est arrêté. Rouvre le bureau.",
    "Ajanların bulunduğu proje klasörünü seç": "Choisir le dossier de projet contenant les agents" },
  es: { "Ajanın çalışacağı proje klasörünü seç": "Elegir la carpeta del proyecto donde trabajará el agente", "Geri al": "Deshacer", "Yinele": "Rehacer", "Kes": "Cortar", "Kopyala": "Copiar", "Yapıştır": "Pegar", "Tümünü seç": "Seleccionar todo", "Ofis": "Oficina", "Bağlantı dosyası klasörünü aç": "Abrir la carpeta del archivo de conexión", "Masaüstüne kısayol ekle": "Añadir acceso directo al escritorio",
    "Yenile": "Recargar", "Çıkış": "Salir", "Düzenle": "Editar", "Klasör açılamadı": "No se pudo abrir la carpeta",
    "Bağlantı dosyası açılamadı": "No se pudo abrir el archivo de conexión", "Kısayol masaüstüne eklendi.": "Se añadió el acceso directo al escritorio.",
    "Kısayol eklenemedi": "No se pudo añadir el acceso directo", "Ofis başlatılamadı": "No se pudo iniciar la oficina",
    "Ofis bağlantısı kesildi": "Se perdió la conexión con la oficina", "Yerel sunucu kapandı. Ofisi yeniden aç.": "El servidor local se detuvo. Vuelve a abrir la oficina.",
    "Ajanların bulunduğu proje klasörünü seç": "Elegir la carpeta del proyecto que contiene los agentes" },
};
const tr = text => words[language]?.[text] || text;
const { spawn, spawnSync } = require("node:child_process");
const { chmodSync, existsSync, readFileSync, mkdirSync, symlinkSync, writeFileSync } = require("node:fs");
const { lstat, opendir, readFile } = require("node:fs/promises");
const { homedir } = require("node:os");
const { basename, delimiter, dirname, join, resolve } = require("node:path");
const { parseEnv } = require("node:util");

// Sistem proxy'si (ör. erişilemeyen otomatik PAC adresi) yerel sayfanın açılışını ~30 sn geciktirir. Pencere yalnız yerel sunucuyla konuşur.
app.commandLine.appendSwitch("no-proxy-server");
const port = 48655;
const origin = `http://127.0.0.1:${port}`;
const scopedEnv = /^(OPENAI_API_KEY|ANTHROPIC_API_KEY|GEMINI_API_KEY|(?:SIMAYBI|VARDIYA)_AGENT_URL|(?:SIMAYBI|VARDIYA)_AGENT_TOKEN|(?:SIMAYBI|VARDIYA)_(CODEX|GEMINI|CLAUDE)_EXECUTABLE|(?:SIMAYBI|VARDIYA)_CLAUDE_(HAIKU|SONNET|OPUS|INHERIT)_MODEL|(?:SIMAYBI|VARDIYA)_CLAUDE_LOGIN|(?:SIMAYBI|VARDIYA)_CLAUDE_LIGHT|SIMAYBI_AGENTS_DIR|SIMAYBI_CLI_WORKSPACE|SSL_CERT_FILE)$/;
let window;
let backend;
let quitting = false;

function configLocation() {
  return join(app.getPath("userData"), "baglantilar.env");
}

function prepareConfig() {
  const directory = app.getPath("userData");
  mkdirSync(directory, { recursive: true });
  const file = configLocation();
  if (!existsSync(file)) {
    writeFileSync(file, [
      "# Bu dosyadaki ayarlar uygulama yeniden açıldığında okunur.",
      "# ANTHROPIC_API_KEY=",
      "# OPENAI_API_KEY=",
      "# GEMINI_API_KEY=",
      "# SIMAYBI_CLAUDE_LOGIN=1   (API anahtarı yerine yerel claude oturumu; koşullar için README)",
      "# SIMAYBI_CODEX_EXECUTABLE=",
      "# SIMAYBI_GEMINI_EXECUTABLE=",
      "# SIMAYBI_AGENTS_DIR=",
      "# SIMAYBI_CLI_WORKSPACE=",
      "",
    ].join("\n"), { mode: 0o600, flag: "wx" });
  }
}

function backendEnvironment() {
  const env = { ...process.env, PYTHONUTF8: "1" };
  if (existsSync(configLocation())) {
    for (const [key, value] of Object.entries(parseEnv(readFileSync(configLocation(), "utf8")))) {
      if (scopedEnv.test(key) && value) env[key] = value;
    }
  }
  const home = homedir();
  const extra = process.platform === "win32" ? [join(process.env.APPDATA || home, "npm"), join(home, ".local", "bin")]
    : [join(home, ".local", "bin"), join(home, ".npm-global", "bin"), "/opt/homebrew/bin", "/usr/local/bin"];
  const name = Object.keys(env).find(key => key.toUpperCase() === "PATH") || "PATH";
  env[name] = [env[name], ...extra].filter(Boolean).join(delimiter);
  return env;
}

function startBackend() {
  const env = backendEnvironment();
  const root = app.isPackaged ? join(process.resourcesPath, "server") : join(__dirname, "..");
  if (app.isPackaged && !env.SSL_CERT_FILE) {
    const roots = process.platform === "win32" ? [] : [
      "/etc/ssl/certs/ca-certificates.crt", "/etc/pki/tls/certs/ca-bundle.crt", "/etc/ssl/cert.pem",
    ];
    env.SSL_CERT_FILE = [...roots, join(root, "trust", "cacert.pem")].find(file => existsSync(file));
  }
  const embedded = join(process.resourcesPath, "python", ...(process.platform === "win32" ? ["python.exe"] : ["bin", "python3"]));
  const python = app.isPackaged ? embedded : (process.env.SIMAYBI_PYTHON || (process.platform === "win32" ? "python" : "python3"));
  const args = ["-B", "-u", join(root, "office_server.py"), "--port", String(port)];
  if (env.SIMAYBI_AGENTS_DIR) args.push("--agents-dir", env.SIMAYBI_AGENTS_DIR);
  if (env.SIMAYBI_CLI_WORKSPACE) args.push("--cli-workspace", env.SIMAYBI_CLI_WORKSPACE);
  if (process.platform !== "win32") args.push("--parent-pid", String(process.pid));
  return new Promise((resolve, reject) => {
    let ready = false;
    let output = "";
    backend = spawn(python, args, {
      cwd: root, env, stdio: ["ignore", "pipe", "pipe"], windowsHide: true, detached: process.platform !== "win32",
    });
    const timer = setTimeout(() => reject(new Error("Yerel ofis sunucusu zamanında başlamadı.")), 18000);
    backend.once("error", error => {
      clearTimeout(timer);
      reject(error);
    });
    backend.stderr.on("data", chunk => { output = (output + chunk.toString()).slice(-1600); });
    let announcement = "";
    backend.stdout.on("data", chunk => {
      if (ready) return;
      announcement = (announcement + chunk.toString()).slice(-600);
      if (!announcement.replaceAll("\r", "").includes(`simaybi Ofisim · ${origin}\n`)) return;
      ready = true;
      clearTimeout(timer);
      resolve();
    });
    backend.once("exit", code => {
      clearTimeout(timer);
      backend = undefined;
      if (!ready) {
        const reason = /address already in use|WinError 10048/i.test(output)
          ? `${port} numaralı yerel bağlantı noktası kullanımda.` : output.trim();
        reject(new Error(reason || `Yerel sunucu kapanış kodu ${code} döndürdü.`));
      } else if (!quitting) {
        dialog.showErrorBox(tr("Ofis bağlantısı kesildi"), tr("Yerel sunucu kapandı. Ofisi yeniden aç."));
        app.quit();
      }
    });
  });
}

function localPage(url) {
  try { return new URL(url).origin === origin; } catch { return false; }
}

function openExternal(url) {
  try {
    const address = new URL(url);
    if (["http:", "https:"].includes(address.protocol) && !address.username && !address.password) {
      void shell.openExternal(address.href).catch(() => {});
    }
  } catch {
    // Invalid links are ignored.
  }
}

async function findAgentFiles(project) {
  const files = [];
  let remaining = 3 * 1024 * 1024;
  async function collect(parts, extension, depth = 0) {
    if (depth > 8 || remaining <= 0 || files.length >= 128) return;
    const path = join(project, ...parts);
    if (!(await lstat(path).catch(() => null))?.isDirectory()) return;
    const directory = await opendir(path).catch(() => null);
    if (!directory) return;
    for await (const entry of directory) {
      if (remaining <= 0 || files.length >= 128) break;
      if (entry.name.startsWith(".")) continue;
      const child = [...parts, entry.name];
      if (entry.isDirectory()) {
        await collect(child, extension, depth + 1);
      } else if (entry.isFile() && entry.name.toLowerCase().endsWith(extension)) {
        const file = join(project, ...child);
        const stat = await lstat(file).catch(() => null);
        if (!stat?.isFile() || stat.size > Math.min(128 * 1024, remaining)) continue;
        const text = await readFile(file, "utf8").catch(() => null);
        if (text === null) continue;
        const size = Buffer.byteLength(text);
        if (size > Math.min(128 * 1024, remaining)) continue;
        remaining -= size;
        files.push({ path: child.join("/"), text });
      }
    }
  }
  for (const [provider, extension] of [[".claude", ".md"], [".codex", ".toml"], [".gemini", ".md"]]) {
    if ((await lstat(join(project, provider)).catch(() => null))?.isDirectory()) {
      await collect([provider, "agents"], extension);
    }
  }
  return files;
}

ipcMain.handle("office:set-language", (event, code) => {
  if (event.sender !== window?.webContents || !localPage(event.senderFrame.url) || !["tr", "en", "de", "fr", "es"].includes(code)) return false;
  language = code;
  showMenu();
  return true;
});

ipcMain.handle("office:choose-folder", async event => {
  if (event.sender !== window?.webContents || event.senderFrame !== window.webContents.mainFrame ||
      !localPage(event.senderFrame.url)) return null;
  const result = await dialog.showOpenDialog(window, { title: tr("Ajanın çalışacağı proje klasörünü seç"), properties: ["openDirectory"] });
  return result.canceled || !result.filePaths.length ? null : result.filePaths[0];
});

ipcMain.handle("office:discover-agents", async event => {
  if (event.sender !== window?.webContents || event.senderFrame !== window.webContents.mainFrame ||
      !localPage(event.senderFrame.url)) return null;
  const result = await dialog.showOpenDialog(window, {
    title: tr("Ajanların bulunduğu proje klasörünü seç"), properties: ["openDirectory"],
  });
  if (result.canceled || !result.filePaths.length) return null;
  const project = result.filePaths[0];
  return { project: basename(project), files: await findAgentFiles(project) };
});

function createWindow() {
  const permissions = session.defaultSession;
  permissions.setPermissionCheckHandler((_contents, permission, url, details) =>
    localPage(url) && permission === "pointerLock");
  permissions.setPermissionRequestHandler((contents, permission, approve, details) => {
    approve(localPage(details.requestingUrl || contents.getURL()) && permission === "pointerLock");
  });
  window = new BrowserWindow({
    title: "simaybi | Ofisim", width: 1440, height: 940, minWidth: 380, minHeight: 570,
    backgroundColor: "#272e2a", show: false,
    webPreferences: { sandbox: true, contextIsolation: true, nodeIntegration: false, preload: join(__dirname, "preload.cjs") },
  });
  window.webContents.setWindowOpenHandler(({ url }) => {
    if (!localPage(url)) openExternal(url);
    return { action: "deny" };
  });
  window.webContents.on("will-navigate", (event, url) => {
    if (localPage(url)) return;
    event.preventDefault();
    openExternal(url);
  });
  window.once("ready-to-show", () => window?.show());
  window.on("closed", () => { window = undefined; });
  void window.loadURL(origin).catch(error => {
    if (!quitting) {
      dialog.showErrorBox("Ofis açılamadı", error.message);
      app.quit();
    }
  });
}

function addDesktopShortcut() {
  const desktop = app.getPath("desktop");
  mkdirSync(desktop, { recursive: true });
  const title = "simaybi | Ofisim";
  if (process.platform === "win32") {
    const file = join(desktop, `${title.replace("|", "-")}.lnk`);
    if (!shell.writeShortcutLink(file, "create", { target: process.execPath, cwd: dirname(process.execPath), description: "Yerel üç boyutlu ajan ofisi" })) {
      throw new Error("Kısayol oluşturulamadı.");
    }
    return file;
  }
  if (process.platform === "darwin") {
    const bundle = join(dirname(process.execPath), "..", "..");
    const file = join(desktop, "simaybi Ofisim.app");
    if (!existsSync(file)) symlinkSync(resolve(bundle), file);
    return file;
  }
  const file = join(desktop, "simaybi-ofisim.desktop");
  const quote = value => `"${value.replace(/(["`$\\])/g, "\\$1")}"`;
  writeFileSync(file, [
    "[Desktop Entry]", "Type=Application", `Name=${title}`, "Comment=Yerel üç boyutlu ajan ofisi",
    `Exec=${quote(process.execPath)}`, "Icon=simaybi-ofisim", "Terminal=false", "StartupWMClass=simaybi-ofisim", "",
  ].join("\n"));
  chmodSync(file, 0o755);
  spawnSync("gio", ["set", file, "metadata::trusted", "true"], { timeout: 3000 });
  return file;
}

function showMenu() {
  const template = [
    { label: tr("Ofis"), submenu: [
      { label: tr("Bağlantı dosyası klasörünü aç"), click: async () => {
        try {
          prepareConfig();
          const error = await shell.openPath(app.getPath("userData"));
          if (error) dialog.showErrorBox(tr("Klasör açılamadı"), error);
        } catch (error) {
          dialog.showErrorBox(tr("Bağlantı dosyası açılamadı"), error.message);
        }
      } },
      { label: tr("Masaüstüne kısayol ekle"), click: () => {
        try {
          const file = addDesktopShortcut();
          dialog.showMessageBox(window, { type: "info", message: tr("Kısayol masaüstüne eklendi."), detail: file });
        } catch (error) {
          dialog.showErrorBox(tr("Kısayol eklenemedi"), error.message);
        }
      } },
      { role: "reload", label: tr("Yenile") },
      { type: "separator" },
      { role: "quit", label: tr("Çıkış") },
    ] },
    { label: tr("Düzenle"), submenu: [
      ["undo", "Geri al"], ["redo", "Yinele"], null, ["cut", "Kes"], ["copy", "Kopyala"], ["paste", "Yapıştır"], ["selectAll", "Tümünü seç"],
    ].map(item => item ? { role: item[0], label: tr(item[1]) } : { type: "separator" }) },
  ];
  Menu.setApplicationMenu(Menu.buildFromTemplate(template));
}

if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  app.on("second-instance", () => {
    if (window?.isMinimized()) window.restore();
    window?.focus();
  });
  app.on("window-all-closed", () => app.quit());
  app.on("before-quit", () => {
    quitting = true;
    if (!backend?.pid) return;
    if (process.platform === "win32") {
      spawnSync("taskkill.exe", ["/pid", String(backend.pid), "/t", "/f"], { windowsHide: true, timeout: 3000 });
    } else {
      try { process.kill(-backend.pid, "SIGTERM"); } catch { backend.kill(); }
    }
  });
  app.whenReady().then(async () => {
    try {
      await startBackend();
      if (quitting) return;
      showMenu();
      createWindow();
    } catch (error) {
      dialog.showErrorBox(tr("Ofis başlatılamadı"), error.message);
      app.quit();
    }
  });
}
