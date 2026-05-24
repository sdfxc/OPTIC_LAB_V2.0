import React, { useState } from 'react';
import { BookOpen, Sparkles, AlertCircle, ArrowRight, Compass, HelpCircle } from 'lucide-react';
import { SimulationState } from '../types';
import { LESSONS_REFLECTION, LESSONS_REFRACTION } from '../constants';

interface LessonsProps {
  onApplyPreset: (preset: Partial<SimulationState>) => void;
  onSwitchTab: (tabIndex: number) => void;
}

export default function Lessons({ onApplyPreset, onSwitchTab }: LessonsProps) {
  const [selectedLesson, setSelectedLesson] = useState<'reflection' | 'refraction'>('reflection');

  const lessonChapters = selectedLesson === 'reflection' ? LESSONS_REFLECTION : LESSONS_REFRACTION;

  const handleApply = (preset: any) => {
    onApplyPreset(preset);
    onSwitchTab(0); // Switch focus back to 'Simulator' tab
    
    // Smooth scroll back to top of the simulator
    setTimeout(() => {
      const el = document.getElementById('physics_sim_container');
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    }, 150);
  };

  return (
    <div className="flex flex-col gap-6 max-w-4xl mx-auto" id="physics_lessons_view">
      
      {/* Lesson Selector Switcher Tab Bar */}
      <div className="bg-white border border-slate-200 rounded-2xl p-2 flex flex-col sm:flex-row items-center justify-between gap-3 shadow-xs">
        <span className="text-xs font-bold text-slate-500 pl-2 flex items-center gap-1.5 font-sans">
          <BookOpen className="w-4 h-4 text-indigo-600" />
          ជ្រើសរើសមេរៀនស្វ័យសិក្សា៖
        </span>
        <div className="flex gap-1.5 w-full sm:w-auto">
          <button
            onClick={() => setSelectedLesson('reflection')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition flex-1 sm:flex-none cursor-pointer text-center ${
              selectedLesson === 'reflection'
                ? 'bg-indigo-600 text-white shadow-sm'
                : 'bg-slate-50 text-slate-600 hover:text-slate-900 hover:bg-slate-100'
            }`}
            id="btn_lesson_reflection_tab"
          >
            មេរៀនទី ២៖ ចំណាំងផ្លាតនៃពន្លឺ
          </button>
          <button
            onClick={() => setSelectedLesson('refraction')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition flex-1 sm:flex-none cursor-pointer text-center ${
              selectedLesson === 'refraction'
                ? 'bg-indigo-600 text-white shadow-sm'
                : 'bg-slate-50 text-slate-600 hover:text-slate-900 hover:bg-slate-100'
            }`}
            id="btn_lesson_refraction_tab"
          >
            មេរៀនទី ៣៖ ចំណាំងបង្វែរនៃពន្លឺ
          </button>
        </div>
      </div>

      {/* Title block based on active lesson */}
      <div className="bg-slate-900 text-white rounded-3xl p-6 sm:p-8 shadow-md relative overflow-hidden">
        <div className="absolute right-0 bottom-0 translate-x-12 translate-y-12 opacity-10 pointer-events-none">
          <BookOpen className="w-64 h-64" />
        </div>
        
        <div className="flex items-center gap-3 mb-3">
          <span className="p-2 bg-indigo-500/20 text-indigo-400 rounded-xl">
            <BookOpen className="w-6 h-6" />
          </span>
          <span className="text-xs font-bold text-indigo-300 uppercase tracking-wider font-mono">
            {selectedLesson === 'reflection' ? 'មេរៀនរូបវិទ្យាទី២ (ចំណាំងផ្លាត)' : 'មេរៀនរូបវិទ្យាទី៣ (ចំណាំងបង្វែរ)'}
          </span>
        </div>

        <h1 className="text-2xl sm:text-3xl font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-white to-slate-200 font-sans tracking-tight">
          {selectedLesson === 'reflection' ? 'មេរៀនទី ២ ៖ ចំណាំងផ្លាតនៃពន្លឺ' : 'មេរៀនទី ៣ ៖ ចំណាំងបង្វែរនៃពន្លឺ'}
        </h1>
        <p className="text-sm text-slate-300 max-w-2xl mt-2 leading-relaxed">
          {selectedLesson === 'reflection' 
            ? 'ស្វែងយល់ពីច្បាប់ចំណាំងផ្លាតពន្លឺ i = r មុំចាំងប៉ះ i និងមុំចាំងផ្លាត r ព្រមទាំងការសិក្សាពីលក្ខណៈរូបភាពឆ្លុះក្នុងកញ្ចក់ប្លង់ និងកញ្ចក់ស្វ៊ែរផត-ប៉ោង។'
            : 'សិក្សាពីបាតុភូតពន្លឺងាកទិសដៅ ឬប្តូរល្បឿនកាលណាឆ្លងកាត់ផ្ទៃខណ្ឌរវាងមជ្ឈដ្ឋានពីរដែលមានសន្ទស្សន៍ខុសគ្នា និងផលជម្រៅបោកប្រាស់។'
          }
        </p>
      </div>

      {/* Chapters grid */}
      <div className="grid grid-cols-1 gap-6">
        {lessonChapters.map((chapter) => (
          <div 
            key={chapter.id}
            className="bg-white border border-slate-200 rounded-2xl shadow-sm p-6 flex flex-col md:flex-row gap-6 hover:shadow transition"
          >
            {/* Left Content Column */}
            <div className="flex-1 flex flex-col justify-between">
              <div>
                <span className="text-xs font-bold text-indigo-600 uppercase tracking-widest font-mono">ជំពូក {chapter.chapterNum}</span>
                <h2 className="text-lg font-bold text-slate-900 mt-1 font-sans">{chapter.titleKh}</h2>
                
                <p className="text-sm font-semibold text-slate-700 mt-3.5 leading-relaxed bg-indigo-50/50 p-3.5 border-l-4 border-indigo-505 border-indigo-500 rounded-r-xl">
                  {chapter.descriptionKh}
                </p>

                <p className="text-sm text-slate-600 mt-4 leading-relaxed font-sans">
                  {chapter.detailsKh}
                </p>
              </div>

              {/* Apply Preset Action Box */}
              <div className="mt-6 p-4 bg-slate-50 border border-slate-100 rounded-xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                <div className="flex flex-col gap-0.5">
                  <span className="text-[10px] text-slate-400 font-mono uppercase tracking-wider">ការសាកល្បងពិសោធន៍ជាក់ស្តែង</span>
                  <span className="text-xs font-bold text-slate-700 font-sans">{chapter.setupText}</span>
                </div>
                <button
                  onClick={() => handleApply(chapter.actionPreset)}
                  className="w-full sm:w-auto px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-xs rounded-xl flex items-center justify-center gap-2 transition hover:shadow-sm active:scale-98 cursor-pointer"
                  id={`btn_apply_lesson_${chapter.id}`}
                >
                  <Compass className="w-4 h-4" />
                  <span>បើកឧបករណ៍សាកល្បង</span>
                </button>
              </div>
            </div>

            {/* Right Formula & Interactive Visual Representation Column */}
            <div className="w-full md:w-[260px] shrink-0 flex flex-col justify-center items-center bg-slate-50 rounded-2xl border border-slate-100 p-5 mt-4 md:mt-0 text-center">
              <span className="text-[10px] text-slate-400 font-mono uppercase tracking-wider mb-2">រូបមន្ត និងច្បាប់គន្លឹះ</span>
              <div className="bg-slate-900 text-emerald-400 px-4 py-3 rounded-xl font-mono text-sm font-bold shadow-inner inline-block my-2 tracking-wide w-full leading-relaxed">
                {chapter.formula}
              </div>

              {/* Special Contextual Tip Elements */}
              {chapter.id === 'ref_law' && (
                <div className="mt-4 p-3.5 bg-amber-50 border border-amber-100 rounded-xl text-[11px] text-amber-800 text-left leading-relaxed flex gap-2">
                  <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                  <span>
                    <strong>ច្បាប់ចំណាំងផ្លាត៖</strong> ទោះបីជាអ្នកជ្រើសរើសមជ្ឈដ្ឋានខុសគ្នាយ៉ាងណាក៏ដោយ មុំចាំងផ្លាត r គឺតែងតែស្មើ មុំចាំងប៉ះ i ជានិច្ច ព្រោះពន្លឺផ្លាតឡើងលើក្នុងមជ្ឈដ្ឋានទី១ដដែល។
                  </span>
                </div>
              )}

              {chapter.id === 'ref_spherical_mirror' && (
                <div className="mt-4 p-3.5 bg-indigo-50 border border-indigo-100 rounded-xl text-[11px] text-indigo-950 text-left leading-relaxed flex gap-2 w-full">
                  <Sparkles className="w-4 h-4 text-indigo-600 shrink-0 mt-0.5" />
                  <span>
                    <strong>លក្ខណៈសំខាន់៖</strong> កញ្ចក់ស្វ៊ែរផតប្រមូលផ្តុំពន្លឺ ចំណែកកញ្ចក់ស្វ៊ែរប៉ោងផ្តល់រូបភាពតូចជាងមុន ប៉ុន្តែផ្តល់ដែនគំហើញធំទូលាយមើលក្រោយបានឆ្ងាយ។
                  </span>
                </div>
              )}

              {chapter.id === 'refr_apparent' && (
                <div className="mt-4 p-3.5 bg-amber-50 border border-amber-100 rounded-xl text-[11px] text-amber-900 text-left leading-relaxed flex gap-2">
                  <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                  <span>
                    <strong>គ្រោះថ្នាក់៖</strong> ទឹកទន្លេ ឬអាងហែលទឹកមើលពីខាងលើទៅហាក់ដូចជាមានជម្រៅតែ ១.៥ ម៉ែត្រ ប៉ុន្តែជម្រៅពិតប្រាកដ d អាចមានរហូតដល់ ២.០ ម៉ែត្រ ដោយសារជម្រៅបោកប្រាស់។
                  </span>
                </div>
              )}

              {chapter.id === 'refr_dispersion' && (
                <div className="mt-4 p-3 w-full bg-slate-900 text-white rounded-xl flex flex-col gap-1 text-[10px] font-mono leading-none items-center">
                  <span className="text-slate-400">ស្បិចពណ៌ឥន្ទធនូទាំង ៧</span>
                  <div className="flex gap-1.5 w-full justify-center mt-2.5">
                    <span className="w-2.5 h-2.5 rounded-full bg-red-500 shadow" title="ក្រហម"></span>
                    <span className="w-2.5 h-2.5 rounded-full bg-orange-500 shadow" title="លឿងទុំ"></span>
                    <span className="w-2.5 h-2.5 rounded-full bg-yellow-500 shadow" title="លឿង"></span>
                    <span className="w-2.5 h-2.5 rounded-full bg-green-500 shadow" title="បៃតង"></span>
                    <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 shadow" title="ខៀវខ្ចី"></span>
                    <span className="w-2.5 h-2.5 rounded-full bg-blue-500 shadow" title="ខៀវ"></span>
                    <span className="w-2.5 h-2.5 rounded-full bg-purple-500 shadow" title="ស្វាយ"></span>
                  </div>
                </div>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
