"use client";

import { Check } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { canBuy, formatPrice, FREE_LIMITS, FREE_PLAN, isPro, PRICES, PRO_LIMITS, type Billing } from "@/lib/billing/plans";
import { useMyRole, usePlan } from "@/lib/billing/store";
import { fill, messages } from "@/lib/messages";
import { useSeason } from "@/lib/season/store";
import { usePreviewMode } from "@/lib/workspace-navigation";
import { cn } from "@/lib/utils";

const b = messages.billing;

/** A plan's list, filled with the limits it quotes. */
function list(items: readonly string[]) {
  return items.map((item) => fill(item, { count: FREE_LIMITS.versions3d, questions: FREE_LIMITS.questions }));
}

/**
 * What Pro is, in one place every locked feature opens. The team's teacher or mentor can buy it
 * here (card, monthly or for a school year) or ask for an invoice; a student reads the same page
 * with no button to press; the sample workspace swaps the payment for a switch.
 */
export function ProDialog() {
  const open = usePlan((state) => state.dialog);
  const setDialog = usePlan((state) => state.setDialog);
  const plan = usePlan((state) => state.plan);
  const billing = usePlan((state) => state.billing);
  const load = usePlan((state) => state.load);
  const role = useMyRole();
  const preview = usePreviewMode();
  const team = useSeason((state) => state.season.team.name);
  const [view, setView] = useState<"plans" | "invoice">("plans");
  const [period, setPeriod] = useState<Billing>("yearly");
  const [adult, setAdult] = useState(false);
  const [busy, setBusy] = useState(false);
  const pro = isPro(plan);
  const buyer = canBuy(role);

  async function go(path: "/api/billing/checkout" | "/api/billing/portal", body: Record<string, unknown>) {
    setBusy(true);
    try {
      const response = await fetch(path, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
      const data = (await response.json().catch(() => ({}))) as { url?: string };
      if (!response.ok || !data.url) throw new Error("no url");
      window.location.assign(data.url);
    } catch {
      toast.error(b.dialog.failed);
      setBusy(false);
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setDialog(next);
        if (!next) setView("plans");
      }}
    >
      <DialogContent className="max-h-[calc(100svh-2rem)] overflow-y-auto sm:max-w-xl">
        {view === "invoice" ? (
          <InvoiceForm team={team} onDone={() => setView("plans")} />
        ) : (
          <>
            <DialogHeader>
              <DialogTitle>{b.dialog.title}</DialogTitle>
              <DialogDescription>{b.dialog.body}</DialogDescription>
            </DialogHeader>

            <p className="text-sm font-medium">{fill(pro ? b.status.pro : b.status.free, { team })}</p>

            <div className="grid gap-4 sm:grid-cols-2">
              {/* Prices are for the adult who buys; a student sees what each plan does. */}
              <PlanColumn title={b.dialog.freeTitle} price={buyer || preview ? formatPrice(0) : undefined} items={list(b.freeList)} />
              <PlanColumn
                title={b.dialog.proTitle}
                price={buyer || preview ? fill(b.perMonth, { price: formatPrice(PRICES.monthly) }) : undefined}
                sub={buyer || preview ? fill(b.perYear, { price: formatPrice(PRICES.yearly) }) : undefined}
                items={b.proList.map((item) => fill(item, { questions: PRO_LIMITS.questions }))}
                highlight
              />
            </div>

            <p className="text-muted-foreground text-xs text-pretty">{b.yours}</p>

            {preview ? (
              <div className="bg-accent/50 flex flex-col gap-2 rounded-xl p-3">
                <div className="flex items-center gap-3">
                  <span className="text-sm">{b.preview.label}</span>
                  <div className="bg-background inline-flex rounded-lg p-0.5" role="radiogroup" aria-label={b.preview.label}>
                    {(["free", "pro"] as const).map((key) => (
                      <button
                        key={key}
                        type="button"
                        role="radio"
                        aria-checked={(key === "pro") === pro}
                        onClick={() => load({ plan: key === "pro" ? { key: "pro", status: "active", renews: null, via: "grant" } : FREE_PLAN })}
                        className={cn("h-7 rounded-md px-3 text-xs font-medium transition-colors", (key === "pro") === pro ? "bg-foreground text-background" : "text-muted-foreground hover:text-foreground")}
                      >
                        {key === "pro" ? b.pro : b.free}
                      </button>
                    ))}
                  </div>
                </div>
                <span className="text-muted-foreground text-xs">{b.preview.note}</span>
              </div>
            ) : buyer ? (
              pro ? (
                <div className="flex flex-wrap items-center gap-2">
                  <Button onClick={() => go("/api/billing/portal", {})} disabled={busy || !billing}>
                    {b.manage}
                  </Button>
                  {billing ? null : <span className="text-muted-foreground text-xs">{b.notConfigured}</span>}
                </div>
              ) : (
                <div className="flex flex-col gap-3">
                  <fieldset className="flex flex-col gap-2">
                    <legend className="col-head mb-1">{b.dialog.billing}</legend>
                    <div className="grid grid-cols-2 gap-2">
                      {(["yearly", "monthly"] as const).map((key) => (
                        <label key={key} className={cn("flex cursor-pointer flex-col gap-0.5 rounded-lg border px-3 py-2 text-sm transition-colors", period === key ? "border-foreground" : "border-border/60 hover:border-border")}>
                          <input type="radio" name="pro-billing" value={key} checked={period === key} onChange={() => setPeriod(key)} className="sr-only" />
                          <span className="font-medium">{key === "yearly" ? b.dialog.yearly : b.dialog.monthly}</span>
                          <span className="text-muted-foreground text-xs">{key === "yearly" ? `${formatPrice(PRICES.yearly)} · ${b.dialog.yearlyNote}` : fill(b.perMonth, { price: formatPrice(PRICES.monthly) })}</span>
                        </label>
                      ))}
                    </div>
                  </fieldset>
                  <label className="flex items-start gap-2 text-sm">
                    <input type="checkbox" checked={adult} onChange={(event) => setAdult(event.target.checked)} className="accent-foreground mt-0.5 size-4 shrink-0" />
                    <span>{b.dialog.adult}</span>
                  </label>
                  <div className="flex flex-wrap items-center gap-2">
                    <Button onClick={() => go("/api/billing/checkout", { billing: period, adult })} disabled={!adult || busy || !billing}>
                      {busy ? b.dialog.working : b.dialog.continue}
                    </Button>
                    <Button variant="ghost" onClick={() => setView("invoice")}>
                      {b.invoice}
                    </Button>
                  </div>
                  <span className="text-muted-foreground text-xs">{billing ? b.dialog.cancel : b.notConfigured}</span>
                </div>
              )
            ) : (
              <p className="bg-accent/50 rounded-xl px-3 py-2.5 text-sm">{b.student}</p>
            )}
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}

function PlanColumn({ title, price, sub, items, highlight = false }: { title: string; price?: string; sub?: string; items: string[]; highlight?: boolean }) {
  return (
    <div className={cn("flex flex-col gap-3 rounded-xl p-4", highlight ? "bg-foreground text-background" : "bg-accent/50")}>
      <div className="flex flex-col gap-0.5">
        <span className="text-sm font-medium">{title}</span>
        {price ? <span className="text-lg font-semibold tracking-tight">{price}</span> : null}
        {sub ? <span className={cn("text-xs", highlight ? "text-background/70" : "text-muted-foreground")}>{sub}</span> : null}
      </div>
      <ul className="flex flex-col gap-1.5">
        {items.map((item) => (
          <li key={item} className="flex gap-2 text-[0.8125rem] leading-snug">
            <Check className={cn("mt-0.5 size-3.5 shrink-0", highlight ? "text-background/80" : "text-muted-foreground")} aria-hidden="true" />
            <span>{item}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** A school asks for an invoice instead of paying by card. It lands with SubOne, not with a payment provider. */
function InvoiceForm({ team, onDone }: { team: string; onDone: () => void }) {
  const f = b.invoiceDialog;
  const [values, setValues] = useState({ school: "", email: "", teams: "1", note: "" });
  const [busy, setBusy] = useState(false);
  const set = (key: keyof typeof values) => (event: React.ChangeEvent<HTMLInputElement>) => setValues((current) => ({ ...current, [key]: event.target.value }));
  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    try {
      const response = await fetch("/api/billing/invoice", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ ...values, teams: Number(values.teams) || 1, team }) });
      if (!response.ok) throw new Error("failed");
      toast.success(fill(f.sent, { email: values.email }));
      onDone();
    } catch {
      toast.error(f.failed);
    } finally {
      setBusy(false);
    }
  }
  const field = "focus-visible:border-brand border-border/60 h-9 w-full rounded-lg border bg-transparent px-2.5 text-sm outline-none";
  return (
    <form onSubmit={submit} className="flex flex-col gap-4">
      <DialogHeader>
        <DialogTitle>{f.title}</DialogTitle>
        <DialogDescription>{f.body}</DialogDescription>
      </DialogHeader>
      <label className="flex flex-col gap-1.5 text-sm">
        {f.school}
        <input required value={values.school} onChange={set("school")} className={field} maxLength={120} />
      </label>
      <label className="flex flex-col gap-1.5 text-sm">
        {f.email}
        <input required type="email" value={values.email} onChange={set("email")} className={field} maxLength={200} />
      </label>
      <label className="flex flex-col gap-1.5 text-sm">
        {f.teams}
        <input required type="number" min={1} max={50} value={values.teams} onChange={set("teams")} className={cn(field, "w-24")} />
      </label>
      <label className="flex flex-col gap-1.5 text-sm">
        {f.note}
        <input value={values.note} onChange={set("note")} className={field} maxLength={300} />
      </label>
      <div className="flex gap-2">
        <Button type="submit" disabled={busy}>
          {f.submit}
        </Button>
        <Button type="button" variant="ghost" onClick={onDone}>
          {messages.workspace.cancel}
        </Button>
      </div>
    </form>
  );
}
