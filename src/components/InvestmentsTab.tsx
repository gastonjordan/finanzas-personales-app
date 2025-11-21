import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card';
import { Button } from './ui/button';
import { Plus, Pencil, Trash2, TrendingUp, TrendingDown, ChevronDown, ChevronRight, Copy } from 'lucide-react';
import { InvestmentDialog } from './InvestmentDialog';
import { Badge } from './ui/badge';
import { PieChart, Pie, Cell, ResponsiveContainer, Legend, Tooltip } from 'recharts';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';
import { toast } from 'sonner';
import { formatDate } from '../utils/formatDate';

export interface Coupon {
  id: string;
  amount: number;
  date: string;
}

export interface Investment {
  id: string;
  name: string;
  type: string;
  currency?: string;
  amount: number;
  exchangeRate?: number;
  currentValue: number;
  date: string;
  coupons?: Coupon[];
}

const INVESTMENT_TYPES = [
  { value: 'stocks', label: 'Acciones', color: 'bg-blue-100 text-blue-700' },
  { value: 'bonds', label: 'Bonos', color: 'bg-green-100 text-green-700' },
  { value: 'crypto', label: 'Criptomonedas', color: 'bg-purple-100 text-purple-700' },
  { value: 'real-estate', label: 'Bienes Raíces', color: 'bg-orange-100 text-orange-700' },
  { value: 'mutual-funds', label: 'Fondos Mutuos', color: 'bg-indigo-100 text-indigo-700' },
  { value: 'savings', label: 'Ahorros', color: 'bg-teal-100 text-teal-700' },
  { value: 'other', label: 'Otros', color: 'bg-gray-100 text-gray-700' },
];

export function InvestmentsTab() {
  const [investments, setInvestments] = useState<Investment[]>([]);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingInvestment, setEditingInvestment] = useState<Investment | null>(null);
  const [investmentTypes, setInvestmentTypes] = useState<Array<{ value: string; label: string; color: string }>>([]);
  const [expandedYears, setExpandedYears] = useState<Set<string>>(new Set());
  const [expandedMonths, setExpandedMonths] = useState<Set<string>>(new Set());
  const [selectedYear, setSelectedYear] = useState<string>('all');

  useEffect(() => {
    const saved = localStorage.getItem('investments');
    if (saved) {
      setInvestments(JSON.parse(saved));
    }
  }, []);

  useEffect(() => {
    const savedTypes = localStorage.getItem('investmentTypes');
    if (savedTypes) {
      setInvestmentTypes(JSON.parse(savedTypes));
    }
    
    // Listen for changes in settings
    const handleStorageChange = () => {
      const updatedTypes = localStorage.getItem('investmentTypes');
      if (updatedTypes) {
        setInvestmentTypes(JSON.parse(updatedTypes));
      }
    };
    
    window.addEventListener('storage', handleStorageChange);
    return () => window.removeEventListener('storage', handleStorageChange);
  }, []);

  useEffect(() => {
    localStorage.setItem('investments', JSON.stringify(investments));
    window.dispatchEvent(new Event('storage'));
  }, [investments]);

  const handleAddInvestment = (investment: Omit<Investment, 'id'>) => {
    const newInvestment = {
      ...investment,
      id: Date.now().toString(),
    };
    setInvestments([newInvestment, ...investments]);
    setIsDialogOpen(false);
  };

  const handleEditInvestment = (investment: Omit<Investment, 'id'>) => {
    if (editingInvestment) {
      setInvestments(investments.map(i => 
        i.id === editingInvestment.id ? { ...investment, id: i.id } : i
      ));
      setEditingInvestment(null);
      setIsDialogOpen(false);
    }
  };

  const handleDeleteInvestment = (id: string) => {
    setInvestments(investments.filter(i => i.id !== id));
  };

  const openEditDialog = (investment: Investment) => {
    setEditingInvestment(investment);
    setIsDialogOpen(true);
  };

  const closeDialog = () => {
    setIsDialogOpen(false);
    setEditingInvestment(null);
  };

  const handleCopyInvestment = (investment: Investment) => {
    const { id, ...investmentWithoutId } = investment;
    const newInvestment = {
      ...investmentWithoutId,
      id: Date.now().toString(),
    };
    setInvestments([newInvestment, ...investments]);
    toast.success('Inversión copiada exitosamente');
  };

  const getTypeLabel = (value: string) => {
    return investmentTypes.find(t => t.value === value)?.label || value;
  };

  const getTypeColor = (value: string) => {
    return investmentTypes.find(t => t.value === value)?.color || 'bg-gray-100 text-gray-700';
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

  const totalInvested = investments.reduce((sum, inv) => sum + inv.amount, 0);
  const totalCurrentValue = investments.reduce((sum, inv) => {
    const totalCoupons = inv.coupons?.reduce((couponSum, coupon) => couponSum + coupon.amount, 0) || 0;
    return sum + inv.currentValue + totalCoupons;
  }, 0);
  const totalGainLoss = totalCurrentValue - totalInvested;
  const totalGainLossPercent = totalInvested > 0 ? (totalGainLoss / totalInvested) * 100 : 0;

  // Calculate average annualized return
  const totalAnnualizedReturn = investments.reduce((sum, inv) => {
    const investmentDate = new Date(inv.date);
    const today = new Date();
    const daysDiff = (today.getTime() - investmentDate.getTime()) / (1000 * 60 * 60 * 24);
    const yearsDiff = daysDiff / 365;
    const gainLoss = inv.currentValue - inv.amount;
    const gainLossPercent = (gainLoss / inv.amount) * 100;
    const annualizedReturn = yearsDiff > 0 
      ? (Math.pow(inv.currentValue / inv.amount, 1 / yearsDiff) - 1) * 100
      : gainLossPercent;
    return sum + annualizedReturn;
  }, 0);
  const avgAnnualizedReturn = investments.length > 0 ? totalAnnualizedReturn / investments.length : 0;

  // Colores para el gráfico circular
  const CHART_COLORS = ['#3b82f6', '#22c55e', '#a855f7', '#f97316', '#6366f1', '#14b8a6', '#6b7280'];

  // Sumarización por año con inversiones
  const investmentsByYear = investments.reduce((acc, investment) => {
    const date = new Date(investment.date);
    const year = date.getFullYear().toString();
    const month = date.getMonth() + 1;
    const monthYear = `${month}/${year}`;
    
    if (!acc[year]) {
      acc[year] = { 
        totalInvested: 0, 
        totalCurrent: 0, 
        count: 0,
        months: {} as Record<string, { totalInvested: number; totalCurrent: number; count: number; investments: Investment[] }>
      };
    }
    
    const totalCoupons = investment.coupons?.reduce((sum, coupon) => sum + coupon.amount, 0) || 0;
    const currentValue = investment.currentValue + totalCoupons;
    
    acc[year].totalInvested += investment.amount;
    acc[year].totalCurrent += currentValue;
    acc[year].count += 1;
    
    // Group by month within year
    if (!acc[year].months[monthYear]) {
      acc[year].months[monthYear] = { totalInvested: 0, totalCurrent: 0, count: 0, investments: [] };
    }
    acc[year].months[monthYear].totalInvested += investment.amount;
    acc[year].months[monthYear].totalCurrent += currentValue;
    acc[year].months[monthYear].count += 1;
    acc[year].months[monthYear].investments.push(investment);
    
    return acc;
  }, {} as Record<string, { 
    totalInvested: number; 
    totalCurrent: number; 
    count: number;
    months: Record<string, { totalInvested: number; totalCurrent: number; count: number; investments: Investment[] }>
  }>);

  const yearData = Object.entries(investmentsByYear)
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
        totalInvested: data.totalInvested,
        totalCurrent: data.totalCurrent,
        count: data.count,
        months: monthsData,
      };
    });

  // Obtener lista de años únicos para el filtro
  const availableYears = ['all', ...Object.keys(investmentsByYear).sort((a, b) => Number(b) - Number(a))];

  // Datos para el gráfico circular filtrado por año
  const filteredInvestments = selectedYear === 'all' 
    ? investments 
    : investments.filter(inv => new Date(inv.date).getFullYear().toString() === selectedYear);

  const investmentsByType = investmentTypes.map((type, index) => {
    const typeInvestments = filteredInvestments.filter(inv => inv.type === type.value);
    const totalValue = typeInvestments.reduce((sum, inv) => {
      const totalCoupons = inv.coupons?.reduce((couponSum, coupon) => couponSum + coupon.amount, 0) || 0;
      return sum + inv.currentValue + totalCoupons;
    }, 0);
    
    return {
      name: type.label,
      value: totalValue,
      color: CHART_COLORS[index % CHART_COLORS.length],
    };
  }).filter(type => type.value > 0);

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>Inversiones</CardTitle>
              <CardDescription>Rastrea el rendimiento de tus inversiones</CardDescription>
            </div>
            <Button onClick={() => setIsDialogOpen(true)}>
              <Plus className="size-4 mr-2" />
              Agregar Inversión
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
            <div className="p-4 bg-slate-50 rounded-lg">
              <p className="text-slate-600 mb-1">Total Invertido</p>
              <p className="text-slate-900">${totalInvested.toLocaleString('es-ES', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</p>
            </div>
            <div className="p-4 bg-slate-50 rounded-lg">
              <p className="text-slate-600 mb-1">Valor Actual</p>
              <p className="text-slate-900">${totalCurrentValue.toLocaleString('es-ES', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</p>
            </div>
            <div className="p-4 bg-slate-50 rounded-lg">
              <p className="text-slate-600 mb-1">Ganancia/Pérdida</p>
              <div className="flex items-center gap-2">
                <p className={totalGainLoss >= 0 ? 'text-green-600' : 'text-red-600'}>
                  {totalGainLoss >= 0 ? '+' : '-'}${Math.abs(totalGainLoss).toLocaleString('es-ES', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</p>
                <Badge className={totalGainLoss >= 0 ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}>
                  {totalGainLoss >= 0 ? <TrendingUp className="size-3 mr-1" /> : <TrendingDown className="size-3 mr-1" />}
                  {totalGainLossPercent >= 0 ? '+' : ''}{totalGainLossPercent.toFixed(2)}%
                </Badge>
              </div>
            </div>
            <div className="p-4 bg-slate-50 rounded-lg">
              <p className="text-slate-600 mb-1">Ganancia Anualizada</p>
              <div className="flex items-center gap-2">
                <Badge className={avgAnnualizedReturn >= 0 ? 'bg-blue-100 text-blue-700' : 'bg-red-100 text-red-700'}>
                  {avgAnnualizedReturn >= 0 ? <TrendingUp className="size-3 mr-1" /> : <TrendingDown className="size-3 mr-1" />}
                  {avgAnnualizedReturn >= 0 ? '+' : ''}{avgAnnualizedReturn.toFixed(2)}%
                </Badge>
              </div>
              <p className="text-slate-500 text-sm mt-1">Promedio</p>
            </div>
          </div>

          <div className="space-y-3">
            {investments.length === 0 ? (
              <div className="text-center py-12 text-slate-500">
                <TrendingUp className="size-12 mx-auto mb-3 opacity-20" />
                <p>No hay inversiones registradas</p>
                <p className="text-slate-400">Comienza agregando tu primera inversión</p>
              </div>
            ) : (
              investments.map((investment) => {
                // Calcular valor total incluyendo cupones
                const totalCoupons = investment.coupons?.reduce((sum, coupon) => sum + coupon.amount, 0) || 0;
                const totalValue = investment.currentValue + totalCoupons;
                const gainLoss = totalValue - investment.amount;
                const gainLossPercent = (gainLoss / investment.amount) * 100;
                
                // Para calcular retorno anualizado:
                const investmentDate = new Date(investment.date);
                let endDate = new Date();
                
                if (investment.coupons && investment.coupons.length > 0) {
                  const latestCoupon = investment.coupons.reduce((latest, coupon) => {
                    const couponDate = new Date(coupon.date);
                    return couponDate > new Date(latest.date) ? coupon : latest;
                  });
                  endDate = new Date(latestCoupon.date);
                }
                
                const daysDiff = (endDate.getTime() - investmentDate.getTime()) / (1000 * 60 * 60 * 24);
                const yearsDiff = daysDiff / 365;
                const annualizedReturn = yearsDiff > 0 
                  ? (Math.pow(totalValue / investment.amount, 1 / yearsDiff) - 1) * 100
                  : gainLossPercent;
                
                return (
                  <div
                    key={investment.id}
                    className="bg-white border border-slate-200 rounded-lg hover:shadow-md transition-shadow"
                  >
                    <div className="flex items-center justify-between p-4">
                      <div className="flex-1">
                        <div className="flex items-center gap-3 mb-1">
                          <p className="text-slate-900">{investment.name}</p>
                          <Badge className={getTypeColor(investment.type)}>
                            {getTypeLabel(investment.type)}
                          </Badge>
                        </div>
                        <div className="flex items-center gap-4 text-slate-500">
                          <span>{formatDate(investment.date)}</span>
                          <span>Invertido: ${investment.amount.toLocaleString('es-ES', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                        </div>
                      </div>
                      <div className="flex items-center gap-4">
                        <div className="text-right">
                          <p className="text-slate-900 mb-1">${totalValue.toLocaleString('es-ES', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</p>
                          <div className="flex items-center gap-2 justify-end">
                            <div className="flex items-center gap-1">
                              {gainLoss >= 0 ? (
                                <TrendingUp className="size-3 text-green-600" />
                              ) : (
                                <TrendingDown className="size-3 text-red-600" />
                              )}
                              <span className={gainLoss >= 0 ? 'text-green-600' : 'text-red-600'}>
                                {gainLossPercent >= 0 ? '+' : ''}{gainLossPercent.toFixed(2)}%
                              </span>
                            </div>
                            {yearsDiff > 0 && (
                              <div className="flex items-center gap-1 text-slate-600 border-l border-slate-300 pl-2">
                                <span className="text-sm">
                                  Anual: {annualizedReturn >= 0 ? '+' : ''}{annualizedReturn.toFixed(2)}%
                                </span>
                              </div>
                            )}
                          </div>
                        </div>
                        <div className="flex gap-2">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => openEditDialog(investment)}
                          >
                            <Pencil className="size-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleDeleteInvestment(investment.id)}
                          >
                            <Trash2 className="size-4 text-red-600" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleCopyInvestment(investment)}
                          >
                            <Copy className="size-4 text-green-600" />
                          </Button>
                        </div>
                      </div>
                    </div>
                    
                    {/* Mostrar cupones si existen */}
                    {investment.coupons && investment.coupons.length > 0 && (
                      <div className="px-4 pb-4">
                        <div className="mt-2 pt-3 border-t border-slate-200">
                          <p className="text-slate-600 text-sm mb-2">Cupones cobrados:</p>
                          <div className="space-y-1">
                            {investment.coupons.map((coupon) => (
                              <div 
                                key={coupon.id}
                                className="flex items-center justify-between p-2 bg-green-50 rounded text-sm border-l-2 border-green-400"
                              >
                                <span className="text-slate-600">
                                  {formatDate(coupon.date)}
                                </span>
                                <span className="text-green-700">
                                  +${coupon.amount.toLocaleString('es-ES', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                                </span>
                              </div>
                            ))}
                          </div>
                          <div className="mt-2 pt-2 border-t border-slate-200 flex justify-between text-sm">
                            <span className="text-slate-600">Total cupones:</span>
                            <span className="text-green-600">+${totalCoupons.toLocaleString('es-ES', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </CardContent>
      </Card>

      {/* Sumarización por Año con drill-down a inversiones */}
      {yearData.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Inversiones por Año</CardTitle>
            <CardDescription>Resumen anual de tus inversiones con desglose mensual y por inversión</CardDescription>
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
                        <p className="text-slate-500">{item.count} inversiones</p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="text-slate-900">Invertido: ${item.totalInvested.toLocaleString('es-ES', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</p>
                      <p className="text-blue-600">Actual: ${item.totalCurrent.toLocaleString('es-ES', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</p>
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
                                <p className="text-slate-400 text-sm">{month.count} inversiones</p>
                              </div>
                            </div>
                            <div className="text-right">
                              <p className="text-slate-700">Invertido: ${month.totalInvested.toLocaleString('es-ES', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</p>
                              <p className="text-blue-500 text-sm">Actual: ${month.totalCurrent.toLocaleString('es-ES', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</p>
                            </div>
                          </div>
                          
                          {expandedMonths.has(month.monthYear) && (
                            <div className="ml-6 mt-1 space-y-1">
                              {month.investments.map((inv) => {
                                const totalCoupons = inv.coupons?.reduce((sum, coupon) => sum + coupon.amount, 0) || 0;
                                const currentValue = inv.currentValue + totalCoupons;
                                const gainLoss = currentValue - inv.amount;
                                const gainLossPercent = (gainLoss / inv.amount) * 100;
                                
                                return (
                                  <div 
                                    key={inv.id}
                                    className="flex items-center justify-between p-2 bg-slate-50 rounded text-sm"
                                  >
                                    <div className="flex items-center gap-2">
                                      <Badge className={getTypeColor(inv.type)}>
                                        {getTypeLabel(inv.type)}
                                      </Badge>
                                      <span className="text-slate-700">{inv.name}</span>
                                      <span className="text-slate-400 text-xs">{formatDate(inv.date)}</span>
                                    </div>
                                    <div className="text-right">
                                      <p className="text-slate-700">${currentValue.toLocaleString('es-ES', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</p>
                                      <p className={`text-xs ${gainLoss >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                                        {gainLoss >= 0 ? '+' : ''}{gainLossPercent.toFixed(2)}%
                                      </p>
                                    </div>
                                  </div>
                                );
                              })}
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

      {/* Gráfico Circular por Tipo de Inversión */}
      {investments.length > 0 && (
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle>Distribución por Tipo de Inversión</CardTitle>
                <CardDescription>Proporción de inversiones por tipo</CardDescription>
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
            {investmentsByType.length > 0 ? (
              <ResponsiveContainer width="100%" height={350}>
                <PieChart>
                  <Pie
                    data={investmentsByType}
                    cx="50%"
                    cy="50%"
                    labelLine={true}
                    label={({ name, value, percent }) => {
                      const percentage = (percent * 100).toFixed(1);
                      return `${name}: ${percentage}%`;
                    }}
                    outerRadius={100}
                    fill="#8884d8"
                    dataKey="value"
                  >
                    {investmentsByType.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip 
                    formatter={(value: number) => {
                      const percentage = ((value / totalCurrentValue) * 100).toFixed(2);
                      return [`$${value.toLocaleString('es-ES', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} (${percentage}%)`, 'Valor'];
                    }}
                  />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-[350px] flex items-center justify-center text-slate-500">
                <p>No hay datos para mostrar</p>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      <InvestmentDialog
        open={isDialogOpen}
        onOpenChange={closeDialog}
        onSubmit={editingInvestment ? handleEditInvestment : handleAddInvestment}
        investment={editingInvestment}
        types={investmentTypes}
      />
    </div>
  );
}

export { INVESTMENT_TYPES };