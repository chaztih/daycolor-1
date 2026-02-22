/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Palette, 
  Camera, 
  History, 
  Heart, 
  RefreshCw, 
  Plus, 
  Trash2, 
  ChevronLeft,
  Share2,
  Check,
  X,
  Coffee,
  Smartphone
} from 'lucide-react';

// --- Types ---

interface ColorPalette {
  id: string;
  colors: string[];
  name: string;
  timestamp: number;
}

interface RecordEntry {
  id: string;
  paletteId: string;
  colors: string[];
  photo: string | null;
  note: string;
  timestamp: number;
}

// --- Utilities ---

const generateRandomColor = () => {
  const h = Math.floor(Math.random() * 360);
  const s = Math.floor(Math.random() * 30) + 40; // 40-70%
  const l = Math.floor(Math.random() * 30) + 50; // 50-80%
  return `hsl(${h}, ${s}%, ${l}%)`;
};

const generatePalette = (): ColorPalette => {
  const baseH = Math.floor(Math.random() * 360);
  const colors = [
    `hsl(${baseH}, 60%, 60%)`,
    `hsl(${(baseH + 30) % 360}, 50%, 70%)`,
    `hsl(${(baseH + 60) % 360}, 40%, 80%)`,
    `hsl(${(baseH - 30 + 360) % 360}, 50%, 50%)`,
    `hsl(${(baseH + 180) % 360}, 30%, 40%)`,
  ];
  
  return {
    id: Math.random().toString(36).substr(2, 9),
    colors,
    name: `色彩組合 #${Math.floor(Math.random() * 1000)}`,
    timestamp: Date.now(),
  };
};

// --- Components ---

export default function App() {
  const [view, setView] = useState<'draw' | 'records' | 'donate'>('draw');
  const [currentPalette, setCurrentPalette] = useState<ColorPalette | null>(null);
  const [records, setRecords] = useState<RecordEntry[]>([]);
  const [isRecording, setIsRecording] = useState(false);
  const [tempPhoto, setTempPhoto] = useState<string | null>(null);
  const [tempNote, setTempNote] = useState('');
  
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  // Load records
  useEffect(() => {
    const saved = localStorage.getItem('color_records');
    if (saved) {
      try {
        setRecords(JSON.parse(saved));
      } catch (e) {
        console.error("Failed to parse records", e);
      }
    }
  }, []);

  // Save records
  useEffect(() => {
    localStorage.setItem('color_records', JSON.stringify(records));
  }, [records]);

  const handleDraw = () => {
    setCurrentPalette(generatePalette());
    setIsRecording(false);
    setTempPhoto(null);
    setTempNote('');
  };

  const startCamera = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
    } catch (err) {
      alert("無法開啟相機，請檢查權限。");
    }
  };

  const stopCamera = () => {
    if (videoRef.current && videoRef.current.srcObject) {
      const stream = videoRef.current.srcObject as MediaStream;
      stream.getTracks().forEach(track => track.stop());
    }
  };

  const capturePhoto = () => {
    if (videoRef.current && canvasRef.current) {
      const video = videoRef.current;
      const canvas = canvasRef.current;
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        setTempPhoto(canvas.toDataURL('image/jpeg'));
        stopCamera();
      }
    }
  };

  const saveRecord = () => {
    if (!currentPalette) return;
    
    const newRecord: RecordEntry = {
      id: Math.random().toString(36).substr(2, 9),
      paletteId: currentPalette.id,
      colors: currentPalette.colors,
      photo: tempPhoto,
      note: tempNote,
      timestamp: Date.now(),
    };
    
    setRecords([newRecord, ...records]);
    setIsRecording(false);
    setView('records');
  };

  const deleteRecord = (id: string) => {
    setRecords(records.filter(r => r.id !== id));
  };

  return (
    <div className="min-h-screen bg-[#FDFCFB] text-[#2D2926] font-sans selection:bg-orange-100">
      {/* Navigation */}
      <nav className="fixed bottom-0 left-0 right-0 bg-white/80 backdrop-blur-md border-t border-black/5 z-50 px-6 py-3 flex justify-around items-center">
        <button 
          onClick={() => setView('draw')}
          className={`flex flex-col items-center gap-1 transition-colors ${view === 'draw' ? 'text-orange-600' : 'text-stone-400'}`}
        >
          <Palette size={24} />
          <span className="text-[10px] font-medium uppercase tracking-wider">抽籤</span>
        </button>
        <button 
          onClick={() => setView('records')}
          className={`flex flex-col items-center gap-1 transition-colors ${view === 'records' ? 'text-orange-600' : 'text-stone-400'}`}
        >
          <History size={24} />
          <span className="text-[10px] font-medium uppercase tracking-wider">紀錄</span>
        </button>
        <button 
          onClick={() => setView('donate')}
          className={`flex flex-col items-center gap-1 transition-colors ${view === 'donate' ? 'text-orange-600' : 'text-stone-400'}`}
        >
          <Heart size={24} />
          <span className="text-[10px] font-medium uppercase tracking-wider">贊助</span>
        </button>
      </nav>

      <main className="pb-24 pt-8 px-6 max-w-md mx-auto">
        <AnimatePresence mode="wait">
          {view === 'draw' && (
            <motion.div 
              key="draw"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="space-y-8"
            >
              <header className="text-center space-y-2">
                <h1 className="text-3xl font-serif italic tracking-tight">今日色彩</h1>
                <p className="text-stone-400 text-sm">點擊按鈕抽取今日的幸運調色盤</p>
              </header>

              <div className="relative aspect-square bg-white rounded-[2rem] shadow-2xl shadow-stone-200 overflow-hidden border border-stone-100 flex items-center justify-center">
                {!currentPalette ? (
                  <motion.button
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    onClick={handleDraw}
                    className="w-32 h-32 rounded-full bg-orange-500 text-white flex items-center justify-center shadow-lg shadow-orange-200 group"
                  >
                    <RefreshCw size={40} className="group-hover:rotate-180 transition-transform duration-500" />
                  </motion.button>
                ) : (
                  <div className="w-full h-full flex flex-col">
                    {currentPalette.colors.map((color, i) => (
                      <motion.div 
                        key={i}
                        initial={{ x: -100 }}
                        animate={{ x: 0 }}
                        transition={{ delay: i * 0.1 }}
                        className="flex-1 w-full flex items-center justify-end px-6 group cursor-pointer"
                        style={{ backgroundColor: color }}
                        onClick={() => navigator.clipboard.writeText(color)}
                      >
                        <span className="text-white/40 text-[10px] font-mono opacity-0 group-hover:opacity-100 transition-opacity">
                          {color}
                        </span>
                      </motion.div>
                    ))}
                  </div>
                )}
              </div>

              {currentPalette && (
                <div className="flex flex-col gap-4">
                  <div className="flex gap-3">
                    <button 
                      onClick={handleDraw}
                      className="flex-1 py-4 bg-stone-100 rounded-2xl font-medium flex items-center justify-center gap-2 hover:bg-stone-200 transition-colors"
                    >
                      <RefreshCw size={18} />
                      重新抽取
                    </button>
                    <button 
                      onClick={() => {
                        setIsRecording(true);
                        startCamera();
                      }}
                      className="flex-1 py-4 bg-orange-500 text-white rounded-2xl font-medium flex items-center justify-center gap-2 shadow-lg shadow-orange-100 hover:bg-orange-600 transition-colors"
                    >
                      <Camera size={18} />
                      記錄瞬間
                    </button>
                  </div>
                </div>
              )}
            </motion.div>
          )}

          {view === 'records' && (
            <motion.div 
              key="records"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="space-y-6"
            >
              <header className="flex justify-between items-end">
                <div>
                  <h1 className="text-3xl font-serif italic tracking-tight">色彩紀錄</h1>
                  <p className="text-stone-400 text-sm">你捕捉到的生活色彩</p>
                </div>
              </header>

              <div className="space-y-6">
                {records.length === 0 ? (
                  <div className="py-20 text-center space-y-4">
                    <div className="w-16 h-16 bg-stone-50 rounded-full flex items-center justify-center mx-auto text-stone-300">
                      <Plus size={32} />
                    </div>
                    <p className="text-stone-400 text-sm">尚無紀錄，快去抽一個顏色吧！</p>
                  </div>
                ) : (
                  records.map((record) => (
                    <motion.div 
                      layout
                      key={record.id}
                      className="bg-white rounded-3xl overflow-hidden border border-stone-100 shadow-sm group"
                    >
                      {record.photo && (
                        <div className="aspect-video w-full overflow-hidden">
                          <img src={record.photo} alt="Record" className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700" />
                        </div>
                      )}
                      <div className="p-5 space-y-4">
                        <div className="flex gap-1 h-2 rounded-full overflow-hidden">
                          {record.colors.map((c, i) => (
                            <div key={i} className="flex-1" style={{ backgroundColor: c }} />
                          ))}
                        </div>
                        <div className="flex justify-between items-start">
                          <div className="space-y-1">
                            <p className="text-xs text-stone-400 font-mono">
                              {new Date(record.timestamp).toLocaleDateString('zh-TW', { year: 'numeric', month: 'long', day: 'numeric' })}
                            </p>
                            <p className="text-sm leading-relaxed text-stone-600">{record.note || '無備註'}</p>
                          </div>
                          <button 
                            onClick={() => deleteRecord(record.id)}
                            className="p-2 text-stone-300 hover:text-red-400 transition-colors"
                          >
                            <Trash2 size={18} />
                          </button>
                        </div>
                      </div>
                    </motion.div>
                  ))
                )}
              </div>
            </motion.div>
          )}

          {view === 'donate' && (
            <motion.div 
              key="donate"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="space-y-8"
            >
              <header className="text-center space-y-2">
                <div className="w-20 h-20 bg-orange-50 rounded-full flex items-center justify-center mx-auto text-orange-500 mb-4">
                  <Heart size={40} fill="currentColor" className="opacity-20" />
                </div>
                <h1 className="text-3xl font-serif italic tracking-tight">支持創作者</h1>
                <p className="text-stone-400 text-sm">如果你喜歡這個小工具，歡迎贊助一杯咖啡</p>
              </header>

              <div className="space-y-4">
                <div className="bg-white p-6 rounded-3xl border border-stone-100 shadow-sm space-y-6">
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 bg-blue-50 rounded-xl flex items-center justify-center text-blue-500">
                      <Smartphone size={24} />
                    </div>
                    <div>
                      <p className="font-medium">Google Play 贊助</p>
                      <p className="text-xs text-stone-400">透過 Google Play 商店支持</p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-3">
                    {[
                      { label: '小額贊助', price: 'NT$ 30', icon: <Coffee size={16} /> },
                      { label: '中額贊助', price: 'NT$ 150', icon: <Heart size={16} /> },
                      { label: '大額贊助', price: 'NT$ 300', icon: <Share2 size={16} /> },
                    ].map((item, i) => (
                      <button 
                        key={i}
                        onClick={() => alert(`即將前往 Google Play 支付 ${item.price} (模擬)`)}
                        className="flex items-center justify-between p-4 rounded-2xl border border-stone-100 hover:border-orange-200 hover:bg-orange-50/30 transition-all group"
                      >
                        <div className="flex items-center gap-3">
                          <span className="text-stone-400 group-hover:text-orange-500 transition-colors">{item.icon}</span>
                          <span className="text-sm font-medium">{item.label}</span>
                        </div>
                        <span className="text-sm font-mono text-stone-500">{item.price}</span>
                      </button>
                    ))}
                  </div>
                </div>

                <p className="text-[10px] text-center text-stone-400 px-8">
                  贊助將用於支付伺服器維護與新功能開發。感謝您的支持！
                </p>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      {/* Record Modal / Camera Overlay */}
      <AnimatePresence>
        {isRecording && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black z-[60] flex flex-col"
          >
            <div className="flex justify-between items-center p-6 text-white z-10">
              <button onClick={() => {
                stopCamera();
                setIsRecording(false);
              }}>
                <X size={24} />
              </button>
              <span className="text-sm font-medium tracking-widest uppercase">記錄瞬間</span>
              <div className="w-6" />
            </div>

            <div className="flex-1 relative flex items-center justify-center overflow-hidden">
              {!tempPhoto ? (
                <>
                  <video 
                    ref={videoRef} 
                    autoPlay 
                    playsInline 
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute inset-0 border-[40px] border-black/20 pointer-events-none" />
                  <div className="absolute bottom-12 left-0 right-0 flex justify-center">
                    <button 
                      onClick={capturePhoto}
                      className="w-20 h-20 rounded-full border-4 border-white flex items-center justify-center"
                    >
                      <div className="w-16 h-16 rounded-full bg-white" />
                    </button>
                  </div>
                </>
              ) : (
                <div className="w-full h-full flex flex-col bg-[#FDFCFB]">
                  <div className="aspect-video w-full overflow-hidden">
                    <img src={tempPhoto} alt="Captured" className="w-full h-full object-cover" />
                  </div>
                  <div className="flex-1 p-8 space-y-6">
                    <div className="space-y-2">
                      <label className="text-[10px] uppercase tracking-widest font-bold text-stone-400">今日色彩</label>
                      <div className="flex gap-1 h-4 rounded-full overflow-hidden">
                        {currentPalette?.colors.map((c, i) => (
                          <div key={i} className="flex-1" style={{ backgroundColor: c }} />
                        ))}
                      </div>
                    </div>
                    <div className="space-y-2">
                      <label className="text-[10px] uppercase tracking-widest font-bold text-stone-400">心情備註</label>
                      <textarea 
                        value={tempNote}
                        onChange={(e) => setTempNote(e.target.value)}
                        placeholder="寫下此刻的想法..."
                        className="w-full h-32 bg-stone-50 border-none rounded-2xl p-4 text-sm focus:ring-2 focus:ring-orange-100 resize-none"
                      />
                    </div>
                    <button 
                      onClick={saveRecord}
                      className="w-full py-4 bg-orange-500 text-white rounded-2xl font-medium shadow-lg shadow-orange-100"
                    >
                      儲存紀錄
                    </button>
                    <button 
                      onClick={() => {
                        setTempPhoto(null);
                        startCamera();
                      }}
                      className="w-full py-4 text-stone-400 text-sm font-medium"
                    >
                      重新拍攝
                    </button>
                  </div>
                </div>
              )}
            </div>
            <canvas ref={canvasRef} className="hidden" />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
