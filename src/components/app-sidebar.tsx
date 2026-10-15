import { Link, useRouterState, useNavigate } from "@tanstack/react-router";
import logoAsset from "@/assets/parho-likho-mark.png.asset.json";
import {
  Brain, Calendar, LayoutDashboard, LibraryBig,
  LineChart, ListChecks, LogOut, MessageCircleQuestion, Sparkles, Video, Zap, BookMarked, GraduationCap, Crown, ShieldCheck,
} from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import {
  Sidebar, SidebarContent, SidebarFooter, SidebarGroup, SidebarGroupContent,
  SidebarGroupLabel, SidebarHeader, SidebarMenu, SidebarMenuButton, SidebarMenuItem,
} from "@/components/ui/sidebar";
import { supabase } from "@/integrations/supabase/client";
import { useProfile } from "@/hooks/use-auth";
import { useIsAdmin } from "@/hooks/use-subscription";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";

const navGroups = [
  {
    label: "Overview",
    items: [
      { title: "Dashboard", url: "/dashboard", icon: LayoutDashboard },
      { title: "Analysis", url: "/analysis", icon: LineChart },
    ],
  },
  {
    label: "Learn",
    items: [
      { title: "Study Materials", url: "/materials", icon: LibraryBig },
      { title: "Lectures", url: "/lectures", icon: Video },
    ],
  },
  {
    label: "Practice",
    items: [
      { title: "AI Mock Tests", url: "/mock-tests", icon: Brain },
      { title: "Quiz Rush", url: "/quiz", icon: Zap },
      { title: "Doubt Solver", url: "/doubts", icon: MessageCircleQuestion },
    ],
  },
  {
    label: "Plan",
    items: [
      { title: "Study Plan", url: "/study-plan", icon: Sparkles },
      { title: "Calendar", url: "/calendar", icon: Calendar },
      { title: "Tasks", url: "/tasks", icon: ListChecks },
    ],
  },
  {
    label: "Support",
    items: [
      { title: "Exam Info", url: "/exam-info", icon: GraduationCap },
      { title: "Subscription", url: "/billing", icon: Crown },
      { title: "Guide", url: "/guide", icon: BookMarked },
    ],
  },

];


export function AppSidebar() {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const { data: profile } = useProfile();
  const { data: isAdmin } = useIsAdmin();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const signOut = async () => {
    await queryClient.cancelQueries();
    queryClient.clear();
    await supabase.auth.signOut();
    navigate({ to: "/auth", replace: true });
  };

  const initials = (profile?.full_name ?? "?").split(" ").map((s) => s[0]).slice(0, 2).join("").toUpperCase();

  return (
    <Sidebar collapsible="icon" className="border-r border-sidebar-border">
      <SidebarHeader className="p-3">
        <Link to="/dashboard" className="flex items-center gap-2.5">
          <span className="logo-badge grid size-9 shrink-0 place-items-center p-1"><img src={logoAsset.url} alt="Parho Likho logo" className="size-full object-contain" /></span>
          <div className="grid group-data-[collapsible=icon]:hidden">
            <span className="font-display text-[15px] font-bold leading-tight tracking-tight">Parho Likho</span>
            <span className="text-[10px] font-medium uppercase tracking-[0.14em] text-sidebar-foreground/60">Student</span>
          </div>
        </Link>
      </SidebarHeader>
      <SidebarContent>
        {navGroups.map((group) => (
          <SidebarGroup key={group.label}>
            <SidebarGroupLabel className="text-[10px] font-semibold uppercase tracking-[0.14em] text-sidebar-foreground/50">
              {group.label}
            </SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu>
                {group.items.map((item) => (
                  <SidebarMenuItem key={item.url}>
                    <SidebarMenuButton asChild isActive={pathname === item.url || (item.url !== "/dashboard" && pathname.startsWith(item.url))}>
                      <Link to={item.url}>
                        <item.icon />
                        <span>{item.title}</span>
                      </Link>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                ))}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        ))}
        {isAdmin && (
          <SidebarGroup>
            <SidebarGroupLabel className="text-[10px] font-semibold uppercase tracking-[0.14em] text-sidebar-foreground/50">
              Admin
            </SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu>
                <SidebarMenuItem>
                  <SidebarMenuButton asChild isActive={pathname.startsWith("/admin-payments")}>
                    <Link to="/admin-payments">
                      <ShieldCheck />
                      <span>Payment Approvals</span>
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        )}
      </SidebarContent>
      <SidebarFooter className="p-2">
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton asChild size="lg">
              <Link to="/profile">
                <Avatar className="size-7">
                  {profile?.avatar_url ? <AvatarImage src={profile.avatar_url} /> : null}
                  <AvatarFallback className="text-xs">{initials}</AvatarFallback>
                </Avatar>
                <div className="grid text-left leading-tight group-data-[collapsible=icon]:hidden">
                  <span className="text-sm font-medium truncate">{profile?.full_name ?? "Account"}</span>
                  <span className="text-xs text-muted-foreground truncate">Student</span>
                </div>
              </Link>
            </SidebarMenuButton>
          </SidebarMenuItem>
          <SidebarMenuItem>
            <SidebarMenuButton onClick={signOut}>
              <LogOut /><span>Sign out</span>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
    </Sidebar>
  );
}
