import { useEffect } from "react";
import { Link, useLocation } from "wouter";
import { useAuthStore } from "@/lib/auth";
import { Button } from "@/components/ui/button";
import { LogOut, Home, PlusCircle, Users, LayoutDashboard } from "lucide-react";

interface LayoutProps {
  children: React.ReactNode;
}

export function Layout({ children }: LayoutProps) {
  const [, setLocation] = useLocation();
  const { user, logout } = useAuthStore();

  useEffect(() => {
    if (!user) {
      setLocation("/");
    }
  }, [user, setLocation]);

  if (!user) return null;

  return (
    <div className="min-h-screen bg-background flex flex-col md:flex-row">
      {/* Sidebar / Topbar */}
      <aside className="w-full md:w-64 bg-sidebar border-b md:border-r border-sidebar-border text-sidebar-foreground flex flex-col p-4 md:min-h-screen sticky top-0 z-10 md:static">
        <div className="flex items-center justify-between md:mb-8">
          <Link href="/dashboard" className="text-2xl font-serif font-bold text-sidebar-primary tracking-tight">
            Poket Samiti
          </Link>
          <div className="md:hidden">
            <Button variant="ghost" size="icon" className="text-sidebar-foreground" onClick={logout}>
              <LogOut className="h-5 w-5" />
            </Button>
          </div>
        </div>

        <nav className="hidden md:flex flex-col gap-2 flex-1">
          <Link href="/dashboard">
            <Button variant="ghost" className="w-full justify-start gap-3 text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground text-left">
              <LayoutDashboard className="h-4 w-4" />
              Dashboard
            </Button>
          </Link>
          <Link href="/create">
            <Button variant="ghost" className="w-full justify-start gap-3 text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground text-left">
              <PlusCircle className="h-4 w-4" />
              Create Group
            </Button>
          </Link>
          <Link href="/join">
            <Button variant="ghost" className="w-full justify-start gap-3 text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground text-left">
              <Users className="h-4 w-4" />
              Join Group
            </Button>
          </Link>
        </nav>

        {/* Mobile Nav */}
        <nav className="flex md:hidden items-center justify-between mt-4 overflow-x-auto pb-2 -mx-4 px-4 scrollbar-hide gap-2">
           <Link href="/dashboard">
            <Button variant="secondary" size="sm" className="whitespace-nowrap shrink-0">
              <LayoutDashboard className="h-4 w-4 mr-2" />
              Dashboard
            </Button>
          </Link>
          <Link href="/create">
            <Button variant="secondary" size="sm" className="whitespace-nowrap shrink-0">
              <PlusCircle className="h-4 w-4 mr-2" />
              Create
            </Button>
          </Link>
          <Link href="/join">
            <Button variant="secondary" size="sm" className="whitespace-nowrap shrink-0">
              <Users className="h-4 w-4 mr-2" />
              Join
            </Button>
          </Link>
        </nav>

        <div className="hidden md:block mt-auto pt-8 border-t border-sidebar-border">
          <div className="mb-4">
            <p className="text-sm font-medium opacity-90">{user.name}</p>
            <p className="text-xs opacity-60">{user.phone}</p>
          </div>
          <Button variant="ghost" className="w-full justify-start gap-3 text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground opacity-80" onClick={logout}>
            <LogOut className="h-4 w-4" />
            Logout
          </Button>
        </div>
      </aside>

      <main className="flex-1 p-4 md:p-8 overflow-y-auto max-w-5xl mx-auto w-full">
        {children}
      </main>
    </div>
  );
}
