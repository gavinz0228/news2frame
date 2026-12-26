#!/usr/bin/env node
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';

const PACKAGE_ROOT = path.resolve(fileURLToPath(new URL('..', import.meta.url)));

function defaultHomeDir() {
  if (process.env.XDG_DATA_HOME) return path.join(process.env.XDG_DATA_HOME, 'news2frame');
  return path.join(os.homedir(), '.news2frame');
}

function readPackageVersion() {
  try {
    const pkg = JSON.parse(fs.readFileSync(path.join(PACKAGE_ROOT, 'package.json'), 'utf8'));
    return pkg.version || '0.0.0';
  } catch {
    return '0.0.0';
  }
}

function printHelp() {
  console.log(`News2Frame v${readPackageVersion()}

Usage:
  news2frame [options]

Options:
  -p, --port <port>        Server port (default: env PORT or 8787)
  -H, --host <host>        Bind host (default: env HOST or 127.0.0.1)
      --data-dir <path>    Directory for settings, jobs, cache, and audio
                           (default: env NEWS2FRAME_DATA_DIR or ~/.news2frame/data)
      --output-dir <path>  Directory for rendered videos and exports
                           (default: env NEWS2FRAME_OUTPUT_DIR or ~/.news2frame/output)
      --env <path>         Load environment variables from a specific .env file
      --check              Verify external CLI dependencies and exit
      --skip-checks        Skip dependency preflight warnings on startup
  -v, --version            Show version and exit
  -h, --help               Show this help message and exit
`);
}

function loadEnvFileIfPresent(envFilePath, required = false) {
  const resolved = path.resolve(envFilePath);
  if (!fs.existsSync(resolved)) {
    if (required) {
      throw new Error(`Env file not found: ${resolved}`);
    }
    return false;
  }
  if (typeof process.loadEnvFile === 'function') {
    process.loadEnvFile(resolved);
    return true;
  }
  return false;
}

function checkBinary(bin, args = ['--version']) {
  if (!bin) return { ok: false, reason: 'not configured' };
  const result = spawnSync(bin, args, {
    stdio: 'ignore',
    timeout: 4000,
  });
  if (result.error) {
    return {
      ok: false,
      reason: result.error.code === 'ENOENT' ? 'not found in PATH' : result.error.message,
    };
  }
  return { ok: true };
}

function runPreflight(resolveTool) {
  const required = [
    {
      name: 'ffmpeg',
      bin: resolveTool('ffmpegBin'),
      args: ['-version'],
      hint: 'macOS: brew install ffmpeg | Ubuntu/Debian: sudo apt-get install -y ffmpeg',
    },
    {
      name: 'ffprobe',
      bin: resolveTool('ffprobeBin'),
      args: ['-version'],
      hint: 'Bundled with ffmpeg',
    },
    {
      name: 'zip',
      bin: 'zip',
      args: ['-v'],
      hint: 'Ubuntu/Debian: sudo apt-get install -y zip (macOS includes zip)',
    },
    {
      name: 'hyperframes',
      bin: resolveTool('hyperframesBin'),
      args: ['--version'],
      hint: 'npm install -g hyperframes@0.9.86',
    },
  ];

  const optional = [
    { name: 'bl', bin: resolveTool('blBin'), args: ['--version'], note: 'Alibaba Cloud Bailian' },
    { name: 'edge-tts', bin: resolveTool('edgeTtsBin'), args: ['--version'], note: 'Edge TTS' },
  ];

  const results = required.map((item) => ({ ...item, ...checkBinary(item.bin, item.args) }));
  const optionalResults = optional.map((item) => ({ ...item, ...checkBinary(item.bin, item.args) }));
  const missing = results.filter((item) => !item.ok);

  return { results, optionalResults, missing };
}

function printPreflightReport({ results, optionalResults, missing }, { alwaysPrint = false } = {}) {
  if (!alwaysPrint && missing.length === 0) return;

  console.log('\n  Dependency check:');
  for (const item of results) {
    const mark = item.ok ? '✓' : '✗';
    const detail = item.ok ? item.bin : `${item.bin} (${item.reason})`;
    console.log(`    ${mark} ${item.name}: ${detail}`);
    if (!item.ok && item.hint) {
      console.log(`      → ${item.hint}`);
    }
  }
  if (alwaysPrint) {
    console.log('  Optional:');
    for (const item of optionalResults) {
      const mark = item.ok ? '✓' : '·';
      console.log(`    ${mark} ${item.name} (${item.note}): ${item.ok ? item.bin : item.reason}`);
    }
  }
  if (missing.length > 0 && !alwaysPrint) {
    console.log('  Note: news/scripts/leaderboards still work; missing tools are needed for rendering/export.\n');
  } else if (alwaysPrint) {
    console.log('');
  }
}

async function main() {
  const major = Number.parseInt(process.versions.node.split('.')[0], 10);
  if (Number.isFinite(major) && major < 22) {
    console.error(`News2Frame requires Node.js >= 22 (current: ${process.version}).`);
    process.exit(1);
  }

  let values;
  try {
    ({ values } = parseArgs({
      allowPositionals: false,
      options: {
        port: { type: 'string', short: 'p' },
        host: { type: 'string', short: 'H' },
        'data-dir': { type: 'string' },
        'output-dir': { type: 'string' },
        env: { type: 'string' },
        check: { type: 'boolean', default: false },
        'skip-checks': { type: 'boolean', default: false },
        version: { type: 'boolean', short: 'v', default: false },
        help: { type: 'boolean', short: 'h', default: false },
      },
    }));
  } catch (err) {
    console.error(`Error: ${err.message}`);
    console.error('Run `news2frame --help` for usage.');
    process.exit(1);
  }

  if (values.help) {
    printHelp();
    return;
  }
  if (values.version) {
    console.log(readPackageVersion());
    return;
  }

  try {
    if (values.env) {
      loadEnvFileIfPresent(values.env, true);
    } else {
      loadEnvFileIfPresent(path.join(process.cwd(), '.env'), false);
    }
  } catch (err) {
    console.error(`Error: ${err.message}`);
    process.exit(1);
  }

  if (values.port) {
    const port = Number(values.port);
    if (!Number.isInteger(port) || port < 1 || port > 65535) {
      console.error(`Error: invalid --port value "${values.port}" (expected 1-65535).`);
      process.exit(1);
    }
    process.env.PORT = String(port);
  }
  if (values.host) process.env.HOST = values.host;

  // Keep CLI runs out of node_modules / npx cache directories unless explicitly configured.
  const homeBase = defaultHomeDir();
  if (values['data-dir']) {
    process.env.NEWS2FRAME_DATA_DIR = path.resolve(values['data-dir']);
  } else if (!process.env.NEWS2FRAME_DATA_DIR) {
    process.env.NEWS2FRAME_DATA_DIR = path.join(homeBase, 'data');
  }

  if (values['output-dir']) {
    process.env.NEWS2FRAME_OUTPUT_DIR = path.resolve(values['output-dir']);
  } else if (!process.env.NEWS2FRAME_OUTPUT_DIR) {
    process.env.NEWS2FRAME_OUTPUT_DIR = path.join(homeBase, 'output');
  }

  if (values.check || !values['skip-checks']) {
    const { resolveTool } = await import('../server/settings.js');
    const report = runPreflight(resolveTool);
    printPreflightReport(report, { alwaysPrint: values.check });
    if (values.check) {
      process.exit(report.missing.length === 0 ? 0 : 1);
    }
  }

  await import('../server/index.js');
}

main().catch((err) => {
  console.error(err?.stack || err?.message || String(err));
  process.exit(1);
});
