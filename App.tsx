
import React, { useState, useEffect, useMemo, useRef } from 'react';
import { PetReport, PetStatus, ViewState, MatchResult, UserProfile } from './types';
import { analyzePetImage, findPotentialMatches, getFriendlyLocation } from './services/geminiService';
import { Navbar } from './components/Navbar';
import { PetCard } from './components/PetCard';
import { MatchOverlay } from './components/MatchOverlay';
import { ReportForm } from './components/ReportForm';
import { BugReportForm } from './components/BugReportForm';

const USER_ID_KEY = 'petfound_user_id';
const USER_PROFILE_KEY = 'petfound_user_profile';
const APP_VERSION = '1.9.2';

type PetCategory = 'ALL' | 'DOG' | 'CAT' | 'OTHER';
type SortOption = 'NEWEST' | 'NEAREST' | 'CONFIDENCE';

const calculateDistance = (lat1: number, lon1: number, lat2: number, lon2: number) => {
  const R = 6371; 
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLon = (lon2 - lon1) * Math.PI / 180;
  const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
    Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
};

const INITIAL_REPORTS: PetReport[] = [
  {
    id: '1',
    creatorId: 'system-gen-1',
    status: PetStatus.LOST,
    petType: 'dog',
    breed: 'Golden Retriever',
    color: 'Light Gold',
    furPattern: 'Solid',
    confidenceScore: 98,
    description: 'Lost near Central Park. Friendly, wearing a blue collar.',
    contactName: 'Sarah J.',
    contactPhone: '555-0101',
    location: 'Central Park West & 72nd St',
    cityLocation: 'Manhattan, NY',
    lat: 40.785091,
    lng: -73.968285,
    imageUrl: 'https://images.unsplash.com/photo-1552053831-71594a27632d?auto=format&fit=crop&w=600&h=600',
    createdAt: Date.now() - 86400000 * 2,
    aiFeatures: 'Golden Retriever, floppy ears, thick cream coat, unique dark spot on left rear flank.'
  },
  {
    id: '2',
    creatorId: 'system-gen-2',
    status: PetStatus.FOUND,
    petType: 'cat',
    breed: 'Siamese Mixed',
    color: 'Cream/Brown',
    furPattern: 'Pointed',
    confidenceScore: 85,
    description: 'Found wandering near the station. Very vocal and friendly.',
    contactName: 'Mike R.',
    contactPhone: '555-0202',
    location: 'Grand Central Terminal',
    cityLocation: 'Manhattan, NY',
    lat: 40.7527,
    lng: -73.9772,
    imageUrl: 'https://images.unsplash.com/photo-1513245543132-31f507417b26?auto=format&fit=crop&w=600&h=600',
    createdAt: Date.now() - 86400000 * 1,
    aiFeatures: 'Siamese mix, blue eyes, dark points on ears and tail, white socks on front left paw.'
  }
];

export default function App() {
  const [view, setView] = useState<ViewState>('HOME');
  const [reports, setReports] = useState<PetReport[]>(INITIAL_REPORTS);
  const [isUploading, setIsUploading] = useState(false);
  const [isScanning, setIsScanning] = useState(false);
  const [currentMatchSuggestions, setCurrentMatchSuggestions] = useState<MatchResult[]>([]);
  const [activeScanningReportId, setActiveScanningReportId] = useState<string | null>(null);
  const [selectedPet, setSelectedPet] = useState<PetReport | null>(null);
  const [editingReport, setEditingReport] = useState<PetReport | null>(null);
  const [userCoords, setUserCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [homeFilter, setHomeFilter] = useState<'ALL' | 'NEARBY' | 'ADOPT' | 'MY_REPORTS'>('ALL');
  const [categoryFilter, setCategoryFilter] = useState<PetCategory>('ALL');
  const [sortBy, setSortBy] = useState<SortOption>('NEWEST');
  const [searchQuery, setSearchQuery] = useState('');
  const [userId, setUserId] = useState<string>('');
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [tempAvatar, setTempAvatar] = useState<string | null>(null);
  const [toast, setToast] = useState<{ message: string, type: 'success' | 'error' | 'info' } | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    let id = localStorage.getItem(USER_ID_KEY);
    if (!id) {
      id = 'user_' + Math.random().toString(36).substr(2, 9);
      localStorage.setItem(USER_ID_KEY, id);
    }
    setUserId(id);
    const savedProfile = localStorage.getItem(USER_PROFILE_KEY);
    if (savedProfile) {
      const parsed = JSON.parse(savedProfile);
      setUserProfile(parsed);
      setTempAvatar(parsed.avatarUrl || null);
    }
    
    if ("geolocation" in navigator) {
      navigator.geolocation.getCurrentPosition(
        (pos) => setUserCoords({ lat: pos.coords.latitude, lng: pos.coords.longitude }),
        (err) => console.warn(err)
      );
    }
  }, []);

  const showToast = (message: string, type: 'success' | 'error' | 'info' = 'info') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };

  const handleMarkAsReunited = (targetId: string) => {
    const idsToUpdate = [targetId];
    if (activeScanningReportId) {
      idsToUpdate.push(activeScanningReportId);
    }

    setReports(prev => prev.map(r => idsToUpdate.includes(r.id) ? { ...r, status: PetStatus.REUNITED } : r));
    
    if (selectedPet && idsToUpdate.includes(selectedPet.id)) {
      setSelectedPet(prev => prev ? { ...prev, status: PetStatus.REUNITED } : null);
    }

    if (idsToUpdate.length > 1) {
      showToast("Success! Both reports marked as reunited. 🎉", 'success');
    } else {
      showToast("Wonderful news! Reunited status confirmed. 🎉", 'success');
    }
    
    setActiveScanningReportId(null);
    setCurrentMatchSuggestions([]);
  };

  const handleMarkAsAdopted = (id: string) => {
    setReports(prev => prev.map(r => r.id === id ? { ...r, status: PetStatus.ADOPTED } : r));
    if (selectedPet && selectedPet.id === id) {
      setSelectedPet(prev => prev ? { ...prev, status: PetStatus.ADOPTED } : null);
    }
    showToast("Congratulations! Pet successfully adopted. 🏠", 'success');
  };

  const handleDeleteReport = (id: string) => {
    if (window.confirm("Are you sure you want to delete this report permanently? This action cannot be undone.")) {
      setReports(prev => prev.filter(r => r.id !== id));
      showToast("Report deleted successfully.", 'info');
    }
  };

  const handleAvatarChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => setTempAvatar(reader.result as string);
      reader.readAsDataURL(file);
    }
  };

  const handleRescan = async (report: PetReport) => {
    setIsScanning(true);
    setActiveScanningReportId(report.id);
    try {
      const isBase64 = report.imageUrl.startsWith('data:');
      let base64Data = '';
      
      if (!isBase64) {
        const response = await fetch(report.imageUrl);
        const blob = await response.blob();
        const reader = new FileReader();
        base64Data = await new Promise<string>((resolve) => {
          reader.onloadend = () => resolve((reader.result as string).split(',')[1]);
          reader.readAsDataURL(blob);
        });
      } else {
        base64Data = report.imageUrl.split(',')[1];
      }

      const matches = await findPotentialMatches(base64Data, reports, report.status);
      if (matches && matches.length > 0) {
        const highMatches = matches.filter((m: any) => m.score > 60);
        if (highMatches.length > 0) {
          setCurrentMatchSuggestions(highMatches);
          showToast(`AI Scan: ${highMatches.length} forensic matches found!`, 'success');
        } else {
          showToast("AI Scan complete. No conclusive matches found.", 'info');
          setActiveScanningReportId(null);
        }
      } else {
        showToast("No potential matches found at this time.", 'info');
        setActiveScanningReportId(null);
      }
    } catch (error) {
      console.error(error);
      showToast("AI Scanning failed. Check connection.", 'error');
      setActiveScanningReportId(null);
    } finally {
      setIsScanning(false);
    }
  };

  const handleAutoLocate = async (setLocating: (val: boolean) => void, onResult: (res: any) => void) => {
    if (!navigator.geolocation) {
      showToast("Geolocation is not supported.", 'error');
      return;
    }

    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        try {
          const locationData = await getFriendlyLocation(pos.coords.latitude, pos.coords.longitude);
          onResult({
            lat: pos.coords.latitude,
            lng: pos.coords.longitude,
            city: locationData.city,
            detailed: locationData.detailed
          });
          showToast("Location updated successfully", 'success');
        } catch (error) {
          console.error(error);
          showToast("Failed to geocode location.", 'error');
        } finally {
          setLocating(false);
        }
      },
      (err) => {
        console.error(err);
        showToast("Access denied. Check permissions.", 'error');
        setLocating(false);
      },
      { enableHighAccuracy: true, timeout: 5000 }
    );
  };

  const handleReportSubmit = async (formData: any, image: string) => {
    setIsUploading(true);
    try {
      const base64Data = image.split(',')[1];
      const aiAnalysis = await analyzePetImage(base64Data);
      
      const newId = editingReport ? editingReport.id : Math.random().toString(36).substr(2, 9);
      const createdAt = editingReport ? editingReport.createdAt : Date.now();
      
      const updatedReport: PetReport = {
        id: newId,
        creatorId: userId,
        status: formData.status,
        petType: aiAnalysis.petType.toLowerCase(),
        breed: aiAnalysis.breed,
        color: aiAnalysis.color,
        furPattern: aiAnalysis.furPattern,
        confidenceScore: aiAnalysis.confidenceScore,
        description: formData.description || aiAnalysis.detailedDescription,
        contactName: formData.contactName,
        contactPhone: formData.contactPhone,
        location: formData.location,
        cityLocation: formData.cityLocation,
        lat: formData.lat,
        lng: formData.lng,
        imageUrl: image,
        aiFeatures: aiAnalysis.distinctiveFeatures || aiAnalysis.detailedDescription,
        createdAt: createdAt,
      };

      if (editingReport) {
        setReports(prev => prev.map(r => r.id === editingReport.id ? updatedReport : r));
        showToast("Report updated successfully.", 'success');
      } else {
        setActiveScanningReportId(newId);
        const matches = await findPotentialMatches(base64Data, reports, formData.status);
        setReports(prev => [updatedReport, ...prev]);
        showToast("AI forensic analysis complete. Report published.", 'success');
        
        const strongMatches = matches.filter((m: any) => m.score > 60);
        if (strongMatches.length > 0) {
          setCurrentMatchSuggestions(strongMatches);
        } else {
          setActiveScanningReportId(null);
        }
      }
      
      setEditingReport(null);
      setView('HOME');
    } catch (error) {
      console.error(error);
      showToast("Analysis failed. Please try again.", 'error');
    } finally {
      setIsUploading(false);
    }
  };

  const handleProfileUpdate = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const updated: UserProfile = {
      id: userId,
      name: formData.get('name') as string,
      phone: formData.get('phone') as string,
      email: formData.get('email') as string,
      avatarUrl: tempAvatar || undefined,
      createdAt: userProfile?.createdAt || Date.now()
    };
    setUserProfile(updated);
    localStorage.setItem(USER_PROFILE_KEY, JSON.stringify(updated));
    showToast("Profile updated! 👤", 'success');
    setView('HOME');
  };

  const handleContactAction = (type: 'tel' | 'sms', pet: PetReport) => {
    if (!pet.contactPhone) {
      showToast("Reporter's contact info is unavailable.", 'error');
      return;
    }
    
    const uri = type === 'tel' ? `tel:${pet.contactPhone}` : `sms:${pet.contactPhone}`;
    const message = type === 'tel' ? `Calling ${pet.contactName}...` : `Messaging ${pet.contactName}...`;
    
    showToast(message, 'info');
    window.location.href = uri;
  };

  const startEditing = (report: PetReport) => {
    setEditingReport(report);
    setView('REPORT');
  };

  const displayedReports = useMemo(() => {
    let filtered = [...reports];
    
    if (homeFilter === 'ADOPT') filtered = filtered.filter(r => r.status === PetStatus.ADOPTION);
    else if (homeFilter === 'MY_REPORTS') filtered = filtered.filter(r => r.creatorId === userId);
    else if (homeFilter === 'NEARBY' && userCoords) {
      filtered = filtered.filter(r => r.lat && r.lng && calculateDistance(userCoords.lat, userCoords.lng, r.lat, r.lng) <= 50);
    }

    if (categoryFilter !== 'ALL') {
      filtered = filtered.filter(r => {
        const type = r.petType.toLowerCase();
        if (categoryFilter === 'DOG') return type.includes('dog');
        if (categoryFilter === 'CAT') return type.includes('cat');
        if (categoryFilter === 'OTHER') return !type.includes('dog') && !type.includes('cat');
        return true;
      });
    }

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      filtered = filtered.filter(r => 
        r.breed.toLowerCase().includes(q) || 
        r.petType.toLowerCase().includes(q) || 
        r.description.toLowerCase().includes(q) ||
        (r.cityLocation || '').toLowerCase().includes(q) ||
        r.location.toLowerCase().includes(q)
      );
    }

    filtered.sort((a, b) => {
      if (sortBy === 'NEWEST') return b.createdAt - a.createdAt;
      if (sortBy === 'CONFIDENCE') return (b.confidenceScore || 0) - (a.confidenceScore || 0);
      if (sortBy === 'NEAREST' && userCoords) {
        if (!a.lat || !a.lng) return 1;
        if (!b.lat || !b.lng) return -1;
        const distA = calculateDistance(userCoords.lat, userCoords.lng, a.lat, a.lng);
        const distB = calculateDistance(userCoords.lat, userCoords.lng, b.lat, b.lng);
        return distA - distB;
      }
      return 0;
    });

    return filtered;
  }, [reports, homeFilter, categoryFilter, sortBy, searchQuery, userCoords, userId]);

  return (
    <div className="pb-24 max-w-2xl mx-auto px-4 pt-6 text-slate-900 bg-slate-50 min-h-screen">
      {toast && (
        <div className="fixed top-6 left-1/2 -translate-x-1/2 z-[300] animate-in slide-in-from-top-4 duration-300">
          <div className={`px-6 py-3 rounded-2xl shadow-2xl flex items-center gap-3 font-bold text-sm whitespace-nowrap ${
            toast.type === 'success' ? 'bg-green-600 text-white' : 
            toast.type === 'error' ? 'bg-red-600 text-white' : 'bg-slate-900 text-white'
          }`}>
            {toast.type === 'success' && <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" /></svg>}
            {toast.message}
          </div>
        </div>
      )}

      {isScanning && (
        <div className="fixed inset-0 bg-slate-900/95 z-[200] flex flex-col items-center justify-center p-8 backdrop-blur-xl">
          <div className="relative w-56 h-56 mb-10">
            <div className="absolute inset-0 border-[6px] border-indigo-500/10 rounded-full"></div>
            <div className="absolute inset-0 border-t-[6px] border-indigo-500 rounded-full animate-spin"></div>
            <div className="absolute inset-8 border-4 border-indigo-400/20 rounded-full animate-pulse"></div>
            <div className="absolute inset-0 flex items-center justify-center">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-20 w-20 text-indigo-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
            </div>
            <div className="absolute top-0 left-1/2 w-3 h-3 bg-indigo-500 rounded-full shadow-[0_0_15px_rgba(99,102,241,1)]"></div>
          </div>
          <h2 className="text-3xl font-black text-white mb-3 tracking-tighter">AI Match Discovery</h2>
          <p className="text-indigo-200 text-center text-sm font-bold tracking-widest uppercase animate-pulse">Analyzing visual markers...</p>
        </div>
      )}

      <header className="flex justify-between items-center mb-8 px-2">
        <div>
          <h1 className="text-3xl font-black text-slate-900 tracking-tighter flex items-center gap-2">
            PetFound <span className="text-indigo-600">AI</span>
          </h1>
          <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Bridging the gap home</p>
        </div>
        <button 
          onClick={() => setView('PROFILE')} 
          className="relative w-14 h-14 rounded-3xl overflow-hidden shadow-2xl transition-all hover:scale-105 active:scale-90 border-2 border-white ring-1 ring-slate-100"
        >
          {userProfile?.avatarUrl ? (
            <img src={userProfile.avatarUrl} alt="Profile" className="w-full h-full object-cover" />
          ) : (
            <div className="w-full h-full bg-indigo-600 flex items-center justify-center">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-7 w-7 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
              </svg>
            </div>
          )}
        </button>
      </header>

      {view === 'HOME' && (
        <div className="space-y-8 animate-in fade-in duration-500">
          {!searchQuery && homeFilter === 'ALL' && (
            <div className="bg-gradient-to-br from-indigo-600 to-violet-700 rounded-[2.5rem] p-8 text-white shadow-2xl shadow-indigo-100 relative overflow-hidden group">
              <div className="absolute -right-10 -bottom-10 w-48 h-48 bg-white/10 rounded-full blur-3xl group-hover:bg-white/20 transition-all duration-700"></div>
              <div className="relative z-10">
                <h3 className="text-2xl font-black tracking-tight mb-2">Help a pet today.</h3>
                <p className="text-indigo-100 text-xs font-medium leading-relaxed max-w-[240px]">
                  Use the power of Gemini AI to reunite missing pets with their families.
                </p>
                <button 
                  onClick={() => { setEditingReport(null); setView('REPORT'); }}
                  className="mt-6 bg-white text-indigo-700 px-6 py-3 rounded-2xl font-black text-xs shadow-xl hover:bg-indigo-50 active:scale-95 transition-all"
                >
                  Create New Report
                </button>
              </div>
              <div className="absolute right-6 bottom-6 text-7xl opacity-20 transform group-hover:scale-110 transition-transform duration-500">🐕</div>
            </div>
          )}

          <div className="relative px-1 group">
            <input 
              type="text"
              placeholder="Search breed, location, or details..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full h-16 bg-white border border-slate-100 rounded-3xl pl-14 pr-6 text-sm font-bold shadow-sm focus:ring-4 focus:ring-indigo-500/10 focus:border-indigo-500 transition-all placeholder:text-slate-300"
            />
            <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 absolute left-6 top-1/2 -translate-y-1/2 text-slate-300 group-focus-within:text-indigo-500 transition-colors" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
            {searchQuery && (
              <button 
                onClick={() => setSearchQuery('')}
                className="absolute right-6 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 transition-colors"
              >
                <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                  <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
                </svg>
              </button>
            )}
          </div>

          <div className="flex gap-4 overflow-x-auto scrollbar-hide py-2 px-1">
            {[
              { id: 'ALL', label: 'All Pets', icon: '🐾' },
              { id: 'DOG', label: 'Dogs', icon: '🐕' },
              { id: 'CAT', label: 'Cats', icon: '🐈' },
              { id: 'OTHER', label: 'Others', icon: '🦜' },
            ].map(cat => (
              <button
                key={cat.id}
                onClick={() => setCategoryFilter(cat.id as PetCategory)}
                className={`flex flex-col items-center gap-3 min-w-[90px] p-4 rounded-[2rem] transition-all border-2 ${
                  categoryFilter === cat.id 
                  ? 'bg-indigo-600 border-indigo-600 text-white shadow-2xl shadow-indigo-200 scale-105' 
                  : 'bg-white border-slate-50 text-slate-500 hover:border-indigo-100 hover:shadow-lg'
                }`}
              >
                <span className="text-3xl">{cat.icon}</span>
                <span className="text-[10px] font-black uppercase tracking-widest">{cat.label}</span>
              </button>
            ))}
          </div>

          <div className="flex gap-2 p-1.5 bg-slate-200/50 rounded-2xl overflow-x-auto whitespace-nowrap scrollbar-hide">
            {['ALL', 'NEARBY', 'ADOPT', 'MY_REPORTS'].map(f => (
              <button 
                key={f} 
                onClick={() => setHomeFilter(f as any)} 
                className={`px-8 py-3 text-xs font-black rounded-xl transition-all uppercase tracking-tighter ${
                  homeFilter === f ? 'bg-white shadow-md text-indigo-600' : 'text-slate-500 hover:text-slate-700'
                }`}
              >
                {f === 'MY_REPORTS' ? 'My Activity' : f}
              </button>
            ))}
          </div>

          <div className="flex items-center justify-between px-2">
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">
              Found {displayedReports.length} results
            </p>
            <div className="flex gap-2 bg-slate-100 p-1 rounded-xl">
              {[
                { id: 'NEWEST', label: 'Newest' },
                { id: 'NEAREST', label: 'Nearest' },
                { id: 'CONFIDENCE', label: 'Match' },
              ].map(opt => (
                <button
                  key={opt.id}
                  onClick={() => setSortBy(opt.id as SortOption)}
                  className={`text-[9px] font-black px-3 py-1.5 rounded-lg transition-all uppercase tracking-tighter ${
                    sortBy === opt.id ? 'bg-slate-900 text-white shadow-lg' : 'text-slate-500 hover:text-slate-700'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-6">
            {displayedReports.map(report => <PetCard key={report.id} report={report} onClick={() => setSelectedPet(report)} />)}
          </div>
          
          {displayedReports.length === 0 && (
            <div className="text-center py-32 animate-in fade-in zoom-in duration-700">
              <div className="bg-white w-24 h-24 rounded-full flex items-center justify-center mx-auto mb-6 shadow-2xl border border-slate-50">
                <span className="text-4xl">🔎</span>
              </div>
              <h4 className="text-lg font-black text-slate-800 mb-2 tracking-tight">No Results Found</h4>
              <p className="text-slate-400 text-sm font-medium max-w-[200px] mx-auto leading-relaxed">
                We couldn't find any reports matching those specific filters.
              </p>
              <button 
                onClick={() => { setCategoryFilter('ALL'); setHomeFilter('ALL'); setSearchQuery(''); }}
                className="mt-8 bg-indigo-50 text-indigo-700 px-8 py-4 rounded-2xl text-xs font-black uppercase tracking-widest shadow-sm hover:bg-indigo-100 transition-all active:scale-95"
              >
                Clear All Filters
              </button>
            </div>
          )}
        </div>
      )}

      {view === 'REPORT' && (
        <ReportForm 
          userProfile={userProfile} 
          isUploading={isUploading} 
          onSubmit={handleReportSubmit} 
          onAutoLocate={handleAutoLocate}
          editingReport={editingReport}
          onCancel={() => { setEditingReport(null); setView('HOME'); }}
        />
      )}

      {view === 'BUG_REPORT' && (
        <BugReportForm onBack={() => setView('SETTINGS')} />
      )}

      {view === 'HISTORY' && (
        <div className="animate-in slide-in-from-bottom duration-500 space-y-8">
          <div className="flex justify-between items-center">
            <h2 className="text-3xl font-black text-slate-900 tracking-tighter">My Dashboard</h2>
            <div className="bg-indigo-600 text-white px-5 py-2 rounded-2xl text-[10px] font-black uppercase tracking-widest shadow-lg shadow-indigo-100">
              {reports.filter(r => r.creatorId === userId).length} Reports
            </div>
          </div>
          
          <div className="space-y-6">
            {reports.filter(r => r.creatorId === userId).map(report => (
              <div key={report.id} className="bg-white p-6 rounded-[2.5rem] border border-slate-100 shadow-sm transition-all hover:shadow-xl hover:-translate-y-1">
                <div className="flex gap-6 items-start mb-6">
                  <div className="relative flex-shrink-0">
                    <img src={report.imageUrl} className="w-28 h-28 rounded-3xl object-cover shadow-lg" />
                    <div className={`absolute -top-2 -left-2 w-7 h-7 rounded-full border-4 border-white shadow-md flex items-center justify-center ${report.status === PetStatus.REUNITED || report.status === PetStatus.ADOPTED ? 'bg-amber-500' : 'bg-indigo-500'}`}>
                      {(report.status === PetStatus.REUNITED || report.status === PetStatus.ADOPTED) && <span className="text-[10px]">✨</span>}
                    </div>
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex justify-between items-start gap-2 mb-2">
                      <h3 className="font-black text-slate-900 text-xl leading-none truncate capitalize">{report.breed || report.petType}</h3>
                    </div>
                    <div className="flex flex-wrap gap-2 mb-3">
                      <div className={`inline-block text-[9px] font-black uppercase px-3 py-1.5 rounded-xl tracking-widest ${report.status === PetStatus.REUNITED || report.status === PetStatus.ADOPTED ? 'bg-amber-100 text-amber-700' : 'bg-indigo-50 text-indigo-600'}`}>
                        {report.status}
                      </div>
                      <div className="inline-block text-[9px] font-black uppercase px-3 py-1.5 rounded-xl tracking-widest bg-slate-100 text-slate-500">
                        {new Date(report.createdAt).toLocaleDateString()}
                      </div>
                    </div>
                    <p className="text-xs text-slate-500 font-medium line-clamp-2 leading-relaxed italic">
                      "{report.description}"
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 pt-4 border-t border-slate-50">
                  <button 
                    onClick={() => startEditing(report)}
                    className="flex items-center justify-center gap-2 py-3.5 bg-indigo-50 text-indigo-700 rounded-2xl hover:bg-indigo-600 hover:text-white transition-all active:scale-95 group"
                  >
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
                    </svg>
                    <span className="text-[10px] font-black uppercase tracking-widest">Edit Details</span>
                  </button>
                  
                  {report.status === PetStatus.LOST && (
                    <button 
                      onClick={() => handleRescan(report)}
                      className="flex items-center justify-center gap-2 py-3.5 bg-amber-50 text-amber-700 rounded-2xl hover:bg-amber-500 hover:text-white transition-all active:scale-95"
                    >
                      <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                      </svg>
                      <span className="text-[10px] font-black uppercase tracking-widest">AI Match</span>
                    </button>
                  )}

                  <button 
                    onClick={() => handleDeleteReport(report.id)}
                    className="flex items-center justify-center gap-2 py-3.5 bg-rose-50 text-rose-700 rounded-2xl hover:bg-rose-500 hover:text-white transition-all active:scale-95 col-span-1"
                  >
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                    </svg>
                    <span className="text-[10px] font-black uppercase tracking-widest">Delete</span>
                  </button>
                </div>
              </div>
            ))}
            
            {reports.filter(r => r.creatorId === userId).length === 0 && (
              <div className="text-center py-32 bg-white rounded-[3rem] border-2 border-dashed border-slate-100 px-10">
                <div className="w-20 h-20 bg-slate-50 rounded-full flex items-center justify-center mx-auto mb-6">
                  <span className="text-4xl grayscale">📋</span>
                </div>
                <h4 className="font-black text-slate-800 text-lg mb-2">No Active Reports</h4>
                <p className="text-slate-400 text-xs font-medium leading-relaxed mb-8">
                  You haven't posted any lost or found reports yet. Your activity history will appear here.
                </p>
                <button 
                  onClick={() => { setEditingReport(null); setView('REPORT'); }}
                  className="bg-indigo-600 text-white px-8 py-4 rounded-2xl font-black text-[10px] uppercase tracking-widest shadow-xl shadow-indigo-100 transition-all active:scale-95"
                >
                  Create Your First Report
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {view === 'PROFILE' && (
        <div className="animate-in slide-in-from-bottom-10 duration-500 space-y-10 pb-12">
          <div className="flex items-center gap-6">
            <button onClick={() => setView('HOME')} className="p-4 bg-white rounded-2xl shadow-xl shadow-slate-100 border border-slate-100 text-slate-400 hover:text-indigo-600 transition-all active:scale-90">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M15 19l-7-7 7-7" />
              </svg>
            </button>
            <h2 className="text-3xl font-black text-slate-900 tracking-tighter">Your Identity</h2>
          </div>
          
          <form onSubmit={handleProfileUpdate} className="space-y-10">
            <div className="flex flex-col items-center gap-6">
              <div className="relative">
                <div className="w-40 h-40 rounded-[3rem] bg-white border-4 border-white shadow-2xl overflow-hidden flex items-center justify-center ring-1 ring-slate-100 relative group">
                  {tempAvatar ? (
                    <img src={tempAvatar} alt="Avatar Preview" className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700" />
                  ) : (
                    <div className="bg-indigo-50 w-full h-full flex items-center justify-center">
                      <svg xmlns="http://www.w3.org/2000/svg" className="h-14 w-14 text-indigo-200" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                      </svg>
                    </div>
                  )}
                  <div 
                    onClick={() => fileInputRef.current?.click()}
                    className="absolute inset-0 bg-slate-900/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white text-[10px] font-black uppercase tracking-widest cursor-pointer backdrop-blur-[2px]"
                  >
                    Change Picture
                  </div>
                </div>
                <input 
                  type="file" 
                  ref={fileInputRef} 
                  onChange={handleAvatarChange} 
                  accept="image/*" 
                  className="hidden" 
                />
                <div className="absolute -bottom-3 -right-3 bg-indigo-600 text-white p-4 rounded-3xl shadow-2xl border-4 border-white ring-1 ring-slate-100">
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 13a3 3 0 11-6 0 3 3 0 016 0z" /></svg>
                </div>
              </div>
            </div>

            <div className="space-y-6 bg-white p-8 rounded-[3rem] border border-slate-50 shadow-sm">
              <div className="space-y-2">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest px-2">Display Name</label>
                <input name="name" defaultValue={userProfile?.name} required className="w-full bg-slate-50 border border-slate-100 rounded-2xl px-6 py-5 text-sm font-bold text-slate-900 placeholder:text-slate-300 focus:ring-4 focus:ring-indigo-500/10 focus:border-indigo-500 transition-all" placeholder="Enter your full name" />
              </div>
              <div className="space-y-2">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest px-2">Contact Mobile</label>
                <input name="phone" defaultValue={userProfile?.phone} required className="w-full bg-slate-50 border border-slate-100 rounded-2xl px-6 py-5 text-sm font-bold text-slate-900 placeholder:text-slate-300 focus:ring-4 focus:ring-indigo-500/10 focus:border-indigo-500 transition-all" placeholder="+1 (555) 000-0000" />
              </div>
              <div className="space-y-2">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest px-2">Email Address</label>
                <input name="email" type="email" defaultValue={userProfile?.email} required className="w-full bg-slate-50 border border-slate-100 rounded-2xl px-6 py-5 text-sm font-bold text-slate-900 placeholder:text-slate-300 focus:ring-4 focus:ring-indigo-500/10 focus:border-indigo-500 transition-all" placeholder="name@example.com" />
              </div>
              <button type="submit" className="w-full py-6 bg-indigo-600 text-white rounded-[2rem] font-black shadow-2xl shadow-indigo-100 hover:bg-indigo-700 transition-all active:scale-[0.98] mt-6 tracking-widest uppercase text-xs">Update Profile Identity</button>
            </div>
          </form>
        </div>
      )}

      {view === 'SETTINGS' && (
        <div className="animate-in fade-in duration-500 space-y-10 pb-12">
          <h2 className="text-3xl font-black text-slate-900 tracking-tighter">Support & Safety</h2>
          
          <div className="space-y-5">
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest px-2">Knowledge Base</p>
            <div className="bg-white rounded-[3rem] border border-slate-100 shadow-sm p-8 space-y-8">
              <div className="flex gap-6">
                <div className="bg-indigo-50 p-4 rounded-3xl text-indigo-600 h-fit shadow-inner">
                  <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                </div>
                <div>
                  <h4 className="text-base font-black text-slate-900 mb-1">AI-Powered Matching</h4>
                  <p className="text-xs text-slate-500 leading-relaxed font-medium">Gemini 3 Flash identifies subtle markers like coat texture, iris color, and snout shape to provide precision matches across thousands of reports.</p>
                </div>
              </div>
              <div className="flex gap-6">
                <div className="bg-amber-50 p-4 rounded-3xl text-amber-600 h-fit shadow-inner">
                  <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" /></svg>
                </div>
                <div>
                  <h4 className="text-base font-black text-slate-900 mb-1">Safety First Protocol</h4>
                  <p className="text-xs text-slate-500 leading-relaxed font-medium">Exact street locations are never public. We use high-level neighborhood data to protect your home location while helping searchers narrow down the search area.</p>
                </div>
              </div>
            </div>
          </div>

          <div className="space-y-5">
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest px-2">Cloud Infrastructure</p>
            <div className="bg-slate-900 rounded-[3rem] p-8 text-white space-y-5 shadow-2xl">
              <div className="flex justify-between items-center text-xs">
                <span className="text-slate-500 font-bold uppercase tracking-widest">Global UID</span>
                <span className="font-mono bg-white/10 px-3 py-1.5 rounded-xl text-indigo-300">{userId}</span>
              </div>
              <div className="flex justify-between items-center text-xs">
                <span className="text-slate-500 font-bold uppercase tracking-widest">Build Pipeline</span>
                <span className="font-black text-slate-200">Production v{APP_VERSION}</span>
              </div>
              <div className="flex justify-between items-center text-xs">
                <span className="text-slate-500 font-bold uppercase tracking-widest">LLM Backend</span>
                <span className="font-black text-indigo-400">Gemini 3 & 2.5 Flash</span>
              </div>
            </div>
          </div>

          <button 
            onClick={() => setView('BUG_REPORT')} 
            className="w-full flex items-center justify-between bg-white border border-slate-100 p-8 rounded-[3rem] group hover:border-indigo-200 hover:shadow-2xl transition-all duration-500"
          >
            <div className="flex items-center gap-6 text-left">
              <div className="bg-indigo-600 p-4 rounded-3xl text-white group-hover:rotate-12 transition-all duration-500 shadow-xl shadow-indigo-100">
                <svg className="h-7 w-7" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" /></svg>
              </div>
              <div>
                <p className="font-black text-slate-900 text-lg tracking-tight">Report System Bug</p>
                <p className="text-xs text-slate-400 font-medium">Our AI logs and prioritizes all reports.</p>
              </div>
            </div>
            <div className="w-12 h-12 bg-slate-50 rounded-2xl flex items-center justify-center text-slate-300 group-hover:bg-indigo-50 group-hover:text-indigo-500 transition-all">
              <svg className="h-6 w-6" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M7.293 14.707a1 1 0 010-1.414L10.586 10 7.293 6.707a1 1 0 01-1.414-1.414l4 4a1 1 0 010 1.414l-4 4a1 1 0 01-1.414 0z" clipRule="evenodd" /></svg>
            </div>
          </button>
        </div>
      )}

      {selectedPet && (
        <div className="fixed inset-0 bg-slate-900/90 backdrop-blur-xl z-[210] flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-lg rounded-[3rem] overflow-hidden shadow-2xl animate-in zoom-in-95 duration-500 max-h-[95vh] overflow-y-auto scrollbar-hide flex flex-col">
            <div className="relative h-96 flex-shrink-0">
              <img src={selectedPet.imageUrl} className="w-full h-full object-cover" />
              <div className="absolute inset-0 bg-gradient-to-t from-slate-900/60 to-transparent"></div>
              <button 
                onClick={() => setSelectedPet(null)} 
                className="absolute top-8 right-8 bg-white/20 hover:bg-white/40 backdrop-blur-md p-4 rounded-3xl text-white transition-all active:scale-90"
              >
                <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M6 18L18 6M6 6l12 12" /></svg>
              </button>
              <div className="absolute bottom-8 left-8 right-8">
                <h2 className="text-4xl font-black text-white capitalize tracking-tighter mb-2">{selectedPet.breed || selectedPet.petType}</h2>
                <div className={`inline-block text-[10px] font-black uppercase px-4 py-1.5 rounded-full tracking-widest ${selectedPet.status === PetStatus.REUNITED || selectedPet.status === PetStatus.ADOPTED ? 'bg-amber-500 text-white' : 'bg-indigo-600 text-white'}`}>
                  {selectedPet.status}
                </div>
              </div>
            </div>
            
            <div className="p-10">
              <div className="grid grid-cols-2 gap-4 mb-8">
                <div className="bg-slate-50 p-6 rounded-3xl border border-slate-100 flex flex-col justify-center">
                  <p className="text-[10px] text-slate-400 font-black uppercase tracking-widest mb-1">Neighborhood</p>
                  <p className="font-black text-slate-900 text-sm">{selectedPet.cityLocation || 'Regional'}</p>
                </div>
                <div className="bg-slate-50 p-6 rounded-3xl border border-slate-100 flex flex-col justify-center">
                  <p className="text-[10px] text-slate-400 font-black uppercase tracking-widest mb-1">Specific Spot</p>
                  <p className="text-sm font-black text-slate-700 truncate">{selectedPet.location}</p>
                </div>
              </div>

              <div className="mb-10">
                <p className="text-[10px] text-slate-400 font-black uppercase tracking-widest mb-3">AI Case Notes</p>
                <div className="bg-indigo-50/30 p-8 rounded-[2rem] border border-indigo-100/50">
                  <p className="text-slate-700 text-sm leading-relaxed font-medium italic">"{selectedPet.description}"</p>
                  {selectedPet.aiFeatures && (
                    <div className="mt-4 p-4 bg-white/50 rounded-2xl border border-indigo-100 shadow-inner">
                       <p className="text-[10px] font-black text-indigo-400 uppercase tracking-widest mb-1">Forensic Traits</p>
                       <p className="text-[11px] font-bold text-slate-600 leading-snug">{selectedPet.aiFeatures}</p>
                    </div>
                  )}
                </div>
              </div>
              
              <div className="flex flex-col gap-4">
                 {selectedPet.creatorId === userId && (selectedPet.status === PetStatus.LOST || selectedPet.status === PetStatus.ADOPTION) ? (
                   <div className="grid grid-cols-1 gap-4">
                     {selectedPet.status === PetStatus.LOST && (
                       <>
                         <button 
                          onClick={() => handleMarkAsReunited(selectedPet!.id)}
                          className="bg-gradient-to-r from-amber-500 to-orange-500 text-white py-6 rounded-3xl font-black shadow-2xl shadow-amber-200 flex items-center justify-center gap-3 hover:scale-[1.02] transition-all active:scale-95 text-sm uppercase tracking-widest"
                         >
                           <span>🎉 Mark Reunited</span>
                         </button>
                         <button 
                          onClick={() => handleRescan(selectedPet!)}
                          className="bg-indigo-600 text-white py-6 rounded-3xl font-black shadow-2xl shadow-indigo-100 flex items-center justify-center gap-3 hover:bg-indigo-700 transition-all active:scale-95 text-sm uppercase tracking-widest"
                         >
                           <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" /></svg>
                           <span>Find AI Matches</span>
                         </button>
                       </>
                     )}
                     {selectedPet.status === PetStatus.ADOPTION && (
                       <button 
                        onClick={() => handleMarkAsAdopted(selectedPet!.id)}
                        className="bg-gradient-to-r from-violet-600 to-indigo-600 text-white py-6 rounded-3xl font-black shadow-2xl shadow-indigo-200 flex items-center justify-center gap-3 hover:scale-[1.02] transition-all active:scale-95 text-sm uppercase tracking-widest"
                       >
                         <span>🏠 Mark as Adopted</span>
                       </button>
                     )}
                   </div>
                 ) : (
                   <div className="space-y-4">
                     {selectedPet.status !== PetStatus.REUNITED && selectedPet.status !== PetStatus.ADOPTED && (
                       <div className="bg-slate-900 p-8 rounded-[2rem] text-white flex justify-between items-center group transition-all hover:bg-slate-800">
                          <div className="flex-1">
                            <p className="text-[10px] text-slate-400 font-black uppercase tracking-widest mb-1">Contact Point</p>
                            <p className="font-black text-xl tracking-tight">{selectedPet.contactName}</p>
                          </div>
                          <div className="flex gap-2">
                            <button 
                              onClick={() => handleContactAction('tel', selectedPet)}
                              className="bg-white/10 p-4 rounded-2xl hover:bg-indigo-600 transition-all active:scale-90"
                              title="Call Finder"
                            >
                              <svg className="w-6 h-6 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
                              </svg>
                            </button>
                            <button 
                              onClick={() => handleContactAction('sms', selectedPet)}
                              className="bg-white/10 p-4 rounded-2xl hover:bg-indigo-600 transition-all active:scale-90"
                              title="Message Finder"
                            >
                              <svg className="w-6 h-6 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
                              </svg>
                            </button>
                          </div>
                       </div>
                     )}
                   </div>
                 )}
              </div>
            </div>
          </div>
        </div>
      )}

      {currentMatchSuggestions.length > 0 && (
        <MatchOverlay 
          matches={currentMatchSuggestions} 
          allReports={reports} 
          onClose={() => { setCurrentMatchSuggestions([]); setActiveScanningReportId(null); }} 
          onContact={(report) => {
            setSelectedPet(report);
            setCurrentMatchSuggestions([]);
            showToast("Connecting you with the reporter...");
          }}
          onConfirmReunited={handleMarkAsReunited}
        />
      )}

      <Navbar currentView={view} setView={(v) => { setEditingReport(null); setActiveScanningReportId(null); setView(v); }} />
    </div>
  );
}
