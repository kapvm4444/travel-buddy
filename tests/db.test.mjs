// Runs the real migration in an in-memory Postgres (PGlite) with Supabase's auth/storage stubbed,
// then checks the security rules and money invariants. Run: npm test
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";

const STUB = `
create role anon nologin; create role authenticated nologin; create role service_role nologin bypassrls;
create schema auth; create schema storage;
create table auth.users (id uuid primary key, email text, phone text, email_confirmed_at timestamptz, phone_confirmed_at timestamptz);
create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('test.uid', true), '')::uuid $$;
create table storage.buckets (id text primary key, name text, public boolean, file_size_limit bigint);
create table storage.objects (id serial, bucket_id text, name text);
alter table storage.objects enable row level security;
create function storage.foldername(name text) returns text[] language sql immutable as $$ select string_to_array(name, '/') $$;
grant usage on schema public, auth, storage to anon, authenticated;
grant usage on schema public, auth, storage to service_role;
`;

const A = "00000000-0000-0000-0000-00000000000a";
const B = "00000000-0000-0000-0000-00000000000b";
const C = "00000000-0000-0000-0000-00000000000c";

test("schema: security rules and money invariants", async () => {
  const db = new PGlite();
  await db.exec(STUB);
  const dir = new URL("../supabase/migrations/", import.meta.url);
  for (const f of readdirSync(dir).sort()) await db.exec(readFileSync(new URL(f, dir), "utf8"));

  const as = async (uid, sql, params) => {
    await db.exec(`reset role; select set_config('test.uid','${uid}',false); set role authenticated;`);
    try { return (await db.query(sql, params)).rows; } finally { await db.exec("reset role"); }
  };
  const user = (id, email, phone) =>
    db.query("insert into auth.users values ($1,$2,$3,now(),now())", [id, email, phone]);

  await user(A, "a@x.in", null);
  await user(C, "c@x.in", null);

  const [{ t }] = await as(A, "select create_trip('Goa','2026-12-17','2026-12-28') as t");
  // inviting B by email does not add B yet
  await as(A, "select invite_member($1, ' B@x.in ')", [t]);

  // the admin panel's service role must be able to read, signed-out visitors must not
  await db.exec("set role service_role");
  assert.equal((await db.query("select * from trips")).rows.length, 1);
  await db.exec("reset role; set role anon");
  await assert.rejects(db.query("select * from trips"), /permission denied/);
  await assert.rejects(db.query("select * from search_people('abc')"), /permission denied/);
  await db.query("select mask_phone(null)");
  await db.exec("reset role");

  // B signs in later: the invitation waits in B's inbox, B is not in the trip until accepting
  await user(B, "b@x.in", null);
  assert.equal((await as(B, "select * from trip_people($1)", [t])).length, 0);
  const inbox = await as(B, "select * from my_invites()");
  assert.equal(inbox.length, 1);
  assert.equal(inbox[0].trip_name, "Goa");
  assert.equal((await as(C, "select * from my_invites()")).length, 0);
  await assert.rejects(as(C, "select respond_invite($1, true)", [inbox[0].id]));
  assert.equal((await as(A, "select * from trip_pending($1)", [t])).length, 1);
  await as(B, "select respond_invite($1, true)", [inbox[0].id]);
  assert.equal((await as(B, "select * from my_invites()")).length, 0);
  const people = await as(B, "select * from trip_people($1)", [t]);
  assert.equal(people.length, 2);
  const bm = people.find((p) => p.user_id === B).id;
  const am = people.find((p) => p.user_id === A).id;

  // declining removes the invitation and adds nobody
  await as(A, "select invite_member($1, 'c@x.in')", [t]);
  const [ci] = await as(C, "select * from my_invites()");
  await as(C, "select respond_invite($1, false)", [ci.id]);
  assert.equal((await as(C, "select * from trip_people($1)", [t])).length, 0);
  await assert.rejects(as(A, "select invite_member($1, 'b@x.in')", [t]), /already/);

  // outsider sees nothing and cannot write
  assert.equal((await as(C, "select * from trips")).length, 0);
  assert.equal((await as(C, "select * from trip_people($1)", [t])).length, 0);
  await assert.rejects(as(C, "insert into schedule_items (trip_id,date,start_time,title) values ($1,'2026-12-17','10:00','x')", [t]));
  await assert.rejects(as(C, "select invite_member($1, 'c@x.in')", [t]));
  await assert.rejects(as(C, "select * from trip_invites"), /permission denied/);

  // raw phone numbers and block flag are protected
  await assert.rejects(as(A, "select phone from trip_members"));
  await assert.rejects(as(A, "update profiles set blocked = false"));
  assert.equal((await as(A, "select * from profiles")).length, 1);

  // search finds people by name or email
  assert.equal((await as(A, "select * from search_people('b@x')")).length, 1);

  // expense split must add up, payer is the caller
  const save = (uid, amount, splits) => as(uid,
    "select save_expense($1,null,'Dinner',$2,'2026-12-17','equal',null,null,$3::jsonb) as e",
    [t, amount, JSON.stringify(splits)]);
  await assert.rejects(save(A, 100, [{ member_id: am, share_paise: 99 }]), /add up/);
  const [{ e }] = await save(A, 100, [{ member_id: am, share_paise: 50 }, { member_id: bm, share_paise: 50 }]);
  assert.equal((await as(A, "select paid_by from expenses where id=$1", [e]))[0].paid_by, am);

  // A can add an expense on behalf of B: B is the payer, A is recorded as the one who added it
  const [{ e: e2 }] = await as(A, "select save_expense($1,null,'Taxi',200,'2026-12-17','equal',null,null,$2::jsonb,$3) as e",
    [t, JSON.stringify([{ member_id: am, share_paise: 200 }]), bm]);
  const [row] = await as(A, "select paid_by, created_by from expenses where id=$1", [e2]);
  assert.equal(row.paid_by, bm);
  assert.equal(row.created_by, A);
  await assert.rejects(as(A, "select save_expense($1,null,'x',1,'2026-12-17','equal',null,null,$2::jsonb,$3)",
    [t, JSON.stringify([{ member_id: am, share_paise: 1 }]), "00000000-0000-0000-0000-0000000000ff"]), /bad payer/);
  await as(A, "delete from expenses where id=$1", [e2]);
  await assert.rejects(as(A, "update expenses set amount_paise = 1"));

  // member with a balance cannot be removed
  await assert.rejects(as(A, "select remove_member($1)", [bm]), /balance/);

  // only creator can end / delete; ended trip is read-only
  await assert.rejects(as(B, "select end_trip($1)", [t]));
  assert.equal((await as(B, "delete from trips returning id")).length, 0);
  await as(A, "select end_trip($1)", [t]);
  await assert.rejects(save(B, 10, [{ member_id: am, share_paise: 10 }]));
  assert.equal((await as(B, "delete from expenses returning id")).length, 0);
  await db.query("insert into trip_files (trip_id, storage_path, name, size_bytes) values ($1::uuid, $1::text || '/a.pdf', 'a.pdf', 1)", [t]);
  assert.equal((await as(B, "delete from trip_files returning id")).length, 0);
  assert.equal((await as(A, "delete from trip_files returning id")).length, 1);
  await as(A, "select reopen_trip($1)", [t]);

  // a file label can be changed by members, nothing else of the file can
  await db.query("insert into trip_files (trip_id, storage_path, name, size_bytes) values ($1::uuid, $1::text || '/b.pdf', 'b.pdf', 1)", [t]);
  assert.equal((await as(B, "update trip_files set label = 'Ticket' returning label"))[0].label, "Ticket");
  assert.equal((await as(C, "update trip_files set label = 'x' returning id")).length, 0);
  await assert.rejects(as(A, "update trip_files set name = 'x'"), /permission denied/);
  assert.equal((await as(B, "update trip_files set label = repeat('a', 256) returning id")).length, 1);
  await assert.rejects(as(B, "update trip_files set label = repeat('a', 257)"), /trip_files_label_check/);
  // members can arrange files; a new file gets a place on its own
  assert.equal((await as(B, "update trip_files set position = position - 1 where position < 0 returning id")).length, 1);
  assert.equal((await as(C, "update trip_files set position = 0 returning id")).length, 0);

  // packing list is private
  await as(A, "insert into packing_items (trip_id, text) values ($1,'Charger')", [t]);
  assert.equal((await as(B, "select * from packing_items")).length, 0);
  const [{ id: sec }] = await as(A, "insert into packing_sections (trip_id, name) values ($1,'Tech') returning id", [t]);
  await as(A, "update packing_items set section_id = $1, qty = 2", [sec]);
  assert.equal((await as(B, "select * from packing_sections")).length, 0);
  // B cannot hang an item on A's section
  await assert.rejects(as(B, "insert into packing_items (trip_id, text, section_id) values ($1,'x',$2)", [t, sec]), /foreign key/);
  await assert.rejects(as(A, "update packing_items set qty = 0"), /check/);
  // deleting a section keeps its items
  await as(A, "delete from packing_sections where id = $1", [sec]);
  assert.deepEqual(await as(A, "select section_id, qty from packing_items"), [{ section_id: null, qty: 2 }]);

  // deleting a user and then the whole trip (with money history) works
  await db.query("delete from auth.users where id = $1", [C]);
  assert.equal((await as(A, "delete from trips where id = $1 returning id", [t])).length, 1);
  assert.equal((await db.query("select * from expense_splits")).rows.length, 0);
  await as(A, "select create_trip('Again','2026-12-17')");
  await db.query("insert into trip_members (trip_id,user_id) select id,$1 from trips", [B]);

  // blocked user loses access
  await db.query("update profiles set blocked = true where id = $1", [B]);
  assert.equal((await as(B, "select * from trips")).length, 0);
});
