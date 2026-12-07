import Link from "next/link";
import { deleteTrip } from "../../actions";
import { adminData } from "../../data";
import { Badge, PageTitle, Panel, Table, btn, mb } from "../../kit";
import { ConfirmSubmit } from "../../ui";

export default async function Trips() {
  const { trips, members, used } = await adminData();
  return (
    <>
      <PageTitle title="Trips" text="Open a trip to change its members, schedule and expenses." />
      <Panel>
        <Table head={["Trip", "Starts", "Members", "Files", "Status", "Actions"]} empty={!trips.length}>
          {trips.map((t) => (
            <tr key={t.id}>
              <td className="font-medium">{t.name}</td>
              <td className="whitespace-nowrap">{t.start_date}</td>
              <td className="tabular-nums">{members.filter((m) => m.trip_id === t.id).length}</td>
              <td className="whitespace-nowrap tabular-nums">{mb(used(t.id))}</td>
              <td>
                <Badge tone={t.ended_at ? "plain" : "dark"}>{t.ended_at ? "Ended" : "Active"}</Badge>
              </td>
              <td>
                <div className="flex gap-2">
                  <Link href={`/admin/trips/${t.id}`} className={btn}>
                    Open
                  </Link>
                  <ConfirmSubmit action={deleteTrip} fields={{ id: t.id }} label="Delete" question={`Delete ${t.name} and everything in it?`} />
                </div>
              </td>
            </tr>
          ))}
        </Table>
      </Panel>
    </>
  );
}
