/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { Sparkles, BookOpen, Target, HelpCircle, GraduationCap, Compass, RotateCcw } from 'lucide-react';
import Simulator from './components/Simulator';
import MirrorsSimulator from './components/MirrorsSimulator';
import Lessons from './components/Lessons';
import GuidedExperiments from './components/GuidedExperiments';
import Quiz from './components/Quiz';
import { SimulationState } from './types';

export default function App() {
  const [activeTab, setActiveTab] = useState<number>(0);
  const [activeLabRoom, setActiveLabRoom] = useState<'refraction' | 'mirrors'>('refraction');
  
  // Master simulation configurations
  const [simState, setSimState] = useState<SimulationState>({
    medium1: 'air',
    medium2: 'glass',
    customIndex1: 1.00,
    customIndex2: 1.50,
    incidentAngle: 45.0,
    lightType: 'green',
    showProtractor: true,
    showNormal: true,
    showValues: true,
    intensityPercent: true,
    showReflectedRay: true,
    showRefractedRay: true
  });

  const [activeTaskId, setActiveTaskId] = useState<string | null>('find_critical');

  const handleSimStateChange = (update: Partial<SimulationState>) => {
    setSimState(prev => ({ ...prev, ...update }));
  };

  const applyPreset = (preset: Partial<SimulationState>) => {
    setSimState(prev => ({ ...prev, ...preset }));
  };

  const handleResetSimulator = () => {
    setSimState({
      medium1: 'air',
      medium2: 'water',
      customIndex1: 1.00,
      customIndex2: 1.33,
      incidentAngle: 45.0,
      lightType: 'green',
      showProtractor: true,
      showNormal: true,
      showValues: true,
      intensityPercent: true,
      showReflectedRay: true,
      showRefractedRay: true
    });
  };

  return (
    <div className="min-h-screen bg-slate-50 font-sans text-slate-800 flex flex-col">
      
      {/* Top Professional Educational Banner */}
      <header className="bg-white border-b border-slate-200 py-5 px-4 sm:px-6 shadow-xs relative overflow-hidden shrink-0">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          
          <div className="flex items-center gap-3.5">
            <div className="p-3 bg-indigo-600 text-white rounded-2xl shadow-md shadow-indigo-100 flex items-center justify-center">
              <GraduationCap className="w-7 h-7" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-lg sm:text-xl font-extrabold text-slate-900 font-sans tracking-tight leading-none">
                  ពិសោធន៍ចំណាំងផ្លាតពន្លឺ
                </h1>
                <span className="text-[10px] bg-indigo-50 text-indigo-700 font-bold px-2 py-0.5 rounded-full font-mono uppercase tracking-wider">
                  Optics Lab v2.0
                </span>
              </div>
              <p className="text-xs text-slate-500 font-sans mt-1 leading-snug">
                កម្មវិធីពិសោធន៍រូបវិទ្យាអន្តរកម្ម ស្តីពីចំណាំងផ្លាត និងចំណាំងផ្លាតត្រឡប់ស្រុងនៃពន្លឺ (Reflection & Refraction)
              </p>
            </div>
          </div>

          {/* Quick controls on the top */}
          <div className="flex items-center gap-2 self-stretch md:self-auto justify-end">
            <button
              onClick={handleResetSimulator}
              className="px-4 py-2 text-xs font-bold text-slate-600 hover:text-slate-800 bg-slate-100 hover:bg-slate-200 active:scale-95 transition rounded-xl flex items-center gap-2 cursor-pointer h-10 border border-slate-200/40"
              title="កំណត់ឧបករណ៍ពិសោធន៍លំនាំដើមឡើងវិញ"
              id="btn_reset_main_simulation"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>កំណត់ឡើងវិញ (Reset Lab)</span>
            </button>
          </div>

        </div>
      </header>

      {/* Main Container */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-4 sm:p-6 flex flex-col gap-6">
        
        {/* Navigation Tabs Area */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4 border-b border-slate-200 pb-3" id="navigation_tabs_wrapper">
          
          <div className="flex overflow-x-auto gap-1 bg-slate-200/60 p-1 rounded-2xl border border-slate-200 w-full sm:w-auto" id="nav_tabs">
            
            {/* Tab 1: Simulator */}
            <button
              onClick={() => setActiveTab(0)}
              className={`flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl font-sans text-xs font-bold transition whitespace-nowrap cursor-pointer flex-1 sm:flex-none ${
                activeTab === 0
                  ? 'bg-white text-indigo-700 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-white/40'
              }`}
              id="tab_simulator"
            >
              <Compass className="w-3.5 h-3.5" />
              <span>បន្ទប់ពិសោធន៍ផ្ទាល់</span>
            </button>

            {/* Tab 2: Lessons */}
            <button
              onClick={() => setActiveTab(1)}
              className={`flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl font-sans text-xs font-bold transition whitespace-nowrap cursor-pointer flex-1 sm:flex-none ${
                activeTab === 1
                  ? 'bg-white text-indigo-700 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-white/40'
              }`}
              id="tab_lessons"
            >
              <BookOpen className="w-3.5 h-3.5" />
              <span>មេរៀនរូបវិទ្យាសង្ខេប</span>
            </button>

            {/* Tab 3: Missions */}
            <button
              onClick={() => setActiveTab(2)}
              className={`flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl font-sans text-xs font-bold transition whitespace-nowrap cursor-pointer flex-1 sm:flex-none ${
                activeTab === 2
                  ? 'bg-white text-indigo-700 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-white/40'
              }`}
              id="tab_missions"
            >
              <Target className="w-3.5 h-3.5" />
              <span>បេសកកម្មរៀនសូត្រ</span>
            </button>

            {/* Tab 4: Quiz */}
            <button
              onClick={() => setActiveTab(3)}
              className={`flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl font-sans text-xs font-bold transition whitespace-nowrap cursor-pointer flex-1 sm:flex-none ${
                activeTab === 3
                  ? 'bg-white text-indigo-700 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-white/40'
              }`}
              id="tab_quiz"
            >
              <HelpCircle className="w-3.5 h-3.5" />
              <span>កម្រងសំណួរវាស់ដឹង</span>
            </button>

          </div>

          <div className="hidden md:flex items-center gap-1.5 text-[11px] font-mono text-slate-400 bg-slate-100 px-3 py-1.5 rounded-full border border-slate-200/50">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
            <span>សិក្សាដោយការអនុវត្តផ្ទាល់ (Practice-based learning)</span>
          </div>
        </div>

        {/* Dynamic Display Panel */}
        <div className="flex-1">
          {activeTab === 0 && (
            <div className="animate-fade-in flex flex-col gap-6">
              {/* Room Selector segment controller */}
              <div className="flex flex-col sm:flex-row items-center justify-between gap-4 bg-white p-3.5 rounded-2xl border border-slate-200/60 shadow-xs">
                <div className="flex items-center gap-2.5">
                  <span className="flex h-2.5 w-2.5 relative">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-indigo-400 opacity-75"></span>
                    <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-indigo-600"></span>
                  </span>
                  <span className="text-xs font-extrabold text-slate-700 font-sans uppercase tracking-wider">
                    ជ្រើសរើសបន្ទប់ពិសោធន៍ (LAB ROOM)
                  </span>
                </div>
                <div className="flex gap-2 w-full sm:w-auto bg-slate-100 p-1.5 rounded-xl border border-slate-200/40">
                  <button
                    onClick={() => setActiveLabRoom('refraction')}
                    className={`flex-1 sm:flex-none text-xs font-black px-4 py-2 rounded-lg transition duration-200 cursor-pointer ${
                      activeLabRoom === 'refraction'
                        ? 'bg-white text-indigo-700 shadow-xs'
                        : 'text-slate-650 hover:text-slate-900 bg-transparent'
                    }`}
                    id="btn_room_one"
                  >
                    បន្ទប់ទី១៖ ចំណាំងផ្លាតពន្លឺ (Refraction Lab)
                  </button>
                  <button
                    onClick={() => setActiveLabRoom('mirrors')}
                    className={`flex-1 sm:flex-none text-xs font-black px-4 py-2 rounded-lg transition duration-200 cursor-pointer ${
                      activeLabRoom === 'mirrors'
                        ? 'bg-white text-indigo-700 shadow-xs'
                        : 'text-slate-650 hover:text-slate-900 bg-transparent'
                    }`}
                    id="btn_room_two"
                  >
                    បន្ទប់ទី២៖ កញ្ចក់ប្លង់ និងស្វ៊ែរ (Mirrors Lab)
                  </button>
                </div>
              </div>

              {activeLabRoom === 'refraction' ? (
                <Simulator 
                  state={simState} 
                  onChange={handleSimStateChange} 
                />
              ) : (
                <MirrorsSimulator />
              )}
            </div>
          )}

          {activeTab === 1 && (
            <div className="animate-fade-in">
              <Lessons 
                onApplyPreset={applyPreset} 
                onSwitchTab={setActiveTab} 
              />
            </div>
          )}

          {activeTab === 2 && (
            <div className="animate-fade-in">
              <GuidedExperiments 
                state={simState}
                onApplyPreset={applyPreset}
                onSwitchTab={setActiveTab}
                activeTaskId={activeTaskId}
                setActiveTaskId={setActiveTaskId}
              />
            </div>
          )}

          {activeTab === 3 && (
            <div className="animate-fade-in">
              <Quiz />
            </div>
          )}
        </div>

      </main>

      {/* Humble Footer */}
      <footer className="bg-slate-900 text-slate-400 text-xs py-6 px-4 shrink-0 border-t border-slate-800 text-center">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4 font-sans">
          <p className="leading-relaxed">
            © ២០២៦ កម្មវិធីជំនួយការសិក្សារូបវិទ្យាវិទ្យាល័យ - ស្ដីពីចំណាំងផ្លាតនៃពន្លឺ។ រក្សាសិទ្ធិគ្រប់យ៉ាង។
          </p>
          <p className="font-mono text-[10px] text-slate-500 select-none">
            Designed for STEM Excellence in Cambodia • Bilingual Khmer/English
          </p>
        </div>
      </footer>

    </div>
  );
}

