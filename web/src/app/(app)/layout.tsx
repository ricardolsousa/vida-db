import { TabBar } from "@/components/vida/tab-bar";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    // Bottom padding = tab bar height + the iPhone's home-indicator area, so the last item stays visible.
    <div className="mx-auto min-h-dvh max-w-md px-5 pb-[calc(7rem+env(safe-area-inset-bottom))] pt-[max(1.75rem,env(safe-area-inset-top))]">
      {children}
      <TabBar />
    </div>
  );
}
