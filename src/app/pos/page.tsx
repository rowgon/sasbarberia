'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  AlertTriangle,
  Banknote,
  CheckCircle2,
  CreditCard,
  DollarSign,
  Minus,
  Package,
  Plus,
  Receipt,
  Scissors,
  Search,
  ShoppingBag,
  Sparkles,
  Split,
  Trash2,
  User,
  Wallet,
} from 'lucide-react';
import { useBarberOS } from '@/context/BarberOSContext';
import { useLocale } from '@/i18n/LocaleContext';
import { Badge, Button, Card, Input, Modal, Select } from '@/components/ui';
import type { PaymentMethod, Product, Sale, Service } from '@/types/barberos';

type CatalogTab = 'all' | 'haircut' | 'beard' | 'combo' | 'products';
type PosPaymentMethod = PaymentMethod | 'combined';
type TipPreset = 0 | 10 | 15 | 'custom';

interface CartItem {
  key: string;
  type: 'service' | 'product';
  refId: string;
  name: string;
  nameEn: string;
  unitPrice: number;
  quantity: number;
  maxStock?: number;
}

export default function PosPage() {
  const { locale, t, formatCurrency } = useLocale();
  const {
    activeBranchId,
    activeBranch,
    barbers,
    services,
    products,
    customers,
    sales,
    cashRegister,
    recordSale,
  } = useBarberOS();

  const [activeTab, setActiveTab] = useState<CatalogTab>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [cart, setCart] = useState<CartItem[]>([]);
  const [selectedCustomerId, setSelectedCustomerId] = useState<string>('walk-in');
  const [selectedBarberId, setSelectedBarberId] = useState<string>(() => {
    const branchBarber = barbers.find((b) => b.branchId === activeBranchId);
    return branchBarber?.id ?? barbers[0]?.id ?? '';
  });
  const [discountInput, setDiscountInput] = useState<string>('0');
  const [tipPreset, setTipPreset] = useState<TipPreset>(0);
  const [customTipInput, setCustomTipInput] = useState<string>('0');
  const [paymentMethod, setPaymentMethod] = useState<PosPaymentMethod>('cash');
  const [combinedCashInput, setCombinedCashInput] = useState<string>('0');
  const [combinedSecondaryMethod, setCombinedSecondaryMethod] = useState<'card' | 'transfer'>('card');
  const [receiptSale, setReceiptSale] = useState<{
    sale: Sale;
    tip: number;
    paymentLabel: string;
  } | null>(null);

  const branchBarbers = useMemo(() => {
    const inBranch = barbers.filter((b) => b.branchId === activeBranchId);
    return inBranch.length > 0 ? inBranch : barbers;
  }, [barbers, activeBranchId]);

  const effectiveBarberId = useMemo(() => {
    if (branchBarbers.some((b) => b.id === selectedBarberId)) {
      return selectedBarberId;
    }
    return branchBarbers[0]?.id ?? barbers[0]?.id ?? '';
  }, [branchBarbers, selectedBarberId, barbers]);

  const activeServices = useMemo(() => services.filter((s) => s.active), [services]);
  const branchProducts = useMemo(
    () =>
      products.filter(
        (p) => p.active && (p.branchId === activeBranchId || products.length <= 6)
      ),
    [products, activeBranchId]
  );

  const normalizedSearch = searchQuery.trim().toLowerCase();

  const filteredServices = useMemo(() => {
    if (activeTab === 'products') return [];
    return activeServices.filter((s) => {
      const matchesTab =
        activeTab === 'all' ||
        (activeTab === 'haircut' && s.category === 'haircut') ||
        (activeTab === 'beard' && s.category === 'beard') ||
        (activeTab === 'combo' && (s.category === 'combo' || s.category === 'treatment'));
      if (!matchesTab) return false;
      if (!normalizedSearch) return true;
      return (
        s.name.toLowerCase().includes(normalizedSearch) ||
        s.nameEn.toLowerCase().includes(normalizedSearch)
      );
    });
  }, [activeServices, activeTab, normalizedSearch]);

  const filteredProducts = useMemo(() => {
    if (activeTab !== 'all' && activeTab !== 'products') return [];
    return branchProducts.filter((p) => {
      if (!normalizedSearch) return true;
      return (
        p.name.toLowerCase().includes(normalizedSearch) ||
        p.nameEn.toLowerCase().includes(normalizedSearch) ||
        p.sku.toLowerCase().includes(normalizedSearch)
      );
    });
  }, [branchProducts, activeTab, normalizedSearch]);

  const addServiceToCart = (service: Service) => {
    const key = `service:${service.id}`;
    setCart((prev) => {
      const existing = prev.find((item) => item.key === key);
      if (existing) {
        return prev.map((item) =>
          item.key === key ? { ...item, quantity: item.quantity + 1 } : item
        );
      }
      return [
        ...prev,
        {
          key,
          type: 'service',
          refId: service.id,
          name: service.name,
          nameEn: service.nameEn,
          unitPrice: service.price,
          quantity: 1,
        },
      ];
    });
  };

  const addProductToCart = (product: Product) => {
    if (product.stock <= 0) return;
    const key = `product:${product.id}`;
    setCart((prev) => {
      const existing = prev.find((item) => item.key === key);
      if (existing) {
        if (existing.quantity >= product.stock) return prev;
        return prev.map((item) =>
          item.key === key ? { ...item, quantity: item.quantity + 1 } : item
        );
      }
      return [
        ...prev,
        {
          key,
          type: 'product',
          refId: product.id,
          name: product.name,
          nameEn: product.nameEn,
          unitPrice: product.price,
          quantity: 1,
          maxStock: product.stock,
        },
      ];
    });
  };

  const updateCartQty = (key: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((item) => {
          if (item.key !== key) return item;
          const nextQty = item.quantity + delta;
          if (nextQty <= 0) return null;
          if (item.maxStock !== undefined && nextQty > item.maxStock) {
            return { ...item, quantity: item.maxStock };
          }
          return { ...item, quantity: nextQty };
        })
        .filter((item): item is CartItem => item !== null)
    );
  };

  const removeFromCart = (key: string) => {
    setCart((prev) => prev.filter((item) => item.key !== key));
  };

  const clearCart = () => {
    setCart([]);
    setDiscountInput('0');
    setTipPreset(0);
    setCustomTipInput('0');
    setCombinedCashInput('0');
  };

  const subtotal = useMemo(
    () => cart.reduce((acc, item) => acc + item.unitPrice * item.quantity, 0),
    [cart]
  );

  const parsedDiscount = Math.max(0, Math.min(subtotal, Number(discountInput) || 0));
  const netAfterDiscount = Math.max(0, subtotal - parsedDiscount);

  const tipAmount = useMemo(() => {
    if (tipPreset === 0) return 0;
    if (tipPreset === 10) return Math.round(netAfterDiscount * 0.1);
    if (tipPreset === 15) return Math.round(netAfterDiscount * 0.15);
    return Math.max(0, Number(customTipInput) || 0);
  }, [tipPreset, netAfterDiscount, customTipInput]);

  const grandTotal = netAfterDiscount + tipAmount;
  const combinedCashAmount = Math.max(0, Math.min(grandTotal, Number(combinedCashInput) || 0));
  const combinedSecondaryAmount = Math.max(0, grandTotal - combinedCashAmount);

  const handleCheckout = () => {
    if (cart.length === 0 || !cashRegister.isOpen) return;

    const customer = customers.find((c) => c.id === selectedCustomerId);
    const customerName =
      customer?.name ?? (locale === 'es' ? 'Cliente de mostrador' : 'Walk-in customer');

    const resolvedMethod: PaymentMethod =
      paymentMethod === 'combined'
        ? combinedCashAmount >= combinedSecondaryAmount
          ? 'cash'
          : combinedSecondaryMethod
        : paymentMethod;

    const paymentLabel =
      paymentMethod === 'cash'
        ? locale === 'es'
          ? 'Efectivo'
          : 'Cash'
        : paymentMethod === 'card'
          ? locale === 'es'
            ? 'Tarjeta'
            : 'Card'
          : paymentMethod === 'transfer'
            ? locale === 'es'
              ? 'Transferencia'
              : 'Transfer'
            : locale === 'es'
              ? `Combinado (${formatCurrency(combinedCashAmount)} + ${formatCurrency(combinedSecondaryAmount)})`
              : `Combined (${formatCurrency(combinedCashAmount)} + ${formatCurrency(combinedSecondaryAmount)})`;

    const created = recordSale({
      branchId: activeBranchId,
      customerId: customer?.id,
      customerName,
      items: cart.map((item, idx) => ({
        id: `si-${Date.now()}-${idx}`,
        type: item.type,
        refId: item.refId,
        name: locale === 'es' ? item.name : item.nameEn,
        quantity: item.quantity,
        unitPrice: item.unitPrice,
        barberId: item.type === 'service' ? effectiveBarberId : undefined,
      })),
      subtotal,
      discount: parsedDiscount,
      total: grandTotal,
      paymentMethod: resolvedMethod,
      barberId: effectiveBarberId,
    });

    setReceiptSale({
      sale: created,
      tip: tipAmount,
      paymentLabel,
    });
    clearCart();
  };

  const tabs: { id: CatalogTab; label: string }[] = [
    { id: 'all', label: locale === 'es' ? 'Todos' : 'All' },
    { id: 'haircut', label: locale === 'es' ? 'Cortes' : 'Haircuts' },
    { id: 'beard', label: locale === 'es' ? 'Barba' : 'Beard' },
    { id: 'combo', label: locale === 'es' ? 'Paquetes' : 'Combos' },
    { id: 'products', label: locale === 'es' ? 'Productos' : 'Products' },
  ];

  const paymentOptions: {
    id: PosPaymentMethod;
    label: string;
    icon: React.ReactNode;
  }[] = [
    {
      id: 'cash',
      label: locale === 'es' ? 'Efectivo' : 'Cash',
      icon: <Banknote className="w-4 h-4" />,
    },
    {
      id: 'card',
      label: locale === 'es' ? 'Tarjeta' : 'Card',
      icon: <CreditCard className="w-4 h-4" />,
    },
    {
      id: 'transfer',
      label: locale === 'es' ? 'Transferencia' : 'Transfer',
      icon: <Wallet className="w-4 h-4" />,
    },
    {
      id: 'combined',
      label: locale === 'es' ? 'Combinado' : 'Combined',
      icon: <Split className="w-4 h-4" />,
    },
  ];

  const customerOptions = [
    {
      value: 'walk-in',
      label: locale === 'es' ? 'Cliente de mostrador' : 'Walk-in customer',
    },
    ...customers.map((c) => ({
      value: c.id,
      label: `${c.name} (${c.tier.toUpperCase()})`,
    })),
  ];

  const barberOptions = branchBarbers.map((b) => ({
    value: b.id,
    label: `${b.name} — ${locale === 'es' ? b.role : b.roleEn}`,
  }));

  const recentBranchSales = useMemo(
    () => sales.filter((s) => s.branchId === activeBranchId).slice(0, 4),
    [sales, activeBranchId]
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="font-headline text-2xl font-bold text-[#F4EFE8] tracking-[-0.4px]">
            {t('nav_pos')}
          </h1>
          <p className="text-sm text-[#A7A19A] mt-0.5">
            {locale === 'es'
              ? `Cobro rápido de servicios y productos · ${activeBranch.name}`
              : `Fast service & retail checkout · ${activeBranch.name}`}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Badge variant="primary" dot>
            {activeBranch.name}
          </Badge>
          <Badge variant="neutral" className="tabular-nums">
            {recentBranchSales.length}{' '}
            {locale === 'es' ? 'ventas recientes' : 'recent sales'}
          </Badge>
        </div>
      </div>

      {!cashRegister.isOpen && (
        <div
          role="alert"
          className="rounded-[14px] bg-[#D9A441]/10 border border-[#D9A441]/40 px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
        >
          <div className="flex items-center gap-2.5 text-sm text-[#F4EFE8]">
            <AlertTriangle className="w-4 h-4 text-[#D9A441] shrink-0" aria-hidden="true" />
            <span>
              {locale === 'es'
                ? 'Caja cerrada: abre la caja antes de registrar cobros.'
                : 'Cash register is closed: open the register before processing sales.'}
            </span>
          </div>
          <Link
            href="/caja"
            className="inline-flex items-center justify-center px-3.5 py-2 rounded-[10px] text-xs font-semibold bg-[#D9A441] text-[#171717] hover:bg-[#D9A441]/90 transition-colors shrink-0"
          >
            {locale === 'es' ? 'Ir a Caja' : 'Go to Cash Register'}
          </Link>
        </div>
      )}

      {/* 7 / 5 Split Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Catalog (7 cols) */}
        <div className="lg:col-span-7 space-y-4">
          <Card padding="md" className="space-y-4">
            <div className="flex flex-col gap-3">
              <div
                className="flex flex-wrap gap-1.5"
                role="tablist"
                aria-label={locale === 'es' ? 'Categorías del POS' : 'POS Categories'}
              >
                {tabs.map((tab) => {
                  const active = activeTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => setActiveTab(tab.id)}
                      className={[
                        'px-3.5 py-2 rounded-[10px] text-xs font-medium whitespace-nowrap transition-colors duration-120 cursor-pointer',
                        active
                          ? 'bg-[#C47B4A] text-[#171717]'
                          : 'bg-[#171717] text-[#A7A19A] border border-[#383838] hover:text-[#F4EFE8] hover:border-[#C47B4A]/60',
                      ].join(' ')}
                    >
                      {tab.label}
                    </button>
                  );
                })}
              </div>
              <div className="w-full sm:w-56">
                <Input
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={
                    locale === 'es' ? 'Buscar servicio o SKU...' : 'Search service or SKU...'
                  }
                  leftIcon={<Search className="w-4 h-4" />}
                />
              </div>
            </div>

            {/* Services Grid */}
            {filteredServices.length > 0 && (
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-[#A7A19A] uppercase tracking-wider flex items-center gap-1.5">
                    <Scissors className="w-3.5 h-3.5 text-[#C47B4A]" />
                    {locale === 'es' ? 'Servicios' : 'Services'}
                  </span>
                  <span className="text-xs text-[#A7A19A] tabular-nums">
                    {filteredServices.length}
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {filteredServices.map((service) => {
                    const inCart = cart.find((c) => c.key === `service:${service.id}`);
                    return (
                      <button
                        key={service.id}
                        type="button"
                        onClick={() => addServiceToCart(service)}
                        className="text-left bg-[#171717] border border-[#383838] hover:border-[#C47B4A] hover:bg-[#303030]/60 rounded-[14px] p-4 transition-colors duration-120 cursor-pointer flex flex-col justify-between gap-3 group"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <p className="font-title text-sm font-semibold text-[#F4EFE8] group-hover:text-[#D48B5A] transition-colors">
                              {locale === 'es' ? service.name : service.nameEn}
                            </p>
                            <p className="text-xs text-[#A7A19A] mt-0.5 line-clamp-2">
                              {locale === 'es' ? service.description : service.descriptionEn}
                            </p>
                          </div>
                          {inCart && <Badge variant="numeric">{inCart.quantity}</Badge>}
                        </div>
                        <div className="flex items-center justify-between pt-2 border-t border-[#2B2B2B]">
                          <span className="text-xs text-[#A7A19A] tabular-nums">
                            {service.durationMin} min
                          </span>
                          <span className="font-title text-sm font-bold text-[#C47B4A] tabular-nums">
                            {formatCurrency(service.price)}
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Products Grid */}
            {filteredProducts.length > 0 && (
              <div className="space-y-2.5 pt-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-[#A7A19A] uppercase tracking-wider flex items-center gap-1.5">
                    <Package className="w-3.5 h-3.5 text-[#C47B4A]" />
                    {locale === 'es' ? 'Productos' : 'Products'}
                  </span>
                  <span className="text-xs text-[#A7A19A] tabular-nums">
                    {filteredProducts.length}
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {filteredProducts.map((product) => {
                    const inCart = cart.find((c) => c.key === `product:${product.id}`);
                    const outOfStock = product.stock <= 0;
                    const atMax = (inCart?.quantity ?? 0) >= product.stock;
                    return (
                      <button
                        key={product.id}
                        type="button"
                        disabled={outOfStock || atMax}
                        onClick={() => addProductToCart(product)}
                        className={[
                          'text-left bg-[#171717] border border-[#383838] rounded-[14px] p-4 transition-colors duration-120 flex flex-col justify-between gap-3',
                          outOfStock || atMax
                            ? 'opacity-50 cursor-not-allowed'
                            : 'hover:border-[#C47B4A] hover:bg-[#303030]/60 cursor-pointer group',
                        ].join(' ')}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <p className="font-title text-sm font-semibold text-[#F4EFE8] group-hover:text-[#D48B5A] transition-colors">
                              {locale === 'es' ? product.name : product.nameEn}
                            </p>
                            <p className="text-xs text-[#A7A19A] mt-0.5 tabular-nums">
                              SKU: {product.sku}
                            </p>
                          </div>
                          {inCart ? (
                            <Badge variant="numeric">{inCart.quantity}</Badge>
                          ) : (
                            <Badge
                              variant={
                                outOfStock
                                  ? 'danger'
                                  : product.stock <= product.minStock
                                    ? 'warning'
                                    : 'success'
                              }
                            >
                              <span className="tabular-nums">
                                {product.stock} {locale === 'es' ? 'uds' : 'pcs'}
                              </span>
                            </Badge>
                          )}
                        </div>
                        <div className="flex items-center justify-between pt-2 border-t border-[#2B2B2B]">
                          <span className="text-xs text-[#A7A19A]">
                            {outOfStock
                              ? locale === 'es'
                                ? 'Agotado'
                                : 'Out of stock'
                              : locale === 'es'
                                ? 'Agregar al ticket'
                                : 'Add to ticket'}
                          </span>
                          <span className="font-title text-sm font-bold text-[#C47B4A] tabular-nums">
                            {formatCurrency(product.price)}
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {filteredServices.length === 0 && filteredProducts.length === 0 && (
              <div className="py-12 text-center text-sm text-[#A7A19A]">
                {locale === 'es'
                  ? 'No se encontraron servicios o productos con ese filtro.'
                  : 'No services or products match your filter.'}
              </div>
            )}
          </Card>

          {/* Recent Sales Strip */}
          {recentBranchSales.length > 0 && (
            <Card padding="md" className="space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="font-title text-sm font-semibold text-[#F4EFE8] flex items-center gap-2">
                  <Receipt className="w-4 h-4 text-[#C47B4A]" />
                  {locale === 'es' ? 'Últimos tickets cobrados' : 'Latest completed tickets'}
                </h2>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {recentBranchSales.map((sale) => (
                  <div
                    key={sale.id}
                    className="bg-[#171717] border border-[#2B2B2B] rounded-[10px] px-3.5 py-2.5 flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-medium text-[#F4EFE8] truncate">
                        {sale.customerName}
                      </p>
                      <p className="text-[11px] text-[#A7A19A] tabular-nums">
                        {sale.items.length}{' '}
                        {locale === 'es' ? 'conceptos' : 'items'} ·{' '}
                        {sale.paymentMethod === 'cash'
                          ? locale === 'es'
                            ? 'Efectivo'
                            : 'Cash'
                          : sale.paymentMethod === 'card'
                            ? locale === 'es'
                              ? 'Tarjeta'
                              : 'Card'
                            : locale === 'es'
                              ? 'Transferencia'
                              : 'Transfer'}
                      </p>
                    </div>
                    <span className="text-sm font-bold text-[#4E9B78] tabular-nums shrink-0">
                      {formatCurrency(sale.total)}
                    </span>
                  </div>
                ))}
              </div>
            </Card>
          )}
        </div>

        {/* Right: Active Ticket (5 cols) */}
        <div className="lg:col-span-5">
          <Card padding="md" className="space-y-5 lg:sticky lg:top-24">
            <div className="flex items-center justify-between pb-3 border-b border-[#2B2B2B]">
              <div className="flex items-center gap-2">
                <ShoppingBag className="w-5 h-5 text-[#C47B4A]" />
                <h2 className="font-title text-base font-semibold text-[#F4EFE8]">
                  {locale === 'es' ? 'Ticket activo' : 'Active ticket'}
                </h2>
              </div>
              {cart.length > 0 && (
                <button
                  type="button"
                  onClick={clearCart}
                  className="text-xs text-[#A7A19A] hover:text-[#D65F5F] transition-colors cursor-pointer"
                >
                  {locale === 'es' ? 'Vaciar' : 'Clear'}
                </button>
              )}
            </div>

            {/* Customer & Barber Selectors */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-3">
              <Select
                label={t('col_customer')}
                value={selectedCustomerId}
                onChange={(e) => setSelectedCustomerId(e.target.value)}
                options={customerOptions}
              />
              <Select
                label={t('col_barber')}
                value={effectiveBarberId}
                onChange={(e) => setSelectedBarberId(e.target.value)}
                options={barberOptions}
              />
            </div>

            {/* Cart Items */}
            <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
              {cart.length === 0 ? (
                <div className="py-8 px-4 rounded-[10px] bg-[#171717] border border-dashed border-[#383838] text-center space-y-1.5">
                  <User className="w-6 h-6 text-[#A7A19A] mx-auto" />
                  <p className="text-sm text-[#A7A19A]">
                    {locale === 'es'
                      ? 'Selecciona servicios o productos del catálogo'
                      : 'Select services or products from the catalog'}
                  </p>
                </div>
              ) : (
                cart.map((item) => (
                  <div
                    key={item.key}
                    className="bg-[#171717] border border-[#2B2B2B] rounded-[10px] p-3 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium text-[#F4EFE8] truncate">
                        {locale === 'es' ? item.name : item.nameEn}
                      </p>
                      <p className="text-xs text-[#A7A19A] tabular-nums">
                        {formatCurrency(item.unitPrice)} {locale === 'es' ? 'c/u' : 'ea.'}
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => updateCartQty(item.key, -1)}
                        aria-label={locale === 'es' ? 'Disminuir cantidad' : 'Decrease quantity'}
                        className="w-7 h-7 rounded-[8px] bg-[#252525] border border-[#383838] text-[#F4EFE8] hover:border-[#C47B4A] inline-flex items-center justify-center cursor-pointer"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <span className="w-6 text-center text-sm font-semibold text-[#F4EFE8] tabular-nums">
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        onClick={() => updateCartQty(item.key, 1)}
                        aria-label={locale === 'es' ? 'Aumentar cantidad' : 'Increase quantity'}
                        className="w-7 h-7 rounded-[8px] bg-[#252525] border border-[#383838] text-[#F4EFE8] hover:border-[#C47B4A] inline-flex items-center justify-center cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <div className="text-right min-w-[74px]">
                      <p className="text-sm font-semibold text-[#F4EFE8] tabular-nums">
                        {formatCurrency(item.unitPrice * item.quantity)}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => removeFromCart(item.key)}
                      aria-label={locale === 'es' ? 'Eliminar artículo' : 'Remove item'}
                      className="text-[#A7A19A] hover:text-[#D65F5F] p-1 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))
              )}
            </div>

            {/* Discount & Tip */}
            <div className="space-y-3 pt-3 border-t border-[#2B2B2B]">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-end">
                <Input
                  type="number"
                  min={0}
                  max={subtotal}
                  label={locale === 'es' ? 'Descuento (MXN)' : 'Discount (MXN)'}
                  value={discountInput}
                  onChange={(e) => setDiscountInput(e.target.value)}
                  leftIcon={<DollarSign className="w-3.5 h-3.5" />}
                  className="tabular-nums"
                />
                <div className="space-y-1.5">
                  <span className="text-xs font-medium text-[#A7A19A] block">
                    {locale === 'es' ? 'Propina' : 'Tip'}
                  </span>
                  <div className="grid grid-cols-4 gap-1.5">
                    {([0, 10, 15, 'custom'] as TipPreset[]).map((preset) => {
                      const active = tipPreset === preset;
                      const label =
                        preset === 'custom'
                          ? locale === 'es'
                            ? 'Otro'
                            : 'Other'
                          : `${preset}%`;
                      return (
                        <button
                          key={String(preset)}
                          type="button"
                          onClick={() => setTipPreset(preset)}
                          className={[
                            'h-10 rounded-[10px] text-xs font-medium tabular-nums transition-colors cursor-pointer',
                            active
                              ? 'bg-[#C47B4A] text-[#171717]'
                              : 'bg-[#171717] text-[#A7A19A] border border-[#383838] hover:text-[#F4EFE8]',
                          ].join(' ')}
                        >
                          {label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {tipPreset === 'custom' && (
                <Input
                  type="number"
                  min={0}
                  label={locale === 'es' ? 'Propina personalizada (MXN)' : 'Custom tip (MXN)'}
                  value={customTipInput}
                  onChange={(e) => setCustomTipInput(e.target.value)}
                  leftIcon={<Sparkles className="w-3.5 h-3.5" />}
                  className="tabular-nums"
                />
              )}
            </div>

            {/* Payment Method */}
            <div className="space-y-2 pt-2 border-t border-[#2B2B2B]">
              <span className="text-xs font-medium text-[#A7A19A] block">
                {locale === 'es' ? 'Método de pago' : 'Payment method'}
              </span>
              <div className="grid grid-cols-2 gap-2">
                {paymentOptions.map((opt) => {
                  const active = paymentMethod === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setPaymentMethod(opt.id)}
                      className={[
                        'h-10 px-3 rounded-[10px] text-xs font-medium flex items-center justify-center gap-2 border transition-colors cursor-pointer',
                        active
                          ? 'bg-[#3D2719] text-[#C47B4A] border-[#C47B4A]'
                          : 'bg-[#171717] text-[#A7A19A] border-[#383838] hover:text-[#F4EFE8]',
                      ].join(' ')}
                    >
                      {opt.icon}
                      {opt.label}
                    </button>
                  );
                })}
              </div>

              {paymentMethod === 'combined' && (
                <div className="mt-2 p-3 rounded-[10px] bg-[#171717] border border-[#383838] space-y-2.5">
                  <div className="grid grid-cols-2 gap-2.5">
                    <Input
                      type="number"
                      min={0}
                      max={grandTotal}
                      label={locale === 'es' ? 'Monto efectivo' : 'Cash amount'}
                      value={combinedCashInput}
                      onChange={(e) => setCombinedCashInput(e.target.value)}
                      className="tabular-nums"
                    />
                    <Select
                      label={locale === 'es' ? 'Segundo método' : 'Second method'}
                      value={combinedSecondaryMethod}
                      onChange={(e) =>
                        setCombinedSecondaryMethod(e.target.value as 'card' | 'transfer')
                      }
                      options={[
                        { value: 'card', label: locale === 'es' ? 'Tarjeta' : 'Card' },
                        {
                          value: 'transfer',
                          label: locale === 'es' ? 'Transferencia' : 'Transfer',
                        },
                      ]}
                    />
                  </div>
                  <div className="flex items-center justify-between text-xs text-[#A7A19A]">
                    <span>{locale === 'es' ? 'Restante:' : 'Remaining:'}</span>
                    <span className="font-semibold text-[#F4EFE8] tabular-nums">
                      {formatCurrency(combinedSecondaryAmount)}
                    </span>
                  </div>
                </div>
              )}
            </div>

            {/* Totals & Checkout CTA */}
            <div className="space-y-2 pt-3 border-t border-[#2B2B2B]">
              <div className="flex items-center justify-between text-xs text-[#A7A19A]">
                <span>{locale === 'es' ? 'Subtotal' : 'Subtotal'}</span>
                <span className="tabular-nums">{formatCurrency(subtotal)}</span>
              </div>
              {parsedDiscount > 0 && (
                <div className="flex items-center justify-between text-xs text-[#D65F5F]">
                  <span>{locale === 'es' ? 'Descuento' : 'Discount'}</span>
                  <span className="tabular-nums">-{formatCurrency(parsedDiscount)}</span>
                </div>
              )}
              {tipAmount > 0 && (
                <div className="flex items-center justify-between text-xs text-[#4E9B78]">
                  <span>{locale === 'es' ? 'Propina' : 'Tip'}</span>
                  <span className="tabular-nums">+{formatCurrency(tipAmount)}</span>
                </div>
              )}
              <div className="flex items-center justify-between pt-2 border-t border-[#2B2B2B]">
                <span className="font-title text-sm font-semibold text-[#F4EFE8]">
                  {t('col_total')}
                </span>
                <span className="font-headline text-2xl font-bold text-[#C47B4A] tabular-nums">
                  {formatCurrency(grandTotal)}
                </span>
              </div>

              <Button
                variant="primary"
                size="lg"
                disabled={cart.length === 0 || !cashRegister.isOpen}
                onClick={handleCheckout}
                className="w-full mt-2"
                leftIcon={<CheckCircle2 className="w-4 h-4" />}
              >
                {locale === 'es' ? 'Cobrar' : 'Charge'} · {formatCurrency(grandTotal)}
              </Button>
            </div>
          </Card>
        </div>
      </div>

      {/* Sale Confirmation Modal */}
      <Modal
        open={receiptSale !== null}
        onClose={() => setReceiptSale(null)}
        title={locale === 'es' ? 'Cobro registrado' : 'Payment recorded'}
        description={
          receiptSale
            ? `${receiptSale.sale.customerName} · ${receiptSale.paymentLabel}`
            : undefined
        }
        size="sm"
        footer={
          <Button variant="primary" onClick={() => setReceiptSale(null)}>
            {locale === 'es' ? 'Nueva venta' : 'New sale'}
          </Button>
        }
      >
        {receiptSale && (
          <div className="space-y-4">
            <div className="flex items-center gap-3 p-3 rounded-[10px] bg-[#171717] border border-[#4E9B78]/40">
              <CheckCircle2 className="w-5 h-5 text-[#4E9B78] shrink-0" />
              <div>
                <p className="text-sm font-semibold text-[#F4EFE8]">
                  {locale === 'es' ? 'Ticket cobrado con éxito' : 'Ticket charged successfully'}
                </p>
                <p className="text-xs text-[#A7A19A] tabular-nums">ID: {receiptSale.sale.id}</p>
              </div>
            </div>
            <div className="space-y-2 text-xs">
              {receiptSale.sale.items.map((item) => (
                <div key={item.id} className="flex justify-between text-[#F4EFE8]">
                  <span>
                    {item.quantity}x {item.name}
                  </span>
                  <span className="tabular-nums">
                    {formatCurrency(item.unitPrice * item.quantity)}
                  </span>
                </div>
              ))}
              {receiptSale.tip > 0 && (
                <div className="flex justify-between text-[#4E9B78] pt-1 border-t border-[#2B2B2B]">
                  <span>{locale === 'es' ? 'Propina' : 'Tip'}</span>
                  <span className="tabular-nums">{formatCurrency(receiptSale.tip)}</span>
                </div>
              )}
              <div className="flex justify-between text-sm font-bold text-[#C47B4A] pt-2 border-t border-[#2B2B2B]">
                <span>{t('col_total')}</span>
                <span className="tabular-nums">{formatCurrency(receiptSale.sale.total)}</span>
              </div>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
