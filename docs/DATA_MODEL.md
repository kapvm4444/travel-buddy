# Data Model (Supabase Postgres)

Installed schema (`0001_init.sql`, `0002`, `0003_grants.sql`, `0004_invites_and_payer.sql`). **Every new table or function needs explicit grants** (see 0003). Differences from the notes below: no `trips.emoji`; members have `removed_at` (soft remove); other members are read through `trip_people()`; creator may delete files after End Trip. Change it via a new file in `supabase/migrations/` **and** update this doc.

Conventions: `id uuid pk default gen_random_uuid()`, `created_at timestamptz default now()`, money in **integer paise** (`bigint`), "last edited by" = `updated_by` + `updated_at`.

## Tables

### profiles
| column | type | notes |
|---|---|---|
| id | uuid pk | = `auth.users.id` |
| email | text unique, nullable | lowercased |
| phone | text unique, nullable | **Unused since D-064** (phone login removed); column kept so no migration is needed. Never selectable by other users |
| name | text | display name |
| language | text | `'en'` \| `'gu'`, default `'en'` |
| avatar_seed | text not null | random string → DiceBear avatar. Reshuffle = new random value |
| avatar_path | text | uploaded photo in `avatars` bucket; null = use DiceBear |
| blocked | bool | default false; admin sets |
| last_login_at | timestamptz | |

### trips
| column | type | notes |
|---|---|---|
| id | uuid pk | |
| name | text not null | |
| emoji | text | optional |
| start_date | date not null | Day 1 |
| end_date | date | |
| invite_code | text unique | random; reset = new value |
| created_by | uuid → profiles | creator; can delete trip / files / end / reopen |
| ended_at | timestamptz | null = active. Set by "End Trip"; null again on "Reopen" |
| ended_by | uuid | |
| created_at, updated_at, updated_by | | |

### trip_members
| column | type | notes |
|---|---|---|
| id | uuid pk | used in expenses |
| trip_id | uuid → trips (cascade) | |
| email | text, nullable | lowercased |
| phone | text, nullable | E.164. Check: `email is not null or phone is not null` |
| user_id | uuid → profiles, nullable | null only on old rows from before D-065; new people always join through an invitation |
| display_name | text | fallback name when there is no profile name |
| avatar_seed | text | random DiceBear seed (members with a profile use the profile avatar) |
| added_by | uuid | |
| unique(trip_id, email), unique(trip_id, phone) | | partial unique indexes where not null |

### schedule_items
| column | type | notes |
|---|---|---|
| id, trip_id | | |
| date | date not null | |
| start_time | time not null | |
| end_time | time | optional |
| title | text not null | |
| category | text | `travel\|stay\|food\|sightseeing\|shopping\|other` |
| place_name | text | |
| lat, lng | double precision | both null or both set |
| notes | text | |
| attachments | jsonb not null default `[]` | migration 0005 (D-075): `[{ "file_id": uuid, "label": text }]`, max 20. Points at `trip_files`; a deleted file just stops showing |
| created_by, updated_by, updated_at | | |

### expenses
| column | type | notes |
|---|---|---|
| id, trip_id | | |
| title | text not null | required |
| amount_paise | bigint not null, > 0 | |
| paid_by | uuid → trip_members | |
| spent_on | date, nullable | default today; null = general expense with no date (migration 0006, D-079) |
| split_type | text | `equal\|exact` |
| category | text | optional: `food\|transport\|stay\|tickets\|shopping\|other` |
| bill_file_id | uuid → trip_files, set null on delete | optional |
| created_by, updated_by, updated_at | | |

### expense_splits
| column | type | notes |
|---|---|---|
| expense_id | uuid → expenses (cascade) | |
| member_id | uuid → trip_members | |
| share_paise | bigint not null ≥ 0 | |
| pk(expense_id, member_id) | | |

Invariant: `SUM(share_paise) = expenses.amount_paise`. Enforce by writing expense + splits in **one RPC (SQL function)** that validates the sum.

### settlements
| column | type | notes |
|---|---|---|
| id, trip_id | | |
| from_member, to_member | uuid → trip_members | from ≠ to |
| amount_paise | bigint > 0 | |
| paid_on | date | |
| note | text | "UPI", "cash" |
| created_by, updated_by, updated_at | | |

### packing_items
| column | type | notes |
|---|---|---|
| id, trip_id | | |
| owner_id | uuid → profiles | personal list |
| text | text not null | |
| packed | bool default false | |
| position | double | ordering |
| qty | int, null | 1 to 999, null = no quantity |
| section_id | uuid → packing_sections, null | null = "Other"; set null when the section is deleted. Key includes trip_id and owner_id, so it can only be one's own section of the same trip |

### packing_sections
| column | type | notes |
|---|---|---|
| id, trip_id | | |
| owner_id | uuid → profiles | personal |
| name | text, 1 to 40 | |
| position | double | order of creation |

### trip_files
| column | type | notes |
|---|---|---|
| id, trip_id | | |
| storage_path | text | `{trip_id}/{uuid}-{name}` |
| name | text | original filename |
| size_bytes | bigint | |
| mime | text | |
| uploaded_by | uuid | |
| label | text, null, up to 256 | name chosen by members; members may update it (open trips) |
| position | double precision, default minus the upload time | shared order, smaller first; members may update it |

## RLS (summary)

Helper: `is_trip_member(trip_id)` = exists row in `trip_members` with `user_id = auth.uid()`.

| table | select | insert/update/delete |
|---|---|---|
| profiles | **self only** for the raw table. Others are read via the `people` view / `search_people()` RPC, which returns id, name, email, avatar and **masked phone** only. Column-level privacy: a plain RLS select would leak the full phone through the API even if the UI masks it | self only (name, language, avatar). Email/phone change only through Supabase auth verification. `blocked` not user-editable |
| trips | members | insert: any logged-in user (creator auto-added as member); update: members; **delete: `created_by = auth.uid()`** |
| trip_members | members of that trip | members (remove blocked if balance ≠ 0 — checked in app/RPC) |
| schedule_items, expenses, expense_splits, settlements, trip_files | members | members |
| packing_items, packing_sections | `owner_id = auth.uid()` | same |
| storage `trip-files` bucket | object path's first folder is a trip the user belongs to | same; bulk delete via server action checking creator |

| storage `avatars` bucket | any logged-in user (small public-ish images) | own folder `avatars/{user_id}/` only |

**Ended trips:** insert/update/delete policies on trip child tables also require `trip_is_active(trip_id)` (`ended_at is null`). Only the creator can set or clear `ended_at` (RPC `end_trip` / `reopen_trip`). Admin bypasses this via the service role.
**Payer:** `save_expense(..., p_paid_by)`: null = the caller's own member row; otherwise any active member of the same trip (else `bad payer`). `expenses.created_by` always records who typed it in (D-066).

Blocked users: policies also require `not blocked` for `auth.uid()`.
Admin uses service role → bypasses RLS (server only).

## Triggers / functions

- `on auth.users insert` → create `profiles` row.
- On login (or profile create / email or phone verified) → `update trip_members set user_id = :uid where user_id is null and (email = :email or phone = :phone)`.
- Sync `profiles.email` / `profiles.phone` from `auth.users` when they change (trigger on `auth.users` update).
- `search_people(q)` → name/email match, id + name + email + avatar only. Limit 10.
- `create_trip(...)` → insert trip + creator membership atomically.
- `save_expense(expense, splits[])` → upsert expense, replace splits, validate sum.
- `updated_at` trigger on editable tables.


## `trip_invites` (migration 0004, D-065)
| column | type | notes |
|---|---|---|
| id | uuid pk | |
| trip_id | uuid → trips, cascade | |
| email | text | lowercase; unique with trip_id |
| invited_by | uuid → profiles | default `auth.uid()` |
| created_at | timestamptz | |

RLS on, **no policies, no grants for the browser**: everything goes through functions. `invite_member(trip, email)`, `my_invites()` (invites for my profile email on open trips), `trip_pending(trip)`, `respond_invite(invite, accept)` (accept adds me to `trip_members`, either answer deletes the invite), `cancel_invite(invite)`. `add_member` was dropped; `trip_people` and `search_people` no longer return a phone.
