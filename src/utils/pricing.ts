export type ModuleBillingType = "monthly" | "one_time";
export type BillingCycle = "yearly" | "monthly";

export interface CatalogModule {
  id: string;
  name: string;
  invoiceName: string;
  description: string;
  price: number;
  type: ModuleBillingType;
  required: boolean;
  isActive: boolean;
}

export const YEARLY_DISCOUNT_PERCENT = 15;
export const TAX_PERCENT = 11;

export const MODULE_CATALOG: readonly CatalogModule[] = [
  {
    id: "core",
    name: "Data Induk & Dasbor Inti",
    invoiceName: "Data Induk Siswa & Guru (Inti)",
    description: "Siswa, guru, kelas & tahun ajaran.",
    price: 350000,
    type: "monthly",
    required: true,
    isActive: true,
  },
  {
    id: "schedule",
    name: "Jadwal Pelajaran",
    invoiceName: "Jadwal Pelajaran Terpusat",
    description: "Deteksi bentrok & portal jadwal.",
    price: 150000,
    type: "monthly",
    required: false,
    isActive: true,
  },
  {
    id: "attendance",
    name: "Absensi Digital",
    invoiceName: "Absensi Digital & Rekap",
    description: "Presensi harian & per jam ajar.",
    price: 150000,
    type: "monthly",
    required: false,
    isActive: true,
  },
  {
    id: "grading",
    name: "Penilaian & Rapor",
    invoiceName: "Penilaian, Leger & Rapor",
    description: "Input nilai, leger & cetak rapor.",
    price: 200000,
    type: "monthly",
    required: false,
    isActive: true,
  },
  {
    id: "mobile",
    name: "Portal Siswa Mobile",
    invoiceName: "Portal Siswa Mobile",
    description: "Akses jadwal, nilai & info via HP.",
    price: 200000,
    type: "monthly",
    required: false,
    isActive: true,
  },
  {
    id: "dapodik",
    name: "Migrasi Dapodik",
    invoiceName: "Pendampingan Migrasi Dapodik",
    description: "Impor awal data siswa & guru.",
    price: 500000,
    type: "one_time",
    required: false,
    isActive: true,
  },
  {
    id: "homeroom_account",
    name: "Kelola Wali Kelas & Akun",
    invoiceName: "Manajemen Wali Kelas & Akun",
    description: "Penugasan wali kelas serta pengelolaan akun guru, siswa & staf.",
    price: 150000,
    type: "monthly",
    required: false,
    isActive: true,
  },
];

const MODULE_MAP = new Map<string, CatalogModule>(
  MODULE_CATALOG.map((mod) => [mod.id, mod]),
);

export function getPublicModules() {
  return MODULE_CATALOG.filter((mod) => mod.isActive).map(
    ({ id, name, description, price, type, required }) => ({
      id,
      name,
      description,
      price,
      type,
      required,
    }),
  );
}

export function getModuleById(id: string): CatalogModule | undefined {
  return MODULE_MAP.get(id);
}

export function validateModuleIds(moduleIds: string[]): {
  valid: boolean;
  code?: string;
  message?: string;
  modules?: CatalogModule[];
} {
  if (!Array.isArray(moduleIds) || moduleIds.length === 0) {
    return {
      valid: false,
      code: "VALIDATION_ERROR",
      message: "Minimal satu modul wajib dipilih.",
    };
  }

  const seen = new Set<string>();
  const resolved: CatalogModule[] = [];

  for (const id of moduleIds) {
    if (seen.has(id)) {
      return {
        valid: false,
        code: "VALIDATION_ERROR",
        message: `Modul duplikat ditemukan: ${id}.`,
      };
    }
    seen.add(id);

    const mod = MODULE_MAP.get(id);
    if (!mod || !mod.isActive) {
      return {
        valid: false,
        code: "VALIDATION_ERROR",
        message: `ID modul tidak valid atau tidak aktif: ${id}.`,
      };
    }
    resolved.push(mod);
  }

  const requiredIds = MODULE_CATALOG.filter(
    (mod) => mod.isActive && mod.required,
  ).map((mod) => mod.id);

  for (const requiredId of requiredIds) {
    if (!seen.has(requiredId)) {
      return {
        valid: false,
        code: "VALIDATION_ERROR",
        message: `Modul wajib (${requiredId}) harus disertakan.`,
      };
    }
  }

  return { valid: true, modules: resolved };
}

export interface PricedInvoiceItem {
  moduleId: string;
  name: string;
  unitPrice: number;
  type: ModuleBillingType;
  amount: number;
}

export interface InvoicePricingResult {
  billingCycle: BillingCycle;
  discountPercent: number;
  taxPercent: number;
  items: PricedInvoiceItem[];
  subtotal: number;
  tax: number;
  total: number;
}

/**
 * Menghitung rincian harga, diskon, PPN, dan total tagihan dari daftar modul dan siklus tagihan.
 */
export function calculateInvoicePricing(
  billingCycle: BillingCycle,
  moduleIds: string[],
): InvoicePricingResult {
  const validation = validateModuleIds(moduleIds);
  if (!validation.valid || !validation.modules) {
    throw new Error(validation.message ?? "Daftar modul tidak valid.");
  }

  const discountPercent =
    billingCycle === "yearly" ? YEARLY_DISCOUNT_PERCENT : 0;

  const items: PricedInvoiceItem[] = validation.modules.map((mod) => {
    let amount: number;
    if (mod.type === "one_time") {
      amount = mod.price;
    } else if (billingCycle === "yearly") {
      amount = Math.round((mod.price * 12 * (100 - discountPercent)) / 100);
    } else {
      amount = mod.price;
    }

    return {
      moduleId: mod.id,
      name: mod.invoiceName,
      unitPrice: mod.price,
      type: mod.type,
      amount,
    };
  });

  const subtotal = items.reduce((sum, item) => sum + item.amount, 0);
  const tax = Math.round((subtotal * TAX_PERCENT) / 100);
  const total = subtotal + tax;

  return {
    billingCycle,
    discountPercent,
    taxPercent: TAX_PERCENT,
    items,
    subtotal,
    tax,
    total,
  };
}
