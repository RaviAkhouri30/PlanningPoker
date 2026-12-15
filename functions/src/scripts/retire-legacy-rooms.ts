import { initializeApp } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
import { deleteLegacyRooms, retireOptions } from '../lib/legacy-rooms.js';

/**
 * One-off: retires the rooms from before 1.14.2 (ADR-0017). Run by the owner, with their
 * application-default credentials, only with their explicit OK for the live project:
 *
 *   npm --prefix functions run retire:legacy -- --project <id>         # count only
 *   npm --prefix functions run retire:legacy -- --project <id> --yes   # delete
 *
 * An entry point like index.ts; it subscribes once, as the view layer does.
 */

/** `process.argv` starts with node and the script's path. */
const FIRST_ARGUMENT = 2;

const options = retireOptions(process.argv.slice(FIRST_ARGUMENT));
if (options.project === null) {
  process.stderr.write('Name the project: --project <id>. Add --yes to delete.\n');
  process.exitCode = 1;
} else {
  initializeApp({ projectId: options.project });
  let failures = 0;
  deleteLegacyRooms(getFirestore(), !options.apply, (context, error) => {
    failures += 1;
    process.stderr.write(`${context}: ${String(error)}\n`);
  }).subscribe({
    next: (found) => {
      const verb = options.apply ? 'Deleted' : 'Would delete (dry run; add --yes)';
      process.stdout.write(
        `${verb} ${String(found)} legacy rooms in ${String(options.project)}.\n`,
      );
      process.exitCode = failures === 0 ? 0 : 1;
    },
    error: (error: unknown) => {
      process.stderr.write(`Could not read the rooms: ${String(error)}\n`);
      process.exitCode = 1;
    },
  });
}
