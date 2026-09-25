"use client";

import { useState } from "react";
import { Plus, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { QuickDialog } from "@/components/workspace/quick-dialog";
import { EmptyRow, Row, Screen, Section } from "@/components/workspace/row";
import { Meter } from "@/components/workspace/stat";
import { fill, messages } from "@/lib/messages";
import { IDENTITY_KEYS, parseHex } from "@/lib/pitch/model";
import { useSeason } from "@/lib/season/store";
import { cn } from "@/lib/utils";

const id = messages.screens.pitch.identity;

/** Keeps colour ids unique without a counter, as the store does for everything else. */
const colourId = () => `c-${Date.now().toString(36).slice(-4)}${Math.random().toString(36).slice(2, 6)}`;

/**
 * The team's look in one place: its colours with exact values, its type, its line, where the logo
 * lives, and a check that the car, the stand, the documents and the rest all follow it. Judges
 * score identity on its own and again through everything else, so consistency is the whole game.
 */
export function IdentityView() {
  const season = useSeason((state) => state.season);
  const setIdentity = useSeason((state) => state.setIdentity);
  const identity = season.identity;
  const done = IDENTITY_KEYS.filter((key) => identity.follows[key]).length;

  return (
    <Screen>
      <div className="grid gap-(--screen-gap) xl:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)] [&>*]:min-w-0">
        <div className="flex flex-col gap-(--screen-gap)">
          <Section label={id.colours} count={identity.colours.length} action={<ColourDialog />}>
            <p className="text-muted-foreground px-2 pt-1 pb-1 text-xs text-pretty">{id.coloursNote}</p>
            {identity.colours.length === 0 ? <EmptyRow>{id.noColours}</EmptyRow> : null}
            {identity.colours.map((colour) => (
              <Row
                key={colour.id}
                leading={<span className="border-border/60 block size-4 rounded-[4px] border" style={{ background: colour.hex }} aria-hidden="true" />}
                title={colour.name}
                meta={[colour.hex, colour.use].filter(Boolean).join(" · ")}
                trailing={
                  <Button size="icon" variant="ghost" className="size-7" aria-label={fill(id.removeColour, { name: colour.name })} onClick={() => setIdentity({ colours: identity.colours.filter((entry) => entry.id !== colour.id) })}>
                    <X className="size-3.5" />
                  </Button>
                }
              />
            ))}
            {identity.colours.length > 0 ? (
              <div className="flex h-8 overflow-hidden rounded-lg px-2 pb-2" aria-hidden="true">
                {identity.colours.map((colour, index) => (
                  <span key={colour.id} className={cn("h-full", index === 0 ? "flex-[3]" : "flex-1")} style={{ background: colour.hex }} />
                ))}
              </div>
            ) : null}
          </Section>
          <DetailsSection />
        </div>

        <Section label={id.follows} action={<span className="num text-muted-foreground text-[0.6875rem]">{fill(id.coverage, { done, total: IDENTITY_KEYS.length })}</span>}>
          <p className="text-muted-foreground px-2 pt-1 pb-1 text-xs text-pretty">{id.followsNote}</p>
          <Meter value={done} max={IDENTITY_KEYS.length} tone={done === IDENTITY_KEYS.length ? "ok" : "brand"} className="mx-2 mb-1 h-1.5 w-auto" />
          {IDENTITY_KEYS.map((key) => (
            <Row
              key={key}
              leading={<Checkbox id={`follows-${key}`} checked={identity.follows[key] === true} onCheckedChange={(next) => setIdentity({ follows: { ...identity.follows, [key]: next === true } })} className="size-4 rounded-[3px]" />}
              title={
                <label htmlFor={`follows-${key}`} className="cursor-pointer">
                  {id.keys[key]}
                </label>
              }
            />
          ))}
        </Section>
      </div>
    </Screen>
  );
}

/** Fonts, the tagline and where the logo lives, saved together. */
function DetailsSection() {
  const identity = useSeason((state) => state.season.identity);
  const setIdentity = useSeason((state) => state.setIdentity);
  const [draft, setDraft] = useState(() => ({ heading: identity.fonts.heading, body: identity.fonts.body, tagline: identity.tagline, logoNote: identity.logoNote }));
  const field = (key: keyof typeof draft, label: string, placeholder = "") => (
    <label className="flex min-w-0 flex-col gap-1 text-xs">
      <span className="col-head">{label}</span>
      <input value={draft[key]} placeholder={placeholder} onChange={(event) => setDraft((current) => ({ ...current, [key]: event.target.value }))} className="border-border/60 focus-visible:border-brand h-9 min-w-0 rounded-lg border bg-transparent px-2.5 text-sm outline-none" />
    </label>
  );
  return (
    <Section label={id.details}>
      <form
        className="flex flex-col gap-3 px-2 pt-1 pb-2"
        onSubmit={(event) => {
          event.preventDefault();
          setIdentity({ fonts: { heading: draft.heading.trim(), body: draft.body.trim() }, tagline: draft.tagline.trim(), logoNote: draft.logoNote.trim() });
          toast.success(id.saved);
        }}
      >
        <div className="grid gap-3 sm:grid-cols-2">
          {field("heading", `${id.fonts}: ${id.heading}`)}
          {field("body", `${id.fonts}: ${id.body}`)}
        </div>
        {field("tagline", id.tagline, id.taglinePlaceholder)}
        {field("logoNote", id.logo, id.logoPlaceholder)}
        <Button type="submit" size="xs" variant="outline" className="self-start">
          {id.save}
        </Button>
      </form>
    </Section>
  );
}

function ColourDialog() {
  const identity = useSeason((state) => state.season.identity);
  const setIdentity = useSeason((state) => state.setIdentity);
  const d = id.colourDialog;
  return (
    <QuickDialog
      trigger={
        <Button size="xs" variant="ghost">
          <Plus />
          {id.addColour}
        </Button>
      }
      title={d.title}
      fields={[
        { key: "name", label: d.name, placeholder: d.namePlaceholder, required: true },
        { key: "hex", label: d.hex, placeholder: d.hexPlaceholder, required: true },
        { key: "use", label: d.use, placeholder: d.usePlaceholder },
      ]}
      submit={d.submit}
      onSubmit={(values) => {
        const hex = parseHex(values.hex ?? "");
        if (!hex) return d.invalid;
        setIdentity({ colours: [...identity.colours, { id: colourId(), name: values.name!.trim(), hex, use: values.use?.trim() ?? "" }] });
      }}
      success={(values) => fill(d.added, { name: values.name!.trim() })}
    />
  );
}
