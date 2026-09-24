"use client";

import { useState, type ReactNode } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { fill, messages } from "@/lib/messages";

const q = messages.workspace.quick;

export interface QuickField {
  key: string;
  label: string;
  type?: "text" | "number" | "email" | "date" | "select";
  options?: { value: string; label: string }[];
  placeholder?: string;
  required?: boolean;
  initial?: string;
  /** Shows the field only while this holds, like a spin test's wheel; a hidden field is never required. */
  when?: (values: Record<string, string>) => boolean;
}

/**
 * A small form behind a button: a few fields, one submit, a message either way. Every header
 * action that adds something uses it, so they all behave the same and none of them is a dead
 * button with a label that promises something it does not do.
 */
export function QuickDialog({
  trigger,
  title,
  description,
  fields,
  submit,
  onSubmit,
  success,
  secondary,
}: {
  trigger: ReactNode;
  title: string;
  description?: string;
  fields: QuickField[];
  submit: string;
  /** Return a message to show instead of closing, or nothing when it worked. */
  onSubmit: (values: Record<string, string>) => string | void;
  success: string | ((values: Record<string, string>) => string);
  /** A second action on the left of the footer, like deleting what the form edits. */
  secondary?: { label: string; onClick: () => void; success: string };
}) {
  const [open, setOpen] = useState(false);
  const [values, setValues] = useState<Record<string, string>>(() => Object.fromEntries(fields.map((field) => [field.key, field.initial ?? (field.type === "select" ? (field.options?.[0]?.value ?? "") : "")])));
  const [error, setError] = useState<string | null>(null);

  function submitForm(event: React.FormEvent) {
    event.preventDefault();
    for (const field of fields) {
      if (field.when && !field.when(values)) continue;
      if (field.required && !values[field.key]?.trim()) return setError(fill(q.required, { field: field.label }));
    }
    const problem = onSubmit(values);
    if (problem) return setError(problem);
    toast.success(typeof success === "function" ? success(values) : success);
    setError(null);
    setValues(Object.fromEntries(fields.map((field) => [field.key, field.initial ?? (field.type === "select" ? (field.options?.[0]?.value ?? "") : "")])));
    setOpen(false);
  }

  return (
    <Dialog open={open} onOpenChange={(next) => { setOpen(next); if (!next) setError(null); }}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent className="max-h-[calc(100dvh-2rem)] overflow-y-auto sm:max-w-md">
        <form onSubmit={submitForm} className="flex flex-col gap-4">
          <DialogHeader>
            <DialogTitle>{title}</DialogTitle>
            {description ? <DialogDescription>{description}</DialogDescription> : null}
          </DialogHeader>
          <div className="flex flex-col gap-3">
            {fields.filter((field) => !field.when || field.when(values)).map((field) => (
              <label key={field.key} className="flex flex-col gap-1 text-xs">
                <span className="col-head">{field.label}</span>
                {field.type === "select" ? (
                  <select value={values[field.key] ?? ""} onChange={(event) => setValues((current) => ({ ...current, [field.key]: event.target.value }))} className="border-border/60 bg-panel focus-visible:border-brand h-9 rounded-lg border px-2.5 text-sm outline-none">
                    {(field.options ?? []).map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </select>
                ) : (
                  <input
                    type={field.type ?? "text"}
                    inputMode={field.type === "number" ? "decimal" : undefined}
                    value={values[field.key] ?? ""}
                    placeholder={field.placeholder}
                    autoFocus={field === fields[0]}
                    onChange={(event) => setValues((current) => ({ ...current, [field.key]: event.target.value }))}
                    className="border-border/60 focus-visible:border-brand h-9 rounded-lg border bg-transparent px-2.5 text-sm outline-none placeholder:text-muted-foreground/60"
                  />
                )}
              </label>
            ))}
          </div>
          {error ? <p role="alert" className="text-danger text-xs">{error}</p> : null}
          <DialogFooter>
            {secondary ? (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="text-danger hover:text-danger sm:mr-auto"
                onClick={() => {
                  secondary.onClick();
                  toast.success(secondary.success);
                  setOpen(false);
                }}
              >
                {secondary.label}
              </Button>
            ) : null}
            <Button type="button" variant="ghost" size="sm" onClick={() => setOpen(false)}>
              {q.cancel}
            </Button>
            <Button type="submit" size="sm">
              {submit}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
