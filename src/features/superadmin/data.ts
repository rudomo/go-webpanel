// Data dummy. Ganti dengan API saat sudah tersedia.
export type Employee = {
  id: number;
  name: string;
  nip: string;
  unit: string;
  position: string;
};

export type Pd = { id: number; name: string; admins: Employee[] };

const DISHUB = "Dinas Perhubungan";
const KOMINFO = "Dinas Komunikasi, Informatika dan Statistik";
const DINKES = "Dinas Kesehatan";
const DINDIK = "Dinas Pendidikan";
const DINSOS = "Dinas Sosial Pemberdayaan Perempuan dan Perlindungan Anak";
const INSPEKTORAT = "Inspektorat";
const BKPSDM = "Badan Kepegawaian dan Pengembangan Sumber Daya Manusia";

export const DEFAULT_PDS: Pd[] = [
  { id: 1, name: DISHUB, admins: [
    { id: 101, name: "Budi Santoso, S.Sos", nip: "198503122010011008", unit: DISHUB, position: "Pranata Komputer Ahli Muda" },
  ] },
  { id: 2, name: KOMINFO, admins: [
    { id: 102, name: "Andaru Krido Utomo, A.Md", nip: "198605242020121004", unit: KOMINFO, position: "Pranata Komputer Terampil" },
    { id: 103, name: "Siti Aminah, S.Kom", nip: "199108152019032012", unit: KOMINFO, position: "Analis Sistem Informasi" },
  ] },
  { id: 3, name: DINKES, admins: [] },
  { id: 4, name: DINDIK, admins: [] },
  { id: 5, name: DINSOS, admins: [] },
  { id: 6, name: INSPEKTORAT, admins: [] },
  { id: 7, name: BKPSDM, admins: [] },
];

export const EMPLOYEES: Employee[] = [
  { id: 201, name: "Rina Kusuma, S.Kom", nip: "199004122018032001", unit: DISHUB, position: "Analis Data dan Informasi" },
  { id: 202, name: "Hendra Wijaya, A.Md", nip: "198811032015021004", unit: DINKES, position: "Pengolah Data" },
  { id: 203, name: "Dewi Lestari, S.Pd", nip: "198706202011012010", unit: DINDIK, position: "Analis Kurikulum" },
  { id: 204, name: "Agus Pratama, S.E", nip: "198402142009031002", unit: INSPEKTORAT, position: "Auditor Ahli Muda" },
  { id: 205, name: "Yuni Kartika, S.Psi", nip: "199305192020122015", unit: BKPSDM, position: "Analis SDM Aparatur" },
  { id: 206, name: "Fajar Nugroho, S.Sos", nip: "199201082019031007", unit: DINSOS, position: "Penyuluh Sosial" },
];