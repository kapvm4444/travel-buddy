export type Lang = "en" | "gu";
export type Profile = {
  id: string; email: string | null; name: string; language: Lang;
  avatar_seed: string; avatar_path: string | null; blocked: boolean;
  last_login_at: string | null; created_at: string;
};
export type Trip = {
  id: string; name: string; start_date: string; end_date: string | null; invite_code: string;
  ended_at: string | null; created_by: string | null; updated_by: string | null; updated_at: string;
};
export type Person = {
  id: string; user_id: string | null; name: string; email: string | null;
  avatar_seed: string; avatar_path: string | null; removed: boolean;
};
export const PLAN_CATEGORIES = ["travel", "stay", "food", "sightseeing", "shopping", "other"] as const;
export type Category = (typeof PLAN_CATEGORIES)[number];
export type Plan = {
  id: string; trip_id: string; date: string; start_time: string; end_time: string | null; title: string;
  category: Category | null; place_name: string | null; lat: number | null; lng: number | null;
  notes: string | null; attachments?: Attachment[] | null; updated_by: string | null; updated_at: string;
};
/** A file from the Files section, tagged on a plan with a note on what it is for (D-075). */
export type Attachment = { file_id: string; label: string };
export const EXPENSE_CATEGORIES = ["food", "transport", "stay", "tickets", "shopping", "other"] as const;
export type ExpenseCategory = (typeof EXPENSE_CATEGORIES)[number];
export type Expense = {
  id: string; trip_id: string; title: string; amount_paise: number; paid_by: string; spent_on: string | null;
  split_type: "equal" | "exact"; category: ExpenseCategory | null; bill_file_id: string | null;
  created_by: string | null; updated_by: string | null; updated_at: string;
};
export type Split = { expense_id: string; member_id: string; share_paise: number };
export type Settlement = {
  id: string; trip_id: string; from_member: string; to_member: string; amount_paise: number;
  paid_on: string; note: string | null; updated_by: string | null;
};
export type TripFile = {
  id: string; trip_id: string; storage_path: string; name: string; size_bytes: number; mime: string | null;
  uploaded_by: string | null; created_at: string; label: string | null; position: number;
};
export type PackingItem = { id: string; trip_id: string; text: string; packed: boolean; position: number; qty: number | null; section_id: string | null };
export type PackingSection = { id: string; trip_id: string; name: string; position: number };
export type Invite = { id: string; trip_id: string; trip_name: string; start_date: string; invited_by_name: string | null; created_at: string };
