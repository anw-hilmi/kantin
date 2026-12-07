import { useState, useEffect, useCallback } from "react";
import {
  FiHome,
  FiList,
  FiTrash2,
  FiPlusCircle,
  FiArrowDownLeft,
  FiArrowUpRight,
  FiRotateCcw,
  FiXCircle,
  FiEdit2,
  FiX,
} from "react-icons/fi";

const API_URL =
  import.meta.env.VITE_API_URL || "http://localhost:5001/api/transactions";

const initialForm = {
  tanggal: new Date().toISOString().split("T")[0],
  barang: "",
  jenis: "masuk",
  nilai: "",
  keterangan: "",
};

export default function App() {
  const [activeTab, setActiveTab] = useState("dashboard");
  const [transactions, setTransactions] = useState([]);
  const [trash, setTrash] = useState([]);
  const [form, setForm] = useState(initialForm);
  const [editingItem, setEditingItem] = useState(null);

  const fetchData = useCallback(async () => {
    try {
      const [resActive, resTrash] = await Promise.all([
        fetch(API_URL),
        fetch(`${API_URL}/trash`),
      ]);
      if (!resActive.ok || !resTrash.ok) return;

      const activeData = await resActive.json();
      const trashData = await resTrash.json();

      setTransactions(Array.isArray(activeData) ? activeData : []);
      setTrash(Array.isArray(trashData) ? trashData : []);
    } catch (err) {
      console.error("Gagal mengambil data:", err);
    }
  }, []);

  useEffect(() => {
    let ignore = false;
    (async () => {
      try {
        const [resActive, resTrash] = await Promise.all([
          fetch(API_URL),
          fetch(`${API_URL}/trash`),
        ]);
        if (!resActive.ok || !resTrash.ok) return;

        const activeData = await resActive.json();
        const trashData = await resTrash.json();

        if (!ignore) {
          setTransactions(Array.isArray(activeData) ? activeData : []);
          setTrash(Array.isArray(trashData) ? trashData : []);
        }
      } catch (err) {
        console.error("Gagal mengambil data:", err);
      }
    })();
    return () => {
      ignore = true;
    };
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (form.nilai.length < 3 || form.nilai.length > 20) {
      alert("Nilai harus minimal 3 angka dan maksimal 20 angka.");
      return;
    }

    const res = await fetch(API_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    if (res.ok) {
      setForm({ ...initialForm, tanggal: form.tanggal, jenis: form.jenis });
      fetchData();
    } else {
      const err = await res.json();
      alert(err.message);
    }
  };

  const openEditModal = (item) => {
    setEditingItem({
      id: item.id,
      tanggal: new Date(item.tanggal).toISOString().split("T")[0],
      barang: item.barang,
      jenis: item.jenis,
      nilai: String(item.nilai),
      keterangan: item.keterangan === "-" ? "" : item.keterangan || "",
    });
  };

  const handleUpdate = async (e) => {
    e.preventDefault();
    if (editingItem.nilai.length < 3 || editingItem.nilai.length > 20) {
      alert("Nilai harus minimal 3 angka dan maksimal 20 angka.");
      return;
    }

    const { id, ...payload } = editingItem;
    const res = await fetch(`${API_URL}/${id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (res.ok) {
      setEditingItem(null);
      fetchData();
    } else {
      const err = await res.json();
      alert(err.message);
    }
  };

  const handleSoftDelete = async (id) => {
    await fetch(`${API_URL}/${id}`, { method: "DELETE" });
    fetchData();
  };

  const handleRestore = async (id) => {
    await fetch(`${API_URL}/${id}/restore`, { method: "PATCH" });
    fetchData();
  };

  const handlePermanentDelete = async (id) => {
    if (!confirm("Hapus permanen data ini?")) return;
    await fetch(`${API_URL}/${id}/permanent`, { method: "DELETE" });
    fetchData();
  };

  const totalMasuk = transactions
    .filter((t) => t.jenis === "masuk")
    .reduce((acc, cur) => acc + Number(cur.nilai), 0);

  const totalKeluar = transactions
    .filter((t) => t.jenis === "keluar")
    .reduce((acc, cur) => acc + Number(cur.nilai), 0);

  const saldo = totalMasuk - totalKeluar;
  const formatRp = (num) =>
    new Intl.NumberFormat("id-ID", {
      style: "currency",
      currency: "IDR",
      minimumFractionDigits: 0,
    }).format(num);
  const formatDate = (dateStr) =>
    new Date(dateStr).toLocaleDateString("id-ID", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 font-sans pb-10">
      {/* Navbar Responsif */}
      <nav className="sticky top-0 z-10 bg-slate-900/95 backdrop-blur border-b border-slate-800 px-4 sm:px-6 py-3 sm:py-4">
        <div className="max-w-5xl mx-auto flex flex-col sm:flex-row sm:justify-between sm:items-center gap-3">
          <h1 className="text-lg sm:text-xl font-bold text-emerald-400">
            Kas Kantin
          </h1>
          <div className="grid grid-cols-3 sm:flex gap-1.5 sm:gap-2">
            <button
              onClick={() => setActiveTab("dashboard")}
              className={`flex items-center justify-center gap-1.5 px-2.5 sm:px-4 py-2 rounded-lg text-xs sm:text-sm font-medium transition ${
                activeTab === "dashboard"
                  ? "bg-emerald-600 text-white"
                  : "bg-slate-800 text-slate-300 hover:bg-slate-700"
              }`}
            >
              <FiHome className="shrink-0" />
              <span className="truncate">Input</span>
            </button>
            <button
              onClick={() => setActiveTab("riwayat")}
              className={`flex items-center justify-center gap-1.5 px-2.5 sm:px-4 py-2 rounded-lg text-xs sm:text-sm font-medium transition ${
                activeTab === "riwayat"
                  ? "bg-emerald-600 text-white"
                  : "bg-slate-800 text-slate-300 hover:bg-slate-700"
              }`}
            >
              <FiList className="shrink-0" />
              <span className="truncate">Riwayat ({transactions.length})</span>
            </button>
            <button
              onClick={() => setActiveTab("history_hapus")}
              className={`flex items-center justify-center gap-1.5 px-2.5 sm:px-4 py-2 rounded-lg text-xs sm:text-sm font-medium transition ${
                activeTab === "history_hapus"
                  ? "bg-rose-600 text-white"
                  : "bg-slate-800 text-slate-300 hover:bg-slate-700"
              }`}
            >
              <FiTrash2 className="shrink-0" />
              <span className="truncate">Hapus ({trash.length})</span>
            </button>
          </div>
        </div>
      </nav>

      <main className="max-w-5xl mx-auto p-4 sm:p-6">
        {/* HALAMAN 1: DASHBOARD + INPUT */}
        {activeTab === "dashboard" && (
          <div className="space-y-5 sm:space-y-6">
            {/* Ringkasan Saldo */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4">
              <div className="bg-slate-900 border border-slate-800 p-4 sm:p-5 rounded-xl">
                <p className="text-slate-400 text-xs sm:text-sm">
                  Saldo Kantin
                </p>
                <p className="text-xl sm:text-2xl font-bold text-white mt-1 break-words">
                  {formatRp(saldo)}
                </p>
              </div>
              <div className="bg-slate-900 border border-slate-800 p-4 sm:p-5 rounded-xl">
                <p className="text-emerald-400 text-xs sm:text-sm flex items-center gap-1">
                  <FiArrowDownLeft /> Total Uang Masuk
                </p>
                <p className="text-xl sm:text-2xl font-bold text-emerald-400 mt-1 break-words">
                  {formatRp(totalMasuk)}
                </p>
              </div>
              <div className="bg-slate-900 border border-slate-800 p-4 sm:p-5 rounded-xl">
                <p className="text-rose-400 text-xs sm:text-sm flex items-center gap-1">
                  <FiArrowUpRight /> Total Uang Keluar
                </p>
                <p className="text-xl sm:text-2xl font-bold text-rose-400 mt-1 break-words">
                  {formatRp(totalKeluar)}
                </p>
              </div>
            </div>

            {/* Form Input */}
            <form
              onSubmit={handleSubmit}
              className="bg-slate-900 border border-slate-800 p-4 sm:p-6 rounded-xl space-y-4"
            >
              <h2 className="text-base sm:text-lg font-semibold flex items-center gap-2 text-emerald-400">
                <FiPlusCircle /> Catat Transaksi Baru
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
                <div>
                  <label className="block text-xs sm:text-sm text-slate-400 mb-1">
                    Tanggal
                  </label>
                  <input
                    type="date"
                    required
                    value={form.tanggal}
                    onChange={(e) =>
                      setForm({ ...form, tanggal: e.target.value })
                    }
                    className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-sm sm:text-base text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs sm:text-sm text-slate-400 mb-1">
                    Jenis Transaksi
                  </label>
                  <select
                    value={form.jenis}
                    onChange={(e) =>
                      setForm({ ...form, jenis: e.target.value })
                    }
                    className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-sm sm:text-base text-white"
                  >
                    <option value="masuk">Uang Masuk (Penjualan)</option>
                    <option value="keluar">Uang Keluar (Belanja Stok)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs sm:text-sm text-slate-400 mb-1">
                    Barang
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Contoh: Gorengan / Galon Air"
                    value={form.barang}
                    onChange={(e) =>
                      setForm({ ...form, barang: e.target.value })
                    }
                    className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-sm sm:text-base text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs sm:text-sm text-slate-400 mb-1">
                    Nilai (Rp) — 3 s/d 20 digit
                  </label>
                  <input
                    type="text"
                    inputMode="numeric"
                    required
                    minLength={3}
                    maxLength={20}
                    placeholder="15000"
                    value={form.nilai}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        nilai: e.target.value.replace(/\D/g, "").slice(0, 20),
                      })
                    }
                    className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-sm sm:text-base text-white"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs sm:text-sm text-slate-400 mb-1">
                  Keterangan
                </label>
                <input
                  type="text"
                  placeholder="Catatan tambahan (opsional)"
                  value={form.keterangan}
                  onChange={(e) =>
                    setForm({ ...form, keterangan: e.target.value })
                  }
                  className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-sm sm:text-base text-white"
                />
              </div>
              <button
                type="submit"
                className="w-full sm:w-auto bg-emerald-600 hover:bg-emerald-500 text-white font-medium px-5 py-2.5 rounded-lg text-sm sm:text-base transition"
              >
                Simpan Transaksi
              </button>
            </form>
          </div>
        )}

        {/* HALAMAN 2: RIWAYAT */}
        {activeTab === "riwayat" && (
          <>
            {/* Tampilan Card untuk Mobile (< md) */}
            <div className="space-y-3 md:hidden">
              {transactions.length === 0 ? (
                <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 text-center text-slate-500 text-sm">
                  Belum ada data transaksi.
                </div>
              ) : (
                transactions.map((item) => (
                  <div
                    key={item.id}
                    className="bg-slate-900 border border-slate-800 rounded-xl p-4 flex justify-between items-start gap-3"
                  >
                    <div className="space-y-1 min-w-0">
                      <p className="text-xs text-slate-400">
                        {formatDate(item.tanggal)}
                      </p>
                      <p className="font-semibold text-white truncate">
                        {item.barang}
                      </p>
                      <p
                        className={`text-sm font-bold ${
                          item.jenis === "masuk"
                            ? "text-emerald-400"
                            : "text-rose-400"
                        }`}
                      >
                        {item.jenis === "masuk" ? "+ " : "- "}
                        {formatRp(item.nilai)}
                      </p>
                      {item.keterangan && item.keterangan !== "-" && (
                        <p className="text-xs text-slate-400 break-words">
                          {item.keterangan}
                        </p>
                      )}
                    </div>
                    <div className="flex flex-col gap-2 shrink-0">
                      <button
                        onClick={() => openEditModal(item)}
                        title="Edit"
                        className="text-amber-400 hover:text-amber-300 p-2 rounded-lg bg-amber-950/50"
                      >
                        <FiEdit2 />
                      </button>
                      <button
                        onClick={() => handleSoftDelete(item.id)}
                        title="Hapus"
                        className="text-rose-400 hover:text-rose-300 p-2 rounded-lg bg-rose-950/50"
                      >
                        <FiTrash2 />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>

            {/* Tampilan Tabel untuk Desktop (>= md) */}
            <div className="hidden md:block bg-slate-900 border border-slate-800 rounded-xl overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-800/70 text-slate-300 text-sm border-b border-slate-700">
                      <th className="p-4 border-r border-slate-800 text-center">
                        Tanggal
                      </th>
                      <th className="p-4 border-r border-slate-800 text-center">
                        Barang
                      </th>
                      <th className="p-4 border-r border-slate-800 text-center">
                        Nilai
                      </th>
                      <th className="p-4 border-r border-slate-800 text-center">
                        Keterangan
                      </th>
                      <th className="p-4 text-center">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800 text-sm">
                    {transactions.length === 0 ? (
                      <tr>
                        <td
                          colSpan="5"
                          className="p-6 text-center text-slate-500"
                        >
                          Belum ada data transaksi.
                        </td>
                      </tr>
                    ) : (
                      transactions.map((item) => (
                        <tr key={item.id} className="hover:bg-slate-800/40">
                          <td className="p-4 border-r border-slate-800 whitespace-nowrap">
                            {formatDate(item.tanggal)}
                          </td>
                          <td className="p-4 border-r border-slate-800 font-medium">
                            {item.barang}
                          </td>
                          <td
                            className={`p-4 border-r border-slate-800 font-semibold whitespace-nowrap ${
                              item.jenis === "masuk"
                                ? "text-emerald-400"
                                : "text-rose-400"
                            }`}
                          >
                            {item.jenis === "masuk" ? "+ " : "- "}
                            {formatRp(item.nilai)}
                          </td>
                          <td className="p-4 border-r border-slate-800 text-slate-400">
                            {item.keterangan}
                          </td>
                          <td className="p-4 flex justify-center gap-2">
                            <button
                              onClick={() => openEditModal(item)}
                              title="Edit"
                              className="text-amber-400 hover:text-amber-300 p-1.5 rounded bg-amber-950/50"
                            >
                              <FiEdit2 />
                            </button>
                            <button
                              onClick={() => handleSoftDelete(item.id)}
                              title="Hapus"
                              className="text-rose-400 hover:text-rose-300 p-1.5 rounded bg-rose-950/50"
                            >
                              <FiTrash2 />
                            </button>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </>
        )}

        {/* HALAMAN 3: HISTORY PENGHAPUSAN */}
        {activeTab === "history_hapus" && (
          <>
            {/* Tampilan Card untuk Mobile (< md) */}
            <div className="space-y-3 md:hidden">
              {trash.length === 0 ? (
                <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 text-center text-slate-500 text-sm">
                  History penghapusan kosong.
                </div>
              ) : (
                trash.map((item) => (
                  <div
                    key={item.id}
                    className="bg-slate-900 border border-slate-800 rounded-xl p-4 flex justify-between items-start gap-3 opacity-85"
                  >
                    <div className="space-y-1 min-w-0">
                      <p className="text-xs text-slate-400">
                        {formatDate(item.tanggal)}
                      </p>
                      <p className="font-semibold text-white truncate">
                        {item.barang}
                      </p>
                      <p
                        className={`text-sm font-bold ${
                          item.jenis === "masuk"
                            ? "text-emerald-400"
                            : "text-rose-400"
                        }`}
                      >
                        {item.jenis === "masuk" ? "+ " : "- "}
                        {formatRp(item.nilai)}
                      </p>
                      {item.keterangan && item.keterangan !== "-" && (
                        <p className="text-xs text-slate-400 break-words">
                          {item.keterangan}
                        </p>
                      )}
                    </div>
                    <div className="flex flex-col gap-2 shrink-0">
                      <button
                        onClick={() => handleRestore(item.id)}
                        title="Pulihkan"
                        className="text-emerald-400 hover:text-emerald-300 p-2 rounded-lg bg-emerald-950/50"
                      >
                        <FiRotateCcw />
                      </button>
                      <button
                        onClick={() => handlePermanentDelete(item.id)}
                        title="Hapus Permanen"
                        className="text-rose-400 hover:text-rose-300 p-2 rounded-lg bg-rose-950/50"
                      >
                        <FiXCircle />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>

            {/* Tampilan Tabel untuk Desktop (>= md) */}
            <div className="hidden md:block bg-slate-900 border border-slate-800 rounded-xl overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-800/70 text-slate-300 text-sm border-b border-slate-700">
                      <th className="p-4 border-r border-slate-800 text-center">
                        Tanggal
                      </th>
                      <th className="p-4 border-r border-slate-800 text-center">
                        Barang
                      </th>
                      <th className="p-4 border-r border-slate-800 text-center">
                        Nilai
                      </th>
                      <th className="p-4 border-r border-slate-800 text-center">
                        Keterangan
                      </th>
                      <th className="p-4 text-center">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800 text-sm">
                    {trash.length === 0 ? (
                      <tr>
                        <td
                          colSpan="5"
                          className="p-6 text-center text-slate-500"
                        >
                          History penghapusan kosong.
                        </td>
                      </tr>
                    ) : (
                      trash.map((item) => (
                        <tr
                          key={item.id}
                          className="hover:bg-slate-800/40 opacity-80"
                        >
                          <td className="p-4 border-r border-slate-800 whitespace-nowrap">
                            {formatDate(item.tanggal)}
                          </td>
                          <td className="p-4 border-r border-slate-800">
                            {item.barang}
                          </td>
                          <td
                            className={`p-4 border-r border-slate-800 font-semibold whitespace-nowrap ${
                              item.jenis === "masuk"
                                ? "text-emerald-400"
                                : "text-rose-400"
                            }`}
                          >
                            {item.jenis === "masuk" ? "+ " : "- "}
                            {formatRp(item.nilai)}
                          </td>
                          <td className="p-4 border-r border-slate-800 text-slate-400">
                            {item.keterangan}
                          </td>
                          <td className="p-4 flex justify-center gap-2">
                            <button
                              onClick={() => handleRestore(item.id)}
                              title="Pulihkan"
                              className="text-emerald-400 hover:text-emerald-300 p-1.5 rounded bg-emerald-950/50"
                            >
                              <FiRotateCcw />
                            </button>
                            <button
                              onClick={() => handlePermanentDelete(item.id)}
                              title="Hapus Permanen"
                              className="text-rose-400 hover:text-rose-300 p-1.5 rounded bg-rose-950/50"
                            >
                              <FiXCircle />
                            </button>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </>
        )}
      </main>

      {/* MODAL EDIT TRANSAKSI */}
      {editingItem && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-xl w-full max-w-lg p-5 sm:p-6 space-y-4">
            <div className="flex justify-between items-center border-b border-slate-800 pb-3">
              <h3 className="text-base sm:text-lg font-semibold text-amber-400 flex items-center gap-2">
                <FiEdit2 /> Edit Transaksi
              </h3>
              <button
                onClick={() => setEditingItem(null)}
                className="text-slate-400 hover:text-white p-1"
              >
                <FiX size={20} />
              </button>
            </div>

            <form onSubmit={handleUpdate} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
                <div>
                  <label className="block text-xs sm:text-sm text-slate-400 mb-1">
                    Tanggal
                  </label>
                  <input
                    type="date"
                    required
                    value={editingItem.tanggal}
                    onChange={(e) =>
                      setEditingItem({
                        ...editingItem,
                        tanggal: e.target.value,
                      })
                    }
                    className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs sm:text-sm text-slate-400 mb-1">
                    Jenis Transaksi
                  </label>
                  <select
                    value={editingItem.jenis}
                    onChange={(e) =>
                      setEditingItem({ ...editingItem, jenis: e.target.value })
                    }
                    className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white"
                  >
                    <option value="masuk">Uang Masuk (Penjualan)</option>
                    <option value="keluar">Uang Keluar (Belanja Stok)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs sm:text-sm text-slate-400 mb-1">
                    Barang
                  </label>
                  <input
                    type="text"
                    required
                    value={editingItem.barang}
                    onChange={(e) =>
                      setEditingItem({ ...editingItem, barang: e.target.value })
                    }
                    className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs sm:text-sm text-slate-400 mb-1">
                    Nilai (Rp) — 3 s/d 20 digit
                  </label>
                  <input
                    type="text"
                    inputMode="numeric"
                    required
                    minLength={3}
                    maxLength={20}
                    value={editingItem.nilai}
                    onChange={(e) =>
                      setEditingItem({
                        ...editingItem,
                        nilai: e.target.value.replace(/\D/g, "").slice(0, 20),
                      })
                    }
                    className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs sm:text-sm text-slate-400 mb-1">
                  Keterangan
                </label>
                <input
                  type="text"
                  placeholder="Catatan tambahan (opsional)"
                  value={editingItem.keterangan}
                  onChange={(e) =>
                    setEditingItem({
                      ...editingItem,
                      keterangan: e.target.value,
                    })
                  }
                  className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingItem(null)}
                  className="px-4 py-2 rounded-lg text-sm bg-slate-800 text-slate-300 hover:bg-slate-700"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg text-sm font-medium bg-amber-600 hover:bg-amber-500 text-white"
                >
                  Simpan Perubahan
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
