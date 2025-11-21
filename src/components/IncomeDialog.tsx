import { useState, useEffect } from 'react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from './ui/dialog';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Label } from './ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from './ui/select';
import { Income } from './IncomesTab';
import { useMarket } from '../context/MarketContext';

interface IncomeDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSubmit: (income: Omit<Income, 'id'>) => void;
  income: Income | null;
  categories: Array<{ value: string; label: string; color: string }>;
}

export function IncomeDialog({
  open,
  onOpenChange,
  onSubmit,
  income,
  categories,
}: IncomeDialogProps) {
  const { dolarMep } = useMarket();
  const [description, setDescription] = useState('');
  const [currency, setCurrency] = useState('ARS');
  const [amount, setAmount] = useState('');
  const [exchangeRate, setExchangeRate] = useState('');
  const [category, setCategory] = useState('');
  const [date, setDate] = useState('');

  // Convertir de ISO (yyyy-mm-dd) a dd/mm/aaaa
  const formatDateForDisplay = (isoDate: string): string => {
    if (!isoDate) return '';
    const [year, month, day] = isoDate.split('-');
    return `${day}/${month}/${year}`;
  };

  // Convertir de dd/mm/aaaa a ISO (yyyy-mm-dd)
  const formatDateForStorage = (displayDate: string): string => {
    if (!displayDate) return '';
    const parts = displayDate.split('/');
    if (parts.length !== 3) return '';
    const [day, month, year] = parts;
    return `${year}-${month.padStart(2, '0')}-${day.padStart(2, '0')}`;
  };

  // Fetch MEP exchange rate on component mount
  useEffect(() => {
    const fetchMepRate = async () => {
      try {
        const savedRate = localStorage.getItem('exchangeRate');
        if (savedRate) {
          setExchangeRate(formatNumber(parseFloat(savedRate)));
        } else {
          const response = await fetch('https://dolarapi.com/v1/dolares/bolsa');
          if (response.ok) {
            const data = await response.json();
            if (data.venta) {
              setExchangeRate(formatNumber(data.venta));
            }
          }
        }
      } catch (error) {
        console.error('Error fetching MEP rate:', error);
        setExchangeRate(formatNumber(1000)); // Default fallback
      }
    };

    if (!income) {
      fetchMepRate();
    }
  }, [income]);

  useEffect(() => {
    if (income) {
      setDescription(income.description);
      setCurrency(income.currency || 'ARS');
      setAmount(formatNumber(income.amount));
      setExchangeRate(formatNumber(income.exchangeRate));
      setCategory(income.category);
      // Keep date in ISO format (yyyy-mm-dd) for the input
      setDate(formatDateForDisplay(income.date));
    } else {
      setDescription('');
      setCurrency('ARS');
      setAmount('');
      setCategory('');
      // Set current date in ISO format for input
      setDate(formatDateForDisplay(new Date().toISOString().split('T')[0]));
    }
  }, [income, open]);

  const formatNumber = (value: number): string => {
    return value.toLocaleString('es-AR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  };

  const parseFormattedNumber = (value: string): number => {
    // Remove dots (thousands separator) and replace comma with dot (decimal separator)
    const cleanedValue = value.replace(/\./g, '').replace(',', '.');
    return parseFloat(cleanedValue) || 0;
  };

  const handleAmountChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    // Allow only numbers, dots, and commas
    const regex = /^[\d.,]*$/;
    if (regex.test(value) || value === '') {
      setAmount(value);
    }
  };

  const handleExchangeRateChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    // Allow only numbers, dots, and commas
    const regex = /^[\d.,]*$/;
    if (regex.test(value) || value === '') {
      setExchangeRate(value);
    }
  };

  const handleAmountBlur = () => {
    if (amount) {
      const numValue = parseFormattedNumber(amount);
      setAmount(formatNumber(numValue));
    }
  };

  const handleExchangeRateBlur = () => {
    if (exchangeRate) {
      const numValue = parseFormattedNumber(exchangeRate);
      setExchangeRate(formatNumber(numValue));
    }
  };

  const calculateAmounts = () => {
    const parsedAmount = parseFormattedNumber(amount);
    const rate = parseFormattedNumber(exchangeRate);
    
    if (isNaN(parsedAmount) || isNaN(rate) || rate <= 0) {
      return { amountARS: 0, amountUSD: 0 };
    }

    if (currency === 'USD') {
      return {
        amountARS: parsedAmount * rate,
        amountUSD: parsedAmount,
      };
    } else {
      return {
        amountARS: parsedAmount,
        amountUSD: parsedAmount / rate,
      };
    }
  };

  const { amountARS, amountUSD } = calculateAmounts();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (description && amount && exchangeRate && category && date) {
      const parsedAmount = parseFormattedNumber(amount);
      const parsedExchangeRate = parseFormattedNumber(exchangeRate);
      
      onSubmit({
        description,
        currency,
        amount: parsedAmount,
        exchangeRate: parsedExchangeRate,
        amountUSD,
        category,
        date: formatDateForStorage(date),
      });
      setDescription('');
      setCurrency('ARS');
      setAmount('');
      setExchangeRate('');
      setCategory('');
      setDate('');
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{income ? 'Editar Ingreso' : 'Agregar Nuevo Ingreso'}</DialogTitle>
          <DialogDescription>
            {income ? 'Modifica los detalles del ingreso' : 'Ingresa los detalles del ingreso'}
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="description">Descripción</Label>
            <Input
              id="description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Ej: Salario mensual"
              required
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="currency">Moneda</Label>
            <Select value={currency} onValueChange={setCurrency} required>
              <SelectTrigger>
                <SelectValue placeholder="Selecciona la moneda" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ARS">ARS (Peso Argentino)</SelectItem>
                <SelectItem value="USD">USD (Dólar)</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="amount">Monto ({currency})</Label>
            <div className="relative">
              <span className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-500">$</span>
              <Input
                id="amount"
                value={amount}
                onChange={handleAmountChange}
                onBlur={handleAmountBlur}
                placeholder="0,00"
                className="pl-6"
                required
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="exchangeRate">Tipo de Cambio (ARS/USD)</Label>
            <div className="relative">
              <span className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-500">$</span>
              <Input
                id="exchangeRate"
                value={exchangeRate}
                onChange={handleExchangeRateChange}
                onBlur={handleExchangeRateBlur}
                placeholder="0,00"
                className="pl-6"
                required
              />
            </div>
          </div>

          {amount && exchangeRate && (
            <div className="grid grid-cols-2 gap-3">
              <div className="p-3 bg-green-50 rounded-lg">
                <p className="text-slate-600 text-sm">Total ARS</p>
                <p className="text-green-600">${amountARS.toLocaleString('es-AR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</p>
              </div>
              <div className="p-3 bg-blue-50 rounded-lg">
                <p className="text-slate-600 text-sm">Total USD</p>
                <p className="text-blue-600">US$ {amountUSD.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</p>
              </div>
            </div>
          )}

          <div className="space-y-2">
            <Label htmlFor="category">Categoría</Label>
            <Select value={category} onValueChange={setCategory} required>
              <SelectTrigger>
                <SelectValue placeholder="Selecciona una categora" />
              </SelectTrigger>
              <SelectContent>
                {categories.map((cat) => (
                  <SelectItem key={cat.value} value={cat.value}>
                    {cat.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="date">Fecha (dd/mm/aaaa)</Label>
            <Input
              id="date"
              type="text"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              placeholder="31/12/2024"
              pattern="\d{2}/\d{2}/\d{4}"
              required
            />
          </div>

          <div className="flex gap-2 justify-end">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancelar
            </Button>
            <Button type="submit">
              {income ? 'Guardar Cambios' : 'Agregar Ingreso'}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}