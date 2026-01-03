
import React, { useState, useCallback, useRef } from 'react';
import { 
  AppStatus, 
  DocumentState, 
  ProcessingLog 
} from './types';
import { Button } from './components/Button';
import { 
  extractTextFromDocx, 
  extractTextFromPdf, 
  generatePdf, 
  generateDocx 
} from './services/documentService';
import { refineDocumentContent } from './services/geminiService';

const App: React.FC = () => {
  const [status, setStatus] = useState<AppStatus>(AppStatus.IDLE);
  const [mode, setMode] = useState<'word2pdf' | 'pdf2word'>('word2pdf');
  const [doc, setDoc] = useState<DocumentState>({ file: null, content: '', name: '', type: '' });
  const [logs, setLogs] = useState<ProcessingLog[]>([]);
  const [progress, setProgress] = useState(0);
  const [refinedContent, setRefinedContent] = useState<string>('');
  const [activeModal, setActiveModal] = useState<'none' | 'guide' | 'about'>('none');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const addLog = (message: string, currentProgress: number) => {
    const newLog: ProcessingLog = {
      id: Math.random().toString(36).substr(2, 9),
      timestamp: new Date(),
      message,
      progress: currentProgress
    };
    setLogs(prev => [newLog, ...prev]);
    setProgress(currentProgress);
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setStatus(AppStatus.UPLOADING);
    addLog(`Langkah 2: Menganalisis file: ${file.name}...`, 10);

    const isPdf = file.name.toLowerCase().endsWith('.pdf');
    const isDocx = file.name.toLowerCase().endsWith('.docx');

    if (mode === 'word2pdf' && !isDocx) {
      addLog("Kesalahan: Mode Word ke PDF memerlukan file .docx", 0);
      setStatus(AppStatus.ERROR);
      return;
    }
    if (mode === 'pdf2word' && !isPdf) {
      addLog("Kesalahan: Mode PDF ke Word memerlukan file .pdf", 0);
      setStatus(AppStatus.ERROR);
      return;
    }
    
    try {
      let content = '';
      if (isPdf) {
        content = await extractTextFromPdf(file);
      } else if (isDocx) {
        content = await extractTextFromDocx(file);
      }

      setDoc({ file, content, name: file.name, type: isPdf ? 'pdf' : 'docx' });
      addLog(`Membaca file ${isPdf ? 'PDF' : 'Word'}... Berhasil.`, 40);
      setStatus(AppStatus.IDLE);
    } catch (error: any) {
      addLog(`Gagal membaca file: ${error.message}`, 0);
      setStatus(AppStatus.ERROR);
    }
  };

  const startConversion = async () => {
    if (!doc.content) return;
    
    setStatus(AppStatus.PROCESSING);
    addLog(`Menginisialisasi AI Refinement & Arabic Reshaping engine...`, 50);
    
    try {
      addLog(`Memproses paragraf dan logika Bidi...`, 75);
      const refined = await refineDocumentContent(doc.content, mode);
      
      setRefinedContent(refined);
      addLog(`Halaman diproses - Sukses menerapkan rekonstruksi teks.`, 95);
      addLog(`Konversi Selesai! File siap diunduh.`, 100);
      setStatus(AppStatus.COMPLETED);
    } catch (error: any) {
      addLog(`Gagal konversi: ${error.message}`, 0);
      setStatus(AppStatus.ERROR);
    }
  };

  const handleExport = async (targetFormat: 'pdf' | 'docx') => {
    const targetContent = refinedContent || doc.content;
    const name = `DocSwap_${doc.name}`;
    
    addLog(`Menyimpan file ${targetFormat.toUpperCase()}...`, 100);
    
    if (targetFormat === 'pdf') {
      await generatePdf(targetContent, name);
    } else {
      await generateDocx(targetContent, name);
    }
  };

  const reset = () => {
    setDoc({ file: null, content: '', name: '', type: '' });
    setRefinedContent('');
    setStatus(AppStatus.IDLE);
    setLogs([]);
    setProgress(0);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      {/* Navigation Menu (Simulating Python MenuBar) */}
      <nav className="bg-white border-b border-slate-200 px-6 py-3 flex justify-between items-center sticky top-0 z-40 shadow-sm">
        <div className="flex items-center gap-2">
          <div className="bg-indigo-600 p-1.5 rounded-lg text-white">
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 7h12m0 0l-4-4m4 4l-4 4m0 6H4m0 0l4 4m-4-4l4-4" />
            </svg>
          </div>
          <span className="font-bold text-slate-800 tracking-tight">DocSwap Pro</span>
        </div>
        <div className="flex gap-4">
          <button 
            onClick={() => setActiveModal('guide')}
            className="text-sm font-medium text-slate-600 hover:text-indigo-600 flex items-center gap-1.5 transition-colors"
          >
            📖 Panduan
          </button>
          <button 
            onClick={() => setActiveModal('about')}
            className="text-sm font-medium text-slate-600 hover:text-indigo-600 flex items-center gap-1.5 transition-colors"
          >
            ℹ️ Tentang
          </button>
        </div>
      </nav>

      <main className="flex-1 max-w-6xl mx-auto px-4 py-8 w-full">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Left Column: Configuration */}
          <div className="lg:col-span-5 space-y-6">
            {/* Step 1: Mode Selection */}
            <div className="glass p-6 rounded-2xl shadow-xl">
              <h2 className="text-xs font-bold text-indigo-600 uppercase tracking-wider mb-4 flex items-center gap-2">
                <span className="bg-indigo-100 text-indigo-600 w-5 h-5 rounded-full flex items-center justify-center text-[10px]">1</span>
                Langkah 1: Pilih Mode
              </h2>
              <div className="grid grid-cols-2 gap-3">
                <button 
                  onClick={() => { setMode('word2pdf'); reset(); }}
                  className={`p-4 rounded-xl border-2 transition-all text-sm font-semibold flex flex-col items-center gap-2 ${mode === 'word2pdf' ? 'border-indigo-600 bg-indigo-50 text-indigo-700 shadow-inner' : 'border-slate-100 bg-white text-slate-500 hover:border-slate-200'}`}
                >
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M7 21h10a2 2 0 002-2V9.414a1 1 0 00-.293-.707l-5.414-5.414A1 1 0 0012.586 3H7a2 2 0 00-2 2v14a2 2 0 002 2z" />
                  </svg>
                  Word ke PDF
                </button>
                <button 
                  onClick={() => { setMode('pdf2word'); reset(); }}
                  className={`p-4 rounded-xl border-2 transition-all text-sm font-semibold flex flex-col items-center gap-2 ${mode === 'pdf2word' ? 'border-indigo-600 bg-indigo-50 text-indigo-700 shadow-inner' : 'border-slate-100 bg-white text-slate-500 hover:border-slate-200'}`}
                >
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                  </svg>
                  PDF ke Word
                </button>
              </div>
            </div>

            {/* Step 2: Upload */}
            <div className="glass p-6 rounded-2xl shadow-xl">
              <h2 className="text-xs font-bold text-indigo-600 uppercase tracking-wider mb-4 flex items-center gap-2">
                <span className="bg-indigo-100 text-indigo-600 w-5 h-5 rounded-full flex items-center justify-center text-[10px]">2</span>
                Langkah 2: Upload File
              </h2>
              {!doc.file ? (
                <div 
                  className="border-2 border-dashed border-slate-200 rounded-xl p-10 text-center hover:border-indigo-400 transition-all cursor-pointer group bg-white/50 hover:bg-white"
                  onClick={() => fileInputRef.current?.click()}
                >
                  <input 
                    type="file" 
                    ref={fileInputRef}
                    onChange={handleFileChange}
                    accept={mode === 'word2pdf' ? '.docx' : '.pdf'}
                    className="hidden"
                  />
                  <div className="bg-slate-100 w-14 h-14 rounded-full flex items-center justify-center mx-auto mb-4 group-hover:scale-110 transition-transform duration-300">
                    <svg className="w-7 h-7 text-slate-400 group-hover:text-indigo-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4v16m8-8H4" />
                    </svg>
                  </div>
                  <p className="text-slate-700 text-sm font-semibold mb-1">Cari File {mode === 'word2pdf' ? '.docx' : '.pdf'}...</p>
                  <p className="text-slate-400 text-xs">Klik untuk memilih file lokal Anda</p>
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="flex items-center p-4 bg-white rounded-xl border border-slate-100 shadow-sm">
                    <div className={`p-2.5 rounded-lg text-white mr-4 ${doc.type === 'pdf' ? 'bg-rose-500' : 'bg-blue-500'}`}>
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                      </svg>
                    </div>
                    <div className="flex-1 overflow-hidden">
                      <p className="font-bold text-slate-800 text-sm truncate">{doc.name}</p>
                      <p className="text-xs text-green-600 font-medium flex items-center gap-1">
                        <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" /></svg>
                        Siap Konversi
                      </p>
                    </div>
                    <button onClick={reset} className="text-slate-300 hover:text-rose-500 transition-colors p-1">
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
                      </svg>
                    </button>
                  </div>

                  <Button 
                    onClick={startConversion} 
                    isLoading={status === AppStatus.PROCESSING}
                    className="w-full py-4 text-lg shadow-indigo-200 shadow-lg hover:translate-y-[-1px] active:translate-y-[1px]"
                  >
                    CONVERT SEKARANG 🚀
                  </Button>
                </div>
              )}
            </div>

            {/* Progress & Log */}
            <div className="glass p-6 rounded-2xl shadow-xl">
              <h2 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-4">Status Engine</h2>
              <div className="mb-4">
                <div className="w-full bg-slate-100 rounded-full h-2 overflow-hidden shadow-inner">
                  <div 
                    className="bg-green-500 h-full transition-all duration-700 ease-out"
                    style={{ width: `${progress}%` }}
                  ></div>
                </div>
              </div>
              <div className="space-y-2 max-h-32 overflow-y-auto text-[10px] font-mono scrollbar-hide">
                {logs.length === 0 && <p className="text-slate-300 italic">Sistem stand-by...</p>}
                {logs.map(log => (
                  <div key={log.id} className="flex gap-2 text-slate-500 border-l-2 border-slate-200 pl-2 py-0.5">
                    <span className="text-indigo-400 font-bold shrink-0">[{log.progress}%]</span>
                    <span className={log.message.includes('Kesalahan') ? 'text-rose-500' : 'text-slate-600'}>{log.message}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Right Column: Preview */}
          <div className="lg:col-span-7">
            <div className="glass rounded-2xl shadow-2xl h-full flex flex-col min-h-[600px] overflow-hidden border border-white">
              <div className="p-6 bg-white/80 border-b border-slate-100 flex items-center justify-between backdrop-blur-md">
                <div>
                  <h2 className="text-lg font-bold text-slate-800">Intelligence Preview</h2>
                  <p className="text-xs text-slate-400">Analisis struktur dan rekonstruksi Bidi</p>
                </div>
                <div className="flex gap-2">
                  {status === AppStatus.COMPLETED && (
                    <div className="flex gap-2 animate-in fade-in zoom-in duration-300">
                      <Button variant="secondary" onClick={() => handleExport(mode === 'word2pdf' ? 'pdf' : 'docx')} className="py-2 px-5 text-sm">
                        Unduh Hasil
                      </Button>
                    </div>
                  )}
                </div>
              </div>
              
              <div className="flex-1 p-6 overflow-y-auto bg-slate-50/20">
                {!doc.content ? (
                  <div className="h-full flex flex-col items-center justify-center text-slate-300 text-center p-12 animate-pulse">
                    <div className="w-20 h-20 bg-slate-100/50 rounded-full flex items-center justify-center mb-6 border-2 border-slate-100 border-dashed">
                      <svg className="w-10 h-10" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M7 21h10a2 2 0 002-2V9.414a1 1 0 00-.293-.707l-5.414-5.414A1 1 0 0012.586 3H7a2 2 0 00-2 2v14a2 2 0 002 2z" />
                      </svg>
                    </div>
                    <h3 className="text-slate-400 font-bold mb-2">Belum Ada Dokumen</h3>
                    <p className="text-xs max-w-xs leading-relaxed">Pilih file untuk melihat ekstraksi teks mentah dan hasil perbaikan cerdas DocSwap.</p>
                  </div>
                ) : (
                  <div className="space-y-6">
                    {/* Raw Panel */}
                    <div className="bg-white/80 p-6 rounded-xl border border-slate-100 shadow-sm relative overflow-hidden backdrop-blur-sm">
                      <div className="absolute top-0 right-0 px-2.5 py-1 bg-slate-100 text-[9px] font-black text-slate-400 rounded-bl-lg tracking-widest uppercase">
                        Raw Extraction
                      </div>
                      <pre className="whitespace-pre-wrap font-sans text-[11px] text-slate-500 leading-relaxed max-h-[200px] overflow-y-auto pr-2 custom-scrollbar">
                        {doc.content}
                      </pre>
                    </div>

                    {/* Refined Panel */}
                    {refinedContent && (
                      <div className="bg-white p-8 rounded-xl border-t-4 border-indigo-500 shadow-2xl relative overflow-hidden animate-in fade-in slide-in-from-bottom-6 duration-700">
                        <div className="absolute top-0 right-0 px-2.5 py-1 bg-indigo-500 text-[9px] font-black text-white rounded-bl-lg tracking-widest uppercase shadow-sm">
                          Intelligence Result
                        </div>
                        <div className="prose prose-slate max-w-none">
                          <p className="whitespace-pre-wrap font-sans text-slate-800 text-sm leading-relaxed" dir="auto">
                            {refinedContent}
                          </p>
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Developer Info */}
        <footer className="mt-12 text-center">
          <div className="h-px bg-slate-200 w-16 mx-auto mb-6"></div>
          <p className="text-xs font-bold text-slate-600 mb-0.5">Developed by Liyas Syarifudin, M.Pd.</p>
          <p className="text-[10px] text-slate-400 tracking-widest uppercase">DocSwap Pro v2.0 - 2026</p>
        </footer>
      </main>

      {/* Modals */}
      {activeModal !== 'none' && (
        <div 
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-200"
          onClick={() => setActiveModal('none')}
        >
          <div 
            className="bg-white rounded-2xl shadow-2xl max-w-lg w-full p-8 relative animate-in slide-in-from-bottom-4 duration-300"
            onClick={(e) => e.stopPropagation()}
          >
            <button 
              onClick={() => setActiveModal('none')}
              className="absolute top-4 right-4 text-slate-300 hover:text-slate-600 p-2"
            >
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>

            {activeModal === 'guide' ? (
              <div>
                <h3 className="text-2xl font-bold text-slate-800 mb-6 flex items-center gap-2">
                  📖 Cara Menggunakan
                </h3>
                <div className="space-y-4">
                  {[
                    "Pilih Mode konversi yang diinginkan (Word ke PDF atau sebaliknya).",
                    "Upload file yang sesuai dengan mode yang dipilih.",
                    "Tunggu proses analisis teks dan struktur dokumen.",
                    "Tekan tombol 'Convert Sekarang' untuk menjalankan AI Refinement.",
                    "Setelah progress mencapai 100%, unduh hasil dokumen Anda."
                  ].map((step, i) => (
                    <div key={i} className="flex gap-4 items-start">
                      <span className="bg-indigo-600 text-white w-6 h-6 rounded-full flex items-center justify-center text-xs shrink-0 font-bold">{i+1}</span>
                      <p className="text-slate-600 text-sm leading-relaxed">{step}</p>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <div className="text-center">
                <div className="bg-indigo-100 w-20 h-20 rounded-3xl flex items-center justify-center mx-auto mb-6 text-indigo-600">
                  <svg className="w-10 h-10" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                </div>
                <h3 className="text-2xl font-bold text-slate-800 mb-2">DocSwap Pro v2.0</h3>
                <p className="text-slate-500 mb-8 text-sm italic italic">"Advanced Document Transformation with Native Intelligence"</p>
                
                <div className="bg-slate-50 p-6 rounded-xl text-left border border-slate-100">
                  <p className="text-xs text-slate-400 font-bold uppercase tracking-widest mb-2">Informasi Pengembang</p>
                  <p className="text-sm font-bold text-slate-800 mb-1">Liyas Syarifudin, M.Pd.</p>
                  <p className="text-xs text-slate-500 leading-relaxed mb-4">Pakar Pendidikan & Teknologi Konversi Dokumen. Fokus pada dukungan multilingual (Arabic/Bidi) dan struktur dokumen cerdas.</p>
                  <div className="flex justify-between items-center text-[10px] text-slate-400 font-mono">
                    <span>Build: 2026.10.15</span>
                    <span>License: Pro License</span>
                  </div>
                </div>
              </div>
            )}

            <div className="mt-8 flex justify-end">
              <Button onClick={() => setActiveModal('none')} variant="secondary" className="px-8">
                Tutup
              </Button>
            </div>
          </div>
        </div>
      )}

      <style>{`
        .custom-scrollbar::-webkit-scrollbar {
          width: 4px;
        }
        .custom-scrollbar::-webkit-scrollbar-track {
          background: #f1f5f9;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb {
          background: #cbd5e1;
          border-radius: 10px;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover {
          background: #94a3b8;
        }
      `}</style>
    </div>
  );
};

export default App;
