
import React, { useState } from 'react';
import { PetReport, PetStatus } from '../types';

interface PetCardProps {
  report: PetReport;
  onClick?: () => void;
}

export const PetCard: React.FC<PetCardProps> = ({ report, onClick }) => {
  const [copyFeedback, setCopyFeedback] = useState(false);

  const getStatusStyles = (status: PetStatus) => {
    switch(status) {
      case PetStatus.LOST: return 'bg-rose-500 text-white';
      case PetStatus.FOUND: return 'bg-emerald-500 text-white';
      case PetStatus.ADOPTION: return 'bg-indigo-600 text-white';
      case PetStatus.REUNITED: return 'bg-amber-500 text-white';
      case PetStatus.ADOPTED: return 'bg-violet-500 text-white';
      default: return 'bg-slate-500 text-white';
    }
  };

  const copyToClipboardFallback = (text: string) => {
    try {
      const textArea = document.createElement("textarea");
      textArea.value = text;
      textArea.style.position = "fixed";
      textArea.style.left = "-9999px";
      textArea.style.top = "0";
      document.body.appendChild(textArea);
      textArea.focus();
      textArea.select();
      const successful = document.execCommand('copy');
      document.body.removeChild(textArea);
      return successful;
    } catch (err) {
      console.error('Legacy copy fallback failed:', err);
      return false;
    }
  };

  const handleShare = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    
    const shareTitle = `PetFound AI - ${report.status}: ${report.breed || report.petType}`;
    const shareText = `Check out this ${report.status.toLowerCase()} pet report on PetFound AI. Location: ${report.cityLocation || report.location}.`;
    
    let shareUrl = '';
    try {
      shareUrl = new URL(window.location.origin + window.location.pathname).href;
    } catch (urlErr) {
      console.warn('Could not normalize URL for sharing:', urlErr);
    }

    const contentToCopy = `${shareText}${shareUrl ? ' ' + shareUrl : ''}`;

    if (navigator.share) {
      try {
        const shareData: ShareData = {
          title: shareTitle,
          text: shareText,
        };
        if (shareUrl && shareUrl.startsWith('http')) {
          shareData.url = shareUrl;
        }

        await navigator.share(shareData);
        return;
      } catch (err) {
        if ((err as Error).name === 'AbortError') return;
        
        console.warn('Native share with URL failed, trying "Safe Share" (text only):', err);
        
        try {
          await navigator.share({
            title: shareTitle,
            text: contentToCopy
          });
          return;
        } catch (retryErr) {
          console.warn('Safe Share failed, falling back to clipboard:', retryErr);
        }
      }
    }

    let copySuccessful = false;
    if (navigator.clipboard && navigator.clipboard.writeText) {
      try {
        await navigator.clipboard.writeText(contentToCopy);
        copySuccessful = true;
      } catch (err) {
        console.warn('Modern clipboard API failed, trying legacy fallback:', err);
      }
    }

    if (!copySuccessful) {
      copySuccessful = copyToClipboardFallback(contentToCopy);
    }

    if (copySuccessful) {
      setCopyFeedback(true);
      setTimeout(() => setCopyFeedback(false), 2000);
    }
  };

  const isAdoption = report.status === PetStatus.ADOPTION;
  const isReunited = report.status === PetStatus.REUNITED;
  const isAdopted = report.status === PetStatus.ADOPTED;
  const canShare = report.status === PetStatus.LOST || report.status === PetStatus.FOUND;

  const displayScore = report.confidenceScore 
    ? (report.confidenceScore <= 1 ? Math.round(report.confidenceScore * 100) : Math.round(report.confidenceScore)) 
    : 0;

  return (
    <div 
      onClick={onClick}
      className={`bg-white rounded-3xl overflow-hidden shadow-sm border transition-all hover:shadow-2xl hover:-translate-y-1.5 cursor-pointer group flex flex-col h-full ring-1 ring-slate-100 ${isReunited || isAdopted ? 'border-amber-200 bg-amber-50/10' : 'border-white'}`}
    >
      <div className="relative aspect-[4/5] overflow-hidden">
        <img 
          src={report.imageUrl} 
          alt={report.petType} 
          className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-1000"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/40 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity"></div>
        
        <div className={`absolute top-4 left-4 px-3.5 py-1.5 rounded-2xl text-[9px] font-black uppercase tracking-widest shadow-xl backdrop-blur-md ${getStatusStyles(report.status)}`}>
          {isAdopted ? 'Adopted 🏠' : isReunited ? 'Reunited ✨' : isAdoption ? 'Adopt' : report.status}
        </div>
        
        {canShare && (
          <div className="absolute top-4 right-4 flex flex-col items-end gap-2">
            <button 
              onClick={handleShare}
              className={`backdrop-blur-xl p-2.5 rounded-2xl transition-all shadow-xl hover:scale-110 active:scale-90 flex items-center gap-2 ${
                copyFeedback ? 'bg-emerald-500 text-white' : 'bg-white/40 hover:bg-white text-slate-900'
              }`}
              title="Share Report"
            >
              {copyFeedback ? (
                <>
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                  </svg>
                  <span className="text-[8px] font-black uppercase tracking-tighter pr-1">Copied</span>
                </>
              ) : (
                <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M8.684 13.342C8.886 12.938 9 12.482 9 12c0-.482-.114-.938-.316-1.342m0 2.684a3 3 0 110-2.684m0 2.684l6.632 3.316m-6.632-6l6.632-3.316m0 0a3 3 0 105.367-2.684 3 3 0 00-5.367 2.684zm0 9.316a3 3 0 105.368 2.684 3 3 0 00-5.368-2.684z" />
                </svg>
              )}
            </button>
          </div>
        )}
      </div>

      <div className="p-5 flex-1 flex flex-col">
        <div className="flex justify-between items-start mb-2">
          <h3 className="font-black text-slate-900 capitalize text-sm tracking-tight truncate w-3/4">{report.breed || report.petType}</h3>
          <span className="text-[8px] font-black text-slate-300 uppercase tracking-widest pt-0.5">{new Date(report.createdAt).toLocaleDateString(undefined, {month: 'short', day: 'numeric'})}</span>
        </div>
        
        <p className="text-[11px] text-slate-500 line-clamp-2 mb-4 leading-relaxed font-medium">
          {report.description}
        </p>

        <div className="grid grid-cols-2 gap-2 mb-5">
          <div className="bg-slate-50 p-2 rounded-xl border border-slate-100 flex flex-col justify-center">
            <span className="text-[7px] font-black text-slate-400 uppercase tracking-widest mb-0.5">Primary</span>
            <span className="text-[9px] font-black text-slate-700 truncate">{report.color}</span>
          </div>
          <div className="bg-indigo-50/50 p-2 rounded-xl border border-indigo-100/50 flex flex-col justify-center">
            <span className="text-[7px] font-black text-indigo-400 uppercase tracking-widest mb-0.5">Match</span>
            <span className="text-[9px] font-black text-indigo-600">{displayScore}%</span>
          </div>
        </div>

        <div className="flex items-center gap-2 text-slate-400 mt-auto bg-slate-50 p-2 rounded-xl border border-slate-100 group-hover:bg-indigo-50 group-hover:border-indigo-100 transition-colors">
          <svg className="h-3.5 w-3.5 flex-shrink-0 text-slate-300 group-hover:text-indigo-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
          </svg>
          <span className="text-[10px] truncate font-black text-slate-600 group-hover:text-indigo-700 tracking-tighter uppercase">{report.cityLocation || report.location}</span>
        </div>
      </div>
    </div>
  );
};
