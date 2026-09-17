import { Chip, ScreenFrame } from "@/components/marketing/screens/frame";
import { messages } from "@/lib/messages";
import { cn } from "@/lib/utils";

const t = messages.marketing.screens.workshop;
const HOURS = [9, 10, 11, 12, 13, 14, 15, 16];
const tones = { brand: "bg-brand text-primary-foreground", muted: "bg-accent text-foreground/80", ok: "bg-ok-dim text-ok", danger: "bg-danger-dim text-danger" } as const;

export function WorkshopScreen() {
  return (
    <ScreenFrame
      title={t.title}
      meta={
        <>
          {t.machines.map((machine) => (
            <Chip key={machine}>{machine}</Chip>
          ))}
        </>
      }
    >
      <div className="grid grid-cols-[2.5rem_repeat(5,minmax(0,1fr))] text-[10px]">
        <div className="border-r border-b" />
        {t.days.map((day) => (
          <div key={day} className="label-mono text-muted-foreground border-r border-b py-2 text-center last:border-r-0">
            {day}
          </div>
        ))}
        <div className="border-r">
          {HOURS.map((hour) => (
            <div key={hour} className="num text-muted-foreground flex h-7 items-start justify-end pr-1.5">
              {hour}
            </div>
          ))}
        </div>
        {t.days.map((day, dayIndex) => (
          <div key={day} className="relative border-r last:border-r-0" style={{ height: `${HOURS.length * 1.75}rem` }}>
            {HOURS.map((hour) => (
              <div key={hour} className="h-7 border-b last:border-b-0" />
            ))}
            {t.bookings
              .filter((booking) => booking.day === dayIndex)
              .map((booking) => (
                <div
                  key={booking.label}
                  className={cn("absolute right-0.5 left-0.5 flex flex-col overflow-hidden rounded-sm px-1.5 py-1 leading-tight", tones[booking.tone as keyof typeof tones])}
                  style={{ top: `${(booking.start - HOURS[0]!) * 1.75}rem`, height: `${booking.hours * 1.75 - 0.15}rem` }}
                >
                  <span className="truncate font-medium">{booking.label}</span>
                  <span className="num truncate opacity-80">{booking.time}</span>
                </div>
              ))}
          </div>
        ))}
      </div>
    </ScreenFrame>
  );
}
