import { useState } from "react";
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
import {
  Wallet,
  TrendingUp,
  LayoutDashboard,
  DollarSign,
  Settings,
} from "lucide-react";

export default function App() {
  return (
    <MarketProvider>
      <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 p-4 md:p-8">
        <div className="max-w-7xl mx-auto">
          <header className="mb-8">
            <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-4">
              <div>
                <h1 className="text-slate-900 mb-2">
                  Control Financiero Personal
                </h1>
                <p className="text-slate-600">
                  Administra tus ingresos, gastos e inversiones
                </p>
              </div>
              <MarketPrices />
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