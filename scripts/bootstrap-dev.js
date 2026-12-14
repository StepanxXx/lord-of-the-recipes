import { spawn } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { copyFileSync, existsSync, readFileSync, writeFileSync } from 'node:fs';
import { parse } from 'dotenv';
import pg from 'pg';

const { Client } = pg;
const ENV_PATH = '.env';
const ENV_TEMPLATE_PATH = '.env.template';
const LOCAL_DATABASE_HOSTS = new Set(['localhost', '127.0.0.1', '::1']);
const npmCommand = process.platform === 'win32' ? 'npm.cmd' : 'npm';
const shouldStartServer = !process.argv.includes('--no-start');

const writeLine = message => process.stdout.write(`${message}\n`);

const run = (command, args, options = {}) =>
  new Promise((resolve, reject) => {
    const child = spawn(command, args, {
      stdio: 'inherit',
      ...options,
    });

    child.on('error', reject);
    child.on('exit', (code, signal) => {
      if (signal) {
        reject(new Error(`${command} stopped by ${signal}`));
        return;
      }

      if (code !== 0) {
        reject(new Error(`${command} exited with code ${code}`));
        return;
      }

      resolve();
    });
  });

const setEnvironmentValue = (source, key, value) => {
  const line = `${key}=${value}`;
  const matcher = new RegExp(`^${key}=.*$`, 'm');

  if (matcher.test(source)) {
    return source.replace(matcher, line);
  }

  return `${source.trimEnd()}\n${line}\n`;
};

const readConfiguration = () => parse(readFileSync(ENV_PATH));

const requireLocalDatabaseUrl = (value, variableName, requireTestName = false) => {
  if (!value) {
    throw new Error(`${variableName} is missing in .env`);
  }

  const url = new URL(value);
  if (!['postgres:', 'postgresql:'].includes(url.protocol)) {
    throw new Error(`${variableName} must be a PostgreSQL URL`);
  }

  if (!LOCAL_DATABASE_HOSTS.has(url.hostname)) {
    throw new Error(`${variableName} must point to a local database during dev bootstrap`);
  }

  const databaseName = decodeURIComponent(url.pathname.slice(1));
  if (!/^[a-zA-Z0-9_-]+$/.test(databaseName)) {
    throw new Error(`${variableName} contains an unsafe database name`);
  }

  if (requireTestName && !/(^|[-_])test($|[-_])/i.test(databaseName)) {
    throw new Error(`${variableName} database name must contain "test" as a separate segment`);
  }

  return { url, databaseName };
};

const createTestDatabase = async (developmentUrl, testDatabaseName) => {
  const client = new Client({ connectionString: developmentUrl.toString() });
  await client.connect();

  try {
    const existing = await client.query('SELECT 1 FROM pg_database WHERE datname = $1', [
      testDatabaseName,
    ]);

    if (existing.rowCount) {
      writeLine(`✓ test database ${testDatabaseName} already exists`);
      return;
    }

    await client.query(`CREATE DATABASE "${testDatabaseName}"`);
    writeLine(`✓ created test database ${testDatabaseName}`);
  } finally {
    await client.end();
  }
};

const runNpmScript = (script, environment) =>
  run(npmCommand, ['run', script], {
    env: { ...process.env, ...environment },
  });

const bootstrap = async () => {
  if (!existsSync(ENV_PATH)) {
    copyFileSync(ENV_TEMPLATE_PATH, ENV_PATH);
    writeLine('✓ created .env from .env.template');
  }

  let source = readFileSync(ENV_PATH, 'utf8');
  let configuration = parse(source);
  let configurationChanged = false;

  if (!configuration.JWT_ACCESS_SECRET || configuration.JWT_ACCESS_SECRET.length < 32) {
    source = setEnvironmentValue(source, 'JWT_ACCESS_SECRET', randomBytes(32).toString('hex'));
    configurationChanged = true;
  }

  if (
    !configuration.JWT_REFRESH_SECRET ||
    configuration.JWT_REFRESH_SECRET.length < 32 ||
    configuration.JWT_REFRESH_SECRET === configuration.JWT_ACCESS_SECRET
  ) {
    source = setEnvironmentValue(source, 'JWT_REFRESH_SECRET', randomBytes(32).toString('hex'));
    configurationChanged = true;
  }

  if (!configuration.TEST_DATABASE_URL && configuration.DATABASE_URL) {
    const developmentUrl = new URL(configuration.DATABASE_URL);
    const developmentDatabaseName = decodeURIComponent(developmentUrl.pathname.slice(1));
    developmentUrl.pathname = `/${developmentDatabaseName}_test`;
    source = setEnvironmentValue(source, 'TEST_DATABASE_URL', developmentUrl.toString());
    configurationChanged = true;
  }

  if (configurationChanged) {
    writeFileSync(ENV_PATH, source);
    configuration = readConfiguration();
    writeLine('✓ generated missing local configuration');
  }

  const missingCloudinary = [
    'CLOUDINARY_CLOUD_NAME',
    'CLOUDINARY_API_KEY',
    'CLOUDINARY_API_SECRET',
  ].filter(key => !configuration[key]);

  if (missingCloudinary.length) {
    throw new Error(
      `Fill these Cloudinary values in .env and run the command again: ${missingCloudinary.join(', ')}`,
    );
  }

  if (configuration.NODE_ENV && configuration.NODE_ENV !== 'development') {
    throw new Error('dev bootstrap requires NODE_ENV=development');
  }

  const development = requireLocalDatabaseUrl(configuration.DATABASE_URL, 'DATABASE_URL');
  const test = requireLocalDatabaseUrl(configuration.TEST_DATABASE_URL, 'TEST_DATABASE_URL', true);

  if (development.databaseName === test.databaseName) {
    throw new Error('DATABASE_URL and TEST_DATABASE_URL must use different databases');
  }

  await runNpmScript('db:up', configuration);
  await runNpmScript('prisma:deploy', {
    ...configuration,
    DATABASE_URL: development.url.toString(),
  });
  await runNpmScript('db:seed', { ...configuration, DATABASE_URL: development.url.toString() });

  await createTestDatabase(development.url, test.databaseName);
  await runNpmScript('prisma:deploy', { ...configuration, DATABASE_URL: test.url.toString() });
  await runNpmScript('db:seed', { ...configuration, DATABASE_URL: test.url.toString() });
  await runNpmScript('test', configuration);

  writeLine('✓ development and test environments are ready');

  if (shouldStartServer) {
    await runNpmScript('dev', configuration);
  }
};

bootstrap().catch(error => {
  process.stderr.write(`\nBootstrap failed: ${error.message}\n`);
  process.exitCode = 1;
});
