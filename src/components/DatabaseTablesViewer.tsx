import React, { useState, useEffect } from "react";
import {
  Database,
  RefreshCw,
  Search,
  Download,
  Upload,
  Layers,
  Sparkles,
  ChevronLeft,
  ChevronRight,
  ShieldCheck,
} from "lucide-react";

interface TableMeta {
  id: string;
  name: string;
  description: string;
  columns: string[];
}

const SHEETS_META: TableMeta[] = [
  { id: "DATA_GURU", name: "1. DATA_GURU", description: "Data induk guru dan penugasan piket harian", columns: ["NIP", "Nama", "Unit", "NoHP", "Email", "IsPiket"] },
  { id: "DATA_MAPEL", name: "2. DATA_MAPEL", description: "Data mata pelajaran pondok modern dan umum", columns: ["KodeMapel", "NamaMapel", "Unit"] },
  { id: "DATA_KELAS", name: "3. DATA_KELAS", description: "Data rombongan belajar / kelas per unit", columns: ["KodeKelas", "NamaKelas", "Unit"] },
  { id: "DATA_JADWAL", name: "4. DATA_JADWAL", description: "Jadwal mengajar guru harian dan jam pelajaran", columns: ["IdJadwal", "NIP", "Hari", "JamKe", "KodeMapel", "KodeKelas"] },
  { id: "DATA_IZIN", name: "5. DATA_IZIN", description: "Arsip dan status pengajuan perizinan guru", columns: ["IdIzin", "Tanggal", "Hari", "NIP", "Unit", "JenisIzin", "Alasan", "Status", "LampiranNama", "CreatedAt"] },
  { id: "DATA_GURU_PENGGANTI", name: "6. DATA_GURU_PENGGANTI", description: "Penugasan guru pengganti dan instruksi mengajar", columns: ["IdIzin", "JamKe", "NIPOriginal", "NIPPengganti", "Materi", "Tugas", "HalamanBuku", "TargetPembelajaran", "Instruksi"] },
  { id: "DATA_LOG", name: "7. DATA_LOG", description: "Log audit seluruh aktivitas sistem (Audit Log)", columns: ["IdLog", "Timestamp", "User", "Activity", "Details"] },
  { id: "DATA_USER", name: "8. DATA_USER", description: "Akun login pengguna, kredensial, dan hak akses", columns: ["Username", "PasswordRaw", "NIP", "Role", "Email"] },
  { id: "DATA_APPROVAL", name: "9. DATA_APPROVAL", description: "Riwayat persetujuan dari Guru Piket, Waka, dan Kabid", columns: ["IdApproval", "IdIzin", "ApproverRole", "ApproverName", "Status", "TanggalApproval", "Catatan"] }
];

interface Props {
  onNotify: (message: string, type: "success" | "error" | "info") => void;
}

export default function DatabaseTablesViewer({ onNotify }: Props) {
  const [selectedSheet, setSelectedSheet] = useState<string>("DATA_GURU");
  const [tableData, setTableData] = useState<any[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [currentPage, setCurrentPage] = useState<number>(1);
  const itemsPerPage = 8;

  const fetchTableData = async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/db/${selectedSheet}`);
      if (res.ok) {
        const data = await res.json();
        setTableData(data);
      } else {
        onNotify("Gagal mengambil data dari server.", "error");
      }
    } catch (e) {
      onNotify("Kesalahan koneksi ke server.", "error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTableData();
    setCurrentPage(1);
    setSearchQuery("");
  }, [selectedSheet]);

  const activeMeta = SHEETS_META.find((s) => s.id === selectedSheet) || SHEETS_META[0];

  // Filtered data based on search query
  const filteredData = tableData.filter((row) => {
    if (!searchQuery) return true;
    return Object.values(row).some((val) =>
      String(val).toLowerCase().includes(searchQuery.toLowerCase())
    );
  });

  // Pagination calculations
  const totalPages = Math.ceil(filteredData.length / itemsPerPage) || 1;
  const paginatedData = filteredData.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  const handleResetDatabase = async () => {
    if (confirm("Apakah Anda yakin ingin menyetel ulang database ke kondisi awal? Seluruh data baru akan hilang!")) {
      try {
        const res = await fetch("/api/db-admin/reset", { method: "POST" });
        if (res.ok) {
          onNotify("Database berhasil disetel ulang ke kondisi awal pondok.", "success");
          fetchTableData();
        } else {
          onNotify("Gagal menyetel ulang database.", "error");
        }
      } catch (e) {
        onNotify("Gagal menghubungi server.", "error");
      }
    }
  };

  const handleBackup = () => {
    window.open("/api/db-admin/backup", "_blank");
    onNotify("Cadangan database diunduh (perizinan_backup.json)", "success");
  };

  const handleRestore = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = async (event) => {
      try {
        const json = JSON.parse(event.target?.result as string);
        // Basic check
        if (!json.DATA_GURU || !json.DATA_IZIN || !json.DATA_USER) {
          onNotify("Format berkas cadangan database tidak valid.", "error");
          return;
        }

        const res = await fetch("/api/db-admin/restore", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ data: json }),
        });

        if (res.ok) {
          onNotify("Database berhasil dipulihkan dari cadangan.", "success");
          fetchTableData();
        } else {
          onNotify("Gagal memulihkan database.", "error");
        }
      } catch (err) {
        onNotify("Berkas JSON rusak atau tidak terbaca.", "error");
      }
    };
    reader.readAsText(file);
  };

  return (
    <div className="space-y-6">
      {/* DB Admin Tools */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 p-5 bg-teal-50 dark:bg-teal-950/20 border border-teal-100 dark:border-teal-900/40 rounded-2xl transition-colors">
        <div className="flex items-start space-x-3">
          <Database className="w-5.5 h-5.5 text-teal-600 dark:text-teal-400 mt-1" />
          <div>
            <h3 className="font-bold text-slate-900 dark:text-white">Simulator Database Google Sheets</h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Di lingkungan produksi, seluruh tabel di bawah ini terhubung langsung ke berkas Google Sheets milik Yayasan.
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={handleResetDatabase}
            className="flex items-center space-x-1.5 px-3 py-1.5 bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold rounded-lg shadow-sm transition-all cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>Reset Database</span>
          </button>
          <button
            onClick={handleBackup}
            className="flex items-center space-x-1.5 px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-white text-xs font-semibold rounded-lg shadow-sm transition-all cursor-pointer border border-slate-700/50"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Unduh Backup</span>
          </button>
          <label className="flex items-center space-x-1.5 px-3 py-1.5 bg-teal-700 hover:bg-teal-600 text-white text-xs font-semibold rounded-lg shadow-sm transition-all cursor-pointer">
            <Upload className="w-3.5 h-3.5" />
            <span>Restore Backup</span>
            <input
              type="file"
              accept=".json"
              onChange={handleRestore}
              className="hidden"
            />
          </label>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Sidebar Table Selector */}
        <div className="lg:col-span-3 space-y-2">
          <span className="text-[10px] font-mono tracking-widest text-slate-400 dark:text-slate-500 block px-2 uppercase font-bold">
            Tabel Google Sheets (9 Sheets)
          </span>
          <div className="grid grid-cols-2 lg:grid-cols-1 gap-1.5">
            {SHEETS_META.map((sheet) => (
              <button
                key={sheet.id}
                onClick={() => setSelectedSheet(sheet.id)}
                className={`flex items-center justify-between w-full text-left px-3 py-2.5 rounded-xl text-xs font-semibold transition-all ${
                  selectedSheet === sheet.id
                    ? "bg-teal-700 text-white shadow-lg shadow-teal-700/10"
                    : "bg-white dark:bg-slate-800 border border-slate-100 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-700/50 hover:text-slate-900 dark:hover:text-white"
                }`}
              >
                <div className="flex items-center space-x-2 truncate">
                  <Layers className={`w-3.5 h-3.5 shrink-0 ${selectedSheet === sheet.id ? "text-white" : "text-slate-400"}`} />
                  <span className="truncate">{sheet.name}</span>
                </div>
                <span className={`text-[9px] font-mono px-1 rounded ${
                  selectedSheet === sheet.id ? "bg-teal-800 text-teal-100" : "bg-slate-100 dark:bg-slate-700 text-slate-500"
                }`}>
                  {sheet.id === "DATA_IZIN" ? "Tab 5" : `T${sheet.name.charAt(0)}`}
                </span>
              </button>
            ))}
          </div>
        </div>

        {/* Right Spreadsheet Grid */}
        <div className="lg:col-span-9 bg-white dark:bg-slate-800 rounded-2xl shadow-sm border border-slate-100 dark:border-slate-700 overflow-hidden transition-colors">
          {/* Sheet Header */}
          <div className="p-5 border-b border-slate-100 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-800/40 flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center space-x-2">
                <Database className="w-4.5 h-4.5 text-teal-600" />
                <span>{activeMeta.name}</span>
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{activeMeta.description}</p>
            </div>

            {/* Actions */}
            <div className="flex items-center space-x-2">
              <div className="relative">
                <Search className="absolute left-3 top-2.5 w-4 h-4 text-slate-400" />
                <input
                  type="text"
                  placeholder="Cari baris..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-9 pr-3 py-1.5 text-xs w-48 md:w-56 border border-slate-200 dark:border-slate-600 rounded-lg focus:outline-none focus:ring-1 focus:ring-teal-500 bg-white dark:bg-slate-700 text-slate-900 dark:text-white"
                />
              </div>
              <button
                onClick={fetchTableData}
                className="p-2 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-700 dark:hover:bg-slate-600 text-slate-600 dark:text-slate-300 transition-colors cursor-pointer"
                title="Muat Ulang"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin text-teal-500" : ""}`} />
              </button>
            </div>
          </div>

          {/* Table Container */}
          <div className="overflow-x-auto min-h-[360px]">
            {loading ? (
              <div className="flex flex-col items-center justify-center py-20 text-slate-400">
                <RefreshCw className="w-8 h-8 animate-spin text-teal-500 mb-2" />
                <span className="text-xs font-mono">Memuat baris sheet...</span>
              </div>
            ) : paginatedData.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-20 text-slate-400">
                <span className="text-sm font-semibold mb-1">Tidak Ada Data</span>
                <span className="text-xs text-slate-500">Tabel kosong atau kata kunci pencarian tidak cocok.</span>
              </div>
            ) : (
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50/70 dark:bg-slate-800/80 border-b border-slate-100 dark:border-slate-700 font-semibold text-slate-700 dark:text-slate-300 font-mono tracking-wider">
                    {activeMeta.columns.map((col) => (
                      <th key={col} className="px-5 py-3">
                        {col}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-700/60 text-slate-600 dark:text-slate-300">
                  {paginatedData.map((row, index) => (
                    <tr
                      key={index}
                      className="hover:bg-slate-50/50 dark:hover:bg-slate-700/20 font-mono transition-colors"
                    >
                      {activeMeta.columns.map((col) => {
                        let val = row[col];
                        if (typeof val === "boolean") {
                          val = val ? "TRUE" : "FALSE";
                        }
                        return (
                          <td key={col} className="px-5 py-3.5 truncate max-w-xs">
                            {col === "Status" ? (
                              <span
                                className={`px-2 py-0.5 rounded-full font-semibold text-[10px] ${
                                  val === "Selesai" || val === "Disetujui"
                                    ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-400"
                                    : val === "Ditolak"
                                    ? "bg-rose-100 text-rose-800 dark:bg-rose-950/40 dark:text-rose-400"
                                    : "bg-amber-100 text-amber-800 dark:bg-amber-950/40 dark:text-amber-400"
                                }`}
                              >
                                {val}
                              </span>
                            ) : col === "IsPiket" ? (
                              <span className={`px-1.5 py-0.5 rounded font-bold text-[9px] ${val === "TRUE" ? "bg-teal-100 text-teal-800 dark:bg-teal-950/40 dark:text-teal-400" : "bg-slate-100 text-slate-500 dark:bg-slate-700"}`}>
                                {val}
                              </span>
                            ) : (
                              String(val || "-")
                            )}
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>

          {/* Table Footer Pagination */}
          {!loading && filteredData.length > 0 && (
            <div className="px-5 py-3 border-t border-slate-100 dark:border-slate-700 bg-slate-50/30 dark:bg-slate-800/20 flex items-center justify-between">
              <span className="text-[10px] font-mono text-slate-500 dark:text-slate-400">
                Menampilkan {(currentPage - 1) * itemsPerPage + 1}-
                {Math.min(currentPage * itemsPerPage, filteredData.length)} dari {filteredData.length} baris
              </span>
              <div className="flex items-center space-x-1.5">
                <button
                  disabled={currentPage === 1}
                  onClick={() => setCurrentPage(currentPage - 1)}
                  className="p-1.5 rounded bg-white dark:bg-slate-700 border border-slate-200 dark:border-slate-600 text-slate-600 dark:text-slate-300 disabled:opacity-40 hover:bg-slate-50 cursor-pointer"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                </button>
                <span className="text-[10px] font-semibold text-slate-800 dark:text-slate-200">
                  Halaman {currentPage} / {totalPages}
                </span>
                <button
                  disabled={currentPage === totalPages}
                  onClick={() => setCurrentPage(currentPage + 1)}
                  className="p-1.5 rounded bg-white dark:bg-slate-700 border border-slate-200 dark:border-slate-600 text-slate-600 dark:text-slate-300 disabled:opacity-40 hover:bg-slate-50 cursor-pointer"
                >
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
