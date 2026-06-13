import { ReactNode } from "react";
import { Link, useLocation } from "wouter";
import { LayoutDashboard, ListTodo, Users, Settings, LogOut, ShieldCheck, FileSpreadsheet } from "lucide-react";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useLogout } from "@workspace/api-client-react";
import { useAuth } from "@/lib/auth-context";
import { ScopeSwitcher } from "@/components/layout/scope-switcher";

interface AppLayoutProps {
  children: ReactNode;
}

function initialsFor(username: string): string {
  const base = username.split("@")[0];
  const parts = base.split(/[.\-_]/).filter(Boolean);
  if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
  return base.slice(0, 2).toUpperCase();
}

export function AppLayout({ children }: AppLayoutProps) {
  const [location, navigate] = useLocation();
  const { user, reloadUser, clearSession } = useAuth();
  const logout = useLogout();

  const isSuperadmin = user?.role === "superadmin";

  const navigation = [
    { name: "Dashboard", href: "/", icon: LayoutDashboard },
    { name: "Tracker", href: "/tracker", icon: ListTodo },
    { name: "Team", href: "/team", icon: Users },
    ...(isSuperadmin
      ? [
          { name: "Users", href: "/admin/users", icon: ShieldCheck },
          { name: "Import", href: "/admin/import", icon: FileSpreadsheet },
        ]
      : []),
  ];

  const handleLogout = () => {
    logout.mutate(undefined, {
      onSettled: () => {
        clearSession();
        void reloadUser();
      },
    });
  };

  return (
    <div className="min-h-screen bg-background flex">
      <div className="group sticky top-0 z-[60] h-screen w-16 shrink-0">
        <aside className="absolute inset-y-0 left-0 flex w-16 flex-col overflow-hidden border-r bg-card transition-[width] duration-200 ease-in-out group-hover:w-60 group-hover:shadow-xl">
          <div className="flex h-16 items-center gap-2 px-[18px] font-bold text-xl tracking-tight text-primary">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-primary text-primary-foreground">
              T
            </div>
            <span className="whitespace-nowrap opacity-0 transition-opacity duration-200 group-hover:opacity-100">
              TrackerOne
            </span>
          </div>

          <nav className="flex-1 space-y-1 px-3 py-4">
            {navigation.map((item) => {
              const isActive = location === item.href;
              return (
                <Link
                  key={item.name}
                  href={item.href}
                  title={item.name}
                  className={`flex items-center gap-3 rounded-md px-[10px] py-2 text-sm font-medium transition-colors ${
                    isActive
                      ? "bg-primary/10 text-primary"
                      : "text-muted-foreground hover:bg-muted hover:text-foreground"
                  }`}
                >
                  <item.icon className="h-4 w-4 shrink-0" />
                  <span className="whitespace-nowrap opacity-0 transition-opacity duration-200 group-hover:opacity-100">
                    {item.name}
                  </span>
                </Link>
              );
            })}
          </nav>
        </aside>
      </div>

      <div className="flex flex-1 flex-col min-w-0">
        <header className="sticky top-0 z-50 w-full border-b bg-card">
          <div className="flex h-16 items-center px-6 gap-4">
            <div className="ml-auto flex items-center space-x-4">
              <ScopeSwitcher />
              <DropdownMenu>
                <DropdownMenuTrigger className="flex items-center gap-2 outline-none rounded-full focus-visible:ring-2 focus-visible:ring-ring">
                  <Avatar className="h-8 w-8 cursor-pointer">
                    <AvatarFallback className="bg-primary/10 text-primary font-semibold text-xs">
                      {user ? initialsFor(user.username) : "?"}
                    </AvatarFallback>
                  </Avatar>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-56">
                  <DropdownMenuLabel>
                    <div className="flex flex-col gap-1">
                      <span className="truncate text-sm font-medium">{user?.username}</span>
                      <Badge
                        variant={isSuperadmin ? "default" : "secondary"}
                        className="w-fit text-[10px]"
                      >
                        {isSuperadmin ? "Super Admin" : "User"}
                      </Badge>
                    </div>
                  </DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={() => navigate("/settings")}>
                    <Settings className="h-4 w-4 mr-2" />
                    Account settings
                  </DropdownMenuItem>
                  {isSuperadmin && (
                    <DropdownMenuItem onClick={() => navigate("/admin/users")}>
                      <ShieldCheck className="h-4 w-4 mr-2" />
                      Manage users
                    </DropdownMenuItem>
                  )}
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={handleLogout} className="text-destructive focus:text-destructive">
                    <LogOut className="h-4 w-4 mr-2" />
                    Sign out
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </div>
        </header>

        <main className="flex-1 overflow-auto">
          <div className="container mx-auto p-6 max-w-7xl">{children}</div>
        </main>
      </div>
    </div>
  );
}
