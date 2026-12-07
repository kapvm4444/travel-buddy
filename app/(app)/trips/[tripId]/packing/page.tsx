"use client";
import { useRef, useState } from "react";
import { DndContext, closestCorners, useDroppable, type DragEndEvent } from "@dnd-kit/core";
import { SortableContext, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { toast } from "sonner";
import { LuBackpack, LuCheck, LuEllipsisVertical, LuFolderInput, LuFolderPlus, LuLock, LuPencil, LuPlus, LuSlidersHorizontal, LuTrash2, LuX } from "react-icons/lu";
import { useConfirm } from "@/components/confirm";
import { SwipeAway } from "@/components/gestures";
import { SlideText } from "@/components/slide-text";
import { Sortable, useDragSensors } from "@/components/sortable";
import { useTrip } from "@/components/trip";
import { Button, Card, Empty, Field, Header, Sheet, Skeleton, cx, inputClass } from "@/components/ui";
import { useI18n, type MsgKey } from "@/lib/i18n";
import { arrange, drop, parseQty, type Show, type Sort } from "@/lib/packing";
import { db } from "@/lib/supabase/client";
import { must, useLive } from "@/lib/use-live";
import type { PackingItem, PackingSection } from "@/lib/types";

const SUGGESTIONS = ["clothes", "toiletries", "medicines", "electronics", "documents", "trekking"] as const;
const SORTS: [Sort, MsgKey][] = [["mine", "pack.sortMine"], ["name", "pack.sortName"], ["packed", "pack.sortPacked"]];
const SHOWS: [Show, MsgKey][] = [["all", "pack.showAll"], ["left", "pack.showLeft"], ["packed", "pack.showPacked"]];
const OTHER = "other"; // drop zone of items without a section
const iconButton = "press grid h-11 w-10 shrink-0 place-items-center rounded-xl text-mut";

type Popup =
  | { kind: "filter" }
  | { kind: "section"; section?: PackingSection; move?: boolean } // new (move = put the selection in it) or rename
  | { kind: "menu"; section: PackingSection }
  | { kind: "move" }
  | { kind: "item"; item: PackingItem };

// Personal list (D-009), with sections and quantity (D-084). Stays editable after the trip ends.
export default function Packing() {
  const { trip } = useTrip();
  const { t } = useI18n();
  const ask = useConfirm();
  const sensors = useDragSensors();
  const [sort, setSort] = useState<Sort>("mine");
  const [show, setShow] = useState<Show>("all");
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [popup, setPopup] = useState<Popup | null>(null);
  const [addingIn, setAddingIn] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);
  const { data, setData, reload } = useLive(
    async () => {
      const [items, sections] = await Promise.all([
        db().from("packing_items").select("*").eq("trip_id", trip.id).order("position"),
        db().from("packing_sections").select("*").eq("trip_id", trip.id).order("position"),
      ]);
      return { items: must(items) as PackingItem[], sections: must(sections) as PackingSection[] };
    },
    trip.id + ":v2", // the saved offline copy changed shape
  );
  const items = data?.items ?? [];
  const sections = data?.sections ?? [];
  const close = () => setPopup(null);

  async function settle(...results: PromiseLike<{ error: unknown }>[]) {
    const done = await Promise.all(results);
    if (done.some((r) => r.error)) toast.error(t("common.error"));
    await reload();
  }
  const table = () => db().from("packing_items");
  /** Show the change at once, then save. */
  const patch = (ids: string[], change: Partial<PackingItem>) => {
    setData({ sections, items: items.map((x) => (ids.includes(x.id) ? { ...x, ...change } : x)) });
    return settle(table().update(change).in("id", ids));
  };

  const add = (section_id: string | null) => (text: string, qty: number | null) =>
    settle(table().insert({ trip_id: trip.id, text, qty, section_id, position: Date.now() }));

  async function remove(ids: string[], title: string) {
    if (!(await ask({ title, yes: t("common.delete"), danger: true }))) return false;
    setData({ sections, items: items.filter((x) => !ids.includes(x.id)) });
    setSelected(new Set());
    settle(table().delete().in("id", ids));
    return true;
  }
  const removeOne = (item: PackingItem) => remove([item.id], t("pack.deleteAsk", { title: item.text }));

  function toggleSelected(id: string) {
    const next = new Set(selected);
    if (!next.delete(id)) next.add(id);
    setSelected(next);
  }

  function moveSelected(section_id: string | null) {
    const moving = items.filter((x) => selected.has(x.id));
    const end = Date.now();
    close();
    setSelected(new Set());
    settle(...moving.map((x, i) => table().update({ section_id, position: end + i }).eq("id", x.id)));
  }

  async function saveSection(name: string) {
    if (popup?.kind !== "section") return;
    const { section, move } = popup;
    close();
    if (section) return settle(db().from("packing_sections").update({ name }).eq("id", section.id));
    const { data: made, error } = await db().from("packing_sections").insert({ trip_id: trip.id, name, position: Date.now() }).select("id").single();
    if (error) toast.error(t("common.error"));
    if (made && move) return moveSelected(made.id);
    await reload();
  }

  async function deleteSection(section: PackingSection) {
    close();
    const dropSection = () => settle(db().from("packing_sections").delete().eq("id", section.id));
    const title = `${t("pack.deleteSection")}: ${section.name}`;
    if (!items.some((x) => x.section_id === section.id)) {
      if (await ask({ title, yes: t("common.delete"), danger: true })) dropSection();
      return;
    }
    const keep = await ask({
      title,
      yes: t("pack.keepItems"),
      also: {
        text: t("pack.deleteItems"),
        run: async () => {
          await settle(table().delete().eq("section_id", section.id));
          await dropSection();
        },
      },
    });
    if (keep) dropSection(); // the database moves its items to "Other"
  }

  async function deleteAll() {
    if (!(await ask({ title: t("pack.deleteAllAsk"), body: t("pack.deleteAllBody"), yes: t("pack.deleteAll"), danger: true }))) return;
    setData({ items: [], sections: [] });
    setSelected(new Set());
    await settle(table().delete().eq("trip_id", trip.id));
    await settle(db().from("packing_sections").delete().eq("trip_id", trip.id));
  }

  const checkAll = (packed: boolean) => patch(items.map((x) => x.id), { packed });

  const canDrag = sort === "mine" && show === "all";

  function onDragEnd({ active, over }: DragEndEvent) {
    setDragging(false);
    if (!over || active.id === over.id) return;
    const id = String(active.id);
    const overItem = items.find((x) => x.id === over.id);
    const section = overItem ? overItem.section_id : over.id === OTHER ? null : String(over.id);
    const moving = selected.has(id) ? selected : new Set([id]);
    const changes = drop(items, moving, id, section, overItem?.id ?? null);
    if (!changes.length) return;
    setSelected(new Set());
    const next = items.map((x) => ({ ...x, ...changes.find((c) => c.id === x.id) })).sort((a, b) => a.position - b.position);
    setData({ sections, items: next });
    settle(...changes.map(({ id, ...change }) => table().update(change).eq("id", id)));
  }

  const row = (item: PackingItem) => (
    <Sortable key={item.id} id={item.id} disabled={!canDrag} label={t("plan.drag")}>
      {(handle) => (
        <SwipeAway onSwipe={() => !selected.size && removeOne(item)}>
          <div className={cx("flex items-center rounded-xl", selected.has(item.id) ? "bg-pri/15" : "bg-card", !handle && "pl-2")}>
            {handle}
            <ItemButton
              item={item}
              selecting={selected.size > 0}
              selected={selected.has(item.id)}
              onTap={() => (selected.size ? toggleSelected(item.id) : patch([item.id], { packed: !item.packed }))}
              onHold={() => toggleSelected(item.id)}
            />
            <button onClick={() => setPopup({ kind: "item", item })} aria-label={`${t("common.edit")} ${item.text}`} className={iconButton}>
              <LuPencil />
            </button>
            <button onClick={() => removeOne(item)} aria-label={`${t("common.delete")} ${item.text}`} className={iconButton}>
              <LuTrash2 />
            </button>
          </div>
        </SwipeAway>
      )}
    </Sortable>
  );

  const list = (group: PackingItem[]) => (
    <SortableContext items={group.map((x) => x.id)} strategy={verticalListSortingStrategy}>
      <ul>{group.map(row)}</ul>
    </SortableContext>
  );

  const visible = arrange(items, sort, show);
  const others = visible.filter((x) => !x.section_id);
  const done = items.filter((x) => x.packed).length;
  const filtered = sort !== "mine" || show !== "all";

  return (
    <>
      <Header title={t("pack.title")} />
      <main className={cx("tb-narrow space-y-3 px-4 pt-2", selected.size > 0 && "pb-24")}>
        <p className="flex items-center gap-2 text-sm text-mut">
          <LuLock /> {t("pack.private")}
        </p>
        <div className="sticky top-[calc(4rem+max(0px,env(safe-area-inset-top)-0.75rem))] z-20 flex gap-2 bg-bg py-1">
          <AddRow onAdd={add(null)} />
          <button
            onClick={() => setPopup({ kind: "filter" })}
            aria-label={t("pack.filter")}
            className="press relative grid h-12 w-12 shrink-0 place-items-center rounded-xl border border-line bg-card"
          >
            <LuSlidersHorizontal size={20} />
            {filtered && <span className="absolute -right-1 -top-1 h-3 w-3 rounded-full bg-pri" />}
          </button>
        </div>

        {!data ? (
          <Skeleton />
        ) : (
          <>
            {items.length === 0 && sections.length === 0 && <Empty icon={<LuBackpack />} text={t("pack.empty")} />}
            {items.length > 0 && (
              <div>
                <p className="text-sm font-semibold">{t("pack.count", { done, total: items.length })}</p>
                <div className="mt-1 h-2 overflow-hidden rounded-full bg-line">
                  <div className="h-full bg-pri transition-[width] duration-300" style={{ width: `${(done / items.length) * 100}%` }} />
                </div>
                <p className="mt-2 text-sm text-mut">{t("pack.holdHint")}</p>
              </div>
            )}
            {items.length > 0 && visible.length === 0 && <p className="text-center text-mut">{t("pack.nothing")}</p>}

            <DndContext id="packing" sensors={sensors} collisionDetection={closestCorners} onDragStart={() => setDragging(true)} onDragCancel={() => setDragging(false)} onDragEnd={onDragEnd}>
              {sections.map((section) => {
                const all = items.filter((x) => x.section_id === section.id);
                const group = visible.filter((x) => x.section_id === section.id);
                if (show !== "all" && !group.length) return null;
                return (
                  <Zone key={section.id} id={section.id}>
                    <div className="flex items-center gap-1 pl-2">
                      <h2 className="min-w-0 flex-1 break-words text-lg font-bold">{section.name}</h2>
                      <span className="text-sm text-mut">
                        {all.filter((x) => x.packed).length}/{all.length}
                      </span>
                      <button
                        onClick={() => setAddingIn(addingIn === section.id ? null : section.id)}
                        aria-expanded={addingIn === section.id}
                        aria-label={t("pack.addTo", { name: section.name })}
                        className={iconButton}
                      >
                        {addingIn === section.id ? <LuX size={22} /> : <LuPlus size={22} />}
                      </button>
                      <button onClick={() => setPopup({ kind: "menu", section })} aria-label={t("pack.sectionMenu", { name: section.name })} className={iconButton}>
                        <LuEllipsisVertical size={22} />
                      </button>
                    </div>
                    {addingIn === section.id && (
                      <div className="flex gap-2 p-1">
                        <AddRow onAdd={add(section.id)} autoFocus />
                      </div>
                    )}
                    {list(group)}
                    {!all.length && addingIn !== section.id && <p className="px-2 pb-2 text-sm text-mut">{t("pack.sectionEmpty")}</p>}
                  </Zone>
                );
              })}
              {/* "Other" shows when it has items, and during a drag so items can be taken out of a section */}
              {(others.length > 0 || (dragging && sections.length > 0)) && (
                <Zone id={OTHER}>
                  {sections.length > 0 && <h2 className="px-2 py-2 text-lg font-bold">{t("pack.other")}</h2>}
                  {list(others)}
                </Zone>
              )}
            </DndContext>

            <Button variant="outline" className="w-full" onClick={() => setPopup({ kind: "section" })}>
              <LuFolderPlus /> {t("pack.newSection")}
            </Button>
            {(items.length > 0 || sections.length > 0) && (
              <div className="grid grid-cols-3 gap-2">
                <Button small variant="outline" className="leading-tight" disabled={done === items.length} onClick={() => checkAll(true)}>
                  {t("pack.checkAll")}
                </Button>
                <Button small variant="outline" className="leading-tight" disabled={!done} onClick={() => checkAll(false)}>
                  {t("pack.uncheckAll")}
                </Button>
                <Button small variant="danger" className="leading-tight" onClick={deleteAll}>
                  {t("pack.deleteAll")}
                </Button>
              </div>
            )}
          </>
        )}
      </main>

      {selected.size > 0 && (
        <div className="fixed inset-x-0 bottom-[calc(4.5rem+env(safe-area-inset-bottom))] z-20 mx-auto max-w-[480px] px-4 md:bottom-6">
          <Card className="flex items-center gap-2 !p-2 shadow-lg">
            <button onClick={() => setSelected(new Set())} aria-label={t("common.cancel")} className={iconButton}>
              <LuX size={22} />
            </button>
            <span className="min-w-0 flex-1 text-sm font-semibold">{t("pack.selected", { n: selected.size })}</span>
            <Button small onClick={() => setPopup({ kind: "move" })}>
              <LuFolderInput /> {t("pack.move")}
            </Button>
            <Button small variant="danger" aria-label={t("common.delete")} onClick={() => remove([...selected], t("pack.deleteSelectedAsk", { n: selected.size }))}>
              <LuTrash2 />
            </Button>
          </Card>
        </div>
      )}

      <Sheet open={popup?.kind === "filter"} onClose={close} title={t("pack.filter")}>
        <Choices label={t("pack.sort")} options={SORTS} value={sort} onPick={setSort} />
        <Choices label={t("pack.show")} options={SHOWS} value={show} onPick={setShow} />
      </Sheet>

      <Sheet open={popup?.kind === "section"} onClose={close} title={t(popup?.kind === "section" && popup.section ? "pack.rename" : "pack.newSection")}>
        {popup?.kind === "section" && (
          <SectionForm
            name={popup.section?.name ?? ""}
            suggestions={popup.section ? [] : SUGGESTIONS.map((s) => t(`pack.sug.${s}`)).filter((n) => !sections.some((x) => x.name === n))}
            onSave={saveSection}
          />
        )}
      </Sheet>

      <Sheet open={popup?.kind === "menu"} onClose={close} title={popup?.kind === "menu" ? popup.section.name : ""}>
        {popup?.kind === "menu" && (
          <>
            <Button variant="outline" className="w-full" onClick={() => setPopup({ kind: "section", section: popup.section })}>
              <LuPencil /> {t("pack.rename")}
            </Button>
            <Button variant="danger" className="w-full" onClick={() => deleteSection(popup.section)}>
              <LuTrash2 /> {t("pack.deleteSection")}
            </Button>
          </>
        )}
      </Sheet>

      <Sheet open={popup?.kind === "move"} onClose={close} title={t("pack.move")}>
        {sections.map((s) => (
          <Button key={s.id} variant="outline" className="w-full" onClick={() => moveSelected(s.id)}>
            {s.name}
          </Button>
        ))}
        <Button variant="outline" className="w-full" onClick={() => moveSelected(null)}>
          {t("pack.other")}
        </Button>
        <Button className="w-full" onClick={() => setPopup({ kind: "section", move: true })}>
          <LuFolderPlus /> {t("pack.newSection")}
        </Button>
      </Sheet>

      <Sheet open={popup?.kind === "item"} onClose={close} title={t("pack.editItem")}>
        {popup?.kind === "item" && (
          <ItemForm
            item={popup.item}
            onSave={(text, qty) => {
              close();
              patch([popup.item.id], { text, qty });
            }}
            onDelete={async () => {
              if (await removeOne(popup.item)) close();
            }}
          />
        )}
      </Sheet>
    </>
  );
}

/** A section card that items can be dropped on. */
function Zone({ id, children }: { id: string; children: React.ReactNode }) {
  const { setNodeRef, isOver } = useDroppable({ id });
  return (
    <div ref={setNodeRef}>
      <Card className={cx("!p-2", isOver && "!border-pri")}>{children}</Card>
    </div>
  );
}

/** Tap ticks the item; press and hold (or right click) starts selecting. */
function ItemButton({ item, selecting, selected, onTap, onHold }: { item: PackingItem; selecting: boolean; selected: boolean; onTap: () => void; onHold: () => void }) {
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const start = useRef({ x: 0, y: 0 });
  const held = useRef(false);
  const cancel = () => clearTimeout(timer.current);
  const hold = () => {
    cancel();
    if (held.current) return; // Android also sends a context menu after a long press
    held.current = true;
    onHold();
  };
  const on = selecting ? selected : item.packed;
  return (
    <button
      role="checkbox"
      aria-checked={on}
      onPointerDown={(e) => {
        held.current = false;
        start.current = { x: e.clientX, y: e.clientY };
        timer.current = setTimeout(hold, 500);
      }}
      onPointerMove={(e) => Math.hypot(e.clientX - start.current.x, e.clientY - start.current.y) > 10 && cancel()}
      onPointerUp={cancel}
      onPointerCancel={cancel}
      onPointerLeave={cancel}
      onContextMenu={(e) => {
        e.preventDefault();
        hold();
      }}
      onClick={(e) => {
        // detail 0 = keyboard, which has no long press to ignore
        if (!held.current || e.detail === 0) onTap();
      }}
      className="flex min-h-12 min-w-0 flex-1 select-none items-center gap-3 text-left [-webkit-touch-callout:none]"
    >
      <span
        className={cx(
          "press grid h-7 w-7 shrink-0 place-items-center border-2",
          selecting ? "rounded-full" : "rounded-lg",
          !on ? "border-line" : selecting ? "border-pri bg-pri text-onpri" : "border-get bg-get text-onpri",
        )}
      >
        {on && <LuCheck />}
      </span>
      <span className={cx("flex min-w-0 flex-1 gap-1", item.packed && "text-mut line-through")}>
        {item.qty && <span className="shrink-0 font-semibold">{item.qty} x</span>}
        <SlideText>{item.text}</SlideText>
      </span>
    </button>
  );
}

function QtyInput({ value, onChange, className }: { value: string; onChange: (v: string) => void; className?: string }) {
  const { t } = useI18n();
  return (
    <input
      className={cx(inputClass, className)}
      value={value}
      inputMode="numeric"
      maxLength={3}
      onChange={(e) => onChange(e.target.value.replace(/\D/g, ""))}
      placeholder={t("pack.qty")}
      aria-label={t("pack.qty")}
      enterKeyHint="done"
    />
  );
}

/** Name, optional quantity, plus. Keeps the keyboard open for the next item. */
function AddRow({ onAdd, autoFocus }: { onAdd: (text: string, qty: number | null) => void; autoFocus?: boolean }) {
  const { t } = useI18n();
  const [text, setText] = useState("");
  const [qty, setQty] = useState("");
  const name = useRef<HTMLInputElement>(null);
  return (
    <form
      className="flex min-w-0 flex-1 gap-2"
      onSubmit={(e) => {
        e.preventDefault();
        if (!text.trim()) return;
        onAdd(text.trim(), parseQty(qty));
        setText("");
        setQty("");
        name.current?.focus();
      }}
    >
      <input ref={name} className={inputClass} value={text} autoFocus={autoFocus} maxLength={120} onChange={(e) => setText(e.target.value)} placeholder={t("pack.new")} aria-label={t("pack.new")} enterKeyHint="done" />
      <QtyInput value={qty} onChange={setQty} className="!w-16 shrink-0 text-center !px-1" />
      <Button type="submit" aria-label={t("common.add")} disabled={!text.trim()} className="shrink-0">
        <LuPlus />
      </Button>
    </form>
  );
}

// ponytail: two tiny fields, so no "discard changes?" question when closed
function ItemForm({ item, onSave, onDelete }: { item: PackingItem; onSave: (text: string, qty: number | null) => void; onDelete: () => void }) {
  const { t } = useI18n();
  const [text, setText] = useState(item.text);
  const [qty, setQty] = useState(item.qty ? String(item.qty) : "");
  return (
    <form
      className="space-y-4"
      onSubmit={(e) => {
        e.preventDefault();
        if (text.trim()) onSave(text.trim(), parseQty(qty));
      }}
    >
      <Field label={t("pack.itemName")}>
        <input className={inputClass} value={text} maxLength={120} onChange={(e) => setText(e.target.value)} />
      </Field>
      <Field label={t("pack.qty")} hint={t("common.optional")}>
        <QtyInput value={qty} onChange={setQty} />
      </Field>
      <Button type="submit" className="w-full" disabled={!text.trim()}>
        {t("common.save")}
      </Button>
      <Button variant="danger" className="w-full" onClick={onDelete}>
        <LuTrash2 /> {t("common.delete")}
      </Button>
    </form>
  );
}

function SectionForm({ name: initial, suggestions, onSave }: { name: string; suggestions: string[]; onSave: (name: string) => void }) {
  const { t } = useI18n();
  const [name, setName] = useState(initial);
  return (
    <form
      className="space-y-4"
      onSubmit={(e) => {
        e.preventDefault();
        if (name.trim()) onSave(name.trim());
      }}
    >
      {suggestions.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {suggestions.map((s) => (
            <Button key={s} small variant="outline" onClick={() => onSave(s)}>
              <LuPlus /> {s}
            </Button>
          ))}
        </div>
      )}
      <Field label={t("pack.sectionName")}>
        <input className={inputClass} value={name} maxLength={40} onChange={(e) => setName(e.target.value)} />
      </Field>
      <Button type="submit" className="w-full" disabled={!name.trim()}>
        {t("common.save")}
      </Button>
    </form>
  );
}

function Choices<T extends string>({ label, options, value, onPick }: { label: string; options: [T, MsgKey][]; value: T; onPick: (v: T) => void }) {
  const { t } = useI18n();
  return (
    <div role="group" aria-label={label}>
      <p className="mb-1 text-sm font-semibold">{label}</p>
      <div className="grid grid-cols-3 gap-2">
        {options.map(([v, key]) => (
          <Button key={v} small variant={value === v ? "primary" : "outline"} aria-pressed={value === v} className="leading-tight" onClick={() => onPick(v)}>
            {t(key)}
          </Button>
        ))}
      </div>
    </div>
  );
}
