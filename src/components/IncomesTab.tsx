import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card';
import { Button } from './ui/button';
import { Plus, Pencil, Trash2, DollarSign, ChevronDown, ChevronRight, Copy } from 'lucide-react';
import { IncomeDialog } from './IncomeDialog';
import { Badge } from './ui/badge';
import { PieChart, Pie, Cell, ResponsiveContainer, Legend, Tooltip } from 'recharts';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';
import { toast } from 'sonner';
import { formatDate } from '../utils/formatDate';

const COLORS = ['#3b82f6', '#22c55e', '#a855f7', '#f97316', '#6366f1', '#14b8a6', '#eab308'];

export interface Income {
  id: string;
  description: string;
  currency: string;
  amount: number;
  exchangeRate: number;
  amountUSD: number;
  category: string;
  date: string;
}

export function IncomesTab() {
  const [incomes, setIncomes] = useState<Income[]>([]);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingIncome, setEditingIncome] = useState<Income | null>(null);
  const [expandedYears, setExpandedYears] = useState<Set<string>>(new Set());
  const [expandedMonths, setExpandedMonths] = useState<Set<string>>(new Set());
  const [incomeCategories, setIncomeCategories] = useState<Array<{ value: string; label: string; color: string }>>([]);
  const [selectedYear, setSelectedYear] = useState<string>('all');

  useEffect(() => {
    const saved = localStorage.getItem('incomes');
    if (saved) {
      setIncomes(JSON.parse(saved));
    }
  }, []);

  useEffect(() => {
    const savedCategories = localStorage.getItem('incomeCategories');
    if (savedCategories) {
      setIncomeCategories(JSON.parse(savedCategories));
    }
    
    // Listen for changes in settings
    const handleStorageChange = () => {
      const updatedCategories = localStorage.getItem('incomeCategories');
      if (updatedCategories) {
        setIncomeCategories(JSON.parse(updatedCategories));
      }
    };
    
    window.addEventListener('storage', handleStorageChange);
    return () => window.removeEventListener('storage', handleStorageChange);
  }, []);

  useEffect(() => {
    localStorage.setItem('incomes', JSON.stringify(incomes));
    window.dispatchEvent(new Event('storage'));
  }, [incomes]);

  const handleAddIncome = (income: Omit<Income, 'id'>) => {
    const newIncome = {
      ...income,
      id: Date.now().toString(),
    };
    setIncomes([newIncome, ...incomes]);
    setIsDialogOpen(false);
  };

  const handleEditIncome = (income: Omit<Income, 'id'>) => {
    if (editingIncome) {
      setIncomes(incomes.map(i => 
        i.id === editingIncome.id ? { ...income, id: i.id } : i
      ));
      setEditingIncome(null);
      setIsDialogOpen(false);
    }
  };

  const handleDeleteIncome = (id: string) => {
    setIncomes(incomes.filter(i => i.id !== id));
  };

  const openEditDialog = (income: Income) => {
    setEditingIncome(income);
    setIsDialogOpen(true);
  };

  const closeDialog = () => {
    setIsDialogOpen(false);
    setEditingIncome(null);
  };

  const handleCopyIncome = (income: Income) => {
    const { id, ...incomeWithoutId } = income;
    const newIncome = {
      ...incomeWithoutId,
      id: Date.now().toString(),
    };
    setIncomes([newIncome, ...incomes]);
    toast.success('Ingreso copiado exitosamente');
  };

  const getCategoryLabel = (value: string) => {
    return incomeCategories.find(c => c.value === value)?.label || value;
  };

  const getCategoryColor = (value: string) => {
    return incomeCategories.find(c => c.value === value)?.color || 'bg-gray-100 text-gray-700';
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

  // Calcular total ARS: ARS directo + (USD * tipo de cambio)
  const totalIncomesARS = incomes.reduce((sum, income) => {
    if (income.currency === 'USD') {
      return sum + ((income.amountUSD || 0) * (income.exchangeRate || 0));
    }
    return sum + (income.amount || 0);
  }, 0);
  
  const totalIncomesUSD = incomes.reduce((sum, income) => sum + (income.amountUSD || 0), 0);

  // Sumarización por año con transacciones
  const incomesByYear = incomes.reduce((acc, income) => {
    const date = new Date(income.date);
    const year = date.getFullYear().toString();
    const month = date.getMonth() + 1;
    const monthYear = `${month}/${year}`;
    
    if (!acc[year]) {
      acc[year] = { 
        totalARS: 0, 
        totalUSD: 0, 
        count: 0,
        months: {} as Record<string, { totalARS: number; totalUSD: number; count: number; transactions: Income[] }>
      };
    }
    
    const arsAmount = income.currency === 'USD' 
      ? (income.amountUSD || 0) * (income.exchangeRate || 0)
      : (income.amount || 0);
    
    acc[year].totalARS += arsAmount;
    acc[year].totalUSD += (income.amountUSD || 0);
    acc[year].count += 1;
    
    // Group by month within year
    if (!acc[year].months[monthYear]) {
      acc[year].months[monthYear] = { totalARS: 0, totalUSD: 0, count: 0, transactions: [] };
    }
    acc[year].months[monthYear].totalARS += arsAmount;
    acc[year].months[monthYear].totalUSD += (income.amountUSD || 0);
    acc[year].months[monthYear].count += 1;
    acc[year].months[monthYear].transactions.push(income);
    
    return acc;
  }, {} as Record<string, { 
    totalARS: number; 
    totalUSD: number; 
    count: number;
    months: Record<string, { totalARS: number; totalUSD: number; count: number; transactions: Income[] }>
  }>);

  const yearData = Object.entries(incomesByYear)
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
  const availableYears = ['all', ...Object.keys(incomesByYear).sort((a, b) => Number(b) - Number(a))];

  // Datos para el gráfico circular filtrado por año
  const filteredIncomes = selectedYear === 'all' 
    ? incomes 
    : incomes.filter(inc => new Date(inc.date).getFullYear().toString() === selectedYear);

  const incomesByCategoryChart = incomeCategories.map((category, index) => {
    const total = filteredIncomes
      .filter(inc => inc.category === category.value)
      .reduce((sum, inc) => {
        if (inc.currency === 'USD') {
          return sum + ((inc.amountUSD || 0) * (inc.exchangeRate || 0));
        }
        return sum + (inc.amount || 0);
      }, 0);
    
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
              <CardTitle>Ingresos</CardTitle>
              <CardDescription>Gestiona y organiza tus ingresos</CardDescription>
            </div>
            <Button onClick={() => setIsDialogOpen(true)}>
              <Plus className="size-4 mr-2" />
              Agregar Ingreso
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
            <div className="p-4 bg-green-50 rounded-lg">
              <p className="text-slate-600 mb-1">Total de Ingresos (ARS)</p>
              <p className="text-slate-900">${totalIncomesARS.toLocaleString('es-AR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</p>
            </div>
            <div className="p-4 bg-blue-50 rounded-lg">
              <p className="text-slate-600 mb-1">Total de Ingresos (USD)</p>
              <p className="text-slate-900">US$ {totalIncomesUSD.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</p>
            </div>
          </div>

          <div className="space-y-3">
            {incomes.length === 0 ? (
              <div className="text-center py-12 text-slate-500">
                <DollarSign className="size-12 mx-auto mb-3 opacity-20" />
                <p>No hay ingresos registrados</p>
                <p className="text-slate-400">Comienza agregando tu primer ingreso</p>
              </div>
            ) : (
              incomes.map((income) => (
                <div
                  key={income.id}
                  className="flex items-center justify-between p-4 bg-white border border-slate-200 rounded-lg hover:shadow-md transition-shadow"
                >
                  <div className="flex-1">
                    <div className="flex items-center gap-3 mb-1">
                      <p className="text-slate-900">{income.description}</p>
                      <Badge className={getCategoryColor(income.category)}>
                        {getCategoryLabel(income.category)}
                      </Badge>
                    </div>
                    <div className="flex items-center gap-4 text-slate-500">
                      <span>{formatDate(income.date)}</span>
                      <span>Tipo de cambio: ${(income.exchangeRate || 0).toLocaleString('es-AR', { minimumFractionDigits: 2 })}</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-4">
                    <div className="text-right">
                      <p className="text-slate-900">${(income.amount || 0).toLocaleString('es-AR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} {income.currency}</p>
                      <p className="text-blue-600">US$ {(income.amountUSD || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</p>
                    </div>
                    <div className="flex gap-2">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => openEditDialog(income)}
                      >
                        <Pencil className="size-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleDeleteIncome(income.id)}
                      >
                        <Trash2 className="size-4 text-red-600" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleCopyIncome(income)}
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
            <CardTitle>Ingresos por Año</CardTitle>
            <CardDescription>Resumen anual de tus ingresos con desglose mensual y por transacción</CardDescription>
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
                                    <span className="text-slate-400 text-xs">{formatDate(transaction.date)}</span>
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

      {/* Gráfico circular de ingresos por categoría */}
      {incomes.length > 0 && (
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle>Ingresos por Categoría</CardTitle>
                <CardDescription>Proporción de ingresos totales (en ARS)</CardDescription>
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
            {incomesByCategoryChart.length > 0 ? (
              <ResponsiveContainer width="100%" height={300}>
                <PieChart>
                  <Pie
                    data={incomesByCategoryChart}
                    cx="50%"
                    cy="50%"
                    labelLine={false}
                    label={(entry) => `${entry.name}: $${entry.value.toLocaleString('es-ES', { maximumFractionDigits: 0 })}`}
                    outerRadius={80}
                    fill="#8884d8"
                    dataKey="value"
                  >
                    {incomesByCategoryChart.map((entry, index) => (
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

      <IncomeDialog
        open={isDialogOpen}
        onOpenChange={closeDialog}
        onSubmit={editingIncome ? handleEditIncome : handleAddIncome}
        income={editingIncome}
        categories={incomeCategories}
      />
    </div>
  );
}