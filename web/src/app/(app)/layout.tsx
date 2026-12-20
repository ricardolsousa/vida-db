import { TabBar } from "@/components/vida/tab-bar";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="mx-auto min-h-dvh max-w-md px-5 pb-28 pt-[max(1.75rem,env(safe-area-inset-top))]">
      {children}
      <TabBar />
    </div>
  );
}
