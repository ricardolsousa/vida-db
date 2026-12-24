// Entry screens (new expense, task, refuel...): open on top, without the bottom bar.
export default function EntryLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="mx-auto min-h-dvh max-w-md px-5 pb-safe pt-safe">
      {children}
    </div>
  );
}
