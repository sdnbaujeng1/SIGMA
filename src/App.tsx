import React, { useState, useRef } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { AppState, Identitas, Pengaturan, CapaianMateri } from './types';
import { generateContentObj, generateContentText } from './lib/gemini';
import { Type } from '@google/genai/web';
import { 
  BookOpen, Users, ClipboardList, PenTool, 
  FileText, CheckSquare, Settings, Printer, ChevronRight, ChevronLeft, CheckCircle2, Loader2, Key, X,
  UserCheck, LayoutTemplate, MonitorPlay, Heart
} from 'lucide-react';

const FALLBACK_API_KEYS = [
  "AIzaSyB0Fe9P3MaJ8xOt3cqPOId0eUeklcr28q8", "AIzaSyA67jcs2i0lA363sUYTdDXft56lq57Dt_w",
  "AIzaSyA30FQre53g5Apbm8JHpXN0u9Ts0Y702Wo", "AIzaSyAqbGRXSbJzXZ3qNG3W6lwh3rzk5rEO6Lo",
  "AIzaSyBPZ8pIT-_mjtkO0X8IhR5dc2Otls8FyoY", "AIzaSyCgwDLsTfgEjC12uUU02TnVg3QWiVRB7d0",
  "AIzaSyB38kLffX2kMwj3zNU1N1PnJbkZtobZb7k", "AIzaSyC01_x09yPFE0RP0-rpbR3-5-iFp6GuBn0",
  "AIzaSyB40UvYVgLDIMhmJEkj_DP8dVszhQe3hNo", "AIzaSyASGm5ZYnWhHtAb3g54kt39KONx7x0HzTE",
  "AIzaSyDV-jNIIju5ZGcTERemv04wnpAttToS6aE", "AIzaSyD6z3wQQgkgi8fQv7t-E-xUtq5MB5u9Tas",
  "AIzaSyD7I5sq96fIsmJlWn-JsBk0u6pVQ5cmY_U", "AIzaSyDyvVtOQsuMxVmWMSfEEYTm6TAq31JTrCw",
  "AIzaSyD36JBcb5YKKoAO9U28d7H0HsfkUyhL0RM", "AIzaSyDAAilGLB1y5qe3GjURkhGesp2TzsXs6BE",
  "AIzaSyBSNMgaJxWHoi9HFupZqGE0GOoBUJA1HDI", "AIzaSyBxnZaA3fF4PSgmb4PWs3-LYdaK4Cu7V1M",
  "AIzaSyDb5Ai9DHdNHLtaC7geL3K5vxv7JUhTGmY", "AIzaSyCX69uZ0yHCaYf6CeOIIdtTSnCPQ8arpqg"
];

const INITIAL_STATE: AppState = {
  identitas: {
    sekolah: 'SDN Baujeng I',
    lokasi: 'Beji',
    kelas: 'IV / Ganjil',
    semester: 'Ganjil',
    mapel: 'IPAS',
    alokasiWaktu: '2 JP x 35 Menit',
    guru: 'Nama Guru, S.Pd',
    nipGuru: '19xxxxxxxxxxxxxx',
    kepsek: 'Akhmad Nasor, S.Pd',
    nipKepsek: '198704082019031001'
  },
  pengaturan: {
    karakteristik: 'Peserta didik cukup aktif dan menyukai kegiatan praktik langsung.',
    minat: 'Sebagian besar memiliki minat tinggi pada visual dan eksperimen.',
    motivasi: 'Peserta didik memiliki motivasi belajar yang tinggi terutama pada kegiatan proyek.',
    prestasi: 'Rata-rata siswa memiliki prestasi akademik yang cukup baik.',
    kearifanLokal: 'Potensi wilayah sekitar.',
    lingkungan: 'Ruang kelas dengan proyektor dan halaman sekolah untuk observasi.',
    saranaPrasarana: 'Buku Siswa, proyektor, laptop, dan lingkungan sekitar sekolah.',
    profilPelajar: [],
    profilLulusan: ['Keimanan & Ketakwaan', 'Kewargaan'],
    tujuhKAIH: ['bangun pagi', 'beribadah'],
    guruList: [
      { nip: "197010092002122004", nama: "Sulfia Irana, S.Pd" },
      { nip: "198504252020121002", nama: "Moh. Arifuddin Habib, S.Pd" },
      { nip: "198603232025211020", nama: "Johan Adi Susanto, S.Pd" },
      { nip: "199111142024212040", nama: "Muflichatus Sofiana, S.Pd" },
      { nip: "199203232020122022", nama: "Arina Nuri Azmi, S.Pd" },
      { nip: "199704182024211013", nama: "Mochammad Feris Aprilianto, S.Pd" },
      { nip: "199910282024212031", nama: "Sitta Risdiana, S.Pd" },
      { nip: "2025001", nama: "Naily Syarifah, S.Pd" },
      { nip: "2025002", nama: "Iyus Yusnita Sholikha, S.Pd" }
    ],
    kemitraan: 'Guru Mapel lain dan orang tua siswa.',
    pemanfaatanDigitalPerencanaan: 'Mencari referensi dari internet (YouTube, artikel pembelajaran).',
    pemanfaatanDigitalPelaksanaan: 'Menggunakan proyektor untuk presentasi interaktif dan video pembelajaran.',
    pemanfaatanDigitalAsesmen: 'Menggunakan platform kuis interaktif (Quizizz/Wordwall).',
    kktp: 'Minimal 75% peserta didik memahami materi dengan predikat B.',
    modelPembelajaran: 'Problem Based Learning (PBL)',
    sumberBelajar: ['Gambar', 'Video YouTube'],
    diferensiasi: ['Diferensiasi Konten']
  },
  capaianMateri: {
    fase: 'B',
    cp: 'Peserta didik menganalisis hubungan antara bentuk serta fungsi bagian tubuh pada manusia.',
    materi: 'Fungsi Bagian Tubuh Manusia (Panca Indera)'
  },
  tujuanPembelajaran: null,
  modulAjar: null,
  lkpd: null,
  asesmen: null
};

export default function App() {
  const [activeStep, setActiveStep] = useState(1);
  const [activeSettingsTab, setActiveSettingsTab] = useState(1);
  const [data, setData] = useState<AppState>(INITIAL_STATE);
  const [loading, setLoading] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [customApiKeys, setCustomApiKeys] = useState(FALLBACK_API_KEYS.join('\n'));
  const [apiKeys, setApiKeys] = useState(FALLBACK_API_KEYS);
  
  const [modulEditMode, setModulEditMode] = useState(false);
  const [lkpdEditMode, setLkpdEditMode] = useState(false);
  const [asesmenEditMode, setAsesmenEditMode] = useState(false);

  const [clickCount, setClickCount] = useState(0);
  const clickTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  const handleTitleClick = () => {
    setClickCount(prev => {
      const newCount = prev + 1;
      if (newCount === 3) {
        setIsSettingsOpen(true);
        return 0;
      }
      return newCount;
    });

    if (clickTimeoutRef.current) clearTimeout(clickTimeoutRef.current);
    clickTimeoutRef.current = setTimeout(() => {
      setClickCount(0);
    }, 1000);
  };
  
  const getApiKey = () => {
     if (apiKeys.length === 0) return undefined;
     const randomIndex = Math.floor(Math.random() * apiKeys.length);
     return apiKeys[randomIndex];
  };

  const steps = [
    { id: 1, title: 'Identitas', icon: BookOpen },
    { id: 2, title: 'Pengaturan Konten', icon: Settings },
    { id: 3, title: 'Capaian Pembelajaran', icon: FileText },
    { id: 4, title: 'Tujuan & Model', icon: PenTool },
    { id: 5, title: 'Modul Ajar', icon: ClipboardList },
    { id: 6, title: 'LKPD', icon: Users },
    { id: 7, title: 'Asesmen', icon: CheckSquare },
  ];

  const updateIdentitas = (field: keyof Identitas, value: string) => {
    setData(prev => ({ ...prev, identitas: { ...prev.identitas, [field]: value } }));
  };

  const updatePengaturan = (field: keyof Pengaturan, value: any) => {
    setData(prev => ({ ...prev, pengaturan: { ...prev.pengaturan, [field]: value } }));
  };

  const updateCapaian = (field: keyof CapaianMateri, value: string) => {
    setData(prev => ({ ...prev, capaianMateri: { ...prev.capaianMateri, [field]: value } }));
  };

  const currentStepInfo = steps.find(s => s.id === activeStep);

  // --- Handlers for AI Generation ---

  const handleGenerateTP = async () => {
    setLoading(true);
    try {
      const prompt = `Anda adalah ahli kurikulum Sekolah Dasar (SD) spesialis Pembelajaran Mendalam (Deep Learning).
Buatkan Tujuan Pembelajaran, Metode, dan Sintaks untuk:
- Mata Pelajaran: ${data.identitas.mapel}
- Kelas: ${data.identitas.kelas}
- Fase: ${data.capaianMateri.fase}
- Capaian Pembelajaran: ${data.capaianMateri.cp}
- Materi Pokok: ${data.capaianMateri.materi}
- Karakteristik Siswa: ${data.pengaturan.karakteristik}
- Model Pembelajaran: ${data.pengaturan.modelPembelajaran}

Buatlah Tujuan Pembelajaran yang meliputi ranah Memahami, Mengaplikasi, dan Merefleksi yang sesuai untuk anak SD.
Susun sintaks pembelajaran sesuai dengan model ${data.pengaturan.modelPembelajaran} secara logis.`;

      const schema = {
        type: Type.OBJECT,
        properties: {
          tp: { type: Type.ARRAY, items: { type: Type.STRING }, description: "3 Tujuan pembelajaran (Memahami, Mengaplikasi, Merefleksi)" },
          metode: { type: Type.ARRAY, items: { type: Type.STRING }, description: "Daftar metode (misal ceramah, diskusi, tanya jawab)" },
          sintaks: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                tahap: { type: Type.STRING, description: "Nama tahap/fase" },
                deskripsi: { type: Type.STRING, description: "Aktivitas guru dan siswa secara ringkas" }
              }
            }
          }
        },
        required: ["tp", "metode", "sintaks"]
      };

      const result = await generateContentObj(prompt, schema, getApiKey());
      if (result) {
        setData(prev => ({ ...prev, tujuanPembelajaran: result }));
        setActiveStep(5);
      }
    } catch (e) {
      alert('Gagal menghasilkan Tujuan Pembelajaran.');
    }
    setLoading(false);
  };

  const handleGenerateModul = async () => {
    setLoading(true);
    try {
      if (!data.tujuanPembelajaran) throw new Error("Generate TP terlebih dahulu");
      
      const prompt = `Anda adalah guru ahli jenjang Sekolah Dasar (SD). Buatkan Modul Ajar (Rencana Pembelajaran Mendalam / RPM) untuk:
Mapel: ${data.identitas.mapel}, Kelas: ${data.identitas.kelas}, Materi: ${data.capaianMateri.materi}.
Alokasi Waktu: ${data.identitas.alokasiWaktu}.
Profil Lulusan: ${(data.pengaturan.profilLulusan || []).join(', ')}.

Kondisi Awal:
- Karakteristik: ${data.pengaturan.karakteristik}
- Minat: ${data.pengaturan.minat}
- Motivasi: ${data.pengaturan.motivasi}
- Prestasi: ${data.pengaturan.prestasi}
- Kearifan Lokal: ${data.pengaturan.kearifanLokal}

Lingkungan & Media:
- Lingkungan: ${data.pengaturan.lingkungan}
- Sarana & Prasarana: ${data.pengaturan.saranaPrasarana}
- Digital (Perencanaan): ${data.pengaturan.pemanfaatanDigitalPerencanaan}
- Digital (Pelaksanaan): ${data.pengaturan.pemanfaatanDigitalPelaksanaan}
- Digital (Asesmen): ${data.pengaturan.pemanfaatanDigitalAsesmen}

Kriteria Ketercapaian (KKTP): ${data.pengaturan.kktp}
Model: ${data.pengaturan.modelPembelajaran}
Metode: ${data.tujuanPembelajaran.metode.join(', ')}
Diferensiasi (Opsional): ${data.pengaturan.diferensiasi?.join(', ') || 'Tidak ada'}
Integrasi 7KAIH: ${(data.pengaturan.tujuhKAIH || []).join(', ') || 'Tidak ada'}

STRUKTUR MODUL:
1. Identifikasi Materi (Konseptual, Prosedural, Metakognitif) disesuaikan dengan level SD.
2. Relevansi dengan Kehidupan Nyata Siswa SD.
3. Desain Pembelajaran (Topik, Praktik Pedagogis, Lingkungan, Kemitraan: ${data.pengaturan.kemitraan}).
4. Langkah-Langkah Pembelajaran:
   - PENDAHULUAN (Apersepsi, Motivasi)
   - INTI (Gunakan sintaks: ${data.tujuanPembelajaran.sintaks.map(s => s.tahap).join(' -> ')})
     *Sertakan catatan/instruksi diferensiasi dan Integrasi 7KAIH di tahap Inti jika ada.
   - PENUTUP (Refleksi, Tindak Lanjut)

Format dalam Markdown yang rapi dan profesional dengan heading yang baik.`;

      const result = await generateContentText(prompt, getApiKey());
      setData(prev => ({ ...prev, modulAjar: result }));
      setActiveStep(6);
    } catch (e: any) {
      alert('Gagal menghasilkan Modul Ajar: ' + (e.message || ''));
    }
    setLoading(false);
  };

  const handleGenerateLKPD = async () => {
    setLoading(true);
    try {
      const prompt = `Anda adalah pendidik tingkat Sekolah Dasar (SD). Buatkan Lembar Kerja Peserta Didik (LKPD) yang menarik dan disesuaikan dengan prinsip Pembelajaran Mendalam untuk anak kelas ${data.identitas.kelas}.
Mata Pelajaran: ${data.identitas.mapel}
Materi: ${data.capaianMateri.materi}
Model Pembelajaran: ${data.pengaturan.modelPembelajaran}
Sumber Belajar LKPD: ${data.pengaturan.sumberBelajar?.join(', ') || 'Buku Teks'}

LKPD harus berisi:
- Identitas Kelompok/Siswa
- Tujuan Kegiatan
- Alat dan Bahan
- Petunjuk/Langkah Kegiatan yang jelas dengan bahasa SD. Jika menggunakan sumber seperti YouTube/Quizizz/Wordwall sebutkan instruksinya.
- Ruang Diskusi/Lembar Kerja (Berisi 3-5 pertanyaan analisis masalah/proyek yang sesuai level SD).
Format dengan Markdown yang rapi.`;

      const result = await generateContentText(prompt, getApiKey());
      setData(prev => ({ ...prev, lkpd: result }));
      setActiveStep(7);
    } catch (e: any) {
      alert('Gagal menghasilkan LKPD: ' + (e.message || ''));
    }
    setLoading(false);
  };

  const handleGenerateAsesmen = async () => {
    setLoading(true);
    try {
      const prompt = `Sebagai ahli evaluasi SD, buatkan Instrumen Asesmen untuk Pembelajaran Mendalam materi ${data.capaianMateri.materi} kelas ${data.identitas.kelas}.
Tujuan Pembelajaran: 
${data.tujuanPembelajaran?.tp.map(t => '- '+t).join('\n')}
KKTP: ${data.pengaturan.kktp}
Diferensiasi: ${data.pengaturan.diferensiasi?.join(', ') || 'Tidak ada'}

Susun dalam format Markdown:
1. Asesmen Diagnostik (Awal Pembelajaran)
   - 3 pertanyaan terbuka.
2. Asesmen pada Proses Pembelajaran
   a. Observasi (Assessment as Learning & For Learning)
      - Fokus Penilaian
      - Indikator yang Diobservasi
      - Skala Penilaian (format tabel)
   b. Penilaian Kinerja (Assessment as Learning & For Learning)
      - Fokus Penilaian
      - Rubrik Indikator yang Diobservasi
      - Skala Penilaian (format tabel)
   c. Peer Assessment (Assessment as Learning)
      - Contoh Pertanyaan/Kriteria untuk Peer Assessment
3. Asesmen Sumatif (Akhir Pembelajaran)
   - Tes tulis mencakup:
     - 3 soal Pilihan Ganda (HOTS level SD) beserta kunci jawaban.
     - 2 soal Uraian berbasis analisis kasus lengkap dengan rubrik penilaian (Skala 1-4).`;

      const result = await generateContentText(prompt, getApiKey());
      setData(prev => ({ ...prev, asesmen: result }));
    } catch (e: any) {
      alert('Gagal menghasilkan Asesmen: ' + (e.message || ''));
    }
    setLoading(false);
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="min-h-screen bg-slate-100 font-sans text-slate-800 flex flex-col">
      {/* Header */}
      <header className="bg-indigo-700 text-white p-4 shadow-sm z-10 print:hidden">
        <div className="container mx-auto flex justify-between items-center max-w-6xl">
          <div className="flex items-center gap-3">
            <img src="https://lh3.googleusercontent.com/d/1FV7EmCnGHRbpQvbbdrRv-t0KZCUXbIqk" alt="Logo" className="w-10 h-10 bg-white rounded p-1 object-contain" />
            <div>
              <h1 
                className="text-2xl font-black tracking-tight cursor-pointer select-none"
                onClick={handleTitleClick}
              >
                SIGMA
              </h1>
              <p className="text-indigo-200 text-sm font-medium">Sistem Generator Modul Ajar Berbasis AI</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <button 
              onClick={handlePrint}
              className="flex items-center gap-2 bg-indigo-600 hover:bg-indigo-500 transition px-4 py-2 rounded-lg font-semibold text-sm border border-indigo-500"
            >
              <Printer size={18} />
              <span className="hidden md:inline">Cetak Dokumen</span>
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 container mx-auto max-w-4xl p-4 md:p-6">
        {/* Content Area */}
        <div className="pb-20">
          <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6 md:p-8 print:shadow-none print:border-none print:p-0">
            {/* Stepper UI */}
            <div className="print:hidden mb-10 overflow-x-auto scrollbar-hide pb-4">
              <div className="flex gap-2 min-w-max">
                {steps.map((step, index) => (
                  <React.Fragment key={step.id}>
                    <button 
                      onClick={() => setActiveStep(step.id)}
                      className={`flex items-center gap-2 px-4 py-2 rounded-xl font-bold transition text-sm whitespace-nowrap ${activeStep === step.id ? 'bg-indigo-600 text-white shadow-md' : activeStep > step.id ? 'bg-indigo-50 text-indigo-700 border border-indigo-100' : 'bg-slate-50 text-slate-500 hover:bg-slate-100 border border-slate-100'}`}
                    >
                      <step.icon size={16} className={activeStep === step.id ? 'text-white' : activeStep > step.id ? 'text-indigo-600' : 'text-slate-400'} />
                      <span className="hidden sm:inline">{step.title}</span>
                      <span className="sm:hidden">{step.id}</span>
                    </button>
                    {index < steps.length - 1 && (
                      <div className="flex items-center justify-center px-1">
                        <ChevronRight size={16} className="text-slate-300" />
                      </div>
                    )}
                  </React.Fragment>
                ))}
              </div>
            </div>

            <div className="print:hidden mb-6 border-b border-slate-100 pb-4">
              <h2 className="text-2xl font-bold flex items-center gap-2 text-slate-800">
                {currentStepInfo?.icon && React.createElement(currentStepInfo.icon, { className: "text-indigo-600" })}
                Tahap {activeStep}: {currentStepInfo?.title}
              </h2>
            </div>

            {/* Tahap 1: Identitas */}
            <div className={activeStep === 1 ? 'block' : 'hidden print:block'}>
              <h3 className="font-bold text-xl mb-4 text-indigo-900 border-b-2 border-indigo-100 pb-2 print:text-black print:border-none">A. IDENTITAS MODUL</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5 print:grid-cols-2 print:gap-2 print:text-sm">
                <div>
                  <label className="block text-sm font-semibold text-slate-600 mb-1">Nama Sekolah</label>
                  <input type="text" value={data.identitas.sekolah} onChange={e => updateIdentitas('sekolah', e.target.value)} className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none print:border-none print:bg-transparent print:p-0" />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-slate-600 mb-1">Lokasi Sekolah</label>
                  <input type="text" value={data.identitas.lokasi} onChange={e => updateIdentitas('lokasi', e.target.value)} className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none print:border-none print:bg-transparent print:p-0" />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-sm font-semibold text-slate-600 mb-1">Kelas</label>
                    <select value={data.identitas.kelas} onChange={e => updateIdentitas('kelas', e.target.value)} className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none print:appearance-none print:border-none print:bg-transparent print:p-0">
                       {['Kelas I', 'Kelas II', 'Kelas III', 'Kelas IV', 'Kelas V', 'Kelas VI'].map(k => <option key={k} value={k}>{k}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-slate-600 mb-1">Semester</label>
                    <select value={data.identitas.semester} onChange={e => updateIdentitas('semester', e.target.value)} className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none print:appearance-none print:border-none print:bg-transparent print:p-0">
                       {['Ganjil', 'Genap'].map(s => <option key={s} value={s}>{s}</option>)}
                    </select>
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-semibold text-slate-600 mb-1">Mata Pelajaran</label>
                  <select value={data.identitas.mapel} onChange={e => updateIdentitas('mapel', e.target.value)} className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none print:appearance-none print:border-none print:bg-transparent print:p-0">
                    {['Pendidikan Agama dan Budi Pekerti', 'Pendidikan Pancasila', 'Bahasa Indonesia', 'Matematika', 'Ilmu Pengetahuan Alam dan Sosial (IPAS)', 'Pendidikan Jasmani Olahraga dan Kesehatan (PJOK)', 'Seni Musik', 'Seni Rupa', 'Seni Teater', 'Seni Tari', 'Bahasa Inggris', 'Muatan Lokal'].map(m => <option key={m} value={m}>{m}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-semibold text-slate-600 mb-1">Alokasi Waktu</label>
                  <select value={data.identitas.alokasiWaktu} onChange={e => updateIdentitas('alokasiWaktu', e.target.value)} className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none print:appearance-none print:border-none print:bg-transparent print:p-0">
                    {['1 JP x 35 Menit', '2 JP x 35 Menit', '3 JP x 35 Menit', '4 JP x 35 Menit', '5 JP x 35 Menit', '6 JP x 35 Menit', '7 JP x 35 Menit'].map(a => <option key={a} value={a}>{a}</option>)}
                  </select>
                </div>
                <div className="md:col-span-2 grid grid-cols-1 md:grid-cols-2 gap-5">
                  <div>
                    <label className="block text-sm font-semibold text-slate-600 mb-1">Nama Guru</label>
                    <select 
                      value={data.identitas.guru} 
                      onChange={e => {
                        const selectedName = e.target.value;
                        const selectedGuru = data.pengaturan.guruList?.find(g => g.nama === selectedName);
                        updateIdentitas('guru', selectedName);
                        if (selectedGuru) {
                          updateIdentitas('nipGuru', selectedGuru.nip);
                        }
                      }} 
                      className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none print:appearance-none print:border-none print:bg-transparent print:p-0"
                    >
                      <option value="" disabled>Pilih Guru...</option>
                      {(data.pengaturan.guruList || []).map(g => <option key={g.nip} value={g.nama}>{g.nama}</option>)}
                      <option value={data.identitas.guru} className="hidden">{data.identitas.guru}</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-slate-600 mb-1">NIP Guru</label>
                    <input type="text" value={data.identitas.nipGuru || ''} onChange={e => updateIdentitas('nipGuru', e.target.value)} className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none print:border-none print:bg-transparent print:p-0" placeholder="Opsional" />
                  </div>
                </div>
                <div className="md:col-span-2 grid grid-cols-1 md:grid-cols-2 gap-5">
                  <div>
                    <label className="block text-sm font-semibold text-slate-600 mb-1">Kepala Sekolah</label>
                    <input type="text" value={data.identitas.kepsek} onChange={e => updateIdentitas('kepsek', e.target.value)} className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none print:border-none print:bg-transparent print:p-0" />
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-slate-600 mb-1">NIP Kepala Sekolah</label>
                    <input type="text" value={data.identitas.nipKepsek || ''} onChange={e => updateIdentitas('nipKepsek', e.target.value)} className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none print:border-none print:bg-transparent print:p-0" placeholder="Opsional" />
                  </div>
                </div>
              </div>
              <div className="mt-8 flex justify-end print:hidden">
                <button onClick={() => setActiveStep(2)} className="bg-indigo-600 hover:bg-indigo-700 text-white px-4 sm:px-6 py-2.5 rounded-lg font-medium flex items-center gap-2"><span className="hidden sm:inline">Selanjutnya</span> <ChevronRight size={18}/></button>
              </div>
            </div>

            {/* Tahap 2: Konten */}
            <div className={activeStep === 2 ? 'block' : 'hidden print:block'}>
              <h3 className="font-bold text-xl mt-8 mb-4 text-emerald-900 border-b-2 border-emerald-100 pb-2 print:text-black print:border-none">B. PENGATURAN KONTEN & IDENTIFIKASI</h3>
              
              <div className="flex flex-nowrap overflow-x-auto gap-2 mb-6 print:hidden w-full pb-2 scrollbar-hide">
                <button 
                  onClick={() => setActiveSettingsTab(1)} 
                  className={`flex items-center gap-2 whitespace-nowrap px-4 py-2 text-sm font-bold rounded-lg border transition ${activeSettingsTab === 1 ? 'bg-indigo-100 border-indigo-300 text-indigo-700' : 'bg-white border-slate-200 text-slate-500 hover:bg-slate-50'}`}
                ><UserCheck size={16}/> 1. Identifikasi Awal Siswa</button>
                <button 
                  onClick={() => setActiveSettingsTab(2)} 
                  className={`flex items-center gap-2 whitespace-nowrap px-4 py-2 text-sm font-bold rounded-lg border transition ${activeSettingsTab === 2 ? 'bg-pink-100 border-pink-300 text-pink-700' : 'bg-white border-slate-200 text-slate-500 hover:bg-slate-50'}`}
                ><LayoutTemplate size={16}/> 2. Kerangka Pembelajaran</button>
                <button 
                  onClick={() => setActiveSettingsTab(3)} 
                  className={`flex items-center gap-2 whitespace-nowrap px-4 py-2 text-sm font-bold rounded-lg border transition ${activeSettingsTab === 3 ? 'bg-amber-100 border-amber-300 text-amber-700' : 'bg-white border-slate-200 text-slate-500 hover:bg-slate-50'}`}
                ><MonitorPlay size={16}/> 3. Model, Media & Desain</button>
                <button 
                  onClick={() => setActiveSettingsTab(4)} 
                  className={`flex items-center gap-2 whitespace-nowrap px-4 py-2 text-sm font-bold rounded-lg border transition ${activeSettingsTab === 4 ? 'bg-emerald-100 border-emerald-300 text-emerald-700' : 'bg-white border-slate-200 text-slate-500 hover:bg-slate-50'}`}
                ><Heart size={16}/> 4. Character Building</button>
              </div>

              <div className="space-y-5 print:text-sm">
                
                {/* TAB 1 */}
                <div className={activeSettingsTab === 1 ? 'block' : 'hidden print:block'}>
                  <h4 className="font-bold text-indigo-800 border-b pb-2 hidden print:block mb-4">1. Identifikasi Awal Siswa</h4>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                    <div>
                      <label className="block text-sm font-semibold text-slate-600 mb-1">Karakteristik Siswa</label>
                      <textarea value={data.pengaturan.karakteristik} onChange={e => updatePengaturan('karakteristik', e.target.value)} rows={2} className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none print:border-none print:bg-transparent print:p-0 resize-none"></textarea>
                    </div>
                    <div>
                      <label className="block text-sm font-semibold text-slate-600 mb-1">Minat Belajar</label>
                      <textarea value={data.pengaturan.minat} onChange={e => updatePengaturan('minat', e.target.value)} rows={2} className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none print:border-none print:bg-transparent print:p-0 resize-none"></textarea>
                    </div>
                    <div>
                      <label className="block text-sm font-semibold text-slate-600 mb-1">Motivasi Belajar</label>
                      <textarea value={data.pengaturan.motivasi} onChange={e => updatePengaturan('motivasi', e.target.value)} rows={2} className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none print:border-none print:bg-transparent print:p-0 resize-none"></textarea>
                    </div>
                    <div>
                      <label className="block text-sm font-semibold text-slate-600 mb-1">Prestasi Belajar</label>
                      <textarea value={data.pengaturan.prestasi} onChange={e => updatePengaturan('prestasi', e.target.value)} rows={2} className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none print:border-none print:bg-transparent print:p-0 resize-none"></textarea>
                    </div>
                    <div>
                      <label className="block text-sm font-semibold text-slate-600 mb-1">Kearifan Lokal</label>
                      <textarea value={data.pengaturan.kearifanLokal} onChange={e => updatePengaturan('kearifanLokal', e.target.value)} rows={2} className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none print:border-none print:bg-transparent print:p-0 resize-none"></textarea>
                    </div>
                    <div>
                      <label className="block text-sm font-semibold text-slate-600 mb-1">Pengaturan KKTP</label>
                      <textarea value={data.pengaturan.kktp} onChange={e => updatePengaturan('kktp', e.target.value)} rows={2} className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none print:border-none print:bg-transparent print:p-0 resize-none"></textarea>
                    </div>
                  </div>
                </div>

                {/* TAB 2 */}
                <div className={activeSettingsTab === 2 ? 'block' : 'hidden print:block'}>
                  <h4 className="font-bold text-pink-800 border-b pb-2 hidden print:block mb-4 mt-6 print:mt-0">2. Kerangka Pembelajaran</h4>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                    <div>
                      <label className="block text-sm font-semibold text-slate-600 mb-1">Kemitraan Pembelajaran</label>
                      <textarea value={data.pengaturan.kemitraan} onChange={e => updatePengaturan('kemitraan', e.target.value)} rows={2} className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none print:border-none print:bg-transparent print:p-0 resize-none"></textarea>
                    </div>
                    <div>
                      <label className="block text-sm font-semibold text-slate-600 mb-1">Lingkungan Pembelajaran</label>
                      <textarea value={data.pengaturan.lingkungan} onChange={e => updatePengaturan('lingkungan', e.target.value)} rows={2} className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none print:border-none print:bg-transparent print:p-0 resize-none"></textarea>
                    </div>
                    <div>
                      <label className="block text-sm font-semibold text-slate-600 mb-1">Pemanfaatan Digital (Perencanaan)</label>
                      <textarea value={data.pengaturan.pemanfaatanDigitalPerencanaan} onChange={e => updatePengaturan('pemanfaatanDigitalPerencanaan', e.target.value)} rows={2} className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none print:border-none print:bg-transparent print:p-0 resize-none"></textarea>
                    </div>
                    <div>
                      <label className="block text-sm font-semibold text-slate-600 mb-1">Pemanfaatan Digital (Pelaksanaan)</label>
                      <textarea value={data.pengaturan.pemanfaatanDigitalPelaksanaan} onChange={e => updatePengaturan('pemanfaatanDigitalPelaksanaan', e.target.value)} rows={2} className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none print:border-none print:bg-transparent print:p-0 resize-none"></textarea>
                    </div>
                    <div>
                      <label className="block text-sm font-semibold text-slate-600 mb-1">Pemanfaatan Digital (Asesmen)</label>
                      <textarea value={data.pengaturan.pemanfaatanDigitalAsesmen} onChange={e => updatePengaturan('pemanfaatanDigitalAsesmen', e.target.value)} rows={2} className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none print:border-none print:bg-transparent print:p-0 resize-none"></textarea>
                    </div>
                    <div>
                      <label className="block text-sm font-semibold text-slate-600 mb-1">Sarana & Prasarana</label>
                      <textarea value={data.pengaturan.saranaPrasarana} onChange={e => updatePengaturan('saranaPrasarana', e.target.value)} rows={2} className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none print:border-none print:bg-transparent print:p-0 resize-none"></textarea>
                    </div>
                  </div>
                </div>

                {/* TAB 3 */}
                <div className={activeSettingsTab === 3 ? 'block' : 'hidden print:block'}>
                  <h4 className="font-bold text-amber-800 border-b pb-2 hidden print:block mb-4 mt-6 print:mt-0">3. Model, Media & Desain</h4>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                    <div>
                      <label className="block text-sm font-semibold text-slate-600 mb-2">Model Pembelajaran</label>
                      <div className="flex flex-col gap-2 print:gap-1">
                        {['Project Based Learning (PjBL)', 'Problem Based Learning (PBL)', 'Discovery Learning', 'Inquiry Learning'].map(p => (
                          <label key={p} className="flex items-center gap-2 bg-slate-50 px-3 py-2 rounded-lg border border-slate-200 cursor-pointer print:border-none print:p-0 print:bg-transparent">
                            <input type="radio" name="modelPembelajaran" checked={data.pengaturan.modelPembelajaran === p} 
                              onChange={() => updatePengaturan('modelPembelajaran', p)} 
                              className="w-4 h-4 text-indigo-600" />
                            <span className="text-sm">{p}</span>
                          </label>
                        ))}
                      </div>
                    </div>
                    <div>
                      <label className="block text-sm font-semibold text-slate-600 mb-2">Sumber Belajar (untuk LKPD)</label>
                      <div className="flex flex-col gap-2 print:gap-1">
                        {['Gambar', 'Video YouTube', 'Quizizz', 'Wordwall'].map(p => (
                          <label key={p} className="flex items-center gap-2 bg-slate-50 px-3 py-2 rounded-lg border border-slate-200 cursor-pointer print:border-none print:p-0 print:bg-transparent">
                            <input type="checkbox" checked={data.pengaturan.sumberBelajar?.includes(p)} 
                              onChange={(e) => {
                                const arr = data.pengaturan.sumberBelajar || [];
                                const newArr = e.target.checked ? [...arr, p] : arr.filter(x => x !== p);
                                updatePengaturan('sumberBelajar', newArr);
                              }} 
                              className="w-4 h-4 text-indigo-600 rounded" />
                            <span className="text-sm">{p}</span>
                          </label>
                        ))}
                      </div>
                    </div>
                    <div className="md:col-span-2">
                      <label className="block text-sm font-semibold text-slate-600 mb-2">Desain Pembelajaran Berdiferensiasi (Opsional)</label>
                      <div className="flex flex-col gap-2 print:gap-1">
                        {['Diferensiasi Konten', 'Diferensiasi Proses', 'Diferensiasi Produk'].map(p => (
                          <label key={p} className="flex items-center gap-2 bg-slate-50 px-3 py-2 rounded-lg border border-slate-200 cursor-pointer print:border-none print:p-0 print:bg-transparent">
                            <input type="checkbox" checked={data.pengaturan.diferensiasi?.includes(p)} 
                              onChange={(e) => {
                                const arr = data.pengaturan.diferensiasi || [];
                                const newArr = e.target.checked ? [...arr, p] : arr.filter(x => x !== p);
                                updatePengaturan('diferensiasi', newArr);
                              }} 
                              className="w-4 h-4 text-indigo-600 rounded" />
                            <span className="text-sm">{p}</span>
                          </label>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>

                {/* TAB 4 */}
                <div className={activeSettingsTab === 4 ? 'block' : 'hidden print:block'}>
                  <h4 className="font-bold text-emerald-800 border-b pb-2 hidden print:block mb-4 mt-6 print:mt-0">4. Character Building</h4>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                     <div>
                      <label className="block text-sm font-semibold text-slate-600 mb-2">Profil Lulusan</label>
                      <div className="flex gap-2 flex-wrap print:gap-1">
                        {['Keimanan & Ketakwaan', 'Kewargaan', 'Kemandirian', 'Kesehatan', 'Penalaran Kritis', 'Kreativitas', 'Kolaborasi', 'Komunikasi'].map(p => (
                          <label key={p} className="flex flex-1 min-w-[45%] items-start gap-2 bg-slate-50 px-3 py-2 rounded-lg border border-slate-200 cursor-pointer print:border-none print:p-0 print:bg-transparent">
                            <input type="checkbox" checked={(data.pengaturan.profilLulusan || []).includes(p)} 
                              onChange={(e) => {
                                const arr = data.pengaturan.profilLulusan || [];
                                const newArr = e.target.checked ? [...arr, p] : arr.filter(x => x !== p);
                                updatePengaturan('profilLulusan', newArr);
                              }} 
                              className="w-4 h-4 mt-0.5 text-indigo-600 rounded shrink-0" />
                            <span className="text-xs leading-snug">{p}</span>
                          </label>
                        ))}
                      </div>
                    </div>
                    <div>
                      <label className="block text-sm font-semibold text-slate-600 mb-2">Pilih 7KAIH yang akan diintegrasikan</label>
                      <div className="grid grid-cols-2 md:grid-cols-3 gap-2 print:flex print:flex-wrap print:gap-1">
                        {['bangun pagi', 'beribadah', 'berolahraga', 'makan sehat', 'gemar belajar', 'bermasyarakat', 'tidur cepat'].map(p => (
                          <label key={p} className="flex items-center gap-2 bg-slate-50 px-3 py-2 rounded-lg border border-slate-200 cursor-pointer print:border-none print:p-0 print:bg-transparent">
                            <input type="checkbox" checked={(data.pengaturan.tujuhKAIH || []).includes(p)} 
                              onChange={(e) => {
                                const arr = data.pengaturan.tujuhKAIH || [];
                                const newArr = e.target.checked ? [...arr, p] : arr.filter(x => x !== p);
                                updatePengaturan('tujuhKAIH', newArr);
                              }} 
                              className="w-4 h-4 mt-0.5 text-indigo-600 rounded shrink-0" />
                            <span className="text-xs leading-snug capitalize">{p}</span>
                          </label>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>

              </div>
              <div className="mt-8 flex justify-end gap-3 flex-wrap print:hidden pb-4 border-t border-slate-100 pt-6">
                <button onClick={() => setActiveStep(1)} className="bg-amber-400 hover:bg-amber-500 text-slate-900 px-4 sm:px-6 py-2.5 rounded-lg font-medium flex items-center gap-2"><ChevronLeft size={18}/><span className="hidden sm:inline">Sebelumnya</span></button>
                <button onClick={() => setActiveStep(3)} className="bg-indigo-600 hover:bg-indigo-700 text-white px-4 sm:px-6 py-2.5 rounded-lg font-medium flex items-center gap-2"><span className="hidden sm:inline">Selanjutnya</span> <ChevronRight size={18}/></button>
              </div>
            </div>

            {/* Tahap 3: CP & Materi */}
            <div className={activeStep === 3 ? 'block' : 'hidden print:block'}>
              <h3 className="font-bold text-xl mt-8 mb-4 text-blue-900 border-b-2 border-blue-100 pb-2 print:text-black print:border-none">C. CAPAIAN PEMBELAJARAN (CP) & MATERI</h3>
              <div className="space-y-5 print:text-sm">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                   <div>
                    <label className="block text-sm font-semibold text-slate-600 mb-1">Fase Pembelajaran</label>
                     <select value={data.capaianMateri.fase} onChange={e => updateCapaian('fase', e.target.value)} className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none print:appearance-none print:border-none print:bg-transparent print:p-0">
                        {['A', 'B', 'C'].map(f => <option key={f} value={f}>Fase {f}</option>)}
                     </select>
                   </div>
                   <div>
                    <label className="block text-sm font-semibold text-slate-600 mb-1">Materi Pokok</label>
                    <textarea value={data.capaianMateri.materi} onChange={e => updateCapaian('materi', e.target.value)} rows={2} className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none print:border-none print:bg-transparent print:p-0 resize-none"></textarea>
                   </div>
                </div>
                <div>
                  <label className="block text-sm font-semibold text-slate-600 mb-1">Capaian Pembelajaran (CP)</label>
                  <textarea value={data.capaianMateri.cp} onChange={e => updateCapaian('cp', e.target.value)} rows={3} className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none resize-none print:border-none print:bg-transparent print:p-0"></textarea>
                </div>
              </div>
              <div className="mt-8 flex justify-end gap-3 flex-wrap print:hidden">
                <button onClick={() => setActiveStep(2)} className="bg-amber-400 hover:bg-amber-500 text-slate-900 px-4 sm:px-6 py-2.5 rounded-lg font-medium flex items-center gap-2"><ChevronLeft size={18}/><span className="hidden sm:inline">Sebelumnya</span></button>
                <button onClick={() => setActiveStep(4)} className="bg-indigo-600 hover:bg-indigo-700 text-white px-4 sm:px-6 py-2.5 rounded-lg font-medium flex items-center gap-2"><span className="hidden sm:inline">Selanjutnya</span> <ChevronRight size={18}/></button>
              </div>
            </div>

            {/* Tahap 4: Tujuan Pembelajaran (AI Generated) */}
            <div className={activeStep === 4 ? 'block' : 'hidden print:block'}>
              <div className="flex justify-between items-center mb-4 mt-8 print:mt-4">
                 <h3 className="font-bold text-xl text-amber-900 border-b-2 border-amber-100 pb-2 print:text-black print:border-none">D. TUJUAN, MODEL & SINTAKS</h3>
                 {!data.tujuanPembelajaran && <button onClick={handleGenerateTP} disabled={loading} className="print:hidden bg-amber-500 hover:bg-amber-600 text-white px-4 py-2 rounded-lg font-semibold flex items-center gap-2 text-sm shadow-sm transition">
                    {loading ? <Loader2 className="animate-spin" size={18}/> : <PenTool size={18}/>} Generate AI
                 </button>}
              </div>

              {data.tujuanPembelajaran ? (
                <div className="bg-amber-50 rounded-xl p-5 border border-amber-100 print:bg-transparent print:border-none print:p-0 print:text-sm">
                  <div className="mb-6">
                    <h4 className="font-bold text-slate-800 mb-2">Tujuan Pembelajaran:</h4>
                    <ul className="list-disc pl-5 space-y-1 text-slate-700 font-medium">
                      {data.tujuanPembelajaran.tp.map((t, i) => <li key={i}>{t}</li>)}
                    </ul>
                  </div>
                  
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
                    <div>
                      <h4 className="font-bold text-slate-800 mb-1">Model Pembelajaran:</h4>
                      <p className="text-slate-700 font-medium bg-white p-2 rounded-md border border-amber-200 print:border-none print:p-0 print:bg-transparent">{data.pengaturan.modelPembelajaran}</p>
                    </div>
                    <div>
                      <h4 className="font-bold text-slate-800 mb-1">Metode:</h4>
                      <p className="text-slate-700 font-medium bg-white p-2 rounded-md border border-amber-200 print:border-none print:p-0 print:bg-transparent">{data.tujuanPembelajaran.metode.join(', ')}</p>
                    </div>
                  </div>

                  <div>
                    <h4 className="font-bold text-slate-800 mb-2">Sintaks Pembelajaran:</h4>
                    <div className="bg-white rounded-lg border border-amber-200 divide-y divide-amber-100 print:border-none print:bg-transparent">
                      {data.tujuanPembelajaran.sintaks.map((s, i) => (
                        <div key={i} className="p-3 print:p-1 flex gap-4">
                          <div className="font-bold text-amber-700 w-1/4 shrink-0">{s.tahap}</div>
                          <div className="text-slate-600 text-sm">{s.deskripsi}</div>
                        </div>
                      ))}
                    </div>
                  </div>
                  <div className="mt-8 flex flex-wrap gap-3 justify-end print:hidden">
                      <button onClick={() => setActiveStep(3)} className="bg-amber-400 hover:bg-amber-500 text-slate-900 px-4 sm:px-6 py-2.5 rounded-lg font-medium flex items-center gap-2"><ChevronLeft size={18}/><span className="hidden sm:inline">Sebelumnya</span></button>
                      <button onClick={handleGenerateTP} disabled={loading} className="text-amber-600 hover:text-amber-700 font-semibold flex items-center gap-2 px-4 py-2 bg-amber-50 rounded-lg transition">
                        {loading ? <Loader2 className="animate-spin" size={18}/> : 'Regenerate'}
                      </button>
                      <button onClick={() => setActiveStep(5)} className="bg-indigo-600 hover:bg-indigo-700 text-white px-4 sm:px-6 py-2.5 rounded-lg font-medium flex items-center gap-2"><span className="hidden sm:inline">Selanjutnya</span> <ChevronRight size={18}/></button>
                  </div>
                </div>
              ) : (
                <div className="text-center py-12 border-2 border-dashed border-amber-200 rounded-xl print:hidden">
                   <p className="text-amber-600 font-medium mb-4">Belum ada data. Klik tombol Generate AI untuk menghasilkan Tujuan Pembelajaran, Model dan Sintaks secara otomatis.</p>
                   <button onClick={() => setActiveStep(3)} className="bg-amber-400 hover:bg-amber-500 text-slate-900 px-4 sm:px-6 py-2.5 rounded-lg font-medium flex items-center gap-2 mx-auto mt-4"><ChevronLeft size={18}/><span className="hidden sm:inline">Sebelumnya</span></button>
                </div>
              )}
            </div>

            {/* Tahap 5: Modul Ajar (Markdown generated by AI) */}
            <div className={activeStep === 5 ? 'block' : 'hidden print:block print:break-before-page'}>
              <div className="flex justify-between items-center mb-4 mt-8 print:mt-0">
                 <h3 className="font-bold text-xl text-teal-900 border-b-2 border-teal-100 pb-2 print:text-black print:border-none">E. MODUL AJAR (LANGKAH-LANGKAH)</h3>
                 {!data.modulAjar && <button onClick={handleGenerateModul} disabled={loading || !data.tujuanPembelajaran} className="print:hidden bg-teal-600 hover:bg-teal-700 text-white px-4 py-2 rounded-lg font-semibold flex items-center gap-2 text-sm shadow-sm transition disabled:opacity-50">
                    {loading ? <Loader2 className="animate-spin" size={18}/> : <ClipboardList size={18}/>} Generate Modul Ajar
                 </button>}
              </div>
              
               {data.modulAjar ? (
                 <div className="prose prose-slate max-w-none break-words whitespace-pre-wrap prose-h2:text-xl prose-h2:text-teal-900 prose-h3:text-lg prose-h3:text-teal-800 print:prose-p:text-sm print:prose-li:text-sm">
                    {modulEditMode ? (
                      <textarea
                        className="w-full h-[500px] p-4 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 font-mono text-sm leading-relaxed whitespace-pre-wrap"
                        value={data.modulAjar}
                        onChange={(e) => setData({ ...data, modulAjar: e.target.value })}
                      />
                    ) : (
                      <ReactMarkdown remarkPlugins={[remarkGfm]}>{data.modulAjar}</ReactMarkdown>
                    )}
                    <div className="mt-8 flex flex-wrap gap-3 justify-end not-prose print:hidden border-t border-slate-100 pt-6">
                        <button onClick={() => setActiveStep(4)} className="bg-amber-400 hover:bg-amber-500 text-slate-900 px-4 sm:px-6 py-2.5 rounded-lg font-medium flex items-center gap-2"><ChevronLeft size={18}/><span className="hidden sm:inline">Sebelumnya</span></button>
                        <button onClick={() => setModulEditMode(!modulEditMode)} className="bg-amber-100 hover:bg-amber-200 text-amber-800 px-4 py-2 rounded-lg font-semibold transition">
                          {modulEditMode ? 'Simpan Edit' : 'Edit Hasil'}
                        </button>
                        <button onClick={handleGenerateModul} disabled={loading} className="text-teal-600 hover:text-teal-700 font-semibold flex items-center gap-2 px-4 py-2 bg-teal-50 rounded-lg transition">
                          {loading ? <Loader2 className="animate-spin" size={18}/> : 'Regenerate'}
                        </button>
                        <button onClick={handlePrint} className="bg-slate-800 hover:bg-slate-700 text-white px-4 py-2 rounded-lg font-semibold flex items-center gap-2 transition">
                          <Printer size={18}/> Cetak Dokumen
                        </button>
                        <button onClick={() => setActiveStep(6)} className="bg-indigo-600 hover:bg-indigo-700 text-white px-4 sm:px-6 py-2.5 rounded-lg font-medium flex items-center gap-2"><span className="hidden sm:inline">Selanjutnya</span> <ChevronRight size={18}/></button>
                    </div>
                 </div>
              ) : (
                <div className="text-center py-12 border-2 border-dashed border-slate-200 rounded-xl print:hidden">
                   <p className="text-slate-500 mb-2">Pastikan Tujuan Pembelajaran telah di-generate sebelumnya.</p>
                   <button onClick={() => setActiveStep(4)} className="bg-amber-400 hover:bg-amber-500 text-slate-900 px-4 sm:px-6 py-2.5 rounded-lg font-medium flex items-center gap-2 mx-auto mt-4"><ChevronLeft size={18}/><span className="hidden sm:inline">Sebelumnya</span></button>
                </div>
              )}
            </div>

            {/* Tahap 6: LKPD */}
            <div className={activeStep === 6 ? 'block' : 'hidden print:block print:break-before-page'}>
              <div className="flex justify-between items-center mb-4 mt-8 print:mt-0">
                 <h3 className="font-bold text-xl text-pink-900 border-b-2 border-pink-100 pb-2 print:text-black print:border-none">F. LEMBAR KERJA PESERTA DIDIK (LKPD)</h3>
                 {!data.lkpd && <button onClick={handleGenerateLKPD} disabled={loading || !data.tujuanPembelajaran} className="print:hidden bg-pink-600 hover:bg-pink-700 text-white px-4 py-2 rounded-lg font-semibold flex items-center gap-2 text-sm shadow-sm transition disabled:opacity-50">
                    {loading ? <Loader2 className="animate-spin" size={18}/> : <Users size={18}/>} Generate LKPD
                 </button>}
              </div>

               {data.lkpd ? (
                 <div className="prose prose-slate max-w-none break-words whitespace-pre-wrap bg-white border border-slate-200 rounded-xl p-6 print:border-none print:p-0 print:prose-p:text-sm print:prose-li:text-sm prose-h2:text-xl prose-h2:text-pink-900 prose-h3:text-lg prose-h3:text-pink-800">
                    {lkpdEditMode ? (
                      <textarea
                        className="w-full h-[500px] p-4 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 font-mono text-sm leading-relaxed whitespace-pre-wrap"
                        value={data.lkpd}
                        onChange={(e) => setData({ ...data, lkpd: e.target.value })}
                      />
                    ) : (
                      <ReactMarkdown remarkPlugins={[remarkGfm]}>{data.lkpd}</ReactMarkdown>
                    )}
                    <div className="mt-8 flex flex-wrap gap-3 justify-end not-prose print:hidden border-t border-slate-100 pt-6">
                        <button onClick={() => setActiveStep(5)} className="bg-amber-400 hover:bg-amber-500 text-slate-900 px-4 sm:px-6 py-2.5 rounded-lg font-medium flex items-center gap-2"><ChevronLeft size={18}/><span className="hidden sm:inline">Sebelumnya</span></button>
                        <button onClick={() => setLkpdEditMode(!lkpdEditMode)} className="bg-amber-100 hover:bg-amber-200 text-amber-800 px-4 py-2 rounded-lg font-semibold transition">
                          {lkpdEditMode ? 'Simpan Edit' : 'Edit Hasil'}
                        </button>
                        <button onClick={handleGenerateLKPD} disabled={loading} className="text-pink-600 hover:text-pink-700 font-semibold flex items-center gap-2 px-4 py-2 bg-pink-50 rounded-lg transition">
                          {loading ? <Loader2 className="animate-spin" size={18}/> : 'Regenerate'}
                        </button>
                        <button onClick={handlePrint} className="bg-slate-800 hover:bg-slate-700 text-white px-4 py-2 rounded-lg font-semibold flex items-center gap-2 transition">
                          <Printer size={18}/> Cetak Dokumen
                        </button>
                        <button onClick={() => setActiveStep(7)} className="bg-indigo-600 hover:bg-indigo-700 text-white px-4 sm:px-6 py-2.5 rounded-lg font-medium flex items-center gap-2"><span className="hidden sm:inline">Selanjutnya</span> <ChevronRight size={18}/></button>
                    </div>
                 </div>
              ) : (
                <div className="text-center py-12 border-2 border-dashed border-pink-200 rounded-xl print:hidden">
                   <p className="text-pink-600 font-medium">Klik Generate LKPD untuk menyusun aktivitas kelompok/individu yang menarik.</p>
                   <button onClick={() => setActiveStep(5)} className="bg-amber-400 hover:bg-amber-500 text-slate-900 px-4 sm:px-6 py-2.5 rounded-lg font-medium flex items-center gap-2 mx-auto mt-4"><ChevronLeft size={18}/><span className="hidden sm:inline">Sebelumnya</span></button>
                </div>
              )}
            </div>

            {/* Tahap 7: Asesmen */}
            <div className={activeStep === 7 ? 'block' : 'hidden print:block print:break-before-page'}>
               <div className="flex justify-between items-center mb-4 mt-8 print:mt-0">
                 <h3 className="font-bold text-xl text-fuchsia-900 border-b-2 border-fuchsia-100 pb-2 print:text-black print:border-none">G. ASESMEN PEMBELAJARAN</h3>
                 {!data.asesmen && <button onClick={handleGenerateAsesmen} disabled={loading || !data.tujuanPembelajaran} className="print:hidden bg-fuchsia-600 hover:bg-fuchsia-700 text-white px-4 py-2 rounded-lg font-semibold flex items-center gap-2 text-sm shadow-sm transition disabled:opacity-50">
                    {loading ? <Loader2 className="animate-spin" size={18}/> : <CheckSquare size={18}/>} Generate Asesmen
                 </button>}
              </div>

               {data.asesmen ? (
                 <div className="prose prose-slate max-w-none break-words whitespace-pre-wrap prose-table:w-full prose-th:bg-slate-100 prose-th:p-2 prose-td:p-2 prose-td:border prose-th:border print:prose-p:text-sm print:prose-li:text-sm print:prose-td:text-xs prose-h2:text-xl prose-h2:text-fuchsia-900 prose-h3:text-lg prose-h3:text-fuchsia-800">
                    {asesmenEditMode ? (
                      <textarea
                        className="w-full h-[500px] p-4 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 font-mono text-sm leading-relaxed whitespace-pre-wrap"
                        value={data.asesmen}
                        onChange={(e) => setData({ ...data, asesmen: e.target.value })}
                      />
                    ) : (
                      <ReactMarkdown remarkPlugins={[remarkGfm]}>{data.asesmen}</ReactMarkdown>
                    )}
                    <div className="mt-8 flex flex-wrap gap-3 justify-end not-prose print:hidden border-t border-slate-100 pt-6">
                        <button onClick={() => setActiveStep(6)} className="bg-amber-400 hover:bg-amber-500 text-slate-900 px-4 sm:px-6 py-2.5 rounded-lg font-medium flex items-center gap-2"><ChevronLeft size={18}/><span className="hidden sm:inline">Sebelumnya</span></button>
                        <button onClick={() => setAsesmenEditMode(!asesmenEditMode)} className="bg-amber-100 hover:bg-amber-200 text-amber-800 px-4 py-2 rounded-lg font-semibold transition">
                          {asesmenEditMode ? 'Simpan Edit' : 'Edit Hasil'}
                        </button>
                        <button onClick={handleGenerateAsesmen} disabled={loading} className="text-fuchsia-600 hover:text-fuchsia-700 font-semibold flex items-center gap-2 px-4 py-2 bg-fuchsia-50 rounded-lg transition">
                          {loading ? <Loader2 className="animate-spin" size={18}/> : 'Regenerate'}
                        </button>
                        <button onClick={handlePrint} className="bg-slate-800 hover:bg-slate-700 text-white px-4 py-2 rounded-lg font-semibold flex items-center gap-2 transition">
                          <Printer size={18}/> Cetak Dokumen RPP
                        </button>
                    </div>
                 </div>
              ) : (
                <div className="text-center py-12 border-2 border-dashed border-fuchsia-200 rounded-xl print:hidden">
                   <p className="text-fuchsia-600 font-medium">Hasilkan instrumen asesmen lengkap (Diagnostik, Formatif, Sumatif).</p>
                   <button onClick={() => setActiveStep(6)} className="bg-amber-400 hover:bg-amber-500 text-slate-900 px-4 sm:px-6 py-2.5 rounded-lg font-medium flex items-center gap-2 mx-auto mt-4"><ChevronLeft size={18}/><span className="hidden sm:inline">Sebelumnya</span></button>
                </div>
              )}
            </div>

            {/* Signature Area for Printing */}
            <div className="hidden print:flex mt-16 text-sm w-full justify-between px-10">
                <div className="text-center">
                    <p>Mengetahui,</p>
                    <p>Kepala Sekolah</p>
                    <div className="h-24"></div>
                    <p className="font-bold underline">{data.identitas.kepsek}</p>
                    <p>NIP. {data.identitas.nipKepsek || '-'}</p>
                </div>
                <div className="text-center">
                    <p>{data.identitas.lokasi}, ............................ {new Date().getFullYear()}</p>
                    <p>Guru Kelas / Mata Pelajaran</p>
                    <div className="h-24"></div>
                    <p className="font-bold underline">{data.identitas.guru}</p>
                    <p>NIP. {data.identitas.nipGuru || '-'}</p>
                </div>
            </div>

          </div>
        </div>
      </main>

      {/* Admin Settings Modal */}
      {isSettingsOpen && (
        <div className="fixed inset-0 bg-slate-900/60 flex items-center justify-center z-50 print:hidden p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-2xl overflow-hidden flex flex-col max-h-[90vh]">
            <div className="flex items-center justify-between p-5 border-b border-slate-200">
              <h2 className="text-xl font-bold flex items-center gap-2"><Settings className="text-indigo-600"/> Konfigurasi Admin</h2>
              <button onClick={() => setIsSettingsOpen(false)} className="text-slate-400 hover:text-slate-600">X</button>
            </div>
            
            <div className="p-6 overflow-y-auto flex-1">
              <div className="space-y-6">
                 <div>
                    <h3 className="font-bold text-slate-800 mb-3 border-b pb-2">Identitas Sekolah Default</h3>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                          <label className="block text-xs font-semibold text-slate-600 mb-1">Nama Sekolah</label>
                          <input type="text" value={data.identitas.sekolah} onChange={e => updateIdentitas('sekolah', e.target.value)} className="w-full p-2 bg-slate-50 border border-slate-200 rounded focus:ring-2 focus:ring-indigo-500 outline-none" />
                        </div>
                        <div>
                          <label className="block text-xs font-semibold text-slate-600 mb-1">Nama Kepala Sekolah</label>
                          <input type="text" value={data.identitas.kepsek} onChange={e => updateIdentitas('kepsek', e.target.value)} className="w-full p-2 bg-slate-50 border border-slate-200 rounded focus:ring-2 focus:ring-indigo-500 outline-none" />
                        </div>
                        <div>
                          <label className="block text-xs font-semibold text-slate-600 mb-1">NIP Kepala Sekolah</label>
                          <input type="text" value={data.identitas.nipKepsek || ''} onChange={e => updateIdentitas('nipKepsek', e.target.value)} className="w-full p-2 bg-slate-50 border border-slate-200 rounded focus:ring-2 focus:ring-indigo-500 outline-none" />
                        </div>
                    </div>
                 </div>

                 <div>
                    <h3 className="font-bold text-slate-800 mb-3 border-b pb-2">Daftar Guru (CSV)</h3>
                    <p className="text-xs text-slate-500 mb-3">Format: NIP,Nama Lengkap</p>
                    <textarea 
                      rows={5}
                      className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded font-mono text-xs focus:ring-2 focus:ring-indigo-500 outline-none resize-none"
                      value={(data.pengaturan.guruList || []).map(g => `${g.nip},${g.nama}`).join('\n')}
                      onChange={(e) => {
                        const lines = e.target.value.split('\n');
                        const newGuruList = lines.map(line => {
                          const [nip, ...namaParts] = line.split(',');
                          return { nip: nip?.trim() || '', nama: namaParts.join(',').replace(/"/g, '').trim() || '' };
                        }).filter(g => g.nama !== '');
                        updatePengaturan('guruList', newGuruList);
                      }}
                    ></textarea>
                 </div>

                 <div>
                    <h3 className="font-bold text-slate-800 mb-3 border-b pb-2">Rotasi API Gemini (Lokal Pool)</h3>
                    <p className="text-xs text-slate-500 mb-3">Masing-masing kunci API harus dipisahkan dengan baris baru.</p>
                    
                    <div className="space-y-3">
                      <div className="mt-4">
                        <label className="block text-xs font-semibold text-slate-600 mb-1">Daftar Pool API (Satu baris per API Key)</label>
                        <textarea 
                          rows={8}
                          value={customApiKeys}
                          onChange={(e) => setCustomApiKeys(e.target.value)}
                          className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded font-mono text-xs focus:ring-2 focus:ring-indigo-500 outline-none resize-none"
                        ></textarea>
                      </div>
                    </div>
                 </div>
              </div>
            </div>

            <div className="p-5 border-t border-slate-200 bg-slate-50 flex justify-end">
              <button 
                onClick={() => {
                  const keys = customApiKeys.split('\n').map(k => k.trim()).filter(k => k);
                  if (keys.length > 0) {
                    setApiKeys(keys);
                  }
                  setIsSettingsOpen(false);
                }} 
                className="bg-indigo-600 hover:bg-indigo-700 text-white px-6 py-2.5 rounded-lg font-medium"
              >
                Simpan & Tutup
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Global CSS for Printing via styles */}
      <style>{`
        @media print {
          @page { size: A4 portrait; margin: 1.5cm; }
          body { background: white !important; font-size: 11pt; color: #000; }
          /* Ensure breaks don't happen awkwardly inside syntax blocks or cards */
          h3, h4 { page-break-after: avoid; }
          p, li { page-break-inside: avoid; }
          table { page-break-inside: avoid; border-collapse: collapse; width: 100%; }
          th, td { border: 1px solid #ddd; padding: 6px; }
          .prose { max-width: none !important; }
        }
      `}</style>
    </div>
  );
}

