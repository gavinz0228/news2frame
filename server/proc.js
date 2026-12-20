import { spawn } from 'node:child_process';

const MAX_BUFFER = 12 * 1024 * 1024;

export function runCommand(bin, args, options = {}) {
  const { input, timeoutMs = 120000, cwd, env, onSpawn } = options;
  return new Promise((resolve, reject) => {
    let child;
    try {
      child = spawn(bin, args, {
        cwd,
        env: env ?? process.env,
        stdio: ['pipe', 'pipe', 'pipe'],
      });
    } catch (err) {
      reject(err);
      return;
    }
    onSpawn?.(child);

    let stdout = '';
    let stderr = '';
    let settled = false;
    let timer = null;

    if (timeoutMs > 0) {
      timer = setTimeout(() => {
        if (settled) return;
        settled = true;
        child.kill('SIGKILL');
        const err = new Error(`${bin} 超时（${Math.round(timeoutMs / 1000)} 秒）`);
        err.code = 'ETIMEDOUT';
        err.stdout = stdout;
        err.stderr = stderr;
        reject(err);
      }, timeoutMs);
    }

    const trim = (text) => {
      if (text.length <= MAX_BUFFER) return text;
      return text.slice(text.length - MAX_BUFFER);
    };

    child.stdout.on('data', (chunk) => {
      stdout = trim(stdout + chunk.toString('utf8'));
    });
    child.stderr.on('data', (chunk) => {
      stderr = trim(stderr + chunk.toString('utf8'));
    });

    child.on('error', (err) => {
      if (settled) return;
      settled = true;
      if (timer) clearTimeout(timer);
      reject(new Error(`无法启动 ${bin}: ${err.message}`));
    });

    child.on('close', (code, signal) => {
      if (settled) return;
      settled = true;
      if (timer) clearTimeout(timer);
      if (code === 0) {
        resolve({ stdout, stderr });
        return;
      }
      const tail = (stderr || stdout || '').trim().split('\n').slice(-8).join('\n');
      const err = new Error(`${bin} 退出码 ${code ?? signal}${tail ? `：${tail}` : ''}`);
      err.code = code;
      err.stdout = stdout;
      err.stderr = stderr;
      reject(err);
    });

    if (input !== undefined && input !== null) {
      child.stdin.write(input);
    }
    child.stdin.end();
  });
}
