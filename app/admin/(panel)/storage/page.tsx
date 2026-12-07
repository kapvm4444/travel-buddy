import { clearTripFiles } from "../../actions";
import { adminData } from "../../data";
import { PageTitle, Panel, Table, mb } from "../../kit";
import { ConfirmSubmit } from "../../ui";

const LIMIT = 1024 * 1024 * 1024; // Supabase free storage

export default async function Storage() {
  const { trips, files, used } = await adminData();
  return (
    <>
      <PageTitle title="Storage" text="Files take space. Clear them after a trip." />
      <Panel>
        <div className="p-4">
          <p className="mb-2 text-sm">
            {mb(used())} used of 1024 MB
          </p>
          <div className="h-2 overflow-hidden rounded-full bg-zinc-100">
            <div className="h-full bg-zinc-900" style={{ width: `${Math.max((used() / LIMIT) * 100, used() ? 1 : 0)}%` }} />
          </div>
        </div>
      </Panel>
      <Panel title="By trip">
        <Table head={["Trip", "Files", "Size", "Actions"]} empty={!trips.length}>
          {trips.map((t) => {
            const count = files.filter((f) => f.trip_id === t.id).length;
            return (
              <tr key={t.id}>
                <td className="font-medium">{t.name}</td>
                <td className="tabular-nums">{count}</td>
                <td className="whitespace-nowrap tabular-nums">{mb(used(t.id))}</td>
                <td>{count > 0 ? <ConfirmSubmit action={clearTripFiles} fields={{ id: t.id }} label="Delete files" question={`Delete all files of ${t.name}?`} /> : <span className="text-zinc-500">—</span>}</td>
              </tr>
            );
          })}
        </Table>
      </Panel>
    </>
  );
}
