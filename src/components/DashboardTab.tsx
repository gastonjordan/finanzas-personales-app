import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card';
import { PieChart, Pie, Cell, ResponsiveContainer, Legend, Tooltip, BarChart, Bar, XAxis, YAxis, CartesianGrid } from 'recharts';
import { Expense } from './ExpensesTab';
import { Income } from './IncomesTab';
import { Investment } from './InvestmentsTab';
import { Wallet, TrendingUp, DollarSign, Calendar, Eye, EyeOff, GripVertical, ArrowUpDown, ArrowUp, ArrowDown } from 'lucide-react';
import { Button } from './ui/button';
import { PatrimonyChart } from './PatrimonyChart';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';

const COLORS = ['#f97316', '#3b82f6', '#a855f7', '#22c55e', '#ef4444', '#eab308', '#6366f1', '#ec4899', '#6b7280'];
const CHART_COLORS = ['#3b82f6', '#22c55e', '#a855f7', '#f97316', '#6366f1', '#14b8a6', '#6b7280'];

interface Category {
  value: string;
  label: string;
  color: string;
}

export function DashboardTab() {
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [incomes, setIncomes] = useState<Income[]>([]);
  const [investments, setInvestments] = useState<Investment[]>([]);
  const [expenseCategories, setExpenseCategories] = useState<Category[]>([]);
  const [incomeCategories, setIncomeCategories] = useState<Category[]>([]);
  const [investmentTypes, setInvestmentTypes] = useState<Category[]>([]);
  const [showExpensesPie, setShowExpensesPie] = useState(true);
  const [showInvestmentsBar, setShowInvestmentsBar] = useState(true);
  const [showInvestmentsPie, setShowInvestmentsPie] = useState(true);
  const [showRecentTransactions, setShowRecentTransactions] = useState(true);
  const [showPatrimonyChart, setShowPatrimonyChart] = useState(true);
  const [showIncomesBar, setShowIncomesBar] = useState(true);
  const [chartOrder, setChartOrder] = useState<string[]>(['patrimony', 'expenses', 'investmentsBar', 'investmentsPie', 'incomesBar', 'transactions']);
  const [draggedIndex, setDraggedIndex] = useState<number | null>(null);
  
  // Filtros
  const [currency, setCurrency] = useState<'USD' | 'ARS'>('USD');
  const [expenseYearFilter, setExpenseYearFilter] = useState<string>('all');
  const [transactionTypeFilter, setTransactionTypeFilter] = useState<string>('all');
  const [transactionLimit, setTransactionLimit] = useState<number>(10);
  const [transactionSortBy, setTransactionSortBy] = useState<'date' | 'type'>('date');
  const [transactionSortOrder, setTransactionSortOrder] = useState<'asc' | 'desc'>('desc');
  
  const [exchangeRate, setExchangeRate] = useState<number>(1000); // Default MEP rate

  const loadData = () => {
    const savedExpenses = localStorage.getItem('expenses');
    const savedIncomes = localStorage.getItem('incomes');
    const savedInvestments = localStorage.getItem('investments');
    const savedExpenseCategories = localStorage.getItem('expenseCategories');
    const savedIncomeCategories = localStorage.getItem('incomeCategories');
    const savedInvestmentTypes = localStorage.getItem('investmentTypes');
    const savedChartOrder = localStorage.getItem('dashboardChartOrder');
    const savedExchangeRate = localStorage.getItem('exchangeRate');
    
    if (savedExpenses) {
      setExpenses(JSON.parse(savedExpenses));
    }
    if (savedIncomes) {
      setIncomes(JSON.parse(savedIncomes));
    }
    if (savedInvestments) {
      setInvestments(JSON.parse(savedInvestments));
    }
    if (savedExpenseCategories) {
      setExpenseCategories(JSON.parse(savedExpenseCategories));
    }
    if (savedIncomeCategories) {
      setIncomeCategories(JSON.parse(savedIncomeCategories));
    }
    if (savedInvestmentTypes) {
      setInvestmentTypes(JSON.parse(savedInvestmentTypes));
    }
    if (savedChartOrder) {
      const parsedOrder = JSON.parse(savedChartOrder);
      // Agregar 'incomesBar' si no existe en el orden guardado
      if (!parsedOrder.includes('incomesBar')) {
        parsedOrder.splice(parsedOrder.length - 1, 0, 'incomesBar'); // Agregar antes de transactions
      }
      setChartOrder(parsedOrder);
    }
    if (savedExchangeRate) {
      setExchangeRate(parseFloat(savedExchangeRate));
    }
  };

  useEffect(() => {
    loadData();
    
    const handleStorageChange = () => {
      loadData();
    };

    window.addEventListener('storage', handleStorageChange);
    return () => window.removeEventListener('storage', handleStorageChange);
  }, []);

  useEffect(() => {
    localStorage.setItem('dashboardChartOrder', JSON.stringify(chartOrder));
  }, [chartOrder]);

  // Fetch MEP exchange rate
  useEffect(() => {
    const fetchMepRate = async () => {
      try {
        const response = await fetch('https://dolarapi.com/v1/dolares/bolsa');
        if (response.ok) {
          const data = await response.json();
          if (data.venta) {
            setExchangeRate(data.venta);
            localStorage.setItem('exchangeRate', data.venta.toString());
          }
        }
      } catch (error) {
        console.error('Error fetching MEP rate:', error);
      }
    };

    fetchMepRate();
  }, []);

  const handleDragStart = (index: number) => {
    setDraggedIndex(index);
  };

  const handleDragOver = (e: React.DragEvent, index: number) => {
    e.preventDefault();
    if (draggedIndex === null || draggedIndex === index) return;

    const newOrder = [...chartOrder];
    const draggedItem = newOrder[draggedIndex];
    newOrder.splice(draggedIndex, 1);
    newOrder.splice(index, 0, draggedItem);
    
    setChartOrder(newOrder);
    setDraggedIndex(index);
  };

  const handleDragEnd = () => {
    setDraggedIndex(null);
  };

  // Función de conversión
  const convertAmount = (amountUSD: number) => {
    return currency === 'USD' ? amountUSD : amountUSD * exchangeRate;
  };

  const formatAmount = (amount: number) => {
    return amount.toLocaleString('es-ES', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  };

  // Calcular totales
  const totalExpenses = expenses.reduce((sum, exp) => sum + exp.amountUSD, 0);
  const totalIncomes = incomes.reduce((sum, inc) => sum + inc.amountUSD, 0);
  const totalInvested = investments.reduce((sum, inv) => sum + inv.amount, 0);
  const totalCurrentValue = investments.reduce((sum, inv) => {
    const totalCoupons = inv.coupons?.reduce((couponSum, coupon) => couponSum + coupon.amount, 0) || 0;
    return sum + inv.currentValue + totalCoupons;
  }, 0);
  const totalGainLoss = totalCurrentValue - totalInvested;
  const netBalance = totalIncomes - totalExpenses;

  // Gastos por categoría con filtro de año
  const filteredExpenses = expenseYearFilter === 'all' 
    ? expenses 
    : expenses.filter(exp => new Date(exp.date).getFullYear().toString() === expenseYearFilter);

  const expensesByCategory = expenseCategories.map((category, index) => {
    const total = filteredExpenses
      .filter(exp => exp.category === category.value)
      .reduce((sum, exp) => sum + exp.amountUSD, 0);
    
    return {
      name: category.label,
      value: convertAmount(total),
      color: COLORS[index % COLORS.length],
    };
  }).filter(cat => cat.value > 0);

  // Obtener años únicos de gastos
  const expenseYears = Array.from(new Set(expenses.map(exp => new Date(exp.date).getFullYear().toString()))).sort();

  // Ingresos por categoría
  const incomesByCategory = incomeCategories.map((category, index) => {
    const total = incomes
      .filter(inc => inc.category === category.value)
      .reduce((sum, inc) => sum + inc.amountUSD, 0);
    
    return {
      name: category.label,
      value: convertAmount(total),
      color: COLORS[index % COLORS.length],
    };
  }).filter(cat => cat.value > 0);

  // Ingresos por mes/año
  const incomesByMonth = (() => {
    const monthlyData = new Map<string, number>();
    
    incomes.forEach(income => {
      const date = new Date(income.date);
      const monthKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
      const current = monthlyData.get(monthKey) || 0;
      monthlyData.set(monthKey, current + income.amountUSD);
    });

    return Array.from(monthlyData.entries())
      .sort((a, b) => a[0].localeCompare(b[0]))
      .map(([key, value]) => {
        const [year, month] = key.split('-');
        return {
          name: `${month}/${year}`,
          Ingresos: convertAmount(value),
        };
      });
  })();

  // Inversiones por tipo con porcentaje
  const investmentsByType = investmentTypes.map((type, index) => {
    const typeInvestments = investments.filter(inv => inv.type === type.value);
    const invested = typeInvestments.reduce((sum, inv) => sum + inv.amount, 0);
    const current = typeInvestments.reduce((sum, inv) => sum + inv.currentValue, 0);
    const gainLoss = current - invested;
    const percentage = invested > 0 ? ((gainLoss / invested) * 100).toFixed(2) : '0.00';
    
    return {
      name: type.label,
      Invertido: convertAmount(invested),
      'Valor Actual': convertAmount(current),
      percentage: parseFloat(percentage),
      displayPercentage: `${percentage}%`,
    };
  }).filter(type => type.Invertido > 0);

  // Inversiones por tipo (gráfico circular)
  const investmentsByTypePie = investmentTypes.map((type, index) => {
    const typeInvestments = investments.filter(inv => inv.type === type.value);
    const totalValue = typeInvestments.reduce((sum, inv) => sum + inv.currentValue, 0);
    
    return {
      name: type.label,
      value: convertAmount(totalValue),
      color: CHART_COLORS[index % CHART_COLORS.length],
    };
  }).filter(type => type.value > 0);

  // Gastos del mes actual
  const currentMonth = new Date().getMonth();
  const currentYear = new Date().getFullYear();
  const monthlyExpenses = expenses.filter(exp => {
    const expDate = new Date(exp.date);
    return expDate.getMonth() === currentMonth && expDate.getFullYear() === currentYear;
  });
  const totalMonthlyExpenses = monthlyExpenses.reduce((sum, exp) => sum + exp.amountUSD, 0);

  // Transacciones recientes unificadas con filtros
  type Transaction = {
    id: string;
    type: 'gasto' | 'ingreso' | 'inversión';
    description: string;
    date: string;
    amount: number;
    color: string;
  };

  const allTransactions: Transaction[] = [
    ...expenses.map(exp => ({
      id: exp.id,
      type: 'gasto' as const,
      description: exp.description,
      date: exp.date,
      amount: -exp.amountUSD,
      color: 'text-red-600',
    })),
    ...incomes.map(inc => ({
      id: inc.id,
      type: 'ingreso' as const,
      description: inc.description,
      date: inc.date,
      amount: inc.amountUSD,
      color: 'text-green-600',
    })),
    ...investments.map(inv => ({
      id: inv.id,
      type: 'inversión' as const,
      description: inv.name,
      date: inv.date,
      amount: inv.amount,
      color: 'text-blue-600',
    })),
  ];

  // Aplicar filtros y ordenamiento
  let filteredTransactions = allTransactions;
  
  if (transactionTypeFilter !== 'all') {
    filteredTransactions = filteredTransactions.filter(t => t.type === transactionTypeFilter);
  }

  // Ordenar
  filteredTransactions.sort((a, b) => {
    if (transactionSortBy === 'date') {
      const dateA = new Date(a.date).getTime();
      const dateB = new Date(b.date).getTime();
      return transactionSortOrder === 'desc' ? dateB - dateA : dateA - dateB;
    } else {
      // Ordenar por tipo
      const typeOrder = { 'ingreso': 1, 'inversión': 2, 'gasto': 3 };
      const comparison = typeOrder[a.type] - typeOrder[b.type];
      return transactionSortOrder === 'desc' ? -comparison : comparison;
    }
  });

  const recentTransactions = transactionLimit === -1 
    ? filteredTransactions 
    : filteredTransactions.slice(0, transactionLimit);

  const CustomTooltip = ({ active, payload }: any) => {
    if (active && payload && payload.length) {
      const data = payload[0].payload;
      return (
        <div className="bg-white p-3 border border-slate-200 rounded-lg shadow-lg">
          <p className="text-slate-900 font-semibold">{data.name}</p>
          {payload.map((entry: any, index: number) => (
            <p key={index} className="text-slate-600">
              {entry.name}: {currency} {formatAmount(entry.value)}
            </p>
          ))}
          {data.displayPercentage && (
            <p className={`font-semibold ${data.percentage >= 0 ? 'text-green-600' : 'text-red-600'}`}>
              Ganancia: {data.displayPercentage}
            </p>
          )}
        </div>
      );
    }
    return null;
  };

  const charts: Record<string, React.ReactNode> = {
    patrimony: showPatrimonyChart && (
      <Card className="cursor-move hover:shadow-lg transition-shadow">
        <CardHeader className="flex flex-row items-center justify-between">
          <div className="flex-1">
            <CardTitle>Evolución del Patrimonio</CardTitle>
            <CardDescription>Progreso de tu patrimonio en el tiempo</CardDescription>
          </div>
          <div className="flex items-center gap-2">
            <Select value={currency} onValueChange={(value: 'USD' | 'ARS') => setCurrency(value)}>
              <SelectTrigger className="w-[100px]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="USD">USD</SelectItem>
                <SelectItem value="ARS">ARS</SelectItem>
              </SelectContent>
            </Select>
            <GripVertical className="size-5 text-slate-400" />
          </div>
        </CardHeader>
        <CardContent>
          <PatrimonyChart currency={currency} exchangeRate={exchangeRate} />
        </CardContent>
      </Card>
    ),
    expenses: showExpensesPie && (
      <Card className="cursor-move hover:shadow-lg transition-shadow">
        <CardHeader className="flex flex-row items-center justify-between">
          <div className="flex-1">
            <CardTitle>Gastos por Categoría</CardTitle>
            <CardDescription>Distribución de tus gastos</CardDescription>
          </div>
          <div className="flex items-center gap-2">
            <Select value={expenseYearFilter} onValueChange={setExpenseYearFilter}>
              <SelectTrigger className="w-[120px]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todos</SelectItem>
                {expenseYears.map(year => (
                  <SelectItem key={year} value={year}>{year}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={currency} onValueChange={(value: 'USD' | 'ARS') => setCurrency(value)}>
              <SelectTrigger className="w-[100px]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="USD">USD</SelectItem>
                <SelectItem value="ARS">ARS</SelectItem>
              </SelectContent>
            </Select>
            <GripVertical className="size-5 text-slate-400" />
          </div>
        </CardHeader>
        <CardContent>
          {expensesByCategory.length > 0 ? (
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie
                  data={expensesByCategory}
                  cx="50%"
                  cy="50%"
                  labelLine={false}
                  label={(entry) => `${entry.name}: ${currency} ${formatAmount(entry.value)}`}
                  outerRadius={80}
                  fill="#8884d8"
                  dataKey="value"
                >
                  {expensesByCategory.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip formatter={(value: number) => `${currency} ${formatAmount(value)}`} />
              </PieChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-[300px] flex items-center justify-center text-slate-500">
              <div className="text-center">
                <Wallet className="size-12 mx-auto mb-3 opacity-20" />
                <p>No hay datos de gastos para mostrar</p>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    ),
    investmentsBar: showInvestmentsBar && (
      <Card className="cursor-move hover:shadow-lg transition-shadow">
        <CardHeader className="flex flex-row items-center justify-between">
          <div className="flex-1">
            <CardTitle>Inversiones por Tipo</CardTitle>
            <CardDescription>Comparación de inversión vs valor actual con % de ganancia</CardDescription>
          </div>
          <div className="flex items-center gap-2">
            <Select value={currency} onValueChange={(value: 'USD' | 'ARS') => setCurrency(value)}>
              <SelectTrigger className="w-[100px]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="USD">USD</SelectItem>
                <SelectItem value="ARS">ARS</SelectItem>
              </SelectContent>
            </Select>
            <GripVertical className="size-5 text-slate-400" />
          </div>
        </CardHeader>
        <CardContent>
          {investmentsByType.length > 0 ? (
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={investmentsByType}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="name" />
                <YAxis />
                <Tooltip content={<CustomTooltip />} />
                <Legend />
                <Bar dataKey="Invertido" fill="#3b82f6" />
                <Bar dataKey="Valor Actual" fill="#22c55e" />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-[300px] flex items-center justify-center text-slate-500">
              <div className="text-center">
                <TrendingUp className="size-12 mx-auto mb-3 opacity-20" />
                <p>No hay datos de inversiones para mostrar</p>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    ),
    investmentsPie: showInvestmentsPie && (
      <Card className="cursor-move hover:shadow-lg transition-shadow">
        <CardHeader className="flex flex-row items-center justify-between">
          <div className="flex-1">
            <CardTitle>Distribución de Inversiones</CardTitle>
            <CardDescription>Proporción de inversiones por tipo</CardDescription>
          </div>
          <div className="flex items-center gap-2">
            <Select value={currency} onValueChange={(value: 'USD' | 'ARS') => setCurrency(value)}>
              <SelectTrigger className="w-[100px]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="USD">USD</SelectItem>
                <SelectItem value="ARS">ARS</SelectItem>
              </SelectContent>
            </Select>
            <GripVertical className="size-5 text-slate-400" />
          </div>
        </CardHeader>
        <CardContent>
          {investmentsByTypePie.length > 0 ? (
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie
                  data={investmentsByTypePie}
                  cx="50%"
                  cy="50%"
                  labelLine={false}
                  label={(entry) => `${entry.name}: ${currency} ${formatAmount(entry.value)}`}
                  outerRadius={80}
                  fill="#8884d8"
                  dataKey="value"
                >
                  {investmentsByTypePie.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip formatter={(value: number) => `${currency} ${formatAmount(value)}`} />
              </PieChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-[300px] flex items-center justify-center text-slate-500">
              <div className="text-center">
                <TrendingUp className="size-12 mx-auto mb-3 opacity-20" />
                <p>No hay datos de inversiones para mostrar</p>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    ),
    incomesBar: showIncomesBar && (
      <Card className="cursor-move hover:shadow-lg transition-shadow">
        <CardHeader className="flex flex-row items-center justify-between">
          <div className="flex-1">
            <CardTitle>Ingresos por Mes</CardTitle>
            <CardDescription>Total de ingresos por mes y año</CardDescription>
          </div>
          <div className="flex items-center gap-2">
            <Select value={currency} onValueChange={(value: 'USD' | 'ARS') => setCurrency(value)}>
              <SelectTrigger className="w-[100px]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="USD">USD</SelectItem>
                <SelectItem value="ARS">ARS</SelectItem>
              </SelectContent>
            </Select>
            <GripVertical className="size-5 text-slate-400" />
          </div>
        </CardHeader>
        <CardContent>
          {incomesByMonth.length > 0 ? (
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={incomesByMonth}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="name" />
                <YAxis />
                <Tooltip formatter={(value: number) => `${currency} ${formatAmount(value)}`} />
                <Legend />
                <Bar dataKey="Ingresos" fill="#22c55e" />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-[300px] flex items-center justify-center text-slate-500">
              <div className="text-center">
                <DollarSign className="size-12 mx-auto mb-3 opacity-20" />
                <p>No hay datos de ingresos para mostrar</p>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    ),
    transactions: showRecentTransactions && (
      <Card className="cursor-move hover:shadow-lg transition-shadow">
        <CardHeader className="flex flex-row items-center justify-between">
          <div className="flex-1">
            <CardTitle>Transacciones Recientes</CardTitle>
            <CardDescription>Todas las transacciones con filtros</CardDescription>
          </div>
          <div className="flex items-center gap-2">
            <Select value={transactionTypeFilter} onValueChange={setTransactionTypeFilter}>
              <SelectTrigger className="w-[140px]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todos los tipos</SelectItem>
                <SelectItem value="gasto">Gastos</SelectItem>
                <SelectItem value="ingreso">Ingresos</SelectItem>
                <SelectItem value="inversión">Inversiones</SelectItem>
              </SelectContent>
            </Select>
            <Select value={transactionLimit.toString()} onValueChange={(value) => setTransactionLimit(parseInt(value))}>
              <SelectTrigger className="w-[100px]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="10">10</SelectItem>
                <SelectItem value="25">25</SelectItem>
                <SelectItem value="50">50</SelectItem>
                <SelectItem value="-1">Todas</SelectItem>
              </SelectContent>
            </Select>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                if (transactionSortBy === 'date') {
                  setTransactionSortOrder(transactionSortOrder === 'desc' ? 'asc' : 'desc');
                } else {
                  setTransactionSortBy('date');
                  setTransactionSortOrder('desc');
                }
              }}
              title="Ordenar por fecha"
            >
              <Calendar className="size-4" />
              {transactionSortBy === 'date' && (
                transactionSortOrder === 'desc' ? <ArrowDown className="size-3 ml-1" /> : <ArrowUp className="size-3 ml-1" />
              )}
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                if (transactionSortBy === 'type') {
                  setTransactionSortOrder(transactionSortOrder === 'desc' ? 'asc' : 'desc');
                } else {
                  setTransactionSortBy('type');
                  setTransactionSortOrder('asc');
                }
              }}
              title="Ordenar por tipo"
            >
              <ArrowUpDown className="size-4" />
              {transactionSortBy === 'type' && (
                transactionSortOrder === 'desc' ? <ArrowDown className="size-3 ml-1" /> : <ArrowUp className="size-3 ml-1" />
              )}
            </Button>
            <GripVertical className="size-5 text-slate-400" />
          </div>
        </CardHeader>
        <CardContent>
          {recentTransactions.length > 0 ? (
            <div className="h-[240px] overflow-y-auto pr-2">
              <div className="space-y-3">{recentTransactions.map((transaction) => (
                <div key={transaction.id} className="flex justify-between items-center p-3 bg-slate-50 rounded-lg">
                  <div className="flex-1">
                    <div className="flex items-center gap-2">
                      <p className="text-slate-900">{transaction.description}</p>
                      <span className={`text-xs px-2 py-0.5 rounded-full ${
                        transaction.type === 'gasto' ? 'bg-red-100 text-red-700' :
                        transaction.type === 'ingreso' ? 'bg-green-100 text-green-700' :
                        'bg-blue-100 text-blue-700'
                      }`}>
                        {transaction.type}
                      </span>
                    </div>
                    <p className="text-slate-500 mt-1">
                      {new Date(transaction.date).toLocaleDateString('es-ES', { day: '2-digit', month: '2-digit', year: 'numeric' })}
                    </p>
                  </div>
                  <p className={`${transaction.color} ml-4`}>
                    {transaction.amount >= 0 ? '+' : ''}{currency} {formatAmount(Math.abs(convertAmount(transaction.amount)))}
                  </p>
                </div>
              ))}</div>
            </div>
          ) : (
            <div className="h-[300px] flex items-center justify-center text-slate-500">
              <div className="text-center">
                <DollarSign className="size-12 mx-auto mb-3 opacity-20" />
                <p>No hay transacciones que coincidan con los filtros</p>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    ),
  };

  return (
    <div className="space-y-6">
      {/* Controles de visualización de gráficos */}
      <Card>
        <CardHeader>
          <CardTitle>Controles de Visualización</CardTitle>
          <CardDescription>Muestra u oculta los gráficos del dashboard. Arrastra los gráficos para reordenarlos.</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex flex-wrap gap-3">
            <Button
              variant={showPatrimonyChart ? "default" : "outline"}
              size="sm"
              onClick={() => setShowPatrimonyChart(!showPatrimonyChart)}
            >
              {showPatrimonyChart ? <Eye className="size-4 mr-2" /> : <EyeOff className="size-4 mr-2" />}
              Evolución Patrimonio
            </Button>
            <Button
              variant={showExpensesPie ? "default" : "outline"}
              size="sm"
              onClick={() => setShowExpensesPie(!showExpensesPie)}
            >
              {showExpensesPie ? <Eye className="size-4 mr-2" /> : <EyeOff className="size-4 mr-2" />}
              Gastos por Categoría
            </Button>
            <Button
              variant={showInvestmentsBar ? "default" : "outline"}
              size="sm"
              onClick={() => setShowInvestmentsBar(!showInvestmentsBar)}
            >
              {showInvestmentsBar ? <Eye className="size-4 mr-2" /> : <EyeOff className="size-4 mr-2" />}
              Inversiones (Barras)
            </Button>
            <Button
              variant={showInvestmentsPie ? "default" : "outline"}
              size="sm"
              onClick={() => setShowInvestmentsPie(!showInvestmentsPie)}
            >
              {showInvestmentsPie ? <Eye className="size-4 mr-2" /> : <EyeOff className="size-4 mr-2" />}
              Distribución de Inversiones
            </Button>
            <Button
              variant={showIncomesBar ? "default" : "outline"}
              size="sm"
              onClick={() => setShowIncomesBar(!showIncomesBar)}
            >
              {showIncomesBar ? <Eye className="size-4 mr-2" /> : <EyeOff className="size-4 mr-2" />}
              Ingresos por Mes
            </Button>
            <Button
              variant={showRecentTransactions ? "default" : "outline"}
              size="sm"
              onClick={() => setShowRecentTransactions(!showRecentTransactions)}
            >
              {showRecentTransactions ? <Eye className="size-4 mr-2" /> : <EyeOff className="size-4 mr-2" />}
              Transacciones Recientes
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Resumen de estadísticas */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-slate-600">Gastos Totales</CardTitle>
            <Wallet className="size-4 text-slate-600" />
          </CardHeader>
          <CardContent>
            <div className="text-slate-900">{currency} {formatAmount(convertAmount(totalExpenses))}</div>
            <p className="text-slate-500 mt-1">Todos los gastos</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-slate-600">Gastos del Mes</CardTitle>
            <Calendar className="size-4 text-slate-600" />
          </CardHeader>
          <CardContent>
            <div className="text-slate-900">{currency} {formatAmount(convertAmount(totalMonthlyExpenses))}</div>
            <p className="text-slate-500 mt-1">{monthlyExpenses.length} transacciones</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-slate-600">Total Invertido</CardTitle>
            <DollarSign className="size-4 text-slate-600" />
          </CardHeader>
          <CardContent>
            <div className="text-slate-900">{currency} {formatAmount(convertAmount(totalInvested))}</div>
            <p className="text-slate-500 mt-1">Valor actual: {currency} {formatAmount(convertAmount(totalCurrentValue))}</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-slate-600">Rendimiento</CardTitle>
            <TrendingUp className="size-4 text-slate-600" />
          </CardHeader>
          <CardContent>
            <div className={totalGainLoss >= 0 ? 'text-green-600' : 'text-red-600'}>
              {totalGainLoss >= 0 ? '+' : '-'}{currency} {formatAmount(convertAmount(Math.abs(totalGainLoss)))}
            </div>
            <p className="text-slate-500 mt-1">
              {totalInvested > 0 ? `${((totalGainLoss / totalInvested) * 100).toFixed(2)}%` : '0%'} de retorno
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Gráficos con drag and drop */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {chartOrder.map((chartId, index) => {
          const chart = charts[chartId];
          if (!chart) return null;
          
          return (
            <div
              key={chartId}
              draggable
              onDragStart={() => handleDragStart(index)}
              onDragOver={(e) => handleDragOver(e, index)}
              onDragEnd={handleDragEnd}
              className={draggedIndex === index ? 'opacity-50' : ''}
            >
              {chart}
            </div>
          );
        })}
      </div>
    </div>
  );
}