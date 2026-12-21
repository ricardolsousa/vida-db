// Entry screens (new expense, task, refuel...): open on top, without the bottom bar.
export default function EntryLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="mx-auto min-h-dvh max-w-md px-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-[max(1.75rem,env(safe-area-inset-top))]">
      {children}
    </div>
  );
}
