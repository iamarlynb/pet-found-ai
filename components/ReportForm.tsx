
import React, { useState, useEffect } from 'react';
import { PetReport, PetStatus, UserProfile } from '../types';
import { getFriendlyLocation } from '../services/geminiService';
import { MapPicker } from './MapPicker';

interface ReportFormProps {
  userProfile: UserProfile | null;
  isUploading: boolean;
  onSubmit: (data: any, image: string) => void;
  onAutoLocate: (setLocating: (val: boolean) => void, onResult: (res: any) => void) => void;
  editingReport?: PetReport | null;
  onCancel?: () => void;
}

export const ReportForm: React.FC<ReportFormProps> = ({ 
  userProfile, 
  isUploading, 
  onSubmit,
  onAutoLocate,
  editingReport,
  onCancel
}) => {
  const [isLocating, setIsLocating] = useState(false);
  const [showMap, setShowMap] = useState(false);
  const [tempImage, setTempImage] = useState<string | null>(null);
  
  const [formData, setFormData] = useState({
    status: PetStatus.LOST,
    description: '',
    contactName: userProfile?.name || '',
    contactPhone: userProfile?.phone || '',
    location: '',
    cityLocation: '',
    lat: undefined as number | undefined,
    lng: undefined as number | undefined,
  });

  useEffect(() => {
    if (editingReport) {
      setFormData({
        status: editingReport.status,
        description: editingReport.description,
        contactName: editingReport.contactName,
        contactPhone: editingReport.contactPhone,
        location: editingReport.location,
        cityLocation: editingReport.cityLocation || '',
        lat: editingReport.lat,
        lng: editingReport.lng,
      });
      setTempImage(editingReport.imageUrl);
    } else if (userProfile) {
      setFormData(prev => ({
        ...prev,
        contactName: prev.contactName || userProfile.name,
        contactPhone: prev.contactPhone || userProfile.phone
      }));
    }
  }, [userProfile, editingReport]);

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => setTempImage(reader.result as string);
      reader.readAsDataURL(file);
    }
  };

  const handleMapConfirm = async (lat: number, lng: number) => {
    setShowMap(false);
    setIsLocating(true);
    try {
      const locationData = await getFriendlyLocation(lat, lng);
      setFormData(prev => ({ 
        ...prev, 
        lat, 
        lng,
        location: locationData.detailed,
        cityLocation: locationData.city
      }));
    } catch (error) {
      console.error(error);
      setFormData(prev => ({ 
        ...prev, 
        lat, 
        lng,
        location: "Selected Area",
        cityLocation: "Unknown Region"
      }));
    } finally {
      setIsLocating(false);
    }
  };

  const internalSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!tempImage) return;
    onSubmit(formData, tempImage);
  };

  return (
    <div className="animate-in slide-in-from-right duration-300 pb-12">
      {showMap && (
        <MapPicker 
          initialLat={formData.lat}
          initialLng={formData.lng}
          onConfirm={handleMapConfirm}
          onClose={() => setShowMap(false)}
        />
      )}

      <div className="mb-8 flex justify-between items-start">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">{editingReport ? 'Edit Report' : 'Create Report'}</h2>
          <p className="text-slate-500 text-sm">Fill in the details. AI will analyze the photo to help with matching.</p>
        </div>
        {editingReport && onCancel && (
          <button 
            onClick={onCancel}
            className="p-2 bg-slate-100 hover:bg-slate-200 rounded-full text-slate-500 transition-colors"
          >
            <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        )}
      </div>

      <form onSubmit={internalSubmit} className="space-y-8">
        <div className="space-y-4">
          <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest px-1">Report Type</label>
          <div className="grid grid-cols-3 gap-3">
            {[PetStatus.LOST, PetStatus.FOUND, PetStatus.ADOPTION].map(status => (
              <button
                key={status}
                type="button"
                onClick={() => setFormData(prev => ({...prev, status}))}
                className={`py-4 rounded-2xl border-2 font-bold text-xs transition-all active:scale-95 ${
                  formData.status === status 
                  ? 'border-indigo-600 bg-indigo-50 text-indigo-700 shadow-sm' 
                  : 'border-slate-100 bg-slate-50 text-slate-400 hover:border-slate-200'
                }`}
              >
                {status === PetStatus.ADOPTION ? 'Adoption' : status === PetStatus.LOST ? 'Lost Pet' : 'Found Pet'}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-4">
          <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest px-1">Pet Photo</label>
          <div className="relative group">
            <div className={`w-full h-80 border-2 border-dashed rounded-[2.5rem] flex flex-col items-center justify-center transition-all overflow-hidden ${
              tempImage ? 'border-indigo-100 bg-indigo-50/20' : 'border-slate-200 bg-slate-50'
            }`}>
              {tempImage ? (
                <div className="relative w-full h-full">
                  <img src={tempImage} className="w-full h-full object-cover" />
                  <div className="absolute inset-0 bg-black/20 group-hover:bg-black/40 transition-colors flex items-center justify-center opacity-0 group-hover:opacity-100">
                    <p className="text-white font-bold text-sm">Tap to change photo</p>
                  </div>
                </div>
              ) : (
                <div className="text-center p-8">
                  <div className="bg-white p-5 rounded-3xl shadow-sm mb-4 inline-block text-indigo-600 border border-slate-100">
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-8 w-8" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                    </svg>
                  </div>
                  <p className="text-sm font-bold text-slate-800">Upload a clear photo</p>
                </div>
              )}
              <input type="file" accept="image/*" onChange={handleImageChange} className="absolute inset-0 opacity-0 cursor-pointer" />
            </div>
          </div>
        </div>

        <div className="space-y-5 bg-white p-6 rounded-[2.5rem] border border-slate-100 shadow-sm">
          <div className="flex justify-between items-center mb-2 px-1">
            <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Location Details</label>
            <button
              type="button" 
              onClick={() => setShowMap(true)}
              disabled={isLocating}
              className={`flex items-center gap-2 text-[10px] font-black uppercase text-indigo-600 hover:text-indigo-700 transition-colors ${isLocating && 'animate-pulse'}`}
            >
              <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
              </svg>
              {isLocating ? 'Identifying...' : 'Pick on Map'}
            </button>
          </div>
          
          <div className="space-y-4">
            <div className="space-y-1">
              <input 
                type="text" 
                required 
                value={formData.location}
                onChange={e => setFormData(prev => ({...prev, location: e.target.value}))}
                className="w-full bg-slate-50 border border-slate-100 rounded-2xl px-5 py-4 text-sm text-slate-900 placeholder:text-slate-400 focus:ring-2 focus:ring-indigo-500 focus:outline-none transition-all shadow-inner"
                placeholder="Street name or landmark (e.g. 5th Ave & 72nd St)"
              />
              <p className="text-[9px] text-slate-400 px-2">Specific spot where pet was last seen.</p>
            </div>
            
            <div className="space-y-1">
              <input 
                type="text" 
                required 
                value={formData.cityLocation}
                onChange={e => setFormData(prev => ({...prev, cityLocation: e.target.value}))}
                className="w-full bg-slate-50 border border-slate-100 rounded-2xl px-5 py-4 text-sm text-slate-900 placeholder:text-slate-400 focus:ring-2 focus:ring-indigo-500 focus:outline-none transition-all shadow-inner"
                placeholder="City or Neighborhood (e.g. Manhattan, NY)"
              />
              <p className="text-[9px] text-slate-400 px-2">Broad area used for general searches.</p>
            </div>
          </div>
          {isLocating && (
            <div className="flex flex-col items-center gap-2 mt-2">
              <div className="h-1 w-full bg-slate-100 rounded-full overflow-hidden">
                <div className="h-full bg-indigo-600 animate-[loading_2s_ease-in-out_infinite]"></div>
              </div>
              <p className="text-[9px] font-black text-indigo-600 uppercase animate-pulse italic">AI is reverse-geocoding the address...</p>
            </div>
          )}
        </div>

        <div className="space-y-4">
          <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest px-1">Contact Details</label>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <input 
              type="text" required value={formData.contactName}
              onChange={e => setFormData(prev => ({...prev, contactName: e.target.value}))}
              className="w-full bg-white border border-slate-200 rounded-2xl px-5 py-4 text-sm text-slate-900 placeholder:text-slate-400 shadow-sm"
              placeholder="Name"
            />
            <input 
              type="tel" required value={formData.contactPhone}
              onChange={e => setFormData(prev => ({...prev, contactPhone: e.target.value}))}
              className="w-full bg-white border border-slate-200 rounded-2xl px-5 py-4 text-sm text-slate-900 placeholder:text-slate-400 shadow-sm"
              placeholder="Phone Number"
            />
          </div>
        </div>

        <div className="space-y-2">
          <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest px-1">Additional Description</label>
          <textarea 
            value={formData.description}
            onChange={e => setFormData(prev => ({...prev, description: e.target.value}))}
            className="w-full bg-white border border-slate-200 rounded-[2rem] px-6 py-5 text-sm text-slate-900 placeholder:text-slate-400 focus:ring-2 focus:ring-indigo-500 focus:outline-none min-h-[140px] shadow-sm transition-all"
            placeholder="Tell us about the pet. Your notes help the AI refine its matching logic!"
          />
        </div>

        <div className="pt-4">
          <button
            type="submit" 
            disabled={isUploading || !tempImage}
            className={`w-full py-5 rounded-3xl font-black text-white shadow-2xl transition-all flex items-center justify-center gap-3 active:scale-[0.98] ${
              isUploading || !tempImage ? 'bg-slate-300' : 'bg-indigo-600 hover:bg-indigo-700 shadow-indigo-200'
            }`}
          >
            {isUploading ? (
              <span>AI Analyzing Visual Traits...</span>
            ) : (
              <span>{editingReport ? 'Update Report' : 'Publish AI Report'}</span>
            )}
          </button>
        </div>
      </form>
      <style>{`
        @keyframes loading {
          0% { transform: translateX(-100%); }
          100% { transform: translateX(100%); }
        }
      `}</style>
    </div>
  );
};
