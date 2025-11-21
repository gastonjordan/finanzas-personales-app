import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card';
import { Button } from './ui/button';
import { Plus, Pencil, Trash2, Settings } from 'lucide-react';
import { Input } from './ui/input';
import { Label } from './ui/label';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from './ui/dialog';

export interface Category {
  value: string;
  label: string;
  color: string;
  hasCoupons?: boolean; // Solo para tipos de inversión
}

interface CategoryDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSubmit: (category: Category) => void;
  category: Category | null;
  title: string;
  isInvestmentType?: boolean; // Para saber si es un tipo de inversión
}

function CategoryDialog({ open, onOpenChange, onSubmit, category, title, isInvestmentType }: CategoryDialogProps) {
  const [value, setValue] = useState('');
  const [label, setLabel] = useState('');
  const [color, setColor] = useState('bg-gray-100 text-gray-700');
  const [hasCoupons, setHasCoupons] = useState(false);

  const colorOptions = [
    { value: 'bg-blue-100 text-blue-700', label: 'Azul' },
    { value: 'bg-green-100 text-green-700', label: 'Verde' },
    { value: 'bg-red-100 text-red-700', label: 'Rojo' },
    { value: 'bg-yellow-100 text-yellow-700', label: 'Amarillo' },
    { value: 'bg-purple-100 text-purple-700', label: 'Púrpura' },
    { value: 'bg-orange-100 text-orange-700', label: 'Naranja' },
    { value: 'bg-indigo-100 text-indigo-700', label: 'Índigo' },
    { value: 'bg-pink-100 text-pink-700', label: 'Rosa' },
    { value: 'bg-teal-100 text-teal-700', label: 'Verde azulado' },
    { value: 'bg-gray-100 text-gray-700', label: 'Gris' },
  ];

  useEffect(() => {
    if (category) {
      setValue(category.value);
      setLabel(category.label);
      setColor(category.color);
      setHasCoupons(category.hasCoupons || false);
    } else {
      setValue('');
      setLabel('');
      setColor('bg-gray-100 text-gray-700');
      setHasCoupons(false);
    }
  }, [category, open]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (value && label && color) {
      onSubmit({ value, label, color, hasCoupons });
      setValue('');
      setLabel('');
      setColor('bg-gray-100 text-gray-700');
      setHasCoupons(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{category ? 'Editar' : 'Agregar'} {title}</DialogTitle>
          <DialogDescription>
            {category ? 'Modifica los detalles de la categoría' : 'Ingresa los detalles de la nueva categoría'}
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="value">Valor (identificador único)</Label>
            <Input
              id="value"
              value={value}
              onChange={(e) => setValue(e.target.value.toLowerCase().replace(/\s+/g, '_'))}
              placeholder="Ej: mi_categoria"
              required
              disabled={!!category}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="label">Etiqueta (nombre visible)</Label>
            <Input
              id="label"
              value={label}
              onChange={(e) => setLabel(e.target.value)}
              placeholder="Ej: Mi Categoría"
              required
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="color">Color</Label>
            <div className="grid grid-cols-5 gap-2">
              {colorOptions.map((option) => (
                <button
                  key={option.value}
                  type="button"
                  onClick={() => setColor(option.value)}
                  className={`p-3 rounded-lg border-2 ${
                    color === option.value ? 'border-slate-900' : 'border-transparent'
                  } ${option.value} transition-all hover:scale-105`}
                  title={option.label}
                >
                  <div className="w-full h-4" />
                </button>
              ))}
            </div>
          </div>

          {isInvestmentType && (
            <div className="flex items-center space-x-2 p-3 border rounded-lg">
              <input
                id="hasCoupons"
                type="checkbox"
                checked={hasCoupons}
                onChange={(e) => setHasCoupons(e.target.checked)}
                className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
              />
              <Label htmlFor="hasCoupons" className="cursor-pointer">
                <div>
                  <span className="text-slate-900">¿Tiene cupones?</span>
                  <p className="text-slate-500 text-xs">Permite registrar pagos de cupones para este tipo de inversión</p>
                </div>
              </Label>
            </div>
          )}

          <div className="flex gap-2 justify-end">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancelar
            </Button>
            <Button type="submit">
              {category ? 'Guardar Cambios' : 'Agregar'}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export function SettingsTab() {
  const [expenseCategories, setExpenseCategories] = useState<Category[]>([]);
  const [incomeCategories, setIncomeCategories] = useState<Category[]>([]);
  const [investmentTypes, setInvestmentTypes] = useState<Category[]>([]);

  const [dialogType, setDialogType] = useState<'expense' | 'income' | 'investment' | null>(null);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState<Category | null>(null);

  // Load from localStorage
  useEffect(() => {
    const savedExpenseCategories = localStorage.getItem('expenseCategories');
    const savedIncomeCategories = localStorage.getItem('incomeCategories');
    const savedInvestmentTypes = localStorage.getItem('investmentTypes');

    if (savedExpenseCategories) {
      setExpenseCategories(JSON.parse(savedExpenseCategories));
    } else {
      // Default expense categories
      const defaultExpenseCategories = [
        { value: 'food', label: 'Alimentación', color: 'bg-orange-100 text-orange-700' },
        { value: 'transport', label: 'Transporte', color: 'bg-blue-100 text-blue-700' },
        { value: 'entertainment', label: 'Entretenimiento', color: 'bg-purple-100 text-purple-700' },
        { value: 'health', label: 'Salud', color: 'bg-green-100 text-green-700' },
        { value: 'housing', label: 'Vivienda', color: 'bg-red-100 text-red-700' },
        { value: 'utilities', label: 'Servicios', color: 'bg-yellow-100 text-yellow-700' },
        { value: 'education', label: 'Educación', color: 'bg-indigo-100 text-indigo-700' },
        { value: 'shopping', label: 'Compras', color: 'bg-pink-100 text-pink-700' },
        { value: 'other', label: 'Otros', color: 'bg-gray-100 text-gray-700' },
      ];
      setExpenseCategories(defaultExpenseCategories);
      localStorage.setItem('expenseCategories', JSON.stringify(defaultExpenseCategories));
    }

    if (savedIncomeCategories) {
      setIncomeCategories(JSON.parse(savedIncomeCategories));
    } else {
      // Default income categories
      const defaultIncomeCategories = [
        { value: 'salary', label: 'Salario', color: 'bg-green-100 text-green-700' },
        { value: 'dividends_arg', label: 'Dividendos ARG', color: 'bg-blue-100 text-blue-700' },
        { value: 'dividends_usa', label: 'Dividendos USA', color: 'bg-purple-100 text-purple-700' },
      ];
      setIncomeCategories(defaultIncomeCategories);
      localStorage.setItem('incomeCategories', JSON.stringify(defaultIncomeCategories));
    }

    if (savedInvestmentTypes) {
      setInvestmentTypes(JSON.parse(savedInvestmentTypes));
    } else {
      // Default investment types
      const defaultInvestmentTypes = [
        { value: 'stocks', label: 'Acciones', color: 'bg-blue-100 text-blue-700' },
        { value: 'bonds', label: 'Bonos', color: 'bg-green-100 text-green-700' },
        { value: 'crypto', label: 'Criptomonedas', color: 'bg-purple-100 text-purple-700' },
        { value: 'real-estate', label: 'Bienes Raíces', color: 'bg-orange-100 text-orange-700' },
        { value: 'mutual-funds', label: 'Fondos Mutuos', color: 'bg-indigo-100 text-indigo-700' },
        { value: 'savings', label: 'Ahorros', color: 'bg-teal-100 text-teal-700' },
        { value: 'other', label: 'Otros', color: 'bg-gray-100 text-gray-700' },
      ];
      setInvestmentTypes(defaultInvestmentTypes);
      localStorage.setItem('investmentTypes', JSON.stringify(defaultInvestmentTypes));
    }
  }, []);

  // Save to localStorage
  useEffect(() => {
    if (expenseCategories.length > 0) {
      localStorage.setItem('expenseCategories', JSON.stringify(expenseCategories));
      window.dispatchEvent(new Event('storage'));
    }
  }, [expenseCategories]);

  useEffect(() => {
    if (incomeCategories.length > 0) {
      localStorage.setItem('incomeCategories', JSON.stringify(incomeCategories));
      window.dispatchEvent(new Event('storage'));
    }
  }, [incomeCategories]);

  useEffect(() => {
    if (investmentTypes.length > 0) {
      localStorage.setItem('investmentTypes', JSON.stringify(investmentTypes));
      window.dispatchEvent(new Event('storage'));
    }
  }, [investmentTypes]);

  const handleAddCategory = (category: Category) => {
    if (dialogType === 'expense') {
      setExpenseCategories([...expenseCategories, category]);
    } else if (dialogType === 'income') {
      setIncomeCategories([...incomeCategories, category]);
    } else if (dialogType === 'investment') {
      setInvestmentTypes([...investmentTypes, category]);
    }
    setIsDialogOpen(false);
    setDialogType(null);
  };

  const handleEditCategory = (category: Category) => {
    if (dialogType === 'expense' && editingCategory) {
      setExpenseCategories(expenseCategories.map(c =>
        c.value === editingCategory.value ? category : c
      ));
    } else if (dialogType === 'income' && editingCategory) {
      setIncomeCategories(incomeCategories.map(c =>
        c.value === editingCategory.value ? category : c
      ));
    } else if (dialogType === 'investment' && editingCategory) {
      setInvestmentTypes(investmentTypes.map(c =>
        c.value === editingCategory.value ? category : c
      ));
    }
    setIsDialogOpen(false);
    setDialogType(null);
    setEditingCategory(null);
  };

  const handleDeleteCategory = (type: 'expense' | 'income' | 'investment', value: string) => {
    if (type === 'expense') {
      setExpenseCategories(expenseCategories.filter(c => c.value !== value));
    } else if (type === 'income') {
      setIncomeCategories(incomeCategories.filter(c => c.value !== value));
    } else if (type === 'investment') {
      setInvestmentTypes(investmentTypes.filter(c => c.value !== value));
    }
  };

  const openAddDialog = (type: 'expense' | 'income' | 'investment') => {
    setDialogType(type);
    setEditingCategory(null);
    setIsDialogOpen(true);
  };

  const openEditDialog = (type: 'expense' | 'income' | 'investment', category: Category) => {
    setDialogType(type);
    setEditingCategory(category);
    setIsDialogOpen(true);
  };

  const closeDialog = () => {
    setIsDialogOpen(false);
    setDialogType(null);
    setEditingCategory(null);
  };

  const getDialogTitle = () => {
    if (dialogType === 'expense') return 'Categoría de Gasto';
    if (dialogType === 'income') return 'Categoría de Ingreso';
    if (dialogType === 'investment') return 'Tipo de Inversión';
    return '';
  };

  return (
    <div className="space-y-6">
      {/* Expense Categories */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>Categorías de Gastos</CardTitle>
              <CardDescription>Gestiona las categorías disponibles para gastos</CardDescription>
            </div>
            <Button onClick={() => openAddDialog('expense')}>
              <Plus className="size-4 mr-2" />
              Agregar Categoría
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          <div className="space-y-2">
            {expenseCategories.length === 0 ? (
              <div className="text-center py-8 text-slate-500">
                <Settings className="size-12 mx-auto mb-3 opacity-20" />
                <p>No hay categorías configuradas</p>
              </div>
            ) : (
              expenseCategories.map((category) => (
                <div
                  key={category.value}
                  className="flex items-center justify-between p-3 bg-slate-50 rounded-lg hover:bg-slate-100 transition-colors"
                >
                  <div className="flex items-center gap-3">
                    <div className={`px-3 py-1 rounded-md ${category.color}`}>
                      {category.label}
                    </div>
                    <span className="text-slate-500 text-sm">({category.value})</span>
                  </div>
                  <div className="flex gap-2">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => openEditDialog('expense', category)}
                    >
                      <Pencil className="size-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleDeleteCategory('expense', category.value)}
                    >
                      <Trash2 className="size-4 text-red-600" />
                    </Button>
                  </div>
                </div>
              ))
            )}
          </div>
        </CardContent>
      </Card>

      {/* Income Categories */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>Categorías de Ingresos</CardTitle>
              <CardDescription>Gestiona las categorías disponibles para ingresos</CardDescription>
            </div>
            <Button onClick={() => openAddDialog('income')}>
              <Plus className="size-4 mr-2" />
              Agregar Categoría
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          <div className="space-y-2">
            {incomeCategories.length === 0 ? (
              <div className="text-center py-8 text-slate-500">
                <Settings className="size-12 mx-auto mb-3 opacity-20" />
                <p>No hay categorías configuradas</p>
              </div>
            ) : (
              incomeCategories.map((category) => (
                <div
                  key={category.value}
                  className="flex items-center justify-between p-3 bg-slate-50 rounded-lg hover:bg-slate-100 transition-colors"
                >
                  <div className="flex items-center gap-3">
                    <div className={`px-3 py-1 rounded-md ${category.color}`}>
                      {category.label}
                    </div>
                    <span className="text-slate-500 text-sm">({category.value})</span>
                  </div>
                  <div className="flex gap-2">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => openEditDialog('income', category)}
                    >
                      <Pencil className="size-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleDeleteCategory('income', category.value)}
                    >
                      <Trash2 className="size-4 text-red-600" />
                    </Button>
                  </div>
                </div>
              ))
            )}
          </div>
        </CardContent>
      </Card>

      {/* Investment Types */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>Tipos de Inversiones</CardTitle>
              <CardDescription>Gestiona los tipos disponibles para inversiones</CardDescription>
            </div>
            <Button onClick={() => openAddDialog('investment')}>
              <Plus className="size-4 mr-2" />
              Agregar Tipo
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          <div className="space-y-2">
            {investmentTypes.length === 0 ? (
              <div className="text-center py-8 text-slate-500">
                <Settings className="size-12 mx-auto mb-3 opacity-20" />
                <p>No hay tipos configurados</p>
              </div>
            ) : (
              investmentTypes.map((category) => (
                <div
                  key={category.value}
                  className="flex items-center justify-between p-3 bg-slate-50 rounded-lg hover:bg-slate-100 transition-colors"
                >
                  <div className="flex items-center gap-3">
                    <div className={`px-3 py-1 rounded-md ${category.color}`}>
                      {category.label}
                    </div>
                    <span className="text-slate-500 text-sm">({category.value})</span>
                    {category.hasCoupons && (
                      <span className="px-2 py-1 text-xs bg-blue-100 text-blue-700 rounded-md">
                        ✓ Cupones
                      </span>
                    )}
                  </div>
                  <div className="flex gap-2">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => openEditDialog('investment', category)}
                    >
                      <Pencil className="size-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleDeleteCategory('investment', category.value)}
                    >
                      <Trash2 className="size-4 text-red-600" />
                    </Button>
                  </div>
                </div>
              ))
            )}
          </div>
        </CardContent>
      </Card>

      <CategoryDialog
        open={isDialogOpen}
        onOpenChange={closeDialog}
        onSubmit={editingCategory ? handleEditCategory : handleAddCategory}
        category={editingCategory}
        title={getDialogTitle()}
        isInvestmentType={dialogType === 'investment'}
      />
    </div>
  );
}