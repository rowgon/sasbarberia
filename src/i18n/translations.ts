export type Locale = 'es' | 'en';

export const translations = {
  es: {
    // Brand & Branches
    brand_name: 'Barber Shop',
    branch_centro: 'Sucursal Centro',
    branch_norte: 'Sucursal Norte',
    branch_selector_label: 'Sucursal activa',

    // Navigation
    nav_dashboard: 'Panel principal',
    nav_agenda: 'Agenda',
    nav_customers: 'Clientes',
    nav_services: 'Servicios',
    nav_pos: 'Punto de venta',
    nav_cash: 'Caja',
    nav_inventory: 'Inventario',
    nav_staff: 'Personal',
    nav_kiosk: 'Kiosco',
    nav_reports: 'Reportes',
    nav_settings: 'Configuración',

    // Header
    search_placeholder: 'Buscar citas, clientes, barberos...',
    search_no_results: 'Sin resultados para',
    search_appointments: 'Citas',
    search_customers: 'Clientes',
    search_barbers: 'Barberos',
    search_services: 'Servicios',
    search_products: 'Productos',
    clear_search: 'Limpiar búsqueda',
    open_menu: 'Abrir menú',
    close_menu: 'Cerrar menú',
    notifications: 'Notificaciones',
    notifications_new: 'nuevas',
    mark_all_read: 'Marcar todo como leído',
    no_notifications: 'Sin notificaciones pendientes',
    profile_role: 'Administrador General',
    profile_branch_access: 'Acceso multi-sucursal',

    // Cash Register Sidebar Card
    cash_card_title: 'Estado de caja',
    cash_status_open: 'Abierta',
    cash_status_closed: 'Cerrada',
    cash_opening: 'Fondo inicial',
    cash_current: 'Saldo actual',
    cash_view_btn: 'Ver caja',

    // Statuses
    status_confirmed: 'Confirmada',
    status_in_progress: 'En curso',
    status_completed: 'Completada',
    status_cancelled: 'Cancelada',
    status_pending: 'Pendiente',
    status_available: 'Disponible',
    status_busy: 'Ocupado',
    status_break: 'Descanso',
    status_off: 'Fuera de turno',

    // Common Actions & UI
    action_new_appointment: 'Nueva cita',
    action_new_sale: 'Registrar venta',
    action_add_customer: 'Agregar cliente',
    action_save: 'Guardar',
    action_cancel: 'Cancelar',
    action_close: 'Cerrar',
    action_edit: 'Editar',
    action_delete: 'Eliminar',
    action_view_all: 'Ver todo',
    table_empty: 'No hay registros para mostrar.',

    // Dashboard / Foundation Preview
    dashboard_title: 'Panel principal',
    dashboard_subtitle: 'Resumen operativo en tiempo real',
    kpi_revenue_today: 'Ingresos de hoy',
    kpi_appointments_today: 'Citas de hoy',
    kpi_active_barbers: 'Barberos activos',
    kpi_cash_balance: 'Saldo en caja',
    upcoming_appointments: 'Próximas citas',
    col_time: 'Hora',
    col_customer: 'Cliente',
    col_barber: 'Barbero',
    col_service: 'Servicio',
    col_total: 'Total',
    col_status: 'Estado',
  },
  en: {
    // Brand & Branches
    brand_name: 'Barber Shop',
    branch_centro: 'Sucursal Centro',
    branch_norte: 'Sucursal Norte',
    branch_selector_label: 'Active branch',

    // Navigation
    nav_dashboard: 'Dashboard',
    nav_agenda: 'Schedule',
    nav_customers: 'Customers',
    nav_services: 'Services',
    nav_pos: 'Point of Sale',
    nav_cash: 'Cash Register',
    nav_inventory: 'Inventory',
    nav_staff: 'Staff',
    nav_kiosk: 'Kiosk',
    nav_reports: 'Reports',
    nav_settings: 'Settings',

    // Header
    search_placeholder: 'Search appointments, customers, barbers...',
    search_no_results: 'No results for',
    search_appointments: 'Appointments',
    search_customers: 'Customers',
    search_barbers: 'Barbers',
    search_services: 'Services',
    search_products: 'Products',
    clear_search: 'Clear search',
    open_menu: 'Open menu',
    close_menu: 'Close menu',
    notifications: 'Notifications',
    notifications_new: 'new',
    mark_all_read: 'Mark all as read',
    no_notifications: 'No pending notifications',
    profile_role: 'General Manager',
    profile_branch_access: 'Multi-branch access',

    // Cash Register Sidebar Card
    cash_card_title: 'Cash Register',
    cash_status_open: 'Open',
    cash_status_closed: 'Closed',
    cash_opening: 'Opening balance',
    cash_current: 'Current balance',
    cash_view_btn: 'View register',

    // Statuses
    status_confirmed: 'Confirmed',
    status_in_progress: 'In progress',
    status_completed: 'Completed',
    status_cancelled: 'Cancelled',
    status_pending: 'Pending',
    status_available: 'Available',
    status_busy: 'Busy',
    status_break: 'On break',
    status_off: 'Off duty',

    // Common Actions & UI
    action_new_appointment: 'New appointment',
    action_new_sale: 'Record sale',
    action_add_customer: 'Add customer',
    action_save: 'Save',
    action_cancel: 'Cancel',
    action_close: 'Close',
    action_edit: 'Edit',
    action_delete: 'Delete',
    action_view_all: 'View all',
    table_empty: 'No records to display.',

    // Dashboard / Foundation Preview
    dashboard_title: 'Dashboard',
    dashboard_subtitle: 'Real-time operational overview',
    kpi_revenue_today: "Today's revenue",
    kpi_appointments_today: "Today's appointments",
    kpi_active_barbers: 'Active barbers',
    kpi_cash_balance: 'Cash balance',
    upcoming_appointments: 'Upcoming appointments',
    col_time: 'Time',
    col_customer: 'Customer',
    col_barber: 'Barber',
    col_service: 'Service',
    col_total: 'Total',
    col_status: 'Status',
  },
} as const;

export type TranslationKey = keyof typeof translations.es;
