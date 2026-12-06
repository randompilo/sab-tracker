import { useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { MUTATIONS, TRAITS, money } from "@/lib/mutations";
import { existsForWithAdditional as existsFor } from "@/lib/mutation-exists-additional";

type MutationFilter = "all" | "permanent" | "event" | "unconfirmed";

function formatMultiplier(value: number): string {
  return `${Number.isInteger(value) ? value : value.toFixed(2).replace(/0+$/, "").replace(/\.$/, "")}×`;
}

function valueTone(multiplier: number | null, exists: number | null): string {
  if (exists != null) {
    if (exists <= 5) return "text-destructive";
    if (exists <= 500) return "text-foreground";
    return "text-muted-foreground";
  }
  if (multiplier == null) return "text-muted-foreground";
  if (multiplier >= 14) return "text-primary font-bold";
  if (multiplier >= 10) return "text-primary font-semibold";
  if (multiplier >= 4) return "text-foreground";
  return "text-muted-foreground";
}

function SectionHeading({
  eyebrow,
  title,
  description,
  count,
}: {
  eyebrow: string;
  title: string;
  description: string;
  count?: number;
}) {
  return (
    <div className="mb-3 flex flex-wrap items-start justify-between gap-2">
      <div className="min-w-0">
        <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-primary">{eyebrow}</p>
        <h3 className="mt-0.5 text-base font-bold tracking-normal text-foreground sm:text-lg">{title}</h3>
        <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{description}</p>
      </div>
      {count != null && (
        <span className="shrink-0 rounded-full border border-border bg-background px-2.5 py-1 text-[11px] font-semibold text-muted-foreground">
          {count} available
        </span>
      )}
    </div>
  );
}

/**
 * Full-size mutation and trait calculator.
 * Trait stacking follows the project's documented rule:
 * base income × (mutation multiplier + sum of selected trait multipliers).
 * Unknown mutation multipliers are never presented as confirmed values.
 */
export function MutationMatrix({
  perSec,
  unitName = "",
  inline = false,
}: {
  perSec: number;
  unitName?: string;
  inline?: boolean;
}) {
  const [pickedMutation, setPickedMutation] = useState<string | null>(null);
  const [pickedTraits, setPickedTraits] = useState<string[]>([]);
  const [mutationSearch, setMutationSearch] = useState("");
  const [traitSearch, setTraitSearch] = useState("");
  const [mutationFilter, setMutationFilter] = useState<MutationFilter>("all");

  const safeIncome = Number.isFinite(perSec) && perSec > 0 ? perSec : 0;
  const selectedMutation = pickedMutation
    ? MUTATIONS.find((mutation) => mutation.name === pickedMutation) ?? null
    : null;
  const selectedTraitDefs = pickedTraits
    .map((name) => TRAITS.find((trait) => trait.name === name))
    .filter((trait): trait is (typeof TRAITS)[number] => Boolean(trait));

  const visibleMutations = useMemo(() => {
    const search = mutationSearch.trim().toLowerCase();
    return MUTATIONS.filter((mutation) => {
      const matchesFilter = mutationFilter === "all" || mutation.tag === mutationFilter;
      const matchesSearch = !search ||
        mutation.name.toLowerCase().includes(search) ||
        mutation.note.toLowerCase().includes(search);
      return matchesFilter && matchesSearch;
    });
  }, [mutationFilter, mutationSearch]);

  const visibleTraits = useMemo(() => {
    const search = traitSearch.trim().toLowerCase();
    return TRAITS.filter((trait) =>
      !search || trait.name.toLowerCase().includes(search) || trait.source.toLowerCase().includes(search),
    );
  }, [traitSearch]);

  const traitTotal = selectedTraitDefs.reduce((sum, trait) => sum + trait.multiplier, 0);
  const confirmedMutationMultiplier = selectedMutation?.multiplier ?? (selectedMutation ? null : 1);
  const estimatedMutationMultiplier = selectedMutation?.multiplier == null
    ? selectedMutation?.reported ?? null
    : null;
  const confirmedTotalMultiplier = confirmedMutationMultiplier == null
    ? null
    : confirmedMutationMultiplier + traitTotal;
  const estimatedTotalMultiplier = estimatedMutationMultiplier == null
    ? null
    : estimatedMutationMultiplier + traitTotal;
  const confirmedIncome = confirmedTotalMultiplier == null ? null : safeIncome * confirmedTotalMultiplier;
  const estimatedIncome = estimatedTotalMultiplier == null ? null : safeIncome * estimatedTotalMultiplier;
  const existsCount = existsFor(unitName, selectedMutation?.name ?? "Default");
  const rawExistsCount = existsFor(unitName, "Default");

  function toggleTrait(name: string) {
    setPickedTraits((current) =>
      current.includes(name) ? current.filter((trait) => trait !== name) : [...current, name],
    );
  }

  function clearSelections() {
    setPickedMutation(null);
    setPickedTraits([]);
  }

  if (safeIncome <= 0) return null;

  const shellClass = inline
    ? "w-full min-w-0 space-y-5"
    : "mt-3 w-full min-w-0 space-y-5 rounded-lg border border-border bg-card p-3 shadow-sm sm:p-5";

  return (
    <section className={shellClass} aria-label="Mutation and trait income calculator">
      <header className="flex flex-col gap-3 border-b border-border/70 pb-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <span className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-primary/10 text-lg text-primary" aria-hidden="true">✦</span>
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-primary">Income builder</p>
              <h2 className="text-lg font-extrabold tracking-normal text-foreground sm:text-xl">Mutation &amp; Trait Lab</h2>
            </div>
          </div>
          <p className="mt-2 text-xs text-muted-foreground">
            {unitName ? `${unitName} · ` : "Selected Brainrot · "}Income per second
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 sm:justify-end">
          <div className="rounded-lg border border-border bg-background px-3 py-2">
            <p className="text-[9px] font-bold uppercase tracking-wider text-muted-foreground">Base income</p>
            <p className="font-mono text-sm font-bold text-foreground">{money(safeIncome)}<span className="ml-1 text-[10px] font-medium text-muted-foreground">/s</span></p>
          </div>
          <Button variant="ghost"
            type="button"
            onClick={clearSelections}
            disabled={!pickedMutation && pickedTraits.length === 0}
            className="h-auto rounded-lg border border-border bg-background px-3 py-2 text-xs font-semibold text-muted-foreground transition hover:border-primary/40 hover:text-foreground disabled:cursor-not-allowed disabled:opacity-40"
          >
            Reset selections
          </Button>
        </div>
      </header>

      <div className="grid min-w-0 gap-5 lg:grid-cols-[minmax(0,1.55fr)_minmax(260px,0.85fr)]">
        <div className="min-w-0 space-y-6">
          <section className="min-w-0">
            <SectionHeading
              eyebrow="Step 1 · Choose one"
              title="Mutation"
              description=""
              count={MUTATIONS.length}
            />

            <div className="mb-3 flex flex-col gap-2 sm:flex-row">
              <label className="relative block min-w-0 flex-1">
                <span className="sr-only">Search mutations</span>
                <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm text-muted-foreground" aria-hidden="true">⌕</span>
                <input
                  type="search"
                  value={mutationSearch}
                  onChange={(event) => setMutationSearch(event.currentTarget.value)}
                  placeholder="Search mutations or sources..."
                  className="h-10 w-full rounded-lg border border-border bg-background pl-9 pr-3 text-sm text-foreground outline-none transition placeholder:text-muted-foreground/70 focus:border-primary focus:ring-2 focus:ring-primary/15"
                />
              </label>
              <div className="flex max-w-full flex-wrap gap-1 rounded-lg border border-border bg-background p-1" aria-label="Filter mutations">
                {([
                  ["all", "All"],
                  ["permanent", "Permanent"],
                  ["event", "Event"],
                  ["unconfirmed", "Unconfirmed"],
                ] as [MutationFilter, string][]).map(([value, label]) => (
                  <Button variant="ghost"
                    type="button"
                    key={value}
                    onClick={() => setMutationFilter(value)}
                    aria-pressed={mutationFilter === value}
                    className={`shrink-0 rounded-lg px-2.5 py-1.5 text-[11px] font-semibold transition ${
                      mutationFilter === value
                        ? "bg-primary text-primary-foreground shadow-sm"
                        : "text-muted-foreground hover:bg-secondary hover:text-foreground"
                    }`}
                  >
                    {label}
                  </Button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-2">
              <Button variant="ghost"
                type="button"
                onClick={() => setPickedMutation(null)}
                aria-pressed={pickedMutation === null}
                className={`group h-auto min-h-[100px] flex-col items-stretch justify-start whitespace-normal rounded-lg border p-3 text-left transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                  pickedMutation === null
                    ? "border-primary bg-primary/10 ring-1 ring-primary/40"
                    : "border-border bg-background hover:border-primary/50 hover:bg-secondary/60"
                }`}
              >
                <span className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-foreground">None</span>
                  <span className={`flex h-5 w-5 items-center justify-center rounded-full border text-[10px] ${pickedMutation === null ? "border-primary bg-primary text-primary-foreground" : "border-border text-transparent"}`}>✓</span>
                </span>
                <span className="mt-3 block font-mono text-lg font-extrabold text-foreground">1×</span>
                <span className="mt-0.5 block text-[10px] text-muted-foreground">Base multiplier</span>
              </Button>

              {visibleMutations.map((mutation) => {
                const selected = pickedMutation === mutation.name;
                const multiplier = mutation.multiplier;
                const multiplierText = multiplier != null
                  ? formatMultiplier(multiplier)
                  : mutation.reported != null
                    ? `~${formatMultiplier(mutation.reported)}`
                    : "Unknown";
                return (
                  <Button variant="ghost"
                    type="button"
                    key={mutation.name}
                    onClick={() => setPickedMutation(selected ? null : mutation.name)}
                    aria-pressed={selected}
                    title={mutation.note}
                    className={`group h-auto min-h-[100px] flex-col items-stretch justify-start whitespace-normal rounded-lg border p-3 text-left transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                      selected
                        ? "border-primary bg-primary/10 ring-1 ring-primary/40"
                        : "border-border bg-background hover:border-primary/50 hover:bg-secondary/60"
                    }`}
                  >
                    <span className="flex items-start justify-between gap-2">
                      <span className="min-w-0 break-words text-sm font-bold text-foreground">{mutation.name}</span>
                      <span className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border text-[10px] ${selected ? "border-primary bg-primary text-primary-foreground" : "border-border text-transparent"}`}>✓</span>
                    </span>
                    <span className={`mt-3 block font-mono text-lg font-extrabold ${multiplier == null ? "text-muted-foreground" : valueTone(multiplier, null)}`}>
                      {multiplierText}
                    </span>
                    <span className="mt-0.5 block truncate text-[10px] capitalize text-muted-foreground">
                      {mutation.tag === "unconfirmed" ? "Community estimate" : mutation.tag}
                    </span>
                  </Button>
                );
              })}
            </div>
            {visibleMutations.length === 0 && (
              <p className="rounded-lg border border-dashed border-border px-3 py-6 text-center text-sm text-muted-foreground">No mutations match that search.</p>
            )}
            {selectedMutation && (
              <div className="mt-3 rounded-lg border border-border bg-secondary/40 p-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-xs font-bold text-foreground">{selectedMutation.name}</p>
                  <span className="rounded-full bg-background px-2 py-1 text-[10px] font-semibold capitalize text-muted-foreground">{selectedMutation.tag}</span>
                </div>
                <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{selectedMutation.note}</p>
                {selectedMutation.multiplier == null && (
                  <p className="mt-2 rounded-lg border border-border bg-secondary px-2.5 py-2 text-[11px] leading-relaxed text-muted-foreground">
                    This multiplier is unpublished. {selectedMutation.reported != null ? `${formatMultiplier(selectedMutation.reported)} is community-reported and shown as an estimate only.` : "A combined confirmed income cannot be calculated."}
                  </p>
                )}
              </div>
            )}
          </section>

          <section className="min-w-0 border-t border-border/70 pt-5">
            <SectionHeading
              eyebrow="Step 2 · Choose any number"
              title="Traits"
              description=""
              count={TRAITS.length}
            />
            <label className="relative mb-3 block">
              <span className="sr-only">Search traits</span>
              <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm text-muted-foreground" aria-hidden="true">⌕</span>
              <input
                type="search"
                value={traitSearch}
                onChange={(event) => setTraitSearch(event.currentTarget.value)}
                placeholder="Search traits or how to obtain them..."
                className="h-10 w-full rounded-lg border border-border bg-background pl-9 pr-3 text-sm text-foreground outline-none transition placeholder:text-muted-foreground/70 focus:border-primary focus:ring-2 focus:ring-primary/15"
              />
            </label>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-2">
              {visibleTraits.map((trait) => {
                const selected = pickedTraits.includes(trait.name);
                return (
                  <Button variant="ghost"
                    type="button"
                    key={trait.name}
                    onClick={() => toggleTrait(trait.name)}
                    aria-pressed={selected}
                    title={trait.source}
                    className={`flex h-auto min-h-[80px] whitespace-normal items-center gap-2 rounded-lg border p-3 text-left transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                      selected
                        ? "border-primary bg-primary/10 ring-1 ring-primary/30"
                        : "border-border bg-background hover:border-primary/50 hover:bg-secondary/60"
                    }`}
                  >
                    <span className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md border text-[11px] ${selected ? "border-primary bg-primary text-primary-foreground" : "border-border text-transparent"}`}>✓</span>
                    <span className="min-w-0 flex-1">
                      <span className="block break-words text-sm font-bold text-foreground">{trait.name}</span>
                      <span className="mt-1 block font-mono text-[11px] font-semibold text-primary">+{formatMultiplier(trait.multiplier)}</span>
                    </span>
                  </Button>
                );
              })}
            </div>
            {visibleTraits.length === 0 && (
              <p className="rounded-lg border border-dashed border-border px-3 py-6 text-center text-sm text-muted-foreground">No traits match that search.</p>
            )}
            {pickedTraits.length > 0 && (
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Selected:</span>
                {selectedTraitDefs.map((trait) => (
                  <Button variant="ghost"
                    type="button"
                    key={trait.name}
                    onClick={() => toggleTrait(trait.name)}
                    className="inline-flex items-center gap-1.5 rounded-full border border-primary/30 bg-primary/10 px-2.5 py-1 text-[11px] font-semibold text-foreground transition hover:bg-primary/15"
                    title={`Remove ${trait.name}`}
                  >
                    {trait.name}<span className="font-mono text-primary">+{formatMultiplier(trait.multiplier)}</span><span aria-hidden="true">×</span>
                  </Button>
                ))}
              </div>
            )}
            {pickedTraits.includes("Sleepy") && (
              <p className="mt-3 rounded-lg border border-border bg-secondary px-3 py-2 text-[11px] leading-relaxed text-muted-foreground">
                Sleepy is marked harmful in your data. Its 0.5× value is included using the configured additive stacking formula; verify this interaction against the live game before relying on the result.
              </p>
            )}
          </section>
        </div>

        <aside className="min-w-0 lg:sticky lg:top-4 lg:self-start">
          <div className="overflow-hidden rounded-lg border border-primary/25 bg-gradient-to-b from-primary/10 via-card to-card shadow-sm">
            <div className="border-b border-primary/15 p-4">
              <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-primary">Live calculation</p>
              <h3 className="mt-1 text-base font-extrabold text-foreground">Your income result</h3>
              <p className="mt-1 text-xs text-muted-foreground">Per second</p>
            </div>
            <div className="space-y-4 p-4">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">{selectedMutation?.name ?? "No mutation"}</p>
                <p className="mt-0.5 font-mono text-sm font-semibold text-foreground">
                  {selectedMutation
                    ? selectedMutation.multiplier != null
                      ? formatMultiplier(selectedMutation.multiplier)
                      : selectedMutation.reported != null
                        ? `~${formatMultiplier(selectedMutation.reported)} estimated`
                        : "Unknown multiplier"
                    : "1× base"}
                </p>
              </div>
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Selected traits</p>
                <p className="mt-0.5 font-mono text-sm font-semibold text-foreground">
                  {pickedTraits.length ? `${pickedTraits.length} selected · +${formatMultiplier(traitTotal)}` : "None · +0×"}
                </p>
              </div>
              <div className="rounded-lg border border-border bg-background/80 p-3">
                <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">{confirmedIncome != null ? "Calculated income" : estimatedIncome != null ? "Estimated income only" : "Income unavailable"}</p>
                {confirmedIncome != null ? (
                  <>
                    <p className="mt-1 break-words font-mono text-2xl font-black tracking-normal text-primary sm:text-3xl">{money(confirmedIncome)}<span className="ml-1 text-xs font-semibold text-muted-foreground">/s</span></p>
                    <p className="mt-1 text-[11px] text-muted-foreground">{formatMultiplier(confirmedTotalMultiplier ?? 1)} total multiplier</p>
                  </>
                ) : estimatedIncome != null ? (
                  <>
                    <p className="mt-1 break-words font-mono text-2xl font-black tracking-normal text-muted-foreground sm:text-3xl">~{money(estimatedIncome)}<span className="ml-1 text-xs font-semibold text-muted-foreground">/s</span></p>
                    <p className="mt-1 text-[11px] text-muted-foreground">Uses an unconfirmed community multiplier. Not an official value.</p>
                  </>
                ) : (
                  <p className="mt-2 text-sm font-semibold text-muted-foreground">Cannot calculate a reliable total until the mutation multiplier is published.</p>
                )}
              </div>
              <div className="rounded-lg bg-secondary/60 p-3">
                <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Formula</p>
                <p className="mt-1 font-mono text-xs leading-relaxed text-foreground">
                  {money(safeIncome)} × ({selectedMutation?.multiplier != null
                    ? formatMultiplier(selectedMutation.multiplier)
                    : selectedMutation?.reported != null
                      ? `~${formatMultiplier(selectedMutation.reported)}`
                      : selectedMutation
                        ? "?"
                        : "1×"}{traitTotal > 0 ? ` + ${formatMultiplier(traitTotal)}` : ""})
                </p>
                <p className="mt-1 text-[10px] leading-relaxed text-muted-foreground">Base income × (mutation multiplier + sum of selected traits).</p>
              </div>
              <div className="flex items-center justify-between gap-3 border-t border-border/70 pt-3">
                <div className="min-w-0">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Published existence</p>
                  <p className={`mt-0.5 font-mono text-sm font-bold ${valueTone(selectedMutation?.multiplier ?? 1, existsCount)}`}>
                    {existsCount == null ? "Not published" : `${existsCount.toLocaleString()} exist`}
                  </p>
                </div>
                <span className="text-right text-[10px] leading-relaxed text-muted-foreground">
                  {selectedMutation ? selectedMutation.name : "Default"}
                  {rawExistsCount != null && !selectedMutation ? " variant" : ""}
                </span>
              </div>
            </div>
          </div>
        </aside>
      </div>
    </section>
  );
}

/** Expandable card wrapper. The expanded state opens the full Mutation & Trait Lab. */
export function MutationToggle({
  perSec,
  unitName = "",
}: {
  perSec: number;
  unitName?: string;
}) {
  const [open, setOpen] = useState(false);
  if (!Number.isFinite(perSec) || perSec <= 0) return null;

  return (
    <div className="mt-2 w-full min-w-0">
      <Button variant="ghost"
        type="button"
        onClick={() => setOpen((current) => !current)}
        aria-expanded={open}
        className="flex h-auto w-full whitespace-normal items-center justify-between gap-3 rounded-lg border border-border bg-secondary/50 px-3 py-3 text-left transition hover:border-primary/40 hover:bg-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary sm:px-4"
      >
        <span className="min-w-0">
          <span className="block text-sm font-bold text-foreground">Mutation &amp; Trait Lab</span>
          <span className="mt-0.5 block text-[11px] text-muted-foreground">Explore {MUTATIONS.length} mutations and {TRAITS.length} traits · calculate combined income</span>
        </span>
        <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-background font-bold text-primary transition-transform ${open ? "rotate-180" : ""}`} aria-hidden="true">⌄</span>
      </Button>
      {open && <div className="pt-3"><MutationMatrix perSec={perSec} unitName={unitName} /></div>}
    </div>
  );
}
