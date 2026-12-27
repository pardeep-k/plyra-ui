/* Formats generated files, so a repository-wide Prettier check passes. */
import { readFileSync, writeFileSync } from 'node:fs';
import { format, resolveConfig } from 'prettier';

export async function formatWrites(files) {
  await Promise.all(
    files.map(async (file) =>
      writeFileSync(
        file,
        await format(readFileSync(file, 'utf8'), {
          ...(await resolveConfig(file)),
          filepath: file,
        }),
      ),
    ),
  );
}
