import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card';
import { Button } from './ui/button';
import { Plus, Pencil, Trash2, Wallet, ChevronDown, ChevronRight, Copy } from 'lucide-react';
import { ExpenseDialog } from './ExpenseDialog';
import { Badge } from './ui/badge';
import { PieChart, Pie, Cell, ResponsiveContainer, Legend, Tooltip } from 'recharts';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';
import { toast } from 'sonner';
import { formatDate } from '../utils/formatDate';

const COLORS = ['#f97316', '#3b82f6', '#a855f7', '#22c55e', '#ef4444', '#eab308', '#6366f1', '#ec4899', '#6b7280'];

export interface Expense {
  id: string;
  description: string;
  currency: string;
  amount: number;
  amountARS: number;
  exchangeRate: number;
  amountUSD: number;
  category: string;
  date: string;
}

export function ExpensesTab() {
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingExpense, setEditingExpense] = useState<Expense | null>(null);
  const [expandedYears, setExpandedYears] = useState<Set<string>>(new Set());
  const [expandedMonths, setExpandedMonths] = useState<Set<string>>(new Set());
  const [expenseCategories, setExpenseCategories] = useState<Array<{ value: string; label: string; color: string }>>([]);
  const [selectedYear, setSelectedYear] = useState<string>('all');

  useEffect(() => {
    const saved = localStorage.getItem('expenses');
    if (saved) {
      setExpenses(JSON.parse(saved));
    }
  }, []);

  useEffect(() => {
    const savedCategories = localStorage.getItem('expenseCategories');
    if (savedCategories) {
      setExpenseCategories(JSON.parse(savedCategories));
    }
    
    // Listen for changes in settings
    const handleStorageChange = () => {
      const updatedCategories = localStorage.getItem('expenseCategories');
      if (updatedCategories) {
        setExpenseCategories(JSON.parse(updatedCategories));
      }
    };
    
    window.addEventListener('storage', handleStorageChange);
    return () => window.removeEventListener('storage', handleStorageChange);
  }, []);

  useEffect(() => {
    localStorage.setItem('expenses', JSON.stringify(expenses));
    window.dispatchEvent(new Event('storage'));
  }, [expenses]);

  const handleAddExpense = (expense: Omit<Expense, 'id'>) => {
    const newExpense = {
      ...expense,
      id: Date.now().toString(),
    };
    setExpenses([newExpense, ...expenses]);
    setIsDialogOpen(false);
  };

  const handleEditExpense = (expense: Omit<Expense, 'id'>) => {
    if (editingExpense) {
      setExpenses(expenses.map(e => 
        e.id === editingExpense.id ? { ...expense, id: e.id } : e
      ));
      setEditingExpense(null);
      setIsDialogOpen(false);
    }
  };

  const handleDeleteExpense = (id: string) => {
    setExpenses(expenses.filter(e => e.id !== id));
  };

  const openEditDialog = (expense: Expense) => {
    setEditingExpense(expense);
    setIsDialogOpen(true);
  };

  const closeDialog = () => {
    setIsDialogOpen(false);
    setEditingExpense(null);
  };

  const handleCopyExpense = (expense: Expense) => {
    const { id, ...expenseWithoutId } = expense;
    const newExpense = {
      ...expenseWithoutId,
      id: Date.now().toString(),
    };
    setExpenses([newExpense, ...expenses]);
    toast.success('Gasto copiado exitosamente');
  };

  const getCategoryLabel = (value: string) => {
    return expenseCategories.find(c => c.value === value)?.label || value;
  };

  const getCategoryColor = (value: string) => {
    return expenseCategories.find(c => c.value === value)?.color || 'bg-gray-100 text-gray-700';
  };

  const toggleYear = (year: string) => {
    const newExpanded = new Set(expandedYears);
    if (newExpanded.has(year)) {
      newExpanded.delete(year);
    } else {
      newExpanded.add(year);
    }
    setExpandedYears(newExpanded);
  };

  const toggleMonth = (monthYear: string) => {
    const newExpanded = new Set(expandedMonths);
    if (newExpanded.has(monthYear)) {
      newExpanded.delete(monthYear);
    } else {
      newExpanded.add(monthYear);
    }
    setExpandedMonths(newExpanded);
  };

  const totalExpenses = expenses.reduce((sum, expense) => sum + expense.amountARS, 0);
  const totalExpensesUSD = expenses.reduce((sum, expense) => sum + expense.amountUSD, 0);

  // Sumarización por año con transacciones
  const expensesByYear = expenses.reduce((acc, expense) => {
    const date = new Date(expense.date);
    const year = date.getFullYear().toString();
    const month = date.getMonth() + 1;
    const monthYear = `${month}/${year}`;
    
    if (!acc[year]) {
      acc[year] = { 
        totalARS: 0, 
        totalUSD: 0, 
        count: 0,
        months: {} as Record<string, { totalARS: number; totalUSD: number; count: number; transactions: Expense[] }>
      };
    }
    
    acc[year].totalARS += expense.amountARS;
    acc[year].totalUSD += expense.amountUSD;
    acc[year].count += 1;
    
    // Group by month within year
    if (!acc[year].months[monthYear]) {
      acc[year].months[monthYear] = { totalARS: 0, totalUSD: 0, count: 0, transactions: [] };
    }
    acc[year].months[monthYear].totalARS += expense.amountARS;
    acc[year].months[monthYear].totalUSD += expense.amountUSD;
    acc[year].months[monthYear].count += 1;
    acc[year].months[monthYear].transactions.push(expense);
    
    return acc;
  }, {} as Record<string, { 
    totalARS: number; 
    totalUSD: number; 
    count: number;
    months: Record<string, { totalARS: number; totalUSD: number; count: number; transactions: Expense[] }>
  }>);

  const yearData = Object.entries(expensesByYear)
    .sort((a, b) => Number(b[0]) - Number(a[0]))
    .map(([year, data]) => {
      const monthsData = Object.entries(data.months)
        .sort((a, b) => {
          const [monthA] = a[0].split('/').map(Number);
          const [monthB] = b[0].split('/').map(Number);
          return monthB - monthA;
        })
        .map(([monthYear, monthData]) => ({
          monthYear,
          ...monthData,
        }));
      
      return {
        year,
        totalARS: data.totalARS,
        totalUSD: data.totalUSD,
        count: data.count,
        months: monthsData,
      };
    });

  // Obtener lista de años únicos para el filtro
  const availableYears = ['all', ...Object.keys(expensesByYear).sort((a, b) => Number(b) - Number(a))];

  // Datos para el gráfico circular filtrado por año
  const filteredExpenses = selectedYear === 'all' 
    ? expenses 
    : expenses.filter(exp => new Date(exp.date).getFullYear().toString() === selectedYear);

  const expensesByCategoryChart = expenseCategories.map((category, index) => {
    const total = filteredExpenses
      .filter(exp => exp.category === category.value)
      .reduce((sum, exp) => sum + exp.amountARS, 0);
    
    return {
      name: category.label,
      value: total,
      color: COLORS[index % COLORS.length],
    };
  }).filter(cat => cat.value > 0);

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>Gastos</CardTitle>
              <CardDescription>Gestiona y organiza tus gastos mensuales</CardDescription>
            </div>
            <Button onClick={() => setIsDialogOpen(true)}>
              <Plus className="size-4 mr-2" />
              Agregar Gasto
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
            <div className="p-4 bg-orange-50 rounded-lg">
              <p className="text-slate-600 mb-1">Total de Gastos (ARS)</p>
              <p className="text-slate-900">${totalExpenses.toLocaleString('es-AR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</p>
            </div>
            <div className="p-4 bg-blue-50 rounded-lg">
              <p className="text-slate-600 mb-1">Total de Gastos (USD)</p>
              <p className="text-slate-900">US$ {totalExpensesUSD.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</p>
            </div>
          </div>

          <div className="space-y-3">
            {expenses.length === 0 ? (
              <div className="text-center py-12 text-slate-500">
                <Wallet className="size-12 mx-auto mb-3 opacity-20" />
                <p>No hay gastos registrados</p>
                <p className="text-slate-400">Comienza agregando tu primer gasto</p>
              </div>
            ) : (
              expenses.map((expense) => (
                <div
                  key={expense.id}
                  className="flex items-center justify-between p-4 bg-white border border-slate-200 rounded-lg hover:shadow-md transition-shadow"
                >
                  <div className="flex-1">
                    <div className="flex items-center gap-3 mb-1">
                      <p className="text-slate-900">{expense.description}</p>
                      <Badge className={getCategoryColor(expense.category)}>
                        {getCategoryLabel(expense.category)}
                      </Badge>
                    </div>
                    <div className="flex items-center gap-4 text-slate-500">
                      <span>{new Date(expense.date).toLocaleDateString('es-ES')}</span>
                      <span>Tipo de cambio: ${expense.exchangeRate.toLocaleString('es-AR', { minimumFractionDigits: 2 })}</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-4">
                    <div className="text-right">
                      <p className="text-slate-900">${expense.amountARS.toLocaleString('es-AR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ARS</p>
                      <p className="text-blue-600">US$ {expense.amountUSD.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</p>
                    </div>
                    <div className="flex gap-2">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => openEditDialog(expense)}
                      >
                        <Pencil className="size-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleDeleteExpense(expense.id)}
                      >
                        <Trash2 className="size-4 text-red-600" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleCopyExpense(expense)}
                      >
                        <Copy className="size-4 text-green-600" />
                      </Button>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </CardContent>
      </Card>

      {/* Sumarización por Año con drill-down a transacciones */}
      {yearData.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Gastos por Año</CardTitle>
            <CardDescription>Resumen anual de tus gastos con desglose mensual y por transacción</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {yearData.map((item) => (
                <div key={item.year}>
                  <div 
                    className="flex items-center justify-between p-4 bg-slate-50 rounded-lg cursor-pointer hover:bg-slate-100 transition-colors"
                    onClick={() => toggleYear(item.year)}
                  >
                    <div className="flex items-center gap-2">
                      {expandedYears.has(item.year) ? (
                        <ChevronDown className="size-4 text-slate-600" />
                      ) : (
                        <ChevronRight className="size-4 text-slate-600" />
                      )}
                      <div>
                        <p className="text-slate-900">{item.year}</p>
                        <p className="text-slate-500">{item.count} transacciones</p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="text-slate-900">${item.totalARS.toLocaleString('es-AR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ARS</p>
                      <p className="text-blue-600">US$ {item.totalUSD.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</p>
                    </div>
                  </div>
                  
                  {expandedYears.has(item.year) && (
                    <div className="ml-8 mt-2 space-y-2">
                      {item.months.map((month) => (
                        <div key={month.monthYear}>
                          <div 
                            className="flex items-center justify-between p-3 bg-white border border-slate-200 rounded-lg cursor-pointer hover:bg-slate-50 transition-colors"
                            onClick={() => toggleMonth(month.monthYear)}
                          >
                            <div className="flex items-center gap-2">
                              {expandedMonths.has(month.monthYear) ? (
                                <ChevronDown className="size-3 text-slate-600" />
                              ) : (
                                <ChevronRight className="size-3 text-slate-600" />
                              )}
                              <div>
                                <p className="text-slate-700">{month.monthYear}</p>
                                <p className="text-slate-400 text-sm">{month.count} transacciones</p>
                              </div>
                            </div>
                            <div className="text-right">
                              <p className="text-slate-700">${month.totalARS.toLocaleString('es-AR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ARS</p>
                              <p className="text-blue-500 text-sm">US$ {month.totalUSD.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</p>
                            </div>
                          </div>
                          
                          {expandedMonths.has(month.monthYear) && (
                            <div className="ml-6 mt-1 space-y-1">
                              {month.transactions.map((transaction) => (
                                <div 
                                  key={transaction.id}
                                  className="flex items-center justify-between p-2 bg-slate-50 rounded text-sm"
                                >
                                  <div className="flex items-center gap-2">
                                    <Badge className={getCategoryColor(transaction.category)}>
                                      {getCategoryLabel(transaction.category)}
                                    </Badge>
                                    <span className="text-slate-700">{transaction.description}</span>
                                    <span className="text-slate-400 text-xs">{new Date(transaction.date).toLocaleDateString('es-ES')}</span>
                                  </div>
                                  <div className="text-right">
                                    <p className="text-slate-700">${transaction.amountARS.toLocaleString('es-AR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</p>
                                    <p className="text-blue-500 text-xs">US$ {transaction.amountUSD.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</p>
                                  </div>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Gráfico Circular por Categoría */}
      {expenses.length > 0 && (
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle>Gastos por Categoría</CardTitle>
                <CardDescription>Proporción de gastos totales (en ARS)</CardDescription>
              </div>
              <Select value={selectedYear} onValueChange={setSelectedYear}>
                <SelectTrigger className="w-[180px]">
                  <SelectValue placeholder="Filtrar por año" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Todos los años</SelectItem>
                  {availableYears.filter(y => y !== 'all').map((year) => (
                    <SelectItem key={year} value={year}>{year}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </CardHeader>
          <CardContent>
            {expensesByCategoryChart.length > 0 ? (
              <ResponsiveContainer width="100%" height={300}>
                <PieChart>
                  <Pie
                    data={expensesByCategoryChart}
                    cx="50%"
                    cy="50%"
                    labelLine={false}
                    label={(entry) => `${entry.name}: $${entry.value.toLocaleString('es-ES', { maximumFractionDigits: 0 })}`}
                    outerRadius={80}
                    fill="#8884d8"
                    dataKey="value"
                  >
                    {expensesByCategoryChart.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(value: number) => `$${value.toLocaleString('es-ES', { minimumFractionDigits: 2 })}`} />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-[300px] flex items-center justify-center text-slate-500">
                <p>No hay datos para mostrar</p>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      <ExpenseDialog
        open={isDialogOpen}
        onOpenChange={closeDialog}
        onSubmit={editingExpense ? handleEditExpense : handleAddExpense}
        expense={editingExpense}
        categories={expenseCategories}
      />
    </div>
  );
}