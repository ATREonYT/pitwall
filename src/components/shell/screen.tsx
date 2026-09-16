import { PanelHeader } from "@/components/ui/panel-header";

/** Empty product screen: panel header, display heading, one muted sentence (DESIGN.md §4, empty state). */
export function Screen({ title, empty }: { title: string; empty: string }) {
  return (
    <>
      <PanelHeader label={title} />
      <section className="px-4 py-6 lg:px-5 lg:py-8">
        <h1 className="text-28 lg:text-36">{title}</h1>
        <p className="mt-3 max-w-[65ch] text-16 text-muted">{empty}</p>
      </section>
    </>
  );
}
