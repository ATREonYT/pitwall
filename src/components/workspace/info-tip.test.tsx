import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { InfoTip } from "@/components/workspace/info-tip";
import { useTour } from "@/lib/tour";

async function settle() {
  await act(async () => {
    vi.advanceTimersByTime(800);
  });
}

describe("an explanation behind an information mark", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    window.localStorage.clear();
    window.sessionStorage.clear();
    useTour.setState({ active: false });
  });
  afterEach(() => vi.useRealTimers());

  it("shows the screen's main note once by itself, and the rest only when asked", async () => {
    render(
      <>
        <InfoTip id="main" title="How the pipeline works" auto>
          <p>Each square is a part.</p>
        </InfoTip>
        <InfoTip id="side" title="About Cars">
          <p>The physical cars.</p>
        </InfoTip>
      </>,
    );
    await settle();
    expect(screen.getByText("Each square is a part.")).toBeInTheDocument();
    expect(screen.queryByText("The physical cars.")).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Got it" }));
    expect(screen.queryByText("Each square is a part.")).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "About Cars" }));
    expect(screen.getByText("The physical cars.")).toBeInTheDocument();
  });

  it("never opens two at once, and waits while the tour is running", async () => {
    useTour.setState({ active: true });
    const { unmount } = render(
      <InfoTip id="first" title="First" auto>
        <p>First note.</p>
      </InfoTip>,
    );
    await settle();
    expect(screen.queryByText("First note.")).not.toBeInTheDocument();
    unmount();

    useTour.setState({ active: false });
    render(
      <>
        <InfoTip id="first" title="First" auto>
          <p>First note.</p>
        </InfoTip>
        <InfoTip id="second" title="Second" auto>
          <p>Second note.</p>
        </InfoTip>
      </>,
    );
    await settle();
    expect(screen.getByText("First note.")).toBeInTheDocument();
    expect(screen.queryByText("Second note.")).not.toBeInTheDocument();
  });

  it("opens by itself once a visit at most, however many screens have one", async () => {
    const { unmount } = render(
      <InfoTip id="calendar" title="How the calendar works" auto>
        <p>Calendar note.</p>
      </InfoTip>,
    );
    await settle();
    expect(screen.getByText("Calendar note.")).toBeInTheDocument();
    unmount();
    render(
      <InfoTip id="aero" title="About Drag" auto>
        <p>Aero note.</p>
      </InfoTip>,
    );
    await settle();
    expect(screen.queryByText("Aero note.")).not.toBeInTheDocument();
  });
});
