// Fails when server-only code leaks into the browser bundle (.output/public).
// Usage: `bun run check:bundle` (builds first) or `node scripts/check-bundle.mjs` (checks the last build).
// The patterns are OUR identifiers. Third-party SDK code (supabase-js ships `auth.admin`/`listUsers`
// and `createSignedUploadUrl` in the browser client) is expected and deliberately not matched.
import { readdirSync, readFileSync, existsSync } from "node:fs";
import { join } from "node:path";

export const FORBIDDEN = [
  "requireAdmin",
  "requireUser",
  "requirePermission",
  "getOptionalUser",
  "findTeamMember",
  "serviceClient",
  "adminClient",
  "asAdmin",
  "SUPABASE_SERVICE_ROLE_KEY",
  "DB_SERVICE_ROLE_KEY",
];

export function findLeaks(root = ".output/public") {
  if (!existsSync(root)) throw new Error(`${root} not found: run \`bun run build\` first`);
  const leaks = [];
  const walk = (dir) => {
    for (const e of readdirSync(dir, { withFileTypes: true })) {
      const p = join(dir, e.name);
      if (e.isDirectory()) walk(p);
      else if (/\.(js|mjs|css|html|map)$/.test(e.name)) {
        if (/\.server[-.]/.test(e.name)) leaks.push(`${p}: server-only chunk (.server module)`);
        const text = readFileSync(p, "utf8");
        for (const id of FORBIDDEN) if (text.includes(id)) leaks.push(`${p}: contains "${id}"`);
      }
    }
  };
  walk(root);
  return leaks;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const leaks = findLeaks();
  if (leaks.length) {
    console.error("Server-only code found in the browser bundle:\n" + leaks.join("\n"));
    process.exit(1);
  }
  console.log("bundle boundary OK: no server-only identifiers in .output/public");
}
