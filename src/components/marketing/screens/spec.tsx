import { Chip, ScreenFrame } from "@/components/marketing/screens/frame";
import { messages } from "@/lib/messages";

const t = messages.marketing.screens.spec;

export function SpecScreen() {
  return (
    <ScreenFrame title={t.title} meta={<Chip>{t.ruleset}</Chip>}>
      <table className="w-full table-fixed text-xs">
        <thead>
          <tr className="label-mono text-muted-foreground border-b text-left">
            <th className="w-[34%] px-3 py-2 font-normal sm:px-4">{t.columns[0]}</th>
            <th className="num w-[24%] px-3 py-2 text-right font-normal sm:w-auto">{t.columns[1]}</th>
            <th className="num hidden px-3 py-2 text-right font-normal md:table-cell">{t.columns[2]}</th>
            <th className="px-3 py-2 text-right font-normal sm:px-4">{t.columns[3]}</th>
          </tr>
        </thead>
        <tbody>
          {t.rows.map((row) => (
            <tr key={row.name} className="border-b last:border-b-0">
              <td className="truncate px-3 py-2.5 font-medium sm:px-4">{row.name}</td>
              <td className="num px-3 py-2.5 text-right">{row.value}</td>
              <td className="num text-muted-foreground hidden px-3 py-2.5 text-right md:table-cell">{row.rule}</td>
              <td className="px-3 py-2.5 text-right sm:px-4">{row.pass ? <Chip tone="ok">{t.pass}</Chip> : <Chip tone="danger">{row.penalty}</Chip>}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <div className="flex flex-wrap items-center justify-between gap-2 border-t px-4 py-2.5 text-xs">
        <span className="text-muted-foreground">{t.summary}</span>
        <span className="text-danger font-medium">{t.atStake}</span>
      </div>
    </ScreenFrame>
  );
}
