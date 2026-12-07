import { deleteUser, renameUser, setBlocked } from "../../actions";
import { adminData } from "../../data";
import { Badge, PageTitle, Panel, Table, btn, input } from "../../kit";
import { ConfirmSubmit } from "../../ui";

export default async function Users() {
  const { users, members } = await adminData();
  return (
    <>
      <PageTitle title="Users" text={`${users.length} accounts`} />
      <Panel>
        <Table head={["Name", "Email", "Trips", "Last sign in", "Status", "Actions"]} empty={!users.length}>
          {users.map((u) => {
            const who = u.name || u.email || "user";
            return (
              <tr key={u.id}>
                <td>
                  <form action={renameUser} className="flex gap-2">
                    <input type="hidden" name="id" value={u.id} />
                    <input name="name" defaultValue={u.name} aria-label={`Name of ${who}`} className={`${input} w-40`} />
                    <button className={btn}>Save</button>
                  </form>
                </td>
                <td className="break-all">{u.email}</td>
                <td className="tabular-nums">{members.filter((m) => m.user_id === u.id).length}</td>
                <td className="whitespace-nowrap">{u.last_login_at ? new Date(u.last_login_at).toLocaleDateString("en-IN", { timeZone: "Asia/Kolkata", day: "numeric", month: "short", year: "numeric" }) : "Never"}</td>
                <td>
                  <Badge tone={u.blocked ? "red" : "plain"}>{u.blocked ? "Blocked" : "Active"}</Badge>
                </td>
                <td>
                  <div className="flex gap-2">
                    <ConfirmSubmit action={setBlocked} fields={{ id: u.id, blocked: String(!u.blocked) }} label={u.blocked ? "Unblock" : "Block"} question={`${u.blocked ? "Unblock" : "Block"} ${who}?`} />
                    <ConfirmSubmit action={deleteUser} fields={{ id: u.id }} label="Delete" question={`Delete ${who}? Cannot be undone.`} />
                  </div>
                </td>
              </tr>
            );
          })}
        </Table>
      </Panel>
    </>
  );
}
