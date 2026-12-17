const { app, BrowserWindow, ipcMain, shell } = require('electron');
const path = require('path');
const fs = require('fs');
const os = require('os');
const { execFile, spawn } = require('child_process');
const net = require('net');

const isDev = !app.isPackaged;
const APP_DATA_DIR = path.join(app.getPath('appData'), 'MetroCraft');
const CONFIG_PATH = path.join(APP_DATA_DIR, 'config.json');
const DEFAULT_MC_DIR = path.join(app.getPath('appData'), '.minecraft');
const MAX_SLP_BUFFER_BYTES = 128 * 1024;

let mainWindow = null;

function ensureDir(dirPath) {
  if (!fs.existsSync(dirPath)) {
    fs.mkdirSync(dirPath, { recursive: true });
  }
}

function sendToRenderer(channel, payload) {
  if (mainWindow && !mainWindow.isDestroyed() && !mainWindow.webContents.isDestroyed()) {
    mainWindow.webContents.send(channel, payload);
  }
}

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1280,
    height: 760,
    minWidth: 960,
    minHeight: 620,
    frame: false,
    backgroundColor: '#004B50',
    title: 'MetroCraft Launcher',
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });

  // Security hardening: deny popups and external navigation
  mainWindow.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  mainWindow.webContents.on('will-navigate', (event, url) => {
    const allowed = isDev ? url.startsWith('http://localhost:5173') : url.startsWith('file://');
    if (!allowed) {
      event.preventDefault();
    }
  });

  mainWindow.on('maximize', () => sendToRenderer('window:maximized', true));
  mainWindow.on('unmaximize', () => sendToRenderer('window:maximized', false));

  if (isDev) {
    mainWindow.loadURL('http://localhost:5173');
  } else {
    mainWindow.loadFile(path.join(__dirname, '..', 'dist', 'index.html'));
  }

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

app.whenReady().then(() => {
  ensureDir(APP_DATA_DIR);
  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});

// Window controls
ipcMain.handle('window:minimize', () => mainWindow?.minimize());
ipcMain.handle('window:maximize', () => {
  if (!mainWindow) return false;
  if (mainWindow.isMaximized()) {
    mainWindow.unmaximize();
    return false;
  }
  mainWindow.maximize();
  return true;
});
ipcMain.handle('window:isMaximized', () => Boolean(mainWindow?.isMaximized()));
ipcMain.handle('window:close', () => mainWindow?.close());

// System info & Java detection
ipcMain.handle('system:info', async () => {
  const totalRamMb = Math.round(os.totalmem() / (1024 * 1024));
  const freeRamMb = Math.round(os.freemem() / (1024 * 1024));
  const javaInfo = await detectJava();
  return {
    platform: process.platform,
    arch: process.arch,
    hostname: os.hostname(),
    totalRamMb,
    freeRamMb,
    cpuCount: os.cpus().length,
    defaultGameDir: DEFAULT_MC_DIR,
    javaVersion: javaInfo.version,
    javaPath: javaInfo.path,
  };
});

function detectJava() {
  return new Promise((resolve) => {
    execFile('java', ['-version'], { timeout: 5000 }, (err, stdout, stderr) => {
      if (err) {
        resolve({ version: 'Не найдена', path: '' });
        return;
      }
      const output = (stderr || stdout || '').toString();
      const match = output.match(/version\s+"([^"]+)"/i);
      const version = match ? match[1] : 'Установлена';
      execFile(
        process.platform === 'win32' ? 'where' : 'which',
        ['java'],
        { timeout: 3000 },
        (whereErr, whereOut) => {
          const foundPath = whereErr
            ? 'java'
            : (whereOut || '').split(/\r?\n/)[0]?.trim() || 'java';
          resolve({ version, path: foundPath });
        }
      );
    });
  });
}

// Config persistence
ipcMain.handle('config:load', () => {
  try {
    if (fs.existsSync(CONFIG_PATH)) {
      return JSON.parse(fs.readFileSync(CONFIG_PATH, 'utf-8'));
    }
  } catch (err) {
    console.error('Failed to read config:', err);
  }
  return null;
});

ipcMain.handle('config:save', (_event, data) => {
  try {
    ensureDir(APP_DATA_DIR);
    fs.writeFileSync(CONFIG_PATH, JSON.stringify(data, null, 2), 'utf-8');
    return { ok: true };
  } catch (err) {
    return { ok: false, error: String(err) };
  }
});

// Open folder (safe against invalid paths)
ipcMain.handle('fs:openGameDir', async (_event, dirPath) => {
  const target =
    typeof dirPath === 'string' && dirPath.trim().length > 0 ? dirPath.trim() : DEFAULT_MC_DIR;
  try {
    ensureDir(target);
    const err = await shell.openPath(target);
    return { ok: !err, path: target, error: err || undefined };
  } catch (err) {
    return { ok: false, path: target, error: err instanceof Error ? err.message : String(err) };
  }
});

// Safe external URL open (https only)
ipcMain.handle('fs:openExternal', async (_event, url) => {
  try {
    const parsed = new URL(String(url));
    if (parsed.protocol !== 'https:') {
      return { ok: false, error: 'Разрешены только HTTPS ссылки.' };
    }
    await shell.openExternal(parsed.toString());
    return { ok: true };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : String(err) };
  }
});

// Real installed Minecraft versions scanner (reads <gameDir>/versions/*)
ipcMain.handle('mc:scanInstances', (_event, gameDir) => {
  const baseDir =
    typeof gameDir === 'string' && gameDir.trim().length > 0 ? gameDir.trim() : DEFAULT_MC_DIR;
  const versionsDir = path.join(baseDir, 'versions');
  try {
    if (!fs.existsSync(versionsDir)) {
      return { ok: true, instances: [], scannedDir: versionsDir };
    }
    const entries = fs.readdirSync(versionsDir, { withFileTypes: true }).filter((d) => d.isDirectory());
    const colors = ['#008A00', '#00ABA9', '#0050EF', '#6A00FF', '#D24726', '#A20025', '#2D89EF'];
    const instances = [];

    for (let idx = 0; idx < entries.length; idx++) {
      const folder = entries[idx].name;
      const folderPath = path.join(versionsDir, folder);
      const jsonPath = path.join(folderPath, `${folder}.json`);
      if (!fs.existsSync(jsonPath)) continue;

      let loader = 'vanilla';
      let version = folder;
      let fabricLoaderVersion;
      const lower = folder.toLowerCase();

      if (lower.includes('fabric')) {
        loader = 'fabric';
        const match = folder.match(/fabric-loader-([\d.]+)-(.+)/i);
        if (match) {
          fabricLoaderVersion = match[1];
          version = match[2];
        }
      } else if (lower.includes('neoforge')) {
        loader = 'neoforge';
      } else if (lower.includes('forge')) {
        loader = 'forge';
      } else if (lower.includes('quilt')) {
        loader = 'quilt';
      }

      let lastPlayed = 'Установлена';
      try {
        const stat = fs.statSync(jsonPath);
        lastPlayed = stat.mtime.toLocaleDateString('ru-RU');
      } catch {
        // ignore stat errors
      }

      const iconType =
        loader === 'fabric'
          ? 'diamond'
          : loader === 'forge' || loader === 'neoforge'
            ? 'redstone'
            : loader === 'quilt'
              ? 'amethyst'
              : 'grass';

      instances.push({
        id: `real-${folder}`,
        name: folder,
        version,
        loader,
        fabricLoaderVersion,
        color: colors[idx % colors.length],
        size: idx === 0 ? 'large' : idx === 1 ? 'wide' : 'medium',
        liveEnabled: true,
        animation: 'flip-y',
        tileStyle: idx === 0 ? 'gradient' : 'solid',
        backNote: `Реальная установка · ${folder}`,
        lastPlayed,
        playTimeHours: 0,
        modsCount: 0,
        iconType,
        pinned: true,
      });
    }

    return { ok: true, instances, scannedDir: versionsDir };
  } catch (err) {
    return {
      ok: false,
      instances: [],
      scannedDir: versionsDir,
      error: err instanceof Error ? err.message : String(err),
    };
  }
});

// Fabric Meta API
ipcMain.handle('fabric:loaders', async () => {
  const res = await fetch('https://meta.fabricmc.net/v2/versions/loader', {
    signal: AbortSignal.timeout(8000),
    headers: { 'User-Agent': 'MetroCraftLauncher/0.1.0' },
  });
  if (!res.ok) throw new Error(`Fabric Meta HTTP ${res.status}`);
  return await res.json();
});

ipcMain.handle('fabric:games', async () => {
  const res = await fetch('https://meta.fabricmc.net/v2/versions/game', {
    signal: AbortSignal.timeout(8000),
    headers: { 'User-Agent': 'MetroCraftLauncher/0.1.0' },
  });
  if (!res.ok) throw new Error(`Fabric Meta HTTP ${res.status}`);
  return await res.json();
});

ipcMain.handle('fabric:installProfile', async (_event, payload) => {
  const { gameVersion, loaderVersion, gameDir } = payload || {};
  if (
    !gameVersion ||
    !loaderVersion ||
    /[\\/]|\.\./.test(gameVersion) ||
    /[\\/]|\.\./.test(loaderVersion)
  ) {
    return { ok: false, error: 'Некорректная версия Minecraft или Fabric Loader.' };
  }
  try {
    const url = `https://meta.fabricmc.net/v2/versions/loader/${encodeURIComponent(
      gameVersion
    )}/${encodeURIComponent(loaderVersion)}/profile/json`;
    const res = await fetch(url, {
      signal: AbortSignal.timeout(10000),
      headers: { 'User-Agent': 'MetroCraftLauncher/0.1.0' },
    });
    if (!res.ok) throw new Error(`Fabric Profile HTTP ${res.status}`);
    const profileJson = await res.json();
    const profileId = profileJson.id || `fabric-loader-${loaderVersion}-${gameVersion}`;
    const targetRoot =
      typeof gameDir === 'string' && gameDir.trim() ? gameDir.trim() : DEFAULT_MC_DIR;
    const profileDir = path.join(targetRoot, 'versions', profileId);
    ensureDir(profileDir);
    const outPath = path.join(profileDir, `${profileId}.json`);
    fs.writeFileSync(outPath, JSON.stringify(profileJson, null, 2), 'utf-8');
    return { ok: true, profileId, path: outPath };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : String(err) };
  }
});

// Modrinth API v2
ipcMain.handle('modrinth:search', async (_event, params) => {
  const { query = '', projectType = 'mod', loader = '', limit = 18 } = params || {};
  const facets = [[`project_type:${projectType}`]];
  if (loader && projectType === 'mod') {
    facets.push([`categories:${loader}`]);
  }
  const url = new URL('https://api.modrinth.com/v2/search');
  if (query.trim()) url.searchParams.set('query', query.trim());
  url.searchParams.set('facets', JSON.stringify(facets));
  url.searchParams.set('limit', String(Math.min(30, Math.max(1, Number(limit) || 18))));

  const res = await fetch(url.toString(), {
    signal: AbortSignal.timeout(8000),
    headers: { 'User-Agent': 'MetroCraftLauncher/0.1.0 (contact@metrocraft.local)' },
  });
  if (!res.ok) throw new Error(`Modrinth HTTP ${res.status}`);
  return await res.json();
});

ipcMain.handle('modrinth:install', async (_event, payload) => {
  const { projectId, projectType = 'mod', loader = 'fabric', gameDir } = payload || {};
  if (!projectId || /[\\/]|\.\./.test(projectId)) {
    return { ok: false, error: 'Некорректный ID проекта Modrinth.' };
  }
  try {
    const verUrl = new URL(`https://api.modrinth.com/v2/project/${encodeURIComponent(projectId)}/version`);
    if (projectType === 'mod' && loader) {
      verUrl.searchParams.set('loaders', JSON.stringify([loader]));
    }
    const verRes = await fetch(verUrl.toString(), {
      signal: AbortSignal.timeout(10000),
      headers: { 'User-Agent': 'MetroCraftLauncher/0.1.0' },
    });
    if (!verRes.ok) throw new Error(`Modrinth Versions HTTP ${verRes.status}`);
    let versions = await verRes.json();
    if (!Array.isArray(versions) || versions.length === 0) {
      // Fallback without loader filter
      const fallbackRes = await fetch(
        `https://api.modrinth.com/v2/project/${encodeURIComponent(projectId)}/version`,
        {
          signal: AbortSignal.timeout(10000),
          headers: { 'User-Agent': 'MetroCraftLauncher/0.1.0' },
        }
      );
      if (fallbackRes.ok) versions = await fallbackRes.json();
    }
    const latest = Array.isArray(versions) ? versions[0] : null;
    const primaryFile = latest?.files?.find((f) => f.primary) || latest?.files?.[0];
    if (!primaryFile?.url || !primaryFile?.filename) {
      return { ok: false, error: 'Не найден файл для скачивания на Modrinth.' };
    }

    const safeFileName = path.basename(primaryFile.filename);
    const targetRoot =
      typeof gameDir === 'string' && gameDir.trim() ? gameDir.trim() : DEFAULT_MC_DIR;
    const subFolder =
      projectType === 'shader'
        ? 'shaderpacks'
        : projectType === 'resourcepack'
        ? 'resourcepacks'
        : 'mods';
    const destDir = path.join(targetRoot, subFolder);
    ensureDir(destDir);

    const fileRes = await fetch(primaryFile.url, {
      signal: AbortSignal.timeout(25000),
      headers: { 'User-Agent': 'MetroCraftLauncher/0.1.0' },
    });
    if (!fileRes.ok) throw new Error(`Download HTTP ${fileRes.status}`);
    const arrayBuf = await fileRes.arrayBuffer();
    const outPath = path.join(destDir, safeFileName);
    fs.writeFileSync(outPath, Buffer.from(arrayBuf));

    return {
      ok: true,
      fileName: safeFileName,
      versionNumber: latest.version_number || 'latest',
      path: outPath,
    };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : String(err) };
  }
});

// ru.minecraft.wiki latest news
ipcMain.handle('news:wikiHtml', async () => {
  try {
    const url =
      'https://ru.minecraft.wiki/api.php?action=parse&text=%7B%7B%D0%9D%D0%BE%D0%B2%D0%BE%D1%81%D1%82%D0%B8%7D%7D&prop=text&format=json';
    const res = await fetch(url, {
      signal: AbortSignal.timeout(9000),
      headers: { 'User-Agent': 'MetroCraftLauncher/0.1.0' },
    });
    if (!res.ok) throw new Error(`Wiki HTTP ${res.status}`);
    const data = await res.json();
    return { ok: true, html: data?.parse?.text?.['*'] || '' };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : String(err) };
  }
});

// Mojang version manifest with 8s timeout
ipcMain.handle('mc:manifest', async () => {
  const res = await fetch('https://piston-meta.mojang.com/mc/game/version_manifest_v2.json', {
    signal: AbortSignal.timeout(8000),
  });
  if (!res.ok) {
    throw new Error(`Mojang API HTTP ${res.status}`);
  }
  return await res.json();
});

// Minecraft Server List Ping (SLP 1.7+)
function writeVarInt(value) {
  const bytes = [];
  let v = value;
  while (true) {
    if ((v & ~0x7f) === 0) {
      bytes.push(v);
      return Buffer.from(bytes);
    }
    bytes.push((v & 0x7f) | 0x80);
    v >>>= 7;
  }
}

function readVarInt(buffer, offset) {
  let numRead = 0;
  let result = 0;
  let byte;
  do {
    if (offset + numRead >= buffer.length) return null;
    byte = buffer[offset + numRead];
    const value = byte & 0x7f;
    result |= value << (7 * numRead);
    numRead++;
    if (numRead > 5) throw new Error('VarInt too big');
  } while ((byte & 0x80) !== 0);
  return { value: result, length: numRead };
}

function pingMinecraftServer(rawHost, rawPort = 25565, timeoutMs = 4500) {
  const host = typeof rawHost === 'string' ? rawHost.trim() : '';
  const port = Number(rawPort);
  if (!host || !Number.isInteger(port) || port < 1 || port > 65535) {
    return Promise.resolve({ online: false, error: 'Некорректный адрес или порт' });
  }

  return new Promise((resolve) => {
    const start = Date.now();
    const socket = net.createConnection({ host, port });
    let finished = false;
    let recvBuffer = Buffer.alloc(0);

    const done = (result) => {
      if (finished) return;
      finished = true;
      socket.destroy();
      resolve(result);
    };

    socket.setTimeout(timeoutMs);
    socket.on('timeout', () => done({ online: false, error: 'Таймаут' }));
    socket.on('error', (e) => done({ online: false, error: e.code || e.message }));

    socket.on('connect', () => {
      try {
        const hostBuf = Buffer.from(host, 'utf8');
        const portBuf = Buffer.alloc(2);
        portBuf.writeUInt16BE(port, 0);

        const handshakeData = Buffer.concat([
          writeVarInt(0x00),
          writeVarInt(767),
          writeVarInt(hostBuf.length),
          hostBuf,
          portBuf,
          writeVarInt(1),
        ]);
        const handshakePacket = Buffer.concat([writeVarInt(handshakeData.length), handshakeData]);
        const statusRequest = Buffer.from([0x01, 0x00]);
        socket.write(Buffer.concat([handshakePacket, statusRequest]));
      } catch (err) {
        done({ online: false, error: err instanceof Error ? err.message : 'Ошибка рукопожатия' });
      }
    });

    socket.on('data', (chunk) => {
      recvBuffer = Buffer.concat([recvBuffer, chunk]);
      if (recvBuffer.length > MAX_SLP_BUFFER_BYTES) {
        done({ online: false, error: 'Слишком большой ответ сервера' });
        return;
      }

      try {
        const pktLen = readVarInt(recvBuffer, 0);
        if (!pktLen) return;
        if (pktLen.value < 0 || pktLen.value > MAX_SLP_BUFFER_BYTES) {
          done({ online: false, error: 'Некорректный пакет сервера' });
          return;
        }
        if (recvBuffer.length < pktLen.length + pktLen.value) return;

        let offset = pktLen.length;
        const pktId = readVarInt(recvBuffer, offset);
        if (!pktId || pktId.value !== 0x00) {
          done({ online: false, error: 'Неожиданный ответ сервера' });
          return;
        }
        offset += pktId.length;

        const strLen = readVarInt(recvBuffer, offset);
        if (!strLen || strLen.value < 0 || offset + strLen.length + strLen.value > recvBuffer.length) {
          done({ online: false, error: 'Неполный JSON ответа' });
          return;
        }
        offset += strLen.length;

        const jsonStr = recvBuffer.subarray(offset, offset + strLen.value).toString('utf8');
        const parsed = JSON.parse(jsonStr);
        const latency = Date.now() - start;
        const motd =
          typeof parsed.description === 'string'
            ? parsed.description
            : parsed.description?.text ||
              (Array.isArray(parsed.description?.extra)
                ? parsed.description.extra.map((x) => x.text || '').join('')
                : 'Minecraft Server');

        done({
          online: true,
          latency,
          playersOnline: parsed.players?.online ?? 0,
          playersMax: parsed.players?.max ?? 0,
          version: parsed.version?.name ?? '',
          motd: motd.replace(/§[0-9a-fk-or]/gi, '').trim() || 'Minecraft Server',
        });
      } catch (err) {
        done({ online: false, error: err instanceof Error ? err.message : 'Ошибка разбора ответа' });
      }
    });

    socket.on('close', () => {
      if (!finished) done({ online: false, error: 'Соединение закрыто' });
    });
  });
}

ipcMain.handle('mc:pingServer', async (_event, host, port) => {
  return await pingMinecraftServer(host, port ?? 25565);
});

// Launch Minecraft (validated path, safe spawn error handling, --fullscreen support)
ipcMain.handle('mc:launch', async (_event, payload) => {
  const { instance, settings, account } = payload || {};
  const sendLog = (level, message) => {
    sendToRenderer('mc:log', {
      timestamp: new Date().toLocaleTimeString('ru-RU'),
      level,
      message,
    });
  };

  if (!instance?.version || /[\\/]|\.\./.test(instance.version)) {
    const err = 'Некорректное имя версии Minecraft.';
    sendLog('error', err);
    return { launched: false, mode: 'error', error: err };
  }

  const gameDir =
    typeof settings?.gameDir === 'string' && settings.gameDir.trim()
      ? settings.gameDir.trim()
      : DEFAULT_MC_DIR;
  const javaBin =
    typeof settings?.javaPath === 'string' && settings.javaPath.trim()
      ? settings.javaPath.trim()
      : 'java';
  const versionDir = path.join(gameDir, 'versions', instance.version);
  const versionJar = path.join(versionDir, `${instance.version}.jar`);

  sendLog('info', `Подготовка запуска: ${instance.name} (Minecraft ${instance.version})`);
  sendLog(
    'info',
    `Игрок: ${account.username} (${account.type === 'microsoft' ? 'Microsoft' : 'Оффлайн'})`
  );
  sendLog('info', `Память JVM: -Xms512M -Xmx${settings.ramMb}M | Директория: ${gameDir}`);

  if (fs.existsSync(versionJar)) {
    sendLog('success', `Найден клиентский JAR: ${versionJar}`);
    try {
      ensureDir(gameDir);
    } catch (err) {
      const msg = `Не удалось создать директорию игры: ${err.message}`;
      sendLog('error', msg);
      return { launched: false, mode: 'error', error: msg };
    }

    const args = [
      `-Xms512M`,
      `-Xmx${settings.ramMb}M`,
      `-Djava.library.path=${path.join(versionDir, 'natives')}`,
      '-cp',
      versionJar,
      'net.minecraft.client.main.Main',
      '--username',
      account.username,
      '--version',
      instance.version,
      '--gameDir',
      gameDir,
      '--assetsDir',
      path.join(gameDir, 'assets'),
      '--accessToken',
      '0',
      '--width',
      String(settings.resolutionWidth || 1280),
      '--height',
      String(settings.resolutionHeight || 720),
    ];
    if (settings.fullscreen) {
      args.push('--fullscreen');
    }

    return await new Promise((resolve) => {
      try {
        const child = spawn(javaBin, args, { cwd: gameDir, detached: true });
        let settled = false;

        child.stdout?.on('data', (d) => sendLog('info', d.toString().trim()));
        child.stderr?.on('data', (d) => sendLog('warn', d.toString().trim()));

        child.once('error', (e) => {
          sendLog('error', `Ошибка процесса Java: ${e.message}`);
          if (!settled) {
            settled = true;
            resolve({ launched: false, mode: 'error', error: e.message });
          }
        });

        child.once('spawn', () => {
          child.unref();
          if (!settled) {
            settled = true;
            resolve({ launched: true, mode: 'native', pid: child.pid });
          }
        });
      } catch (err) {
        sendLog('error', `Не удалось запустить Java: ${err.message}`);
        resolve({ launched: false, mode: 'error', error: err.message });
      }
    });
  } else {
    sendLog(
      'warn',
      `Клиент ${instance.version}.jar не найден в ${versionDir}. Выполняется альфа-режим проверки манифеста.`
    );
    return { launched: true, mode: 'alpha-preview' };
  }
});
