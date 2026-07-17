import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import { SidebarProvider, SidebarInset, SidebarTrigger } from "@/components/ui/sidebar";
import { AppSidebar } from "@/components/app-sidebar";
import { Separator } from "@/components/ui/separator";
import { RouteProgress } from "@/components/route-progress";
import { ThemeSwitcher } from "@/components/theme-switcher";
import { ScreenGuard } from "@/components/screen-guard";
import { MessageNotifier } from "@/components/message-notifier";


export const Route = createFileRoute("/_authenticated")({
  ssr: false,
  beforeLoad: async () => {
    const { data, error } = await supabase.auth.getUser();
    if (error || !data.user) throw redirect({ to: "/auth" });
    return { user: data.user };
  },
  component: AuthedLayout,
});


function AuthedLayout() {
  return (
    <SidebarProvider>
      <RouteProgress />
      
      <ScreenGuard />
      <MessageNotifier />
      <AppSidebar />
      <SidebarInset className="bg-[radial-gradient(ellipse_at_top_left,_oklch(0.42_0.11_165_/_0.06),transparent_55%)]">

        <header className="sticky top-0 z-20 flex h-14 items-center gap-3 border-b border-border/60 bg-background/70 px-4 backdrop-blur-xl">
          <SidebarTrigger />
          <Separator orientation="vertical" className="h-5" />
          <span className="font-display text-sm font-semibold tracking-tight">Parho Likho</span>
          <div className="ml-auto"><ThemeSwitcher /></div>
        </header>
        <div key={typeof window !== "undefined" ? window.location.pathname : ""} className="p-4 sm:p-6 lg:p-8 animate-fade-in"><Outlet /></div>

      </SidebarInset>
    </SidebarProvider>
  );
}
