import { spawn } from 'node:child_process';
import { appendFileSync } from 'node:fs';

const chunks = [];
const child = spawn('pnpm install --frozen-lockfile', {
  shell: true,
  env: process.env,
  stdio: ['inherit', 'pipe', 'pipe'],
});

for (const stream of [child.stdout, child.stderr]) {
  stream.setEncoding('utf8');
  stream.on('data', (chunk) => {
    chunks.push(chunk);
    process.stdout.write(chunk);
  });
}

child.on('error', (error) => {
  console.error(error);
  process.exit(1);
});

child.on('close', (code) => {
  if (code === 0) {
    process.exit(0);
  }

  const output = chunks.join('').trim();
  const tail = output.split('\n').slice(-30).join('\n');

  if (process.env.GITHUB_STEP_SUMMARY) {
    appendFileSync(
      process.env.GITHUB_STEP_SUMMARY,
      `### pnpm install failed\n\n\`\`\`\n${tail}\n\`\`\`\n`,
    );
  }

  const errorLine = output.split('\n').find((line) => line.includes('ERR_')) ?? `exit ${code}`;
  const message = errorLine.replace(/%/g, '%25').replace(/\r/g, '').replace(/\n/g, '%0A');

  console.log(`::error title=pnpm install failed::${message}`);
  process.exit(code ?? 1);
});
