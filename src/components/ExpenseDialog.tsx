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
import { Expense } from './ExpensesTab';

interface ExpenseDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSubmit: (expense: Omit<Expense, 'id'>) => void;
  expense: Expense | null;
  categories: Array<{ value: string; label: string; color: string }>;
}

export function ExpenseDialog({
  open,
  onOpenChange,
  onSubmit,
  expense,
  categories,
}: ExpenseDialogProps) {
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
          setExchangeRate(savedRate);
        } else {
          const response = await fetch('https://dolarapi.com/v1/dolares/bolsa');
          if (response.ok) {
            const data = await response.json();
            if (data.venta) {
              setExchangeRate(data.venta.toString());
            }
          }
        }
      } catch (error) {
        console.error('Error fetching MEP rate:', error);
        setExchangeRate('1000'); // Default fallback
      }
    };

    if (!expense) {
      fetchMepRate();
    }
  }, [expense]);

  useEffect(() => {
    if (expense) {
      setDescription(expense.description);
      setCurrency(expense.currency || 'ARS');
      setAmount(expense.amount.toString());
      setExchangeRate(expense.exchangeRate.toString());
      setCategory(expense.category);
      setDate(formatDateForDisplay(expense.date));
    } else {
      setDescription('');
      setCurrency('ARS');
      setAmount('');
      setExchangeRate('');
      setCategory('');
      const today = new Date();
      const day = String(today.getDate()).padStart(2, '0');
      const month = String(today.getMonth() + 1).padStart(2, '0');
      const year = today.getFullYear();
      setDate(`${day}/${month}/${year}`);
    }
  }, [expense, open]);

  const calculateAmounts = () => {
    const amt = parseFloat(amount);
    const rate = parseFloat(exchangeRate);
    
    if (isNaN(amt) || isNaN(rate) || rate <= 0) {
      return { amountARS: 0, amountUSD: 0 };
    }

    if (currency === 'USD') {
      return {
        amountARS: amt * rate,
        amountUSD: amt,
      };
    } else {
      return {
        amountARS: amt,
        amountUSD: amt / rate,
      };
    }
  };

  const { amountARS, amountUSD } = calculateAmounts();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (description && amount && exchangeRate && category && date) {
      onSubmit({
        description,
        currency,
        amount: parseFloat(amount),
        exchangeRate: parseFloat(exchangeRate),
        amountARS,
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
          <DialogTitle>{expense ? 'Editar Gasto' : 'Agregar Nuevo Gasto'}</DialogTitle>
          <DialogDescription>
            {expense ? 'Modifica los detalles del gasto' : 'Ingresa los detalles del gasto'}
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="description">Descripción</Label>
            <Input
              id="description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Ej: Supermercado"
              required
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="currency">Moneda</Label>
            <Select value={currency} onValueChange={setCurrency} required>
              <SelectTrigger>
                <SelectValue placeholder="Selecciona moneda" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ARS">ARS (Pesos Argentinos)</SelectItem>
                <SelectItem value="USD">USD (Dólares)</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="amount">Monto ({currency})</Label>
            <Input
              id="amount"
              type="number"
              step="0.01"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="0.00"
              required
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="exchangeRate">Tipo de Cambio (ARS/USD)</Label>
            <Input
              id="exchangeRate"
              type="number"
              step="0.01"
              value={exchangeRate}
              onChange={(e) => setExchangeRate(e.target.value)}
              placeholder="Ej: 1000.00"
              required
            />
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
                <SelectValue placeholder="Selecciona una categoría" />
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
              {expense ? 'Guardar Cambios' : 'Agregar Gasto'}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}