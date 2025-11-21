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
import { Investment, Coupon } from './InvestmentsTab';
import { Plus, Trash2 } from 'lucide-react';

interface InvestmentDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSubmit: (investment: Omit<Investment, 'id'>) => void;
  investment: Investment | null;
  types: Array<{ value: string; label: string; color: string; hasCoupons?: boolean }>;
}

export function InvestmentDialog({
  open,
  onOpenChange,
  onSubmit,
  investment,
  types,
}: InvestmentDialogProps) {
  const [name, setName] = useState('');
  const [type, setType] = useState('');
  const [currency, setCurrency] = useState('USD');
  const [amount, setAmount] = useState('');
  const [exchangeRate, setExchangeRate] = useState('');
  const [currentValue, setCurrentValue] = useState('');
  const [date, setDate] = useState('');
  const [coupons, setCoupons] = useState<Coupon[]>([]);
  
  // Estado para agregar nuevos cupones
  const [newCouponAmount, setNewCouponAmount] = useState('');
  const [newCouponDate, setNewCouponDate] = useState('');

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

    if (!investment) {
      fetchMepRate();
    }
  }, [investment]);

  useEffect(() => {
    if (investment) {
      setName(investment.name);
      setType(investment.type);
      setCurrency(investment.currency || 'USD');
      setAmount(investment.amount.toString());
      setExchangeRate(investment.exchangeRate?.toString() || '1000');
      setCurrentValue(investment.currentValue.toString());
      setDate(formatDateForDisplay(investment.date));
      setCoupons(investment.coupons || []);
    } else {
      setName('');
      setType('');
      setCurrency('USD');
      setAmount('');
      setExchangeRate('');
      setCurrentValue('');
      const today = new Date();
      const day = String(today.getDate()).padStart(2, '0');
      const month = String(today.getMonth() + 1).padStart(2, '0');
      const year = today.getFullYear();
      setDate(`${day}/${month}/${year}`);
      setCoupons([]);
    }
    setNewCouponAmount('');
    setNewCouponDate('');
  }, [investment, open]);

  // Verificar si el tipo seleccionado tiene cupones habilitados
  const selectedTypeHasCoupons = types.find(t => t.value === type)?.hasCoupons || false;

  const handleAddCoupon = () => {
    if (newCouponAmount && newCouponDate) {
      const newCoupon: Coupon = {
        id: Date.now().toString(),
        amount: parseFloat(newCouponAmount),
        date: newCouponDate,
      };
      setCoupons([...coupons, newCoupon]);
      setNewCouponAmount('');
      setNewCouponDate('');
    }
  };

  const handleRemoveCoupon = (id: string) => {
    setCoupons(coupons.filter(c => c.id !== id));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (name && type && amount && currentValue && date) {
      onSubmit({
        name,
        type,
        currency,
        amount: parseFloat(amount),
        exchangeRate: parseFloat(exchangeRate),
        currentValue: parseFloat(currentValue),
        date: formatDateForStorage(date),
        coupons: selectedTypeHasCoupons ? coupons : undefined,
      });
      setName('');
      setType('');
      setCurrency('USD');
      setAmount('');
      setExchangeRate('');
      setCurrentValue('');
      setDate('');
      setCoupons([]);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{investment ? 'Editar Inversión' : 'Agregar Nueva Inversión'}</DialogTitle>
          <DialogDescription>
            {investment ? 'Modifica los detalles de la inversión' : 'Ingresa los detalles de la inversión'}
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="name">Nombre</Label>
            <Input
              id="name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Ej: Apple Inc."
              required
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="type">Tipo de Inversión</Label>
            <Select value={type} onValueChange={setType} required>
              <SelectTrigger>
                <SelectValue placeholder="Selecciona un tipo" />
              </SelectTrigger>
              <SelectContent>
                {types.map((t) => (
                  <SelectItem key={t.value} value={t.value}>
                    {t.label} {t.hasCoupons && '(con cupones)'}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="currency">Moneda</Label>
            <Select value={currency} onValueChange={setCurrency} required>
              <SelectTrigger>
                <SelectValue placeholder="Selecciona una moneda" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="USD">USD</SelectItem>
                <SelectItem value="ARS">ARS</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="amount">Monto Invertido</Label>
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
            <Label htmlFor="exchangeRate">Tasa de Cambio (ARS/USD)</Label>
            <Input
              id="exchangeRate"
              type="number"
              step="0.01"
              value={exchangeRate}
              onChange={(e) => setExchangeRate(e.target.value)}
              placeholder="0.00"
              required
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="currentValue">Valor Actual</Label>
            <Input
              id="currentValue"
              type="number"
              step="0.01"
              value={currentValue}
              onChange={(e) => setCurrentValue(e.target.value)}
              placeholder="0.00"
              required
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="date">Fecha de Inversión (dd/mm/aaaa)</Label>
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

          {/* Sección de cupones - solo si el tipo tiene cupones habilitados */}
          {selectedTypeHasCoupons && (
            <div className="space-y-3 p-4 bg-slate-50 rounded-lg border border-slate-200">
              <div className="flex items-center justify-between">
                <Label>Cupones</Label>
                <span className="text-xs text-slate-500">Este tipo de inversión permite registrar cupones</span>
              </div>

              {/* Lista de cupones existentes */}
              {coupons.length > 0 && (
                <div className="space-y-2 max-h-40 overflow-y-auto">
                  {coupons.map((coupon) => (
                    <div
                      key={coupon.id}
                      className="flex items-center justify-between p-2 bg-white rounded border"
                    >
                      <div>
                        <p className="text-sm text-slate-900">
                          ${coupon.amount.toLocaleString('es-ES', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                        </p>
                        <p className="text-xs text-slate-500">
                          {new Date(coupon.date).toLocaleDateString('es-ES')}
                        </p>
                      </div>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => handleRemoveCoupon(coupon.id)}
                      >
                        <Trash2 className="size-4 text-red-600" />
                      </Button>
                    </div>
                  ))}
                </div>
              )}

              {/* Formulario para agregar nuevo cupón */}
              <div className="space-y-2 pt-2 border-t">
                <Label className="text-sm">Agregar nuevo cupón</Label>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <Input
                      type="number"
                      step="0.01"
                      value={newCouponAmount}
                      onChange={(e) => setNewCouponAmount(e.target.value)}
                      placeholder="Monto"
                    />
                  </div>
                  <div>
                    <Input
                      type="date"
                      value={newCouponDate}
                      onChange={(e) => setNewCouponDate(e.target.value)}
                      placeholder="Fecha"
                    />
                  </div>
                </div>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={handleAddCoupon}
                  disabled={!newCouponAmount || !newCouponDate}
                  className="w-full"
                >
                  <Plus className="size-4 mr-2" />
                  Agregar Cupón
                </Button>
              </div>
            </div>
          )}

          <div className="flex gap-2 justify-end pt-4">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancelar
            </Button>
            <Button type="submit">
              {investment ? 'Guardar Cambios' : 'Agregar Inversión'}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}