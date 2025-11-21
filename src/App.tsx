import { useState, useEffect } from "react";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "./components/ui/tabs";
import { ExpensesTab } from "./components/ExpensesTab";
import { IncomesTab } from "./components/IncomesTab";
import { InvestmentsTab } from "./components/InvestmentsTab";
import { DashboardTab } from "./components/DashboardTab";
import { SettingsTab } from "./components/SettingsTab";
import { MarketPrices } from "./components/MarketPrices";
import { MarketProvider } from "./context/MarketContext";
import { Toaster } from "./components/ui/sonner";
import { LoginPage } from "./components/LoginPage";
import { RegisterPage } from "./components/RegisterPage";
import { ForgotPasswordPage } from "./components/ForgotPasswordPage";
import { Button } from "./components/ui/button";
import { createClient } from "./utils/supabase/client";
import { projectId, publicAnonKey } from "./utils/supabase/info";
import {
  Wallet,
  TrendingUp,
  LayoutDashboard,
  DollarSign,
  Settings,
  LogOut,
  User,
} from "lucide-react";

type AuthView = 'login' | 'register' | 'forgot-password';

export default function App() {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [authView, setAuthView] = useState<AuthView>('login');
  const [user, setUser] = useState<{ email: string; name: string } | null>(null);
  const [loading, setLoading] = useState(true);

  // Check for existing session on mount
  useEffect(() => {
    const checkSession = async () => {
      try {
        const supabase = createClient();
        const { data: { session }, error } = await supabase.auth.getSession();

        if (session && !error) {
          setIsAuthenticated(true);
          setUser({
            email: session.user.email || '',
            name: session.user.user_metadata?.name || 'Usuario',
          });
        }
      } catch (error) {
        console.error('Error checking session:', error);
      } finally {
        setLoading(false);
      }
    };

    checkSession();
  }, []);

  const handleLogin = async (email: string, password: string) => {
    try {
      const supabase = createClient();
      
      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      console.log('Login response:', { data, error });

      if (error) {
        console.error('Login error:', error);
        throw new Error(error.message || 'Error al iniciar sesión');
      }

      if (data.session) {
        setIsAuthenticated(true);
        setUser({
          email: data.user.email || '',
          name: data.user.user_metadata?.name || 'Usuario',
        });
      } else {
        throw new Error('No se pudo establecer la sesión');
      }
    } catch (error: any) {
      console.error('Login error caught:', error);
      throw error;
    }
  };

  const handleRegister = async (email: string, password: string, name: string) => {
    try {
      console.log('Attempting registration for:', email);
      
      // Use the backend endpoint to create user with email_confirm: true
      const response = await fetch(`https://${projectId}.supabase.co/functions/v1/make-server-ce63cab9/signup`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${publicAnonKey}`,
        },
        body: JSON.stringify({ email, password, name }),
      });

      const data = await response.json();
      console.log('Registration response:', data);

      if (!response.ok) {
        throw new Error(data.error || 'Error al crear la cuenta');
      }

      // After successful registration, login automatically
      await handleLogin(email, password);

      return data;
    } catch (error: any) {
      console.error('Registration error:', error);
      throw error;
    }
  };

  const handleForgotPassword = async (email: string) => {
    const response = await fetch(`https://${projectId}.supabase.co/functions/v1/make-server-ce63cab9/forgot-password`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${publicAnonKey}`,
      },
      body: JSON.stringify({ email }),
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error || 'Error al enviar el email');
    }

    return data;
  };

  const handleLogout = async () => {
    const supabase = createClient();
    await supabase.auth.signOut();
    setIsAuthenticated(false);
    setUser(null);
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600 mx-auto mb-4"></div>
          <p className="text-slate-600">Cargando...</p>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    if (authView === 'register') {
      return (
        <RegisterPage
          onRegister={handleRegister}
          onSwitchToLogin={() => setAuthView('login')}
        />
      );
    }

    if (authView === 'forgot-password') {
      return (
        <ForgotPasswordPage
          onSendResetEmail={handleForgotPassword}
          onSwitchToLogin={() => setAuthView('login')}
        />
      );
    }

    return (
      <LoginPage
        onLogin={handleLogin}
        onSwitchToRegister={() => setAuthView('register')}
        onSwitchToForgotPassword={() => setAuthView('forgot-password')}
      />
    );
  }

  return (
    <MarketProvider>
      <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 p-4 md:p-8">
        <div className="max-w-7xl mx-auto">
          <header className="mb-8">
            <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-4">
              <div>
                <h1 className="text-slate-900 mb-2">
                  Control Financiero Personal1
                </h1>
                <p className="text-slate-600">
                  Administra tus ingresos, gastos e inversiones
                </p>
              </div>
              <div className="flex items-center gap-4">
                <MarketPrices />
                <div className="flex items-center gap-3 bg-white px-4 py-2 rounded-lg shadow-sm">
                  <div className="flex items-center gap-2">
                    <User className="size-4 text-slate-600" />
                    <span className="text-sm text-slate-700">{user?.name}</span>
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={handleLogout}
                    className="text-slate-600 hover:text-red-600"
                  >
                    <LogOut className="size-4" />
                  </Button>
                </div>
              </div>
            </div>
          </header>

          <Tabs defaultValue="dashboard" className="w-full">
            <TabsList className="grid w-full grid-cols-5 mb-8">
              <TabsTrigger
                value="dashboard"
                className="flex items-center gap-2"
              >
                <LayoutDashboard className="size-4" />
                <span className="hidden sm:inline">
                  Dashboard
                </span>
              </TabsTrigger>
              <TabsTrigger
                value="incomes"
                className="flex items-center gap-2"
              >
                <DollarSign className="size-4" />
                <span className="hidden sm:inline">Ingresos</span>
              </TabsTrigger>
              <TabsTrigger
                value="expenses"
                className="flex items-center gap-2"
              >
                <Wallet className="size-4" />
                <span className="hidden sm:inline">Gastos</span>
              </TabsTrigger>
              <TabsTrigger
                value="investments"
                className="flex items-center gap-2"
              >
                <TrendingUp className="size-4" />
                <span className="hidden sm:inline">
                  Inversiones
                </span>
              </TabsTrigger>
              <TabsTrigger
                value="settings"
                className="flex items-center gap-2"
              >
                <Settings className="size-4" />
                <span className="hidden sm:inline">
                  Configuración
                </span>
              </TabsTrigger>
            </TabsList>

            <TabsContent value="dashboard">
              <DashboardTab />
            </TabsContent>

            <TabsContent value="incomes">
              <IncomesTab />
            </TabsContent>

            <TabsContent value="expenses">
              <ExpensesTab />
            </TabsContent>

            <TabsContent value="investments">
              <InvestmentsTab />
            </TabsContent>

            <TabsContent value="settings">
              <SettingsTab />
            </TabsContent>
          </Tabs>
        </div>
      </div>
      <Toaster />
    </MarketProvider>
  );
}