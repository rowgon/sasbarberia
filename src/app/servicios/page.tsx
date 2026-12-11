'use client';

import React, { useMemo, useState } from 'react';
import { Clock, Edit2, Percent, Plus, Scissors, Search } from 'lucide-react';
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
  Input,
  Modal,
  Select,
  type BadgeVariant,
} from '@/components/ui';
import { useBarberOS } from '@/context/BarberOSContext';
import { useLocale } from '@/i18n/LocaleContext';
import type { Service, ServiceCategory } from '@/types/barberos';

const CATEGORY_BADGE: Record<ServiceCategory, BadgeVariant> = {
  haircut: 'primary',
  beard: 'warning',
  combo: 'success',
  treatment: 'neutral',
};

const DEFAULT_COMMISSION_BY_CATEGORY: Record<ServiceCategory, number> = {
  haircut: 40,
  beard: 40,
  combo: 45,
  treatment: 35,
};

export default function ServiciosPage() {
  const { locale, t, formatCurrency } = useLocale();
  const { services, addService, updateService } = useBarberOS();
  const isEs = locale === 'es';

  const [categoryFilter, setCategoryFilter] = useState<'all' | ServiceCategory>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [commissionMap, setCommissionMap] = useState<Record<string, number>>({});

  // Modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [editingService, setEditingService] = useState<Service | null>(null);
  const [nameEs, setNameEs] = useState('');
  const [nameEn, setNameEn] = useState('');
  const [category, setCategory] = useState<ServiceCategory>('haircut');
  const [durationMin, setDurationMin] = useState('30');
  const [price, setPrice] = useState('320');
  const [commissionPct, setCommissionPct] = useState('40');
  const [descriptionEs, setDescriptionEs] = useState('');
  const [descriptionEn, setDescriptionEn] = useState('');
  const [active, setActive] = useState(true);

  const getCategoryLabel = (cat: ServiceCategory) => {
    const map: Record<ServiceCategory, { es: string; en: string }> = {
      haircut: { es: 'Cortes', en: 'Haircuts' },
      beard: { es: 'Barba', en: 'Beard' },
      combo: { es: 'Paquetes', en: 'Combos' },
      treatment: { es: 'Tratamientos', en: 'Treatments' },
    };
    return isEs ? map[cat].es : map[cat].en;
  };

  const getServiceCommission = (srv: Service) =>
    commissionMap[srv.id] ?? DEFAULT_COMMISSION_BY_CATEGORY[srv.category];

  const filteredServices = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return services.filter((s) => {
      if (categoryFilter !== 'all' && s.category !== categoryFilter) return false;
      if (!q) return true;
      return (
        s.name.toLowerCase().includes(q) ||
        s.nameEn.toLowerCase().includes(q) ||
        (s.description ?? '').toLowerCase().includes(q)
      );
    });
  }, [services, categoryFilter, searchQuery]);

  const activeCount = useMemo(() => services.filter((s) => s.active).length, [services]);

  const openCreateModal = () => {
    setEditingService(null);
    setNameEs('');
    setNameEn('');
    setCategory('haircut');
    setDurationMin('30');
    setPrice('320');
    setCommissionPct('40');
    setDescriptionEs('');
    setDescriptionEn('');
    setActive(true);
    setModalOpen(true);
  };

  const openEditModal = (srv: Service) => {
    setEditingService(srv);
    setNameEs(srv.name);
    setNameEn(srv.nameEn);
    setCategory(srv.category);
    setDurationMin(String(srv.durationMin));
    setPrice(String(srv.price));
    setCommissionPct(String(getServiceCommission(srv)));
    setDescriptionEs(srv.description ?? '');
    setDescriptionEn(srv.descriptionEn ?? '');
    setActive(srv.active);
    setModalOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const parsedPrice = Math.max(0, Number(price) || 0);
    const parsedDuration = Math.max(5, Number(durationMin) || 30);
    const parsedComm = Math.min(100, Math.max(0, Number(commissionPct) || 40));

    if (!nameEs.trim()) return;

    if (editingService) {
      updateService(editingService.id, {
        name: nameEs.trim(),
        nameEn: nameEn.trim() || nameEs.trim(),
        category,
        durationMin: parsedDuration,
        price: parsedPrice,
        active,
        description: descriptionEs.trim() || undefined,
        descriptionEn: descriptionEn.trim() || undefined,
      });
      setCommissionMap((prev) => ({ ...prev, [editingService.id]: parsedComm }));
    } else {
      addService({
        name: nameEs.trim(),
        nameEn: nameEn.trim() || nameEs.trim(),
        category,
        durationMin: parsedDuration,
        price: parsedPrice,
        active,
        description: descriptionEs.trim() || undefined,
        descriptionEn: descriptionEn.trim() || undefined,
      });
    }

    setModalOpen(false);
  };

  const filterOptions: Array<{ key: 'all' | ServiceCategory; labelEs: string; labelEn: string }> = [
    { key: 'all', labelEs: 'Todos', labelEn: 'All' },
    { key: 'haircut', labelEs: 'Cortes', labelEn: 'Haircuts' },
    { key: 'beard', labelEs: 'Barba', labelEn: 'Beard' },
    { key: 'combo', labelEs: 'Paquetes', labelEn: 'Combos' },
    { key: 'treatment', labelEs: 'Tratamientos', labelEn: 'Treatments' },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="font-headline text-2xl font-bold text-[#F4EFE8] tracking-[-0.4px]">
            {isEs ? 'Catálogo de Servicios' : 'Service Catalog'}
          </h1>
          <p className="text-sm text-[#A7A19A] mt-1">
            {isEs
              ? `${activeCount} de ${services.length} servicios activos en menú`
              : `${activeCount} of ${services.length} services active on menu`}
          </p>
        </div>

        <Button
          variant="primary"
          leftIcon={<Plus className="w-4 h-4" />}
          onClick={openCreateModal}
        >
          {isEs ? '+ Nuevo servicio' : '+ New service'}
        </Button>
      </div>

      {/* Filters + Search */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          {filterOptions.map((opt) => {
            const isSelected = categoryFilter === opt.key;
            return (
              <button
                key={opt.key}
                type="button"
                onClick={() => setCategoryFilter(opt.key)}
                className={[
                  'px-3.5 py-1.5 rounded-[10px] text-xs font-medium transition-colors duration-120 cursor-pointer whitespace-nowrap',
                  isSelected
                    ? 'bg-[#C47B4A] text-[#171717]'
                    : 'bg-[#252525] text-[#A7A19A] border border-[#383838] hover:text-[#F4EFE8]',
                ].join(' ')}
              >
                {isEs ? opt.labelEs : opt.labelEn}
              </button>
            );
          })}
        </div>

        <div className="w-full md:w-72">
          <Input
            placeholder={isEs ? 'Buscar servicio...' : 'Search service...'}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            leftIcon={<Search className="w-4 h-4" />}
          />
        </div>
      </div>

      {/* Catalog Grid */}
      {filteredServices.length === 0 ? (
        <Card>
          <div className="py-10 text-center text-sm text-[#A7A19A]">
            {isEs
              ? 'No se encontraron servicios con ese filtro.'
              : 'No services match this filter.'}
          </div>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filteredServices.map((srv) => {
            const commPct = getServiceCommission(srv);
            return (
              <Card
                key={srv.id}
                className={`flex flex-col justify-between ${
                  !srv.active ? 'opacity-65' : ''
                }`}
              >
                <div>
                  <CardHeader>
                    <Badge variant={CATEGORY_BADGE[srv.category]}>
                      {getCategoryLabel(srv.category)}
                    </Badge>

                    <button
                      type="button"
                      role="switch"
                      aria-checked={srv.active}
                      aria-label={isEs ? 'Activar o desactivar servicio' : 'Toggle service active'}
                      onClick={() => updateService(srv.id, { active: !srv.active })}
                      className={[
                        'relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border transition-colors duration-150',
                        srv.active
                          ? 'bg-[#C47B4A] border-[#C47B4A]'
                          : 'bg-[#171717] border-[#383838]',
                      ].join(' ')}
                    >
                      <span
                        className={[
                          'pointer-events-none inline-block h-4 w-4 rounded-full bg-[#F4EFE8] transition-transform duration-150 mt-0.5',
                          srv.active ? 'translate-x-5' : 'translate-x-1',
                        ].join(' ')}
                      />
                    </button>
                  </CardHeader>

                  <CardContent className="mt-4">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <CardTitle>{isEs ? srv.name : srv.nameEn}</CardTitle>
                        <CardDescription className="mt-1">
                          {isEs
                            ? srv.description || 'Servicio profesional de barbería.'
                            : srv.descriptionEn || 'Professional barbershop service.'}
                        </CardDescription>
                      </div>
                    </div>

                    <div className="mt-5 grid grid-cols-3 gap-2 pt-4 border-t border-[#2B2B2B]">
                      <div>
                        <p className="text-[11px] text-[#A7A19A] flex items-center gap-1">
                          <Clock className="w-3 h-3 text-[#C47B4A]" />
                          {isEs ? 'Duración' : 'Duration'}
                        </p>
                        <p className="text-sm font-semibold text-[#F4EFE8] tabular-nums mt-0.5">
                          {srv.durationMin} min
                        </p>
                      </div>
                      <div>
                        <p className="text-[11px] text-[#A7A19A] flex items-center gap-1">
                          <Scissors className="w-3 h-3 text-[#C47B4A]" />
                          {isEs ? 'Precio' : 'Price'}
                        </p>
                        <p className="text-sm font-bold text-[#F4EFE8] tabular-nums mt-0.5">
                          {formatCurrency(srv.price)}
                        </p>
                      </div>
                      <div>
                        <p className="text-[11px] text-[#A7A19A] flex items-center gap-1">
                          <Percent className="w-3 h-3 text-[#C47B4A]" />
                          {isEs ? 'Comisión' : 'Comm.'}
                        </p>
                        <p className="text-sm font-semibold text-[#C47B4A] tabular-nums mt-0.5">
                          {commPct}%
                        </p>
                      </div>
                    </div>
                  </CardContent>
                </div>

                <CardFooter className="mt-4 justify-between">
                  <Badge variant={srv.active ? 'success' : 'neutral'} dot>
                    {srv.active ? (isEs ? 'Activo' : 'Active') : isEs ? 'Inactivo' : 'Inactive'}
                  </Badge>
                  <Button
                    size="sm"
                    variant="secondary"
                    leftIcon={<Edit2 className="w-3.5 h-3.5" />}
                    onClick={() => openEditModal(srv)}
                  >
                    {t('action_edit')}
                  </Button>
                </CardFooter>
              </Card>
            );
          })}
        </div>
      )}

      {/* New / Edit Service Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={
          editingService
            ? isEs
              ? 'Editar servicio'
              : 'Edit service'
            : isEs
            ? 'Nuevo servicio'
            : 'New service'
        }
        description={
          isEs
            ? 'Configura precio en MXN, duración y regla de comisión.'
            : 'Configure MXN price, duration, and commission rule.'
        }
        size="md"
        footer={
          <>
            <Button variant="secondary" onClick={() => setModalOpen(false)}>
              {t('action_cancel')}
            </Button>
            <Button type="submit" form="service-form" variant="primary">
              {t('action_save')}
            </Button>
          </>
        }
      >
        <form id="service-form" onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input
              label={isEs ? 'Nombre (Español)' : 'Name (Spanish)'}
              required
              value={nameEs}
              onChange={(e) => setNameEs(e.target.value)}
              placeholder="Ej. Corte Ejecutivo"
            />
            <Input
              label={isEs ? 'Nombre (Inglés)' : 'Name (English)'}
              value={nameEn}
              onChange={(e) => setNameEn(e.target.value)}
              placeholder="Ex. Executive Cut"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <Select
              label={isEs ? 'Categoría' : 'Category'}
              value={category}
              onChange={(e) => setCategory(e.target.value as ServiceCategory)}
              options={[
                { value: 'haircut', label: getCategoryLabel('haircut') },
                { value: 'beard', label: getCategoryLabel('beard') },
                { value: 'combo', label: getCategoryLabel('combo') },
                { value: 'treatment', label: getCategoryLabel('treatment') },
              ]}
            />
            <Input
              label={isEs ? 'Duración (min)' : 'Duration (min)'}
              type="number"
              min={5}
              step={5}
              required
              value={durationMin}
              onChange={(e) => setDurationMin(e.target.value)}
            />
            <Input
              label={isEs ? 'Precio (MXN)' : 'Price (MXN)'}
              type="number"
              min={0}
              step={10}
              required
              value={price}
              onChange={(e) => setPrice(e.target.value)}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-end">
            <Input
              label={isEs ? 'Comisión barbero (%)' : 'Barber commission (%)'}
              type="number"
              min={0}
              max={100}
              value={commissionPct}
              onChange={(e) => setCommissionPct(e.target.value)}
            />
            <label className="flex items-center gap-2.5 h-10 px-3 rounded-[10px] bg-[#171717] border border-[#383838] text-sm text-[#F4EFE8] cursor-pointer">
              <input
                type="checkbox"
                checked={active}
                onChange={(e) => setActive(e.target.checked)}
                className="accent-[#C47B4A] w-4 h-4"
              />
              <span>{isEs ? 'Disponible en agenda y POS' : 'Available in schedule & POS'}</span>
            </label>
          </div>

          <Input
            label={isEs ? 'Descripción (Español)' : 'Description (Spanish)'}
            value={descriptionEs}
            onChange={(e) => setDescriptionEs(e.target.value)}
            placeholder={isEs ? 'Detalles del servicio...' : 'Service details...'}
          />
          <Input
            label={isEs ? 'Descripción (Inglés)' : 'Description (English)'}
            value={descriptionEn}
            onChange={(e) => setDescriptionEn(e.target.value)}
            placeholder="Optional English description..."
          />
        </form>
      </Modal>
    </div>
  );
}
