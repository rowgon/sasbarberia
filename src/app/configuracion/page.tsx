'use client';

import React, { useEffect, useState } from 'react';
import {
  Building2,
  CheckCircle2,
  Globe,
  Plus,
  QrCode,
  Sliders,
  Trash2,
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
  Modal,
  QrBookingModal,
  Select,
} from '@/components/ui';
import { useBarberOS } from '@/context/BarberOSContext';
import { useLocale } from '@/i18n/LocaleContext';
import type { Branch, BranchId } from '@/types/barberos';

export default function ConfiguracionPage() {
  const { locale, setLocale } = useLocale();
  const {
    branches,
    activeBranchId,
    setActiveBranchId,
    addBranch,
    updateBranch,
    deleteBranch,
  } = useBarberOS();
  const isEs = locale === 'es';

  const [branchEdits, setBranchEdits] = useState<
    Record<BranchId, { name: string; address: string; phone: string; openHours: string }>
  >({});

  useEffect(() => {
    const next: Record<BranchId, { name: string; address: string; phone: string; openHours: string }> = {};
    for (const b of branches) {
      next[b.id] = {
        name: b.name,
        address: b.address,
        phone: b.phone,
        openHours: b.openHours,
      };
    }
    setBranchEdits(next);
  }, [branches]);

  const [isBranchModalOpen, setIsBranchModalOpen] = useState(false);
  const [qrBranch, setQrBranch] = useState<Branch | null>(null);
  const [newBranchName, setNewBranchName] = useState('');
  const [newBranchAddress, setNewBranchAddress] = useState('');
  const [newBranchPhone, setNewBranchPhone] = useState('');
  const [newBranchHours, setNewBranchHours] = useState('Lun – Dom: 11:00 – 21:00');
  const [newBranchLat, setNewBranchLat] = useState('19.3728');
  const [newBranchLng, setNewBranchLng] = useState('-99.1770');
  const [newBranchRadius, setNewBranchRadius] = useState('120');

  const [ivaEnabled, setIvaEnabled] = useState(true);
  const [whatsappReminders, setWhatsappReminders] = useState(true);
  const [autoCommissionPos, setAutoCommissionPos] = useState(true);
  const [bufferMin, setBufferMin] = useState('10');
  const [savedNotice, setSavedNotice] = useState<string | null>(null);

  const handleSaveBranches = (e: React.FormEvent) => {
    e.preventDefault();
    for (const b of branches) {
      const edit = branchEdits[b.id];
      if (edit) {
        updateBranch(b.id, edit);
      }
    }
    setSavedNotice(
      isEs
        ? 'Configuración de sucursales guardada correctamente.'
        : 'Branch settings saved successfully.'
    );
  };

  const handleAddBranch = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newBranchName.trim() || !newBranchAddress.trim()) return;
    const created = addBranch({
      name: newBranchName.trim(),
      address: newBranchAddress.trim(),
      phone: newBranchPhone.trim() || '+52 55 0000 0000',
      openHours: newBranchHours.trim() || '10:00 – 20:00',
      lat: Number(newBranchLat) || 19.4326,
      lng: Number(newBranchLng) || -99.1332,
      geofenceRadiusM: Number(newBranchRadius) || 120,
    });
    setNewBranchName('');
    setNewBranchAddress('');
    setNewBranchPhone('');
    setIsBranchModalOpen(false);
    setSavedNotice(
      isEs
        ? `Sucursal "${created.name}" agregada.`
        : `Branch "${created.name}" added.`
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
        <h1 className="font-headline text-2xl font-bold text-[#111827] tracking-[-0.4px]">
          {isEs
            ? 'Configuración y Sucursales'
            : 'Settings & Branches'}
        </h1>
        <p className="text-sm text-[#475569] mt-1">
          {isEs
            ? 'Administra tus sedes, horarios y preferencias operativas de tu barbería'
            : 'Manage your locations, opening hours, and barbershop operational preferences'}
        </p>
      </div>

      {savedNotice && (
        <div className="flex items-center justify-between gap-3 px-4 py-3 rounded-[14px] bg-[#ECFDF5] border border-[#16A34A]/40 text-sm text-[#111827]">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-[#16A34A] shrink-0" />
            <span>{savedNotice}</span>
          </div>
          <button
            type="button"
            onClick={() => setSavedNotice(null)}
            className="text-xs text-[#475569] hover:text-[#111827] cursor-pointer"
          >
            {isEs ? 'Cerrar' : 'Close'}
          </button>
        </div>
      )}

      {/* Section 1: Branches */}
      <form onSubmit={handleSaveBranches} className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Building2 className="w-5 h-5 text-[#507DE9]" />
            <h2 className="font-title text-lg font-semibold text-[#111827]">
              {isEs ? `Sucursales (${branches.length})` : `Branches (${branches.length})`}
            </h2>
          </div>
          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="secondary"
              size="sm"
              leftIcon={<Plus className="w-4 h-4" />}
              onClick={() => setIsBranchModalOpen(true)}
            >
              {isEs ? 'Nueva sucursal' : 'New branch'}
            </Button>
            <Button type="submit" variant="primary" size="sm">
              {isEs ? 'Guardar sucursales' : 'Save branches'}
            </Button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {branches.map((branch) => {
            const edit = branchEdits[branch.id] ?? {
              name: branch.name,
              address: branch.address,
              phone: branch.phone,
              openHours: branch.openHours,
            };
            const isActive = activeBranchId === branch.id;
            return (
              <Card key={branch.id}>
                <CardHeader>
                  <div>
                    <CardTitle>{edit.name}</CardTitle>
                    <CardDescription>
                      {branch.id.toUpperCase()} · GPS {branch.lat.toFixed(4)}, {branch.lng.toFixed(4)}
                    </CardDescription>
                  </div>
                  <div className="flex items-center gap-2">
                    <Button
                      type="button"
                      size="sm"
                      variant="secondary"
                      leftIcon={<QrCode className="w-3.5 h-3.5" />}
                      onClick={() => setQrBranch(branch)}
                    >
                      QR
                    </Button>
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
                    {branches.length > 1 && (
                      <Button
                        type="button"
                        size="sm"
                        variant="danger"
                        aria-label={isEs ? `Eliminar ${branch.name}` : `Delete ${branch.name}`}
                        onClick={() => {
                          deleteBranch(branch.id);
                          setSavedNotice(
                            isEs ? `Sucursal "${branch.name}" eliminada.` : `Branch "${branch.name}" deleted.`
                          );
                        }}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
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
            <Sliders className="w-5 h-5 text-[#507DE9]" />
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

            <label className="flex items-center justify-between p-3.5 rounded-[10px] bg-[#F8FAFC] border border-[#E2E8F0] cursor-pointer">
              <div>
                <p className="text-sm font-medium text-[#111827]">
                  {isEs ? 'Incluir IVA (16%) en precios' : 'Include VAT (16%) in prices'}
                </p>
                <p className="text-xs text-[#475569]">
                  {isEs
                    ? 'Desglose automático en tickets del POS'
                    : 'Automatic breakdown on POS receipts'}
                </p>
              </div>
              <input
                type="checkbox"
                checked={ivaEnabled}
                onChange={(e) => setIvaEnabled(e.target.checked)}
                className="accent-[#507DE9] w-4 h-4"
              />
            </label>

            <label className="flex items-center justify-between p-3.5 rounded-[10px] bg-[#F8FAFC] border border-[#E2E8F0] cursor-pointer">
              <div>
                <p className="text-sm font-medium text-[#111827]">
                  {isEs
                    ? 'Recordatorios automáticos WhatsApp'
                    : 'Automatic WhatsApp reminders'}
                </p>
                <p className="text-xs text-[#475569]">
                  {isEs
                    ? 'Enviar confirmación 2 horas antes de la cita'
                    : 'Send confirmation 2 hours before appointment'}
                </p>
              </div>
              <input
                type="checkbox"
                checked={whatsappReminders}
                onChange={(e) => setWhatsappReminders(e.target.checked)}
                className="accent-[#507DE9] w-4 h-4"
              />
            </label>

            <label className="flex items-center justify-between p-3.5 rounded-[10px] bg-[#F8FAFC] border border-[#E2E8F0] cursor-pointer md:col-span-2">
              <div className="flex items-center gap-3">
                <Globe className="w-4 h-4 text-[#507DE9] shrink-0" />
                <div>
                  <p className="text-sm font-medium text-[#111827]">
                    {isEs
                      ? 'Calcular comisiones al cerrar venta en POS'
                      : 'Calculate commissions on POS checkout'}
                  </p>
                  <p className="text-xs text-[#475569]">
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
                className="accent-[#507DE9] w-4 h-4"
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

      <Modal
        open={isBranchModalOpen}
        onClose={() => setIsBranchModalOpen(false)}
        title={isEs ? 'Agregar nueva sucursal' : 'Add new branch'}
        size="md"
      >
        <form onSubmit={handleAddBranch} className="space-y-4">
          <Input
            label={isEs ? 'Nombre de sucursal *' : 'Branch name *'}
            value={newBranchName}
            onChange={(e) => setNewBranchName(e.target.value)}
            placeholder="Ej. Barber Shop Condesa"
            required
          />
          <Input
            label={isEs ? 'Dirección *' : 'Address *'}
            value={newBranchAddress}
            onChange={(e) => setNewBranchAddress(e.target.value)}
            placeholder="Ej. Av. Tamaulipas 120, Condesa, CDMX"
            required
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input
              label={isEs ? 'Teléfono' : 'Phone'}
              value={newBranchPhone}
              onChange={(e) => setNewBranchPhone(e.target.value)}
              placeholder="+52 55 0000 0000"
            />
            <Input
              label={isEs ? 'Horario' : 'Hours'}
              value={newBranchHours}
              onChange={(e) => setNewBranchHours(e.target.value)}
            />
          </div>
          <div className="grid grid-cols-3 gap-3">
            <Input
              label="Latitud GPS"
              value={newBranchLat}
              onChange={(e) => setNewBranchLat(e.target.value)}
            />
            <Input
              label="Longitud GPS"
              value={newBranchLng}
              onChange={(e) => setNewBranchLng(e.target.value)}
            />
            <Input
              label={isEs ? 'Radio GPS (m)' : 'GPS Radius (m)'}
              value={newBranchRadius}
              onChange={(e) => setNewBranchRadius(e.target.value)}
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" type="button" onClick={() => setIsBranchModalOpen(false)}>
              {isEs ? 'Cancelar' : 'Cancel'}
            </Button>
            <Button type="submit" leftIcon={<Plus className="w-4 h-4" />}>
              {isEs ? 'Agregar sucursal' : 'Add branch'}
            </Button>
          </div>
        </form>
      </Modal>

      <QrBookingModal
        open={Boolean(qrBranch)}
        onClose={() => setQrBranch(null)}
        title={qrBranch ? `${isEs ? 'QR de Citas ·' : 'Booking QR ·'} ${qrBranch.name}` : ''}
        subtitle={
          qrBranch
            ? isEs
              ? `Imprime este QR para recepción o redes sociales. Lleva directo al agendador de ${qrBranch.name}.`
              : `Print this QR for front desk or social media. Opens the booking wizard for ${qrBranch.name}.`
            : undefined
        }
        bookingPath={qrBranch ? `/booking/${qrBranch.id}` : '/booking/recreo'}
        fileName={qrBranch ? `qr-sede-${qrBranch.id}.png` : 'sede-qr.png'}
      />
    </div>
  );
}
