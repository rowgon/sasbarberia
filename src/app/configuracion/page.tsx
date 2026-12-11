'use client';

import React, { useState } from 'react';
import {
  Building2,
  CheckCircle2,
  Globe,
  Sliders,
} from 'lucide-react';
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
  Select,
} from '@/components/ui';
import { useBarberOS } from '@/context/BarberOSContext';
import { useLocale } from '@/i18n/LocaleContext';
import type { BranchId } from '@/types/barberos';

export default function ConfiguracionPage() {
  const { locale, setLocale } = useLocale();
  const { branches, activeBranchId, setActiveBranchId } = useBarberOS();
  const isEs = locale === 'es';

  const [branchEdits, setBranchEdits] = useState<
    Record<BranchId, { name: string; address: string; phone: string; openHours: string }>
  >(() => {
    const initial = {} as Record<
      BranchId,
      { name: string; address: string; phone: string; openHours: string }
    >;
    for (const b of branches) {
      initial[b.id] = {
        name: b.name,
        address: b.address,
        phone: b.phone,
        openHours: b.openHours,
      };
    }
    return initial;
  });

  const [ivaEnabled, setIvaEnabled] = useState(true);
  const [whatsappReminders, setWhatsappReminders] = useState(true);
  const [autoCommissionPos, setAutoCommissionPos] = useState(true);
  const [bufferMin, setBufferMin] = useState('10');
  const [savedNotice, setSavedNotice] = useState<string | null>(null);

  const handleSaveBranches = (e: React.FormEvent) => {
    e.preventDefault();
    setSavedNotice(
      isEs
        ? 'Configuración de sucursales guardada correctamente.'
        : 'Branch settings saved successfully.'
    );
  };

  const handleSavePreferences = (e: React.FormEvent) => {
    e.preventDefault();
    setSavedNotice(
      isEs
        ? 'Preferencias del negocio actualizadas.'
        : 'Business preferences updated.'
    );
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <div>
        <h1 className="font-headline text-2xl font-bold text-[#F4EFE8] tracking-[-0.4px]">
          {isEs
            ? 'Configuración y Sucursales'
            : 'Settings & Branches'}
        </h1>
        <p className="text-sm text-[#A7A19A] mt-1">
          {isEs
            ? 'Administra tus sedes, horarios y preferencias operativas de tu barbería'
            : 'Manage your locations, opening hours, and barbershop operational preferences'}
        </p>
      </div>

      {savedNotice && (
        <div className="flex items-center justify-between gap-3 px-4 py-3 rounded-[14px] bg-[#1E2E26] border border-[#4E9B78]/40 text-sm text-[#F4EFE8]">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-[#4E9B78] shrink-0" />
            <span>{savedNotice}</span>
          </div>
          <button
            type="button"
            onClick={() => setSavedNotice(null)}
            className="text-xs text-[#A7A19A] hover:text-[#F4EFE8] cursor-pointer"
          >
            {isEs ? 'Cerrar' : 'Close'}
          </button>
        </div>
      )}

      {/* Section 1: Branches */}
      <form onSubmit={handleSaveBranches} className="space-y-4">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Building2 className="w-5 h-5 text-[#C47B4A]" />
            <h2 className="font-title text-lg font-semibold text-[#F4EFE8]">
              {isEs ? 'Sucursales' : 'Branches'}
            </h2>
          </div>
          <Button type="submit" variant="primary" size="sm">
            {isEs ? 'Guardar sucursales' : 'Save branches'}
          </Button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {branches.map((branch) => {
            const edit = branchEdits[branch.id];
            const isActive = activeBranchId === branch.id;
            return (
              <Card key={branch.id}>
                <CardHeader>
                  <div>
                    <CardTitle>{edit.name}</CardTitle>
                    <CardDescription>{branch.id.toUpperCase()}</CardDescription>
                  </div>
                  <div className="flex items-center gap-2">
                    {isActive ? (
                      <Badge variant="success" dot>
                        {isEs ? 'Sucursal activa' : 'Active branch'}
                      </Badge>
                    ) : (
                      <Button
                        type="button"
                        size="sm"
                        variant="secondary"
                        onClick={() => setActiveBranchId(branch.id)}
                      >
                        {isEs ? 'Activar' : 'Set active'}
                      </Button>
                    )}
                  </div>
                </CardHeader>

                <CardContent className="mt-4 space-y-3">
                  <Input
                    label={isEs ? 'Nombre de sucursal' : 'Branch name'}
                    value={edit.name}
                    onChange={(e) =>
                      setBranchEdits((prev) => ({
                        ...prev,
                        [branch.id]: { ...prev[branch.id], name: e.target.value },
                      }))
                    }
                  />
                  <Input
                    label={isEs ? 'Dirección' : 'Address'}
                    value={edit.address}
                    onChange={(e) =>
                      setBranchEdits((prev) => ({
                        ...prev,
                        [branch.id]: { ...prev[branch.id], address: e.target.value },
                      }))
                    }
                  />
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <Input
                      label={isEs ? 'Teléfono' : 'Phone'}
                      value={edit.phone}
                      onChange={(e) =>
                        setBranchEdits((prev) => ({
                          ...prev,
                          [branch.id]: { ...prev[branch.id], phone: e.target.value },
                        }))
                      }
                    />
                    <Input
                      label={isEs ? 'Horario de atención' : 'Opening hours'}
                      value={edit.openHours}
                      onChange={(e) =>
                        setBranchEdits((prev) => ({
                          ...prev,
                          [branch.id]: { ...prev[branch.id], openHours: e.target.value },
                        }))
                      }
                    />
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      </form>

      {/* Section 2: Business Preferences */}
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <Sliders className="w-5 h-5 text-[#C47B4A]" />
            <div>
              <CardTitle>
                {isEs ? 'Preferencias del negocio' : 'Business preferences'}
              </CardTitle>
              <CardDescription>
                {isEs
                  ? 'Idioma predeterminado, impuestos y reglas operativas'
                  : 'Default language, taxes, and operational rules'}
              </CardDescription>
            </div>
          </div>
        </CardHeader>

        <form onSubmit={handleSavePreferences}>
          <CardContent className="mt-5 grid grid-cols-1 md:grid-cols-2 gap-4">
            <Select
              label={isEs ? 'Idioma de la interfaz' : 'Interface language'}
              value={locale}
              onChange={(e) => setLocale(e.target.value as 'es' | 'en')}
              options={[
                { value: 'es', label: 'Español (México)' },
                { value: 'en', label: 'English (US)' },
              ]}
            />

            <Select
              label={isEs ? 'Tiempo entre citas (buffer)' : 'Appointment buffer'}
              value={bufferMin}
              onChange={(e) => setBufferMin(e.target.value)}
              options={[
                { value: '0', label: isEs ? 'Sin margen (0 min)' : 'No buffer (0 min)' },
                { value: '5', label: '5 min' },
                { value: '10', label: '10 min' },
                { value: '15', label: '15 min' },
              ]}
            />

            <label className="flex items-center justify-between p-3.5 rounded-[10px] bg-[#171717] border border-[#383838] cursor-pointer">
              <div>
                <p className="text-sm font-medium text-[#F4EFE8]">
                  {isEs ? 'Incluir IVA (16%) en precios' : 'Include VAT (16%) in prices'}
                </p>
                <p className="text-xs text-[#A7A19A]">
                  {isEs
                    ? 'Desglose automático en tickets del POS'
                    : 'Automatic breakdown on POS receipts'}
                </p>
              </div>
              <input
                type="checkbox"
                checked={ivaEnabled}
                onChange={(e) => setIvaEnabled(e.target.checked)}
                className="accent-[#C47B4A] w-4 h-4"
              />
            </label>

            <label className="flex items-center justify-between p-3.5 rounded-[10px] bg-[#171717] border border-[#383838] cursor-pointer">
              <div>
                <p className="text-sm font-medium text-[#F4EFE8]">
                  {isEs
                    ? 'Recordatorios automáticos WhatsApp'
                    : 'Automatic WhatsApp reminders'}
                </p>
                <p className="text-xs text-[#A7A19A]">
                  {isEs
                    ? 'Enviar confirmación 2 horas antes de la cita'
                    : 'Send confirmation 2 hours before appointment'}
                </p>
              </div>
              <input
                type="checkbox"
                checked={whatsappReminders}
                onChange={(e) => setWhatsappReminders(e.target.checked)}
                className="accent-[#C47B4A] w-4 h-4"
              />
            </label>

            <label className="flex items-center justify-between p-3.5 rounded-[10px] bg-[#171717] border border-[#383838] cursor-pointer md:col-span-2">
              <div className="flex items-center gap-3">
                <Globe className="w-4 h-4 text-[#C47B4A] shrink-0" />
                <div>
                  <p className="text-sm font-medium text-[#F4EFE8]">
                    {isEs
                      ? 'Calcular comisiones al cerrar venta en POS'
                      : 'Calculate commissions on POS checkout'}
                  </p>
                  <p className="text-xs text-[#A7A19A]">
                    {isEs
                      ? 'Actualiza el acumulado de cada barbero en tiempo real'
                      : 'Updates each barber commission balance in real time'}
                  </p>
                </div>
              </div>
              <input
                type="checkbox"
                checked={autoCommissionPos}
                onChange={(e) => setAutoCommissionPos(e.target.checked)}
                className="accent-[#C47B4A] w-4 h-4"
              />
            </label>
          </CardContent>

          <CardFooter className="mt-5">
            <Button type="submit" variant="primary">
              {isEs ? 'Guardar preferencias' : 'Save preferences'}
            </Button>
          </CardFooter>
        </form>
      </Card>
    </div>
  );
}
