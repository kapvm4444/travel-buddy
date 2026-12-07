import Link from "next/link";
import { adminData } from "../data";
import { Badge, PageTitle, Panel, Stat, Table, mb } from "../kit";

export default async function Dashboard() {
  const { users, trips, members, files, used } = await adminData();
  const name = (id: string | null) => users.find((u) => u.id === id)?.name || "—";
  return (
    <>
      <PageTitle title="Dashboard" text="What is happening in the app." />
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Stat label="Users" value={users.length} hint={`${users.filter((u) => u.blocked).length} blocked`} />
        <Stat label="Trips" value={trips.length} hint={`${trips.filter((t) => !t.ended_at).length} active`} />
        <Stat label="Files" value={files.length} />
        <Stat label="Storage used" value={mb(used())} hint="of 1024 MB free" />
      </div>
      <Panel title="Recent trips">
        <Table head={["Trip", "Starts", "Created by", "Members", "Status"]} empty={!trips.length}>
          {trips.slice(0, 5).map((t) => (
            <tr key={t.id}>
              <td>
                <Link href={`/admin/trips/${t.id}`} className="font-medium hover:underline">
                  {t.name}
                </Link>
              </td>
              <td className="whitespace-nowrap">{t.start_date}</td>
              <td>{name(t.created_by)}</td>
              <td className="tabular-nums">{members.filter((m) => m.trip_id === t.id).length}</td>
              <td>
                <Badge tone={t.ended_at ? "plain" : "dark"}>{t.ended_at ? "Ended" : "Active"}</Badge>
              </td>
            </tr>
          ))}
        </Table>
      </Panel>
    </>
  );
}
