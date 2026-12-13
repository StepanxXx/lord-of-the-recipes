import { copyFileSync, existsSync } from 'node:fs';

const files = [['.env.template', '.env']];

for (const [from, to] of files) {
  if (existsSync(to)) {
    console.log(`skip: ${to} already exists`);
  } else {
    copyFileSync(from, to);
    console.log(`created: ${to}`);
  }
}
