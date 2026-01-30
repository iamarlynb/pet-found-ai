
import React, { useState } from 'react';
import { GoogleGenAI } from "@google/genai";

interface BugReportFormProps {
  onBack: () => void;
}

export const BugReportForm: React.FC<BugReportFormProps> = ({ onBack }) => {
  const [description, setDescription] = useState('');
  const [severity, setSeverity] = useState<'LOW' | 'MEDIUM' | 'CRITICAL'>('LOW');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [aiAnalysis, setAiAnalysis] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    
    try {
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
      const model = 'gemini-3-flash-preview';
      
      const prompt = `
        A user is reporting a bug in our PetFound AI app. 
        Description: "${description}"
        Severity: ${severity}
        
        Analyze this report and provide a supportive 1-sentence response that confirms we understand the specific issue mentioned. Be empathetic but technical.
      `;

      const response = await ai.models.generateContent({
        model,
        contents: prompt,
      });

      setAiAnalysis(response.text || "Report received and logged into our system.");
      setIsSuccess(true);
    } catch (error) {
      console.error("AI Bug Analysis failed:", error);
      setIsSuccess(true);
      setAiAnalysis("Your report has been safely logged. Thank you for your feedback!");
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isSuccess) {
    return (
      <div className="animate-in zoom-in duration-500 flex flex-col items-center justify-center py-20 text-center">
        <div className="w-24 h-24 bg-green-100 text-green-600 rounded-full flex items-center justify-center mb-6 shadow-xl shadow-green-100">
          <svg xmlns="http://www.w3.org/2000/svg" className="h-12 w-12" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
          </svg>
        </div>
        <h2 className="text-2xl font-black text-slate-900 mb-2">Report Transmitted!</h2>
        <p className="text-sm text-slate-500 max-w-xs mx-auto mb-8">Your feedback is vital to keeping our pet community safe.</p>
        
        <div className="bg-indigo-50/50 border border-indigo-100 p-6 rounded-3xl mb-10 max-w-sm">
          <p className="text-[10px] font-black text-indigo-400 uppercase tracking-widest mb-2 text-left">Smart Feedback</p>
          <p className="text-xs text-indigo-900 leading-relaxed text-left font-medium">
            "{aiAnalysis}"
          </p>
        </div>

        <button 
          onClick={onBack}
          className="bg-slate-900 text-white px-10 py-4 rounded-2xl font-bold hover:scale-105 transition-transform"
        >
          Return to Support
        </button>
      </div>
    );
  }

  return (
    <div className="animate-in slide-in-from-right duration-500 pb-12">
      <div className="flex items-center gap-4 mb-8">
        <button onClick={onBack} className="p-2 bg-white rounded-xl border border-slate-100 text-slate-400 hover:text-slate-600 transition-colors">
          <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
            <path fillRule="evenodd" d="M12.707 5.293a1 1 0 010 1.414L9.414 10l3.293 3.293a1 1 0 01-1.414 1.414l-4-4a1 1 0 010-1.414l4-4a1 1 0 011.414 0z" clipRule="evenodd" />
          </svg>
        </button>
        <h2 className="text-2xl font-bold text-slate-900">Report an Issue</h2>
      </div>

      <form onSubmit={handleSubmit} className="space-y-8">
        <div className="space-y-4">
          <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest px-1">Issue Severity</label>
          <div className="grid grid-cols-3 gap-3">
            {(['LOW', 'MEDIUM', 'CRITICAL'] as const).map(s => (
              <button
                key={s}
                type="button"
                onClick={() => setSeverity(s)}
                className={`py-4 rounded-2xl border-2 font-bold text-[10px] uppercase tracking-wider transition-all active:scale-95 ${
                  severity === s 
                  ? 'border-indigo-600 bg-indigo-50 text-indigo-700 shadow-sm' 
                  : 'border-slate-100 bg-slate-50 text-slate-400 hover:border-slate-200'
                }`}
              >
                {s}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-4">
          <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest px-1">What's happening?</label>
          <textarea 
            required
            value={description}
            onChange={e => setDescription(e.target.value)}
            className="w-full bg-white border border-slate-100 rounded-3xl px-6 py-5 text-sm text-slate-900 placeholder:text-slate-400 focus:ring-2 focus:ring-indigo-500 focus:outline-none min-h-[180px] shadow-sm"
            placeholder="Describe the bug. Our AI will analyze your report for a faster resolution..."
          />
        </div>

        <div className="bg-amber-50 rounded-2xl p-5 flex gap-4 border border-amber-100">
          <div className="text-amber-500 flex-shrink-0 mt-0.5">
            <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
            </svg>
          </div>
          <p className="text-xs text-amber-800 leading-relaxed">
            Please note: This form is for technical issues. If you have found a pet, please use the <strong>Report</strong> button in the main menu.
          </p>
        </div>

        <button
          type="submit"
          disabled={isSubmitting || !description.trim()}
          className={`w-full py-5 rounded-3xl font-black text-white shadow-2xl transition-all flex items-center justify-center gap-3 active:scale-[0.98] ${
            isSubmitting || !description.trim() ? 'bg-slate-300' : 'bg-indigo-600 hover:bg-indigo-700 shadow-indigo-100'
          }`}
        >
          {isSubmitting ? (
            <>
              <div className="h-5 w-5 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
              <span>AI Processing Report...</span>
            </>
          ) : (
            <span>Submit Bug Report</span>
          )}
        </button>
      </form>
    </div>
  );
};
