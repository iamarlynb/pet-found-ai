
import React from 'react';
import { PetReport, MatchResult } from '../types';

interface MatchOverlayProps {
  matches: MatchResult[];
  allReports: PetReport[];
  onClose: () => void;
  onContact: (report: PetReport) => void;
  onConfirmReunited?: (matchPetId: string) => void;
}

export const MatchOverlay: React.FC<MatchOverlayProps> = ({ matches, allReports, onClose, onContact, onConfirmReunited }) => {
  return (
    <div className="fixed inset-0 bg-slate-900/95 backdrop-blur-2xl z-[300] flex items-end sm:items-center justify-center p-4">
      <div className="bg-white w-full max-w-lg rounded-[3rem] overflow-hidden shadow-[0_35px_60px_-15px_rgba(0,0,0,0.5)] animate-in slide-in-from-bottom-20 duration-500 flex flex-col">
        <div className="p-10 flex-1">
          <div className="flex justify-between items-start mb-8">
            <div>
              <div className="bg-indigo-600 text-white text-[9px] font-black px-3 py-1 rounded-full uppercase tracking-widest mb-3 inline-block animate-pulse">
                New Match Found
              </div>
              <h2 className="text-3xl font-black text-slate-900 tracking-tighter leading-none">Discovery Radar</h2>
              <p className="text-xs text-slate-500 mt-2 font-medium">Gemini AI identified potential visual similarities.</p>
            </div>
            <button 
              onClick={onClose} 
              className="p-4 bg-slate-50 hover:bg-slate-100 rounded-3xl text-slate-400 transition-all active:scale-90"
            >
              <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M6 18L18 6M6 6l12 12" /></svg>
            </button>
          </div>

          <div className="space-y-6 max-h-[50vh] overflow-y-auto pr-4 scrollbar-hide">
            {matches.map((match) => {
              const pet = allReports.find(r => r.id === match.petId);
              if (!pet) return null;

              return (
                <div key={match.petId} className="flex flex-col gap-6 p-6 rounded-[2.5rem] border border-indigo-100 bg-indigo-50/20 group transition-all hover:bg-indigo-50/40">
                  <div className="flex gap-6">
                    <div className="relative flex-shrink-0">
                      <img src={pet.imageUrl} className="w-28 h-28 rounded-3xl object-cover shadow-2xl" />
                      <div className="absolute -top-2 -right-2 bg-indigo-600 text-white text-[9px] font-black px-2 py-1 rounded-xl shadow-lg border-2 border-white">
                        {match.score}%
                      </div>
                    </div>
                    <div className="flex-1">
                      <div className="flex justify-between items-start mb-2">
                        <h3 className="font-black text-slate-900 text-lg leading-none capitalize">{pet.breed || pet.petType}</h3>
                      </div>
                      <p className="text-[11px] text-slate-600 mb-3 leading-relaxed italic font-medium">"{match.reason}"</p>
                      <div className="flex items-center gap-2 text-slate-400">
                        <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" /></svg>
                        <span className="text-[10px] font-black uppercase tracking-tighter">{pet.cityLocation || 'Regional'}</span>
                      </div>
                    </div>
                  </div>
                  
                  <div className="flex flex-col sm:flex-row gap-3">
                    <button 
                      onClick={() => onContact(pet)}
                      className="flex-1 text-[10px] font-black text-white bg-indigo-600 px-6 py-4 rounded-2xl hover:bg-indigo-700 transition-all shadow-xl shadow-indigo-100 uppercase tracking-widest active:scale-95"
                    >
                      Connect with Reporter
                    </button>
                    {onConfirmReunited && (
                       <button 
                        onClick={() => onConfirmReunited(pet.id)}
                        className="flex-1 text-[10px] font-black text-indigo-700 bg-white border-2 border-indigo-100 px-6 py-4 rounded-2xl hover:bg-indigo-50 transition-all uppercase tracking-widest active:scale-95"
                      >
                        Yes, this is my pet!
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          <div className="mt-8 pt-6 border-t border-slate-50 flex flex-col items-center">
            <button 
              onClick={onClose}
              className="text-[10px] font-black text-slate-400 uppercase tracking-widest hover:text-slate-600 transition-colors py-2"
            >
              Continue to Dashboard
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
