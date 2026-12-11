'use client';

import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowDownUp,
  Boxes,
  CheckCircle2,
  DollarSign,
  Package,
  PackagePlus,
  PackageX,
  Phone,
  Plus,
  Search,
  Truck,
} from 'lucide-react';
import { useBarberOS } from '@/context/BarberOSContext';
import { useLocale } from '@/i18n/LocaleContext';
import {
  Badge,
  Button,
  Card,
  DataTable,
  Input,
  KpiCard,
  Modal,
  Select,
  type DataTableColumn,
} from '@/components/ui';
import type { BranchId, Product, ProductCategory } from '@/types/barberos';

type InventoryTab = 'products' | 'movements' | 'suppliers';

interface InventoryMovementRow {
  id: string;
  date: string;
  sku: string;
  productName: string;
  productNameEn: string;
  type: 'in' | 'out' | 'adjustment';
  delta: number;
  reason: string;
  reasonEn: string;
  user: string;
}

interface SupplierItem {
  id: string;
  name: string;
  category: string;
  categoryEn: string;
  contact: string;
  phone: string;
  leadTime: string;
  leadTimeEn: string;
  lastOrder: string;
}

const INITIAL_MOVEMENTS: InventoryMovementRow[] = [
  {
    id: 'inv-1',
    date: '2026-12-03 09:15',
    sku: 'BOS-AB-02',
    productName: 'Aceite para Barba Cedro',
    productNameEn: 'Cedarwood Beard Oil',
    type: 'in',
    delta: 12,
    reason: 'Recepción de orden #OC-204',
    reasonEn: 'Purchase order #OC-204 received',
    user: 'Mateo Silva',
  },
  {
    id: 'inv-2',
    date: '2026-12-03 09:45',
    sku: 'BOS-AB-02',
    productName: 'Aceite para Barba Cedro',
    productNameEn: 'Cedarwood Beard Oil',
    type: 'out',
    delta: -1,
    reason: 'Venta mostrador #901',
    reasonEn: 'POS Sale #901',
    user: 'Mateo Silva',
  },
  {
    id: 'inv-3',
    date: '2026-12-02 18:10',
    sku: 'BOS-PM-01',
    productName: 'Pomada Mate Clay',
    productNameEn: 'Matte Clay Pomade',
    type: 'out',
    delta: -3,
    reason: 'Ventas del turno vespertino',
    reasonEn: 'Evening shift sales',
    user: 'Carlos Ruiz',
  },
  {
    id: 'inv-4',
    date: '2026-12-01 11:30',
    sku: 'BOS-AS-04',
    productName: 'Bálsamo Aftershave',
    productNameEn: 'Soothing Aftershave Balm',
    type: 'adjustment',
    delta: -2,
    reason: 'Uso en cabina de afeitado',
    reasonEn: 'Backbar shaving station usage',
    user: 'Diego Vega',
  },
];

const SUPPLIERS: SupplierItem[] = [
  {
    id: 'sup-1',
    name: 'BarberSupply MX',
    category: 'Estilizado y Ceras',
    categoryEn: 'Styling & Waxes',
    contact: 'Rodrigo Fuentes',
    phone: '+52 55 4490 1200',
    leadTime: '24 - 48 hrs',
    leadTimeEn: '24 - 48 hrs',
    lastOrder: '2026-11-28',
  },
  {
    id: 'sup-2',
    name: 'Cedro & Navaja Distribuidora',
    category: 'Cuidado de Barba',
    categoryEn: 'Beard Care',
    contact: 'Valeria Gómez',
    phone: '+52 55 8120 4590',
    leadTime: '2 - 3 días',
    leadTimeEn: '2 - 3 days',
    lastOrder: '2026-12-01',
  },
  {
    id: 'sup-3',
    name: 'Filo Profesional CDMX',
    category: 'Herramientas y Cepillos',
    categoryEn: 'Tools & Brushes',
    contact: 'Héctor Salgado',
    phone: '+52 55 3901 7742',
    leadTime: '3 - 5 días',
    leadTimeEn: '3 - 5 days',
    lastOrder: '2026-11-19',
  },
  {
    id: 'sup-4',
    name: 'Esencias del Norte',
    category: 'Cuidado Capilar',
    categoryEn: 'Hair Care',
    contact: 'Mariana Torres',
    phone: '+52 81 2234 9087',
    leadTime: '48 hrs',
    leadTimeEn: '48 hrs',
    lastOrder: '2026-11-25',
  },
];

export default function InventarioPage() {
  const { locale, t, formatCurrency } = useLocale();
  const { activeBranchId, activeBranch, branches, products, addProduct, adjustStock } =
    useBarberOS();

  const [activeTab, setActiveTab] = useState<InventoryTab>('products');
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<'all' | ProductCategory>('all');
  const [branchScope, setBranchScope] = useState<'branch' | 'all'>('all');

  const [movements, setMovements] = useState<InventoryMovementRow[]>(INITIAL_MOVEMENTS);
  const [orderedSupplierId, setOrderedSupplierId] = useState<string | null>(null);

  // Stock adjustment modal
  const [adjustTarget, setAdjustTarget] = useState<Product | null>(null);
  const [adjustMode, setAdjustMode] = useState<'in' | 'out'>('in');
  const [adjustQty, setAdjustQty] = useState('5');
  const [adjustReason, setAdjustReason] = useState('');

  // New product modal
  const [newProductOpen, setNewProductOpen] = useState(false);
  const [newSku, setNewSku] = useState('');
  const [newName, setNewName] = useState('');
  const [newNameEn, setNewNameEn] = useState('');
  const [newCategory, setNewCategory] = useState<ProductCategory>('styling');
  const [newPrice, setNewPrice] = useState('350');
  const [newCost, setNewCost] = useState('150');
  const [newStock, setNewStock] = useState('10');
  const [newMinStock, setNewMinStock] = useState('5');
  const [newBranchId, setNewBranchId] = useState<BranchId>(activeBranchId);

  const scopedProducts = useMemo(() => {
    if (branchScope === 'all') return products;
    return products.filter((p) => p.branchId === activeBranchId);
  }, [products, branchScope, activeBranchId]);

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return scopedProducts.filter((p) => {
      if (categoryFilter !== 'all' && p.category !== categoryFilter) return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.nameEn.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q)
      );
    });
  }, [scopedProducts, categoryFilter, searchQuery]);

  const kpis = useMemo(() => {
    const totalSkus = scopedProducts.length;
    const totalValue = scopedProducts.reduce((sum, p) => sum + p.price * p.stock, 0);
    const lowStock = scopedProducts.filter((p) => p.stock > 0 && p.stock <= p.minStock).length;
    const outOfStock = scopedProducts.filter((p) => p.stock <= 0).length;
    return { totalSkus, totalValue, lowStock, outOfStock };
  }, [scopedProducts]);

  const getCategoryLabel = (cat: ProductCategory) => {
    const map: Record<ProductCategory, { es: string; en: string }> = {
      styling: { es: 'Estilizado', en: 'Styling' },
      beard_care: { es: 'Barba', en: 'Beard Care' },
      hair_care: { es: 'Capilar', en: 'Hair Care' },
      tools: { es: 'Herramientas', en: 'Tools' },
    };
    return map[cat][locale];
  };

  const getStockStatusBadge = (p: Product) => {
    if (p.stock <= 0) {
      return (
        <Badge variant="danger" dot>
          {locale === 'es' ? 'Agotado' : 'Out of stock'}
        </Badge>
      );
    }
    if (p.stock <= p.minStock) {
      return (
        <Badge variant="warning" dot>
          {locale === 'es' ? 'Stock bajo' : 'Low stock'}
        </Badge>
      );
    }
    return (
      <Badge variant="success" dot>
        {locale === 'es' ? 'Óptimo' : 'Optimal'}
      </Badge>
    );
  };

  const handleOpenAdjustModal = (product: Product) => {
    setAdjustTarget(product);
    setAdjustMode('in');
    setAdjustQty('5');
    setAdjustReason('');
  };

  const handleAdjustSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!adjustTarget) return;
    const qty = Math.max(1, Math.floor(Number(adjustQty) || 0));
    const delta = adjustMode === 'in' ? qty : -qty;

    adjustStock(adjustTarget.id, delta);

    const now = new Date();
    const stamp = `${now.toISOString().slice(0, 10)} ${now.toTimeString().slice(0, 5)}`;
    const reasonText =
      adjustReason.trim() ||
      (adjustMode === 'in'
        ? locale === 'es'
          ? 'Reabastecimiento manual'
          : 'Manual restock'
        : locale === 'es'
          ? 'Ajuste / salida de almacén'
          : 'Warehouse adjustment');

    setMovements((prev) => [
      {
        id: `inv-${Date.now()}`,
        date: stamp,
        sku: adjustTarget.sku,
        productName: adjustTarget.name,
        productNameEn: adjustTarget.nameEn,
        type: adjustMode === 'in' ? 'in' : 'adjustment',
        delta,
        reason: reasonText,
        reasonEn: reasonText,
        user: 'Admin',
      },
      ...prev,
    ]);

    setAdjustTarget(null);
  };

  const handleCreateProduct = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSku.trim() || !newName.trim()) return;

    const price = Math.max(0, Number(newPrice) || 0);
    const cost = Math.max(0, Number(newCost) || 0);
    const stock = Math.max(0, Math.floor(Number(newStock) || 0));
    const minStock = Math.max(1, Math.floor(Number(newMinStock) || 1));

    addProduct({
      sku: newSku.trim().toUpperCase(),
      name: newName.trim(),
      nameEn: newNameEn.trim() || newName.trim(),
      category: newCategory,
      price,
      cost,
      stock,
      minStock,
      branchId: newBranchId,
      active: true,
    });

    setNewSku('');
    setNewName('');
    setNewNameEn('');
    setNewProductOpen(false);
  };

  const productColumns: DataTableColumn<Product>[] = [
    {
      key: 'sku',
      header: 'SKU',
      render: (row) => (
        <span className="text-xs font-mono text-[#A7A19A] tabular-nums">{row.sku}</span>
      ),
    },
    {
      key: 'name',
      header: locale === 'es' ? 'Producto' : 'Product',
      render: (row) => (
        <div>
          <p className="font-medium text-[#F4EFE8]">
            {locale === 'es' ? row.name : row.nameEn}
          </p>
          <p className="text-xs text-[#A7A19A]">
            {getCategoryLabel(row.category)} ·{' '}
            {branches.find((b) => b.id === row.branchId)?.name ?? row.branchId}
          </p>
        </div>
      ),
    },
    {
      key: 'price',
      header: locale === 'es' ? 'Precio / Costo' : 'Price / Cost',
      align: 'right',
      render: (row) => (
        <div className="text-right tabular-nums">
          <p className="font-semibold text-[#F4EFE8]">{formatCurrency(row.price)}</p>
          <p className="text-xs text-[#A7A19A]">
            {locale === 'es' ? 'Costo:' : 'Cost:'} {formatCurrency(row.cost)}
          </p>
        </div>
      ),
    },
    {
      key: 'stock',
      header: locale === 'es' ? 'Stock vs Mínimo' : 'Stock vs Min',
      render: (row) => {
        const cap = Math.max(row.minStock * 2, row.stock, 1);
        const pct = Math.min(100, Math.round((row.stock / cap) * 100));
        const barColor =
          row.stock <= 0
            ? 'bg-[#D65F5F]'
            : row.stock <= row.minStock
              ? 'bg-[#D9A441]'
              : 'bg-[#4E9B78]';

        return (
          <div className="min-w-[140px] space-y-1.5">
            <div className="flex items-center justify-between text-xs tabular-nums">
              <span className="font-semibold text-[#F4EFE8]">{row.stock}</span>
              <span className="text-[#A7A19A]">
                {locale === 'es' ? 'Mín:' : 'Min:'} {row.minStock}
              </span>
            </div>
            <div className="h-1.5 w-full rounded-full bg-[#171717] overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-200 ${barColor}`}
                style={{ width: `${pct}%` }}
              />
            </div>
          </div>
        );
      },
    },
    {
      key: 'status',
      header: t('col_status'),
      render: (row) => getStockStatusBadge(row),
    },
    {
      key: 'actions',
      header: '',
      align: 'right',
      render: (row) => (
        <Button
          variant="secondary"
          size="sm"
          leftIcon={<ArrowDownUp className="w-3.5 h-3.5" />}
          onClick={() => handleOpenAdjustModal(row)}
        >
          {locale === 'es' ? 'Ajustar' : 'Adjust'}
        </Button>
      ),
    },
  ];

  const movementColumns: DataTableColumn<InventoryMovementRow>[] = [
    {
      key: 'date',
      header: locale === 'es' ? 'Fecha' : 'Date',
      render: (row) => <span className="text-xs text-[#A7A19A] tabular-nums">{row.date}</span>,
    },
    {
      key: 'product',
      header: locale === 'es' ? 'Producto' : 'Product',
      render: (row) => (
        <div>
          <p className="text-sm font-medium text-[#F4EFE8]">
            {locale === 'es' ? row.productName : row.productNameEn}
          </p>
          <p className="text-xs text-[#A7A19A] tabular-nums">{row.sku}</p>
        </div>
      ),
    },
    {
      key: 'reason',
      header: locale === 'es' ? 'Motivo' : 'Reason',
      render: (row) => (
        <span className="text-xs text-[#F4EFE8]">
          {locale === 'es' ? row.reason : row.reasonEn}
        </span>
      ),
    },
    {
      key: 'user',
      header: locale === 'es' ? 'Usuario' : 'User',
      render: (row) => <span className="text-xs text-[#A7A19A]">{row.user}</span>,
    },
    {
      key: 'delta',
      header: locale === 'es' ? 'Cantidad' : 'Qty',
      align: 'right',
      render: (row) => (
        <span
          className={[
            'font-semibold tabular-nums',
            row.delta >= 0 ? 'text-[#4E9B78]' : 'text-[#D65F5F]',
          ].join(' ')}
        >
          {row.delta > 0 ? `+${row.delta}` : row.delta}
        </span>
      ),
    },
  ];

  const tabs: { id: InventoryTab; label: string }[] = [
    { id: 'products', label: locale === 'es' ? 'Productos' : 'Products' },
    { id: 'movements', label: locale === 'es' ? 'Movimientos' : 'Movements' },
    { id: 'suppliers', label: locale === 'es' ? 'Proveedores' : 'Suppliers' },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="font-headline text-2xl font-bold text-[#F4EFE8] tracking-[-0.4px]">
            {locale === 'es' ? 'Inventario y Productos' : 'Inventory & Products'}
          </h1>
          <p className="text-sm text-[#A7A19A] mt-0.5">
            {locale === 'es'
              ? `Control de existencias, alertas de reposición y proveedores · ${activeBranch.name}`
              : `Stock levels, reorder alerts & suppliers · ${activeBranch.name}`}
          </p>
        </div>
        <Button
          variant="primary"
          leftIcon={<Plus className="w-4 h-4" />}
          onClick={() => {
            setNewBranchId(activeBranchId);
            setNewProductOpen(true);
          }}
        >
          {locale === 'es' ? 'Nuevo producto' : 'New product'}
        </Button>
      </div>

      {/* 4 KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <KpiCard
          title={locale === 'es' ? 'Total de productos' : 'Total products'}
          value={kpis.totalSkus}
          subtitle={
            branchScope === 'all'
              ? locale === 'es'
                ? 'Todas las sucursales'
                : 'All branches'
              : activeBranch.name
          }
          icon={<Boxes className="w-5 h-5" />}
        />
        <KpiCard
          title={locale === 'es' ? 'Valor de inventario' : 'Inventory value'}
          value={formatCurrency(kpis.totalValue)}
          subtitle={locale === 'es' ? 'Precio venta al público' : 'Retail stock value'}
          icon={<DollarSign className="w-5 h-5" />}
        />
        <KpiCard
          title={locale === 'es' ? 'Stock bajo' : 'Low stock'}
          value={kpis.lowStock}
          delta={
            kpis.lowStock > 0
              ? locale === 'es'
                ? 'Requiere reposición'
                : 'Reorder soon'
              : undefined
          }
          deltaTone={kpis.lowStock > 0 ? 'negative' : 'positive'}
          icon={<AlertTriangle className="w-5 h-5" />}
        />
        <KpiCard
          title={locale === 'es' ? 'Agotados' : 'Out of stock'}
          value={kpis.outOfStock}
          subtitle={locale === 'es' ? 'Sin unidades disponibles' : 'Zero units available'}
          icon={<PackageX className="w-5 h-5" />}
        />
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#2B2B2B] pb-3">
        <div className="flex flex-wrap gap-2" role="tablist">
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
                  'px-4 py-2 rounded-[10px] text-sm font-medium transition-colors cursor-pointer',
                  active
                    ? 'bg-[#C47B4A] text-[#171717]'
                    : 'bg-[#252525] text-[#A7A19A] border border-[#383838] hover:text-[#F4EFE8]',
                ].join(' ')}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {activeTab === 'products' && (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setBranchScope('all')}
              className={[
                'px-3 py-1.5 rounded-[10px] text-xs font-medium cursor-pointer',
                branchScope === 'all'
                  ? 'bg-[#3D2719] text-[#C47B4A] border border-[#C47B4A]'
                  : 'bg-[#252525] text-[#A7A19A] border border-[#383838]',
              ].join(' ')}
            >
              {locale === 'es' ? 'Todas' : 'All branches'}
            </button>
            <button
              type="button"
              onClick={() => setBranchScope('branch')}
              className={[
                'px-3 py-1.5 rounded-[10px] text-xs font-medium cursor-pointer',
                branchScope === 'branch'
                  ? 'bg-[#3D2719] text-[#C47B4A] border border-[#C47B4A]'
                  : 'bg-[#252525] text-[#A7A19A] border border-[#383838]',
              ].join(' ')}
            >
              {activeBranch.name}
            </button>
          </div>
        )}
      </div>

      {/* Tab Content */}
      {activeTab === 'products' && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="w-full sm:w-72">
              <Input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={
                  locale === 'es' ? 'Buscar por nombre o SKU...' : 'Search by name or SKU...'
                }
                leftIcon={<Search className="w-4 h-4" />}
              />
            </div>
            <div className="w-full sm:w-52">
              <Select
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value as 'all' | ProductCategory)}
                options={[
                  { value: 'all', label: locale === 'es' ? 'Todas las categorías' : 'All categories' },
                  { value: 'styling', label: locale === 'es' ? 'Estilizado' : 'Styling' },
                  { value: 'beard_care', label: locale === 'es' ? 'Cuidado de barba' : 'Beard care' },
                  { value: 'hair_care', label: locale === 'es' ? 'Cuidado capilar' : 'Hair care' },
                  { value: 'tools', label: locale === 'es' ? 'Herramientas' : 'Tools' },
                ]}
              />
            </div>
          </div>

          <DataTable
            columns={productColumns}
            data={filteredProducts}
            keyExtractor={(row) => row.id}
            emptyMessage={t('table_empty')}
          />
        </div>
      )}

      {activeTab === 'movements' && (
        <DataTable
          columns={movementColumns}
          data={movements}
          keyExtractor={(row) => row.id}
          emptyMessage={t('table_empty')}
        />
      )}

      {activeTab === 'suppliers' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {SUPPLIERS.map((sup) => {
            const ordered = orderedSupplierId === sup.id;
            return (
              <Card key={sup.id} padding="md" className="space-y-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-[10px] bg-[#3D2719] border border-[#C47B4A]/40 flex items-center justify-center text-[#C47B4A] shrink-0">
                      <Truck className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="font-title text-base font-semibold text-[#F4EFE8]">
                        {sup.name}
                      </h3>
                      <p className="text-xs text-[#A7A19A]">
                        {locale === 'es' ? sup.category : sup.categoryEn}
                      </p>
                    </div>
                  </div>
                  <Badge variant="neutral">
                    {locale === 'es' ? sup.leadTime : sup.leadTimeEn}
                  </Badge>
                </div>

                <div className="grid grid-cols-2 gap-3 text-xs bg-[#171717] border border-[#2B2B2B] rounded-[10px] p-3">
                  <div>
                    <p className="text-[#A7A19A]">{locale === 'es' ? 'Contacto' : 'Contact'}</p>
                    <p className="text-[#F4EFE8] font-medium mt-0.5">{sup.contact}</p>
                  </div>
                  <div>
                    <p className="text-[#A7A19A]">{locale === 'es' ? 'Teléfono' : 'Phone'}</p>
                    <p className="text-[#F4EFE8] font-medium mt-0.5 tabular-nums flex items-center gap-1">
                      <Phone className="w-3 h-3 text-[#C47B4A]" />
                      {sup.phone}
                    </p>
                  </div>
                </div>

                <div className="flex items-center justify-between pt-1">
                  <span className="text-xs text-[#A7A19A] tabular-nums">
                    {locale === 'es' ? 'Último pedido:' : 'Last order:'} {sup.lastOrder}
                  </span>
                  <Button
                    variant={ordered ? 'secondary' : 'primary'}
                    size="sm"
                    leftIcon={
                      ordered ? (
                        <CheckCircle2 className="w-3.5 h-3.5 text-[#4E9B78]" />
                      ) : (
                        <Package className="w-3.5 h-3.5" />
                      )
                    }
                    onClick={() => setOrderedSupplierId(sup.id)}
                  >
                    {ordered
                      ? locale === 'es'
                        ? 'Pedido solicitado'
                        : 'Order requested'
                      : locale === 'es'
                        ? 'Solicitar pedido'
                        : 'Request order'}
                  </Button>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {/* Modal: Stock Adjustment */}
      <Modal
        open={adjustTarget !== null}
        onClose={() => setAdjustTarget(null)}
        title={locale === 'es' ? 'Ajustar inventario' : 'Adjust stock'}
        description={
          adjustTarget
            ? `${locale === 'es' ? adjustTarget.name : adjustTarget.nameEn} (${adjustTarget.sku})`
            : undefined
        }
        size="sm"
        footer={
          <>
            <Button variant="ghost" onClick={() => setAdjustTarget(null)}>
              {t('action_cancel')}
            </Button>
            <Button type="submit" form="adjust-stock-form" variant="primary">
              {t('action_save')}
            </Button>
          </>
        }
      >
        {adjustTarget && (
          <form id="adjust-stock-form" onSubmit={handleAdjustSubmit} className="space-y-4">
            <div className="p-3 rounded-[10px] bg-[#171717] border border-[#383838] flex items-center justify-between text-sm">
              <span className="text-[#A7A19A]">
                {locale === 'es' ? 'Stock actual' : 'Current stock'}
              </span>
              <span className="font-bold text-[#F4EFE8] tabular-nums">
                {adjustTarget.stock} {locale === 'es' ? 'uds.' : 'units'}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setAdjustMode('in')}
                className={[
                  'h-10 rounded-[10px] text-xs font-medium border cursor-pointer',
                  adjustMode === 'in'
                    ? 'bg-[#3D2719] text-[#C47B4A] border-[#C47B4A]'
                    : 'bg-[#171717] text-[#A7A19A] border-[#383838]',
                ].join(' ')}
              >
                {locale === 'es' ? '+ Entrada' : '+ Stock In'}
              </button>
              <button
                type="button"
                onClick={() => setAdjustMode('out')}
                className={[
                  'h-10 rounded-[10px] text-xs font-medium border cursor-pointer',
                  adjustMode === 'out'
                    ? 'bg-[#3A1E1E] text-[#D65F5F] border-[#D65F5F]'
                    : 'bg-[#171717] text-[#A7A19A] border-[#383838]',
                ].join(' ')}
              >
                {locale === 'es' ? '- Salida' : '- Stock Out'}
              </button>
            </div>

            <Input
              type="number"
              min={1}
              required
              label={locale === 'es' ? 'Cantidad' : 'Quantity'}
              value={adjustQty}
              onChange={(e) => setAdjustQty(e.target.value)}
              className="tabular-nums"
            />
            <Input
              label={locale === 'es' ? 'Motivo (opcional)' : 'Reason (optional)'}
              value={adjustReason}
              onChange={(e) => setAdjustReason(e.target.value)}
              placeholder={
                locale === 'es'
                  ? 'Ej. Compra a proveedor o merma'
                  : 'E.g. Supplier restock or damaged'
              }
            />
          </form>
        )}
      </Modal>

      {/* Modal: New Product */}
      <Modal
        open={newProductOpen}
        onClose={() => setNewProductOpen(false)}
        title={locale === 'es' ? 'Agregar nuevo producto' : 'Add new product'}
        description={
          locale === 'es'
            ? 'Registra un producto de venta o insumo en el catálogo.'
            : 'Register a retail product or supply item in the catalog.'
        }
        footer={
          <>
            <Button variant="ghost" onClick={() => setNewProductOpen(false)}>
              {t('action_cancel')}
            </Button>
            <Button
              type="submit"
              form="new-product-form"
              variant="primary"
              leftIcon={<PackagePlus className="w-4 h-4" />}
            >
              {t('action_save')}
            </Button>
          </>
        }
      >
        <form id="new-product-form" onSubmit={handleCreateProduct} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input
              required
              label="SKU"
              value={newSku}
              onChange={(e) => setNewSku(e.target.value)}
              placeholder="BOS-PM-07"
            />
            <Select
              label={locale === 'es' ? 'Categoría' : 'Category'}
              value={newCategory}
              onChange={(e) => setNewCategory(e.target.value as ProductCategory)}
              options={[
                { value: 'styling', label: locale === 'es' ? 'Estilizado' : 'Styling' },
                { value: 'beard_care', label: locale === 'es' ? 'Cuidado de barba' : 'Beard care' },
                { value: 'hair_care', label: locale === 'es' ? 'Cuidado capilar' : 'Hair care' },
                { value: 'tools', label: locale === 'es' ? 'Herramientas' : 'Tools' },
              ]}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input
              required
              label={locale === 'es' ? 'Nombre (ES)' : 'Name (ES)'}
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="Tónico Capilar Romero"
            />
            <Input
              label={locale === 'es' ? 'Nombre (EN)' : 'Name (EN)'}
              value={newNameEn}
              onChange={(e) => setNewNameEn(e.target.value)}
              placeholder="Rosemary Hair Tonic"
            />
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <Input
              type="number"
              min={0}
              required
              label={locale === 'es' ? 'Precio' : 'Price'}
              value={newPrice}
              onChange={(e) => setNewPrice(e.target.value)}
              className="tabular-nums"
            />
            <Input
              type="number"
              min={0}
              required
              label={locale === 'es' ? 'Costo' : 'Cost'}
              value={newCost}
              onChange={(e) => setNewCost(e.target.value)}
              className="tabular-nums"
            />
            <Input
              type="number"
              min={0}
              required
              label="Stock"
              value={newStock}
              onChange={(e) => setNewStock(e.target.value)}
              className="tabular-nums"
            />
            <Input
              type="number"
              min={1}
              required
              label={locale === 'es' ? 'Mínimo' : 'Min'}
              value={newMinStock}
              onChange={(e) => setNewMinStock(e.target.value)}
              className="tabular-nums"
            />
          </div>

          <Select
            label={t('branch_selector_label')}
            value={newBranchId}
            onChange={(e) => setNewBranchId(e.target.value as BranchId)}
            options={branches.map((b) => ({ value: b.id, label: b.name }))}
          />
        </form>
      </Modal>
    </div>
  );
}
