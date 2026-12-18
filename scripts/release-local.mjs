/**
 * Run a semantic-release dry run locally, the same way on macOS, Linux and Windows.
 *
 * Tokens are read from an optional `.env` file in the project root (gitignored,
 * see `.env.example`). Variables already set in the environment take precedence.
 *
 * Usage:
 *   npm run release:dry      # semantic-release --dry-run
 *   npm run release:debug    # same, plus this plugin's debug output
 *
 * With `--plugin-debug`, DEBUG=forgejo-semantic-release:* is added for the run.
 * The repository URL defaults to the `origin` remote (override with --repository-url).
 * Every other argument is passed through to semantic-release.
 */
import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';

const envFile = resolve('.env');
if (existsSync(envFile)) {
  process.loadEnvFile(envFile);
}

const args = process.argv.slice(2);
const pluginDebugIndex = args.indexOf('--plugin-debug');
if (pluginDebugIndex !== -1) {
  args.splice(pluginDebugIndex, 1);
  process.env.DEBUG = [process.env.DEBUG, 'forgejo-semantic-release:*'].filter(Boolean).join(',');
}

// semantic-release defaults to the HTTPS URL from package.json, which needs git credentials
// for HTTPS. Locally, use the URL of the `origin` remote (e.g. SSH) unless one was passed.
if (!args.some((arg) => arg === '-r' || arg.startsWith('--repository-url'))) {
  const origin = spawnSync('git', ['remote', 'get-url', 'origin'], { encoding: 'utf-8' });
  if (origin.status === 0 && origin.stdout.trim()) {
    args.push('--repository-url', origin.stdout.trim());
  }
}

const semanticRelease = resolve('node_modules/semantic-release/bin/semantic-release.js');
const result = spawnSync(process.execPath, [semanticRelease, '--dry-run', ...args], {
  stdio: 'inherit',
  env: process.env,
});

process.exit(result.status ?? 1);
