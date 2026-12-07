// Usage: npm run admin:hash   (type the admin password; paste the output into .env.local)
import { randomBytes, scryptSync } from "node:crypto";
import { createInterface } from "node:readline/promises";

const rl = createInterface({ input: process.stdin, output: process.stdout });
const password = await rl.question("New admin password: ");
rl.close();
if (password.length < 10) {
  console.error("Use at least 10 characters.");
  process.exit(1);
}
const salt = randomBytes(16).toString("hex");
console.log(`\nADMIN_PASSWORD_HASH=${salt}:${scryptSync(password, salt, 64).toString("hex")}`);
console.log(`ADMIN_SESSION_SECRET=${randomBytes(32).toString("hex")}`);
