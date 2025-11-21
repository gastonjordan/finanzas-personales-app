import { useEffect, useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';

interface Coupon {
  id: string;
  amount: number;
  date: string;
}

interface Investment {
  id: string;
  name: string;
  type: string;
  amount: number;
  currentValue: number;
  date: string;
  coupons?: Coupon[];
}

interface MonthlyPatrimony {
  date: string;
  totalUSD: number;
}

interface PatrimonyChartProps {
  currency: 'USD' | 'ARS';
  exchangeRate: number;
}

export function PatrimonyChart({ currency, exchangeRate }: PatrimonyChartProps) {
  const [patrimonyData, setPatrimonyData] = useState<MonthlyPatrimony[]>([]);

  useEffect(() => {
    const calculatePatrimony = () => {
      const saved = localStorage.getItem('investments');
      if (!saved) {
        setPatrimonyData([]);
        return;
      }

      const investments: Investment[] = JSON.parse(saved);
      
      // Create a map to accumulate patrimony by month
      const patrimonyByMonth = new Map<string, number>();

      investments.forEach(investment => {
        const purchaseDate = new Date(investment.date);
        const year = purchaseDate.getFullYear();
        const month = purchaseDate.getMonth() + 1; // 1-based month
        const monthKey = `${year}-${String(month).padStart(2, '0')}`;

        // Calculate value in USD (current value + coupons)
        const totalCoupons = investment.coupons?.reduce((sum, coupon) => sum + coupon.amount, 0) || 0;
        const valueUSD = investment.currentValue + totalCoupons;

        if (!patrimonyByMonth.has(monthKey)) {
          patrimonyByMonth.set(monthKey, 0);
        }

        const current = patrimonyByMonth.get(monthKey)!;
        patrimonyByMonth.set(monthKey, current + valueUSD);
      });

      // Convert to array and sort by date
      const sortedData = Array.from(patrimonyByMonth.entries())
        .sort((a, b) => a[0].localeCompare(b[0]))
        .map(([date, value]) => {
          const [year, month] = date.split('-');
          return {
            date: `${month}/${year}`,
            totalUSD: value,
          };
        });

      // Calculate cumulative values
      let cumulativeUSD = 0;
      const cumulativeData = sortedData.map(item => {
        cumulativeUSD += item.totalUSD;
        return {
          date: item.date,
          totalUSD: cumulativeUSD,
        };
      });

      setPatrimonyData(cumulativeData);
    };

    calculatePatrimony();

    // Listen for changes in investments
    const handleStorageChange = () => {
      calculatePatrimony();
    };

    window.addEventListener('storage', handleStorageChange);
    return () => window.removeEventListener('storage', handleStorageChange);
  }, []);

  const formatCurrency = (value: number) => {
    const convertedValue = currency === 'USD' ? value : value * exchangeRate;
    return convertedValue.toLocaleString('es-AR', { minimumFractionDigits: 0, maximumFractionDigits: 0 });
  };

  if (patrimonyData.length === 0) {
    return (
      <div className="h-[300px] flex items-center justify-center text-slate-500">
        <p>No hay inversiones registradas para mostrar</p>
      </div>
    );
  }

  const chartData = patrimonyData.map(item => ({
    date: item.date,
    total: currency === 'USD' ? item.totalUSD : item.totalUSD * exchangeRate,
  }));

  return (
    <ResponsiveContainer width="100%" height={300}>
      <LineChart data={chartData}>
        <CartesianGrid strokeDasharray="3 3" />
        <XAxis 
          dataKey="date" 
          label={{ value: 'Mes/Año', position: 'insideBottom', offset: -5 }}
        />
        <YAxis 
          label={{ value: `Valor (${currency})`, angle: -90, position: 'insideLeft' }}
          tickFormatter={formatCurrency}
        />
        <Tooltip 
          formatter={(value: number) => {
            return [`${currency} ${formatCurrency(value)}`, 'Patrimonio'];
          }}
        />
        <Legend />
        <Line 
          type="monotone" 
          dataKey="total" 
          stroke="#3b82f6" 
          strokeWidth={2}
          name={`Patrimonio ${currency}`}
          dot={{ r: 4 }}
          activeDot={{ r: 6 }}
        />
      </LineChart>
    </ResponsiveContainer>
  );
}