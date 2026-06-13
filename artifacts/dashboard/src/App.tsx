import { Switch, Route, Router as WouterRouter } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { Spinner } from "@/components/ui/spinner";
import { AppLayout } from "@/components/layout/app-layout";
import { AuthProvider, useAuth } from "@/lib/auth-context";
import { ProductProvider } from "@/lib/product-context";
import DashboardPage from "@/pages/dashboard";
import TrackerPage from "@/pages/tracker";
import TeamPage from "@/pages/team";
import SettingsPage from "@/pages/settings";
import AdminUsersPage from "@/pages/admin-users";
import AdminImportPage from "@/pages/admin-import";
import LoginPage from "@/pages/login";
import ForceChangePasswordPage from "@/pages/force-change-password";
import NotFound from "@/pages/not-found";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      retry: 1,
    },
  },
});

function AuthedApp() {
  const { user } = useAuth();
  const isSuperadmin = user?.role === "superadmin";

  return (
    <ProductProvider>
      <AppLayout>
        <Switch>
          <Route path="/" component={DashboardPage} />
          <Route path="/tracker" component={TrackerPage} />
          <Route path="/team" component={TeamPage} />
          <Route path="/settings" component={SettingsPage} />
          {isSuperadmin && <Route path="/admin/users" component={AdminUsersPage} />}
          {isSuperadmin && <Route path="/admin/import" component={AdminImportPage} />}
          <Route component={NotFound} />
        </Switch>
      </AppLayout>
    </ProductProvider>
  );
}

function AuthGate() {
  const { user, isLoading } = useAuth();

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Spinner className="h-6 w-6" />
      </div>
    );
  }

  if (!user) {
    return <LoginPage />;
  }

  if (user.mustChangePassword) {
    return <ForceChangePasswordPage />;
  }

  return <AuthedApp />;
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
          <AuthProvider>
            <AuthGate />
          </AuthProvider>
        </WouterRouter>
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
