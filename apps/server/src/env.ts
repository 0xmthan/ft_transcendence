// variables already set in the environment (by Docker) take priority
import { existsSync, readFileSync } from 'node:fs';
import { parse } from 'dotenv';
import { expand } from 'dotenv-expand';

const file = new URL('../../../.env', import.meta.url);
if (existsSync(file)) {
  expand({ parsed: parse(readFileSync(file, 'utf8')) });
}
