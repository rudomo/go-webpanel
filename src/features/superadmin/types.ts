export type Admin = { nip: string; name: string };
export type AdminRow = Admin & { unit?: string; jabatan?: string };
export type Opd = { code: string; name: string; admin_count: number; admins: Admin[] };
export type Employee = {
  nip: string;
  name: string;
  jabatan: string | null;
  unit: string | null;
  is_admin: boolean;
};