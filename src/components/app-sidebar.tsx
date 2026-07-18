import { Link, useRouterState, useNavigate } from "@tanstack/react-router";
import {
  BookOpen, Brain, Calendar, GraduationCap, LayoutDashboard, LibraryBig,
  LineChart, ListChecks, LogOut, MessageCircleQuestion, Handshake as HandshakeIcon, Presentation, Sparkles, Video, Zap, BookMarked,
} from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import {
  Sidebar, SidebarContent, SidebarFooter, SidebarGroup, SidebarGroupContent,
  SidebarGroupLabel, SidebarHeader, SidebarMenu, SidebarMenuButton, SidebarMenuItem,
} from "@/components/ui/sidebar";
import { supabase } from "@/integrations/supabase/client";
import { useIsTeacher, useProfile } from "@/hooks/use-auth";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { useUnreadMentorships } from "@/hooks/use-unread-mentorships";

const studentNav = [
  { title: "Dashboard", url: "/dashboard", icon: LayoutDashboard },
  { title: "Study Materials", url: "/materials", icon: LibraryBig },
  { title: "Courses", url: "/courses", icon: BookOpen },
  { title: "Lectures", url: "/lectures", icon: Video },
  { title: "AI Mock Tests", url: "/mock-tests", icon: Brain },
  { title: "Quiz Rush", url: "/quiz", icon: Zap },
  { title: "Doubt Solver", url: "/doubts", icon: MessageCircleQuestion },
  { title: "Analysis", url: "/analysis", icon: LineChart },
  { title: "Study Plan", url: "/study-plan", icon: Sparkles },
  { title: "Mentorship", url: "/mentorship", icon: HandshakeIcon },
  { title: "Calendar", url: "/calendar", icon: Calendar },
  { title: "Tasks", url: "/tasks", icon: ListChecks },
  { title: "Guide & Rules", url: "/guide", icon: BookMarked },
];

const teacherNav = [
  { title: "Dashboard", url: "/dashboard", icon: LayoutDashboard },
  { title: "My Courses", url: "/teach/courses", icon: BookOpen },
  { title: "My Lectures", url: "/teach/lectures", icon: Presentation },
  { title: "Materials", url: "/materials", icon: LibraryBig },
  { title: "Mentorship", url: "/mentorship", icon: HandshakeIcon },
  { title: "Calendar", url: "/calendar", icon: Calendar },
  { title: "Guide & Rules", url: "/guide", icon: BookMarked },
];

export function AppSidebar() {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const isTeacher = useIsTeacher();
  const { data: profile } = useProfile();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const items = isTeacher ? teacherNav : studentNav;
  const unread = useUnreadMentorships();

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
          <div className="relative grid size-9 shrink-0 place-items-center rounded-xl bg-gradient-gold text-sidebar-primary-foreground shadow-gold">
            <GraduationCap className="size-4.5" />
          </div>
          <div className="grid group-data-[collapsible=icon]:hidden">
            <span className="font-display text-[15px] font-bold leading-tight tracking-tight">Parho Likho</span>
            <span className="text-[10px] font-medium uppercase tracking-[0.14em] text-sidebar-foreground/60">{isTeacher ? "Teacher" : "Student"}</span>
          </div>
        </Link>
      </SidebarHeader>
      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel className="text-[10px] font-semibold uppercase tracking-[0.14em] text-sidebar-foreground/50">{isTeacher ? "Teaching" : "Learning"}</SidebarGroupLabel>

          <SidebarGroupContent>
            <SidebarMenu>
              {items.map((item) => {
                const isMentorship = item.url === "/mentorship";
                const badge = isMentorship && unread.conversations > 0 ? unread.conversations : 0;
                return (
                  <SidebarMenuItem key={item.url}>
                    <SidebarMenuButton asChild isActive={pathname === item.url || (item.url !== "/dashboard" && pathname.startsWith(item.url))}>
                      <Link to={item.url}>
                        <div className="relative">
                          <item.icon />
                          {badge > 0 && (
                            <span className="absolute -right-1.5 -top-1.5 grid min-w-4 h-4 place-items-center rounded-full bg-destructive px-1 text-[10px] font-bold leading-none text-destructive-foreground group-data-[collapsible=icon]:block">
                              {badge > 9 ? "9+" : badge}
                            </span>
                          )}
                        </div>
                        <span>{item.title}</span>
                        {badge > 0 && (
                          <span className="ml-auto rounded-full bg-destructive px-1.5 py-0.5 text-[10px] font-bold leading-none text-destructive-foreground group-data-[collapsible=icon]:hidden">
                            {badge > 9 ? "9+" : badge}
                          </span>
                        )}
                      </Link>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                );
              })}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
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
                  <span className="text-xs text-muted-foreground truncate">{isTeacher ? "Teacher" : "Student"}</span>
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
