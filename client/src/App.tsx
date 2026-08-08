import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/not-found";
import { useAuth } from "@/hooks/useAuth";

// Auth pages
import RoleSelection from "@/pages/role-selection";
import HRRegistration from "@/pages/hr-registration";
import EmployeeRegistration from "@/pages/employee-registration";
import Login from "@/pages/login";
import PasswordResetRequest from "@/pages/password-reset-request";
import PasswordResetConfirm from "@/pages/password-reset-confirm";

// Employee pages
import EmployeeOnboarding from "@/pages/employee/onboarding";
import EmployeeDashboard from "@/pages/employee/dashboard";
import EmployeeCheckin from "@/pages/employee/checkin";
import EnergyChart from "@/pages/employee/energy-chart";
import EmployeeFeedbacks from "@/pages/employee/feedbacks";
import EmployeeSettings from "@/pages/employee/settings";

// HR pages
import HRDashboard from "@/pages/hr/dashboard";
import DepartmentDetail from "@/pages/hr/department-detail";
import EmployeeManagement from "@/pages/hr/employee-management";
import HRSettings from "@/pages/hr/settings";
import RiskAnalysis from "@/pages/hr/risk-analysis";
import HRFeedbacks from "@/pages/hr/feedbacks";
import HelpRequests from "@/pages/hr/help-requests";

// Platform (Super Admin) pages
import PlatformDashboard from "@/pages/platform/dashboard";
import PlatformCompanies from "@/pages/platform/companies";
import TipsManagement from "@/pages/platform/tips-management";
import PlatformSettings from "@/pages/platform/settings";

// Public pages (no auth required)
import PublicTipsManagement from "@/pages/public-tips";

function Router() {
  const { isAuthenticated, isLoading, user } = useAuth();

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="text-center">
          <div className="w-16 h-16 bg-gradient-to-r from-primary to-secondary rounded-2xl flex items-center justify-center mx-auto mb-4 animate-pulse">
            <span className="text-white text-2xl">⚡</span>
          </div>
          <p className="text-muted-foreground">Загрузка...</p>
        </div>
      </div>
    );
  }

  return (
    <Switch>
      {/* Public routes (no auth required) */}
      <Route path="/tips" component={PublicTipsManagement} />
      
      {!isAuthenticated ? (
        <>
          <Route path="/" component={RoleSelection} />
          <Route path="/register/hr" component={HRRegistration} />
          <Route path="/register/employee" component={EmployeeRegistration} />
          <Route path="/login" component={Login} />
          <Route path="/reset-password" component={PasswordResetRequest} />
          <Route path="/reset-password/confirm" component={PasswordResetConfirm} />
        </>
      ) : (
        <>
          {/* Employee routes */}
          {user?.role === "user" && (
            <>
              {!user?.onboardingCompleted ? (
                <Route path="/" component={EmployeeOnboarding} />
              ) : (
                <>
                  <Route path="/" component={EmployeeDashboard} />
                  <Route path="/dashboard" component={EmployeeDashboard} />
                  <Route path="/checkin" component={EmployeeCheckin} />
                  <Route path="/energy-chart" component={EnergyChart} />
                  <Route path="/feedbacks" component={EmployeeFeedbacks} />
                  <Route path="/settings" component={EmployeeSettings} />
                </>
              )}
              <Route path="/onboarding" component={EmployeeOnboarding} />
            </>
          )}
          
          {/* HR routes */}
          {user?.role === "admin" && (
            <>
              <Route path="/" component={HRDashboard} />
              <Route path="/hr/dashboard" component={HRDashboard} />
              <Route path="/hr/department/:id" component={DepartmentDetail} />
              <Route path="/hr/employees" component={EmployeeManagement} />
              <Route path="/hr/settings" component={HRSettings} />
              <Route path="/hr/risk-analysis" component={RiskAnalysis} />
              <Route path="/hr/feedbacks" component={HRFeedbacks} />
              <Route path="/hr/help-requests" component={HelpRequests} />
            </>
          )}

          {/* Platform routes (Super Admin) */}
          {user?.role === "super_admin" && (
            <>
              <Route path="/" component={PlatformDashboard} />
              <Route path="/platform/dashboard" component={PlatformDashboard} />
              <Route path="/platform/companies" component={PlatformCompanies} />
              <Route path="/platform/tips" component={TipsManagement} />
              <Route path="/platform/settings" component={PlatformSettings} />
            </>
          )}
        </>
      )}
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Toaster />
        <Router />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
