// TESTING ONLY. Prints a fresh login code for a test account, so testing needs no inbox.
// Usage: node --env-file=.env scripts/dev-login-code.mjs someone+test1@example.com
// Needs the service-role key from .env. Only run it on your own computer.
import { createClient } from "@supabase/supabase-js";

const email = process.argv[2];
if (!email?.includes("+test")) {
  console.error('Give a test address containing "+test", for example name+test1@example.com');
  process.exit(1);
}
const db = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false } });
const { data, error } = await db.auth.admin.generateLink({ type: "magiclink", email });
if (error) {
  console.error(error.message);
  process.exit(1);
}
console.log(data.properties.email_otp);
