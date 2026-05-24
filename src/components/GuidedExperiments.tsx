import React, { useState, useEffect } from 'react';
import { Target, CheckCircle2, AlertCircle, RefreshCw, Trophy, ArrowRight, Play, BookOpen } from 'lucide-react';
import { SimulationState, MediumId, LightType } from '../types';
import { TASKS_REFLECTION, TASKS_REFRACTION, MEDIA_PRESETS, LIGHT_SOURCES } from '../constants';

interface GuidedExperimentsProps {
  state: SimulationState;
  onApplyPreset: (preset: Partial<SimulationState>) => void;
  onSwitchTab: (tabIndex: number) => void;
  activeTaskId: string | null;
  setActiveTaskId: (id: string | null) => void;
}

export default function GuidedExperiments({
  state,
  onApplyPreset,
  onSwitchTab,
  activeTaskId,
  setActiveTaskId
}: GuidedExperimentsProps) {
  const [selectedLessonClass, setSelectedLessonClass] = useState<'reflection' | 'refraction'>('reflection');

  const tasksList = selectedLessonClass === 'reflection' ? TASKS_REFLECTION : TASKS_REFRACTION;

  // Auto-adjust activeTaskId if it is not in the active category list
  useEffect(() => {
    const isStillValid = tasksList.some(t => t.id === activeTaskId);
    if (!isStillValid && tasksList.length > 0) {
      setActiveTaskId(tasksList[0].id);
    }
  }, [selectedLessonClass, activeTaskId, tasksList, setActiveTaskId]);

  const activeTask = tasksList.find(t => t.id === activeTaskId) || tasksList[0] || TASKS_REFLECTION[0];

  const n1 = state.medium1 === 'custom' ? state.customIndex1 : (MEDIA_PRESETS.find(m => m.id === state.medium1)?.index || 1.0);
  const n2 = state.medium2 === 'custom' ? state.customIndex2 : (MEDIA_PRESETS.find(m => m.id === state.medium2)?.index || 1.0);

  // Live checker conditions
  const checkMedium1 = state.medium1 === activeTask.targetSetup.medium1;
  const checkMedium2 = state.medium2 === activeTask.targetSetup.medium2;
  const checkLightType = activeTask.targetSetup.lightType 
    ? state.lightType === activeTask.targetSetup.lightType 
    : true;

  // Angle boundary constraint check
  let checkAngle = true;
  if (activeTask.targetSetup.angleMin !== undefined && activeTask.targetSetup.angleMax !== undefined) {
    checkAngle = state.incidentAngle >= activeTask.targetSetup.angleMin && state.incidentAngle <= activeTask.targetSetup.angleMax;
  }

  // Total internal reflection condition check
  let checkTIR = true;
  if (activeTask.targetSetup.isTotalInternalReflection) {
    if (n1 > n2) {
      const criticalAngleDeg = (Math.asin(n2 / n1) * 180) / Math.PI;
      checkTIR = state.incidentAngle > criticalAngleDeg;
    } else {
      checkTIR = false;
    }
  }

  // Task is finished when all targets are met
  const isCompleted = checkMedium1 && checkMedium2 && checkLightType && checkAngle && checkTIR;

  const handleResetLabToGuidedPreset = () => {
    const preset: Partial<SimulationState> = {
      medium1: activeTask.targetSetup.medium1,
      medium2: activeTask.targetSetup.medium2,
    };
    if (activeTask.targetSetup.lightType) {
      preset.lightType = activeTask.targetSetup.lightType;
    }
    
    // Set a baseline angle outside completion range so they still have to dial it in themselves
    if (activeTask.id === 'verify_laws') {
      preset.incidentAngle = 10.0;
    } else if (activeTask.id === 'normal_incidence') {
      preset.incidentAngle = 30.0;
    } else if (activeTask.id === 'find_critical') {
      preset.incidentAngle = 25.0; 
    } else if (activeTask.id === 'rainbow_dispersion') {
      preset.incidentAngle = 15.0;
    } else if (activeTask.id === 'escape_water') {
      preset.incidentAngle = 20.0;
    } else {
      preset.incidentAngle = 15.0;
    }
    onApplyPreset(preset);
  };

  const handleGoToSimulationLab = () => {
    onSwitchTab(0); // View Simulation Tab
    setTimeout(() => {
      const el = document.getElementById('physics_sim_container');
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    }, 100);
  };

  return (
    <div className="flex flex-col gap-6" id="guided_experiments_root">
      
      {/* Exercise Lesson Class Switcher */}
      <div className="bg-white border border-slate-200 rounded-2xl p-2 flex flex-col sm:flex-row items-center justify-between gap-3 shadow-xs">
        <span className="text-xs font-bold text-slate-500 pl-2 flex items-center gap-1.5 font-sans">
          <BookOpen className="w-4 h-4 text-indigo-600" />
          ជ្រើសរើសជំពូកលំហាត់អនុវត្ត៖
        </span>
        <div className="flex gap-1.5 w-full sm:w-auto">
          <button
            onClick={() => setSelectedLessonClass('reflection')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition flex-1 sm:flex-none cursor-pointer text-center ${
              selectedLessonClass === 'reflection'
                ? 'bg-indigo-600 text-white shadow-sm'
                : 'bg-slate-50 text-slate-600 hover:text-slate-900 hover:bg-slate-100'
            }`}
            id="btn_exercise_reflection_tab"
          >
            លំហាត់មេរៀនទី ២ ៖ ចំណាំងផ្លាត
          </button>
          <button
            onClick={() => setSelectedLessonClass('refraction')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition flex-1 sm:flex-none cursor-pointer text-center ${
              selectedLessonClass === 'refraction'
                ? 'bg-indigo-600 text-white shadow-sm'
                : 'bg-slate-50 text-slate-600 hover:text-slate-900 hover:bg-slate-100'
            }`}
            id="btn_exercise_refraction_tab"
          >
            លំហាត់មេរៀនទី ៣ ៖ ចំណាំងបង្វែរ
          </button>
        </div>
      </div>

      <div className="flex flex-col md:flex-row gap-6 max-w-5xl mx-auto w-full">
        {/* Task Sidebar Selector */}
        <div className="w-full md:w-[260px] shrink-0 flex flex-col gap-3">
          <h2 className="text-xs font-bold text-slate-400 uppercase tracking-widest pl-1 font-sans">កិច្ចការលំហាត់</h2>
          
          <div className="flex flex-col gap-2.5">
            {tasksList.map((task) => {
              const isSelected = task.id === activeTask.id;
              
              return (
                <button
                  key={task.id}
                  onClick={() => setActiveTaskId(task.id)}
                  className={`w-full text-left p-4 rounded-2xl border transition relative duration-200 active:scale-98 cursor-pointer ${
                    isSelected
                      ? 'bg-indigo-600 text-white border-indigo-600 shadow-md shadow-indigo-100 font-sans'
                      : 'bg-white text-slate-700 border-slate-200 hover:border-slate-300 font-sans'
                  }`}
                  id={`btn_mission_tab_${task.id}`}
                >
                  <div className="flex items-start gap-3">
                    <Target className={`w-5 h-5 shrink-0 mt-0.5 ${isSelected ? 'text-indigo-200' : 'text-indigo-600'}`} />
                    <div className="flex flex-col gap-0.5">
                      <h3 className="text-xs font-extrabold font-sans leading-snug line-clamp-2">{task.titleKh}</h3>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>

          <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 mt-2">
            <h4 className="text-xs font-extrabold text-amber-800 flex items-center gap-1.5 font-sans">
              <AlertCircle className="w-3.5 h-3.5" />
              <span>ការណែនាំអនុវត្ត</span>
            </h4>
            <p className="text-[11px] text-amber-700 leading-relaxed font-sans mt-1">
              សូមជ្រើសរើសលំហាត់អនុវត្តខាងលើ រួចចុចលើប៊ូតុង «កំណត់ឡាបឡើងវិញ» ឬចូលទៅទាញ និងបង្វិលសន្ទស្សន៍ និងមុំឧបករណ៍នៅក្នុងបន្ទប់ពិសោធន៍ ឱ្យត្រូវទៅតាមផែនការបង្ហើយកិច្ចការ!
            </p>
          </div>
        </div>

        {/* Task Detail Panel */}
        <div className="flex-1 bg-white border border-slate-200 rounded-3xl p-6 sm:p-8 shadow-sm relative w-full">
          
          {/* Mission Title Header */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-5 mb-6">
            <div className="flex flex-col">
              <div className="flex items-center gap-2 mb-1">
                <span className="text-[10px] bg-indigo-50 text-indigo-700 font-bold px-2 py-0.5 rounded-full font-sans uppercase tracking-wider">
                  លំហាត់ពិសោធន៍សកម្ម
                </span>
                {isCompleted && (
                  <span className="text-[10px] bg-emerald-100 text-emerald-800 font-bold px-2 py-0.5 rounded-full font-sans flex items-center gap-1 shadow-sm">
                    ✓ សម្រេចបានជោគជ័យ
                  </span>
                )}
              </div>
              
              <h1 className="text-lg sm:text-xl font-extrabold text-slate-900 font-sans tracking-tight">
                {activeTask.titleKh}
              </h1>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={handleResetLabToGuidedPreset}
                className="px-3.5 py-2 border border-slate-200 hover:border-slate-300 text-slate-600 bg-white hover:bg-slate-50 font-semibold text-xs rounded-xl flex items-center gap-1.5 transition active:scale-95 cursor-pointer h-10"
                title="រៀបចំតុពិសោធន៍ជាថ្មីសម្រាប់កិច្ចការនេះ"
                id="btn_reset_mission_setup"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>រៀបចំឡាបឡើងវិញ</span>
              </button>
            </div>
          </div>

          {/* Description */}
          <div className="bg-slate-50 rounded-2xl p-5 border border-slate-100 mb-6">
            <span className="text-xs font-bold text-slate-400 font-sans tracking-wider block mb-1">គោលបំណងនៃលំហាត់៖</span>
            <p className="text-sm text-slate-700 font-sans leading-relaxed font-medium">
              {activeTask.descriptionKh}
            </p>
          </div>

          {/* Live Conditions Checklist */}
          <div className="mb-6">
            <h4 className="text-xs font-extrabold text-slate-500 uppercase tracking-wider mb-3 font-sans">
              លក្ខខណ្ឌតម្រូវការលើស៊ីមុយឡាទ័រ (ដើម្បីទទួលបានជោគជ័យ)
            </h4>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5" id="mission_checklist_grid">
              
              {/* Condition 1: Medium 1 */}
              <div className={`p-4 rounded-xl border flex items-center justify-between transition ${
                checkMedium1 
                  ? 'bg-emerald-50/50 border-emerald-200 text-emerald-950' 
                  : 'bg-white border-slate-200/80 text-slate-700'
              }`}>
                <div className="flex flex-col gap-0.5">
                  <span className="text-[10px] text-slate-400 font-mono">មជ្ឈដ្ឋានទី ១ (ខាងលើ)</span>
                  <span className="text-xs font-bold font-sans">
                    តម្រូវឱ្យជ្រើស៖ <span className="text-indigo-700 underline font-extrabold">{MEDIA_PRESETS.find(m => m.id === activeTask.targetSetup.medium1)?.nameKh}</span>
                  </span>
                </div>
                {checkMedium1 ? (
                  <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                ) : (
                  <span className="w-5 h-5 rounded-full border-2 border-slate-200 shrink-0"></span>
                )}
              </div>

              {/* Condition 2: Medium 2 */}
              <div className={`p-4 rounded-xl border flex items-center justify-between transition ${
                checkMedium2 
                  ? 'bg-emerald-50/50 border-emerald-200 text-emerald-950' 
                  : 'bg-white border-slate-200/80 text-slate-700'
              }`}>
                <div className="flex flex-col gap-0.5">
                  <span className="text-[10px] text-slate-400 font-mono">មជ្ឈដ្ឋានទី ២ (ខាងក្រោម)</span>
                  <span className="text-xs font-bold font-sans">
                    តម្រូវឱ្យជ្រើស៖ <span className="text-indigo-700 underline font-extrabold">{MEDIA_PRESETS.find(m => m.id === activeTask.targetSetup.medium2)?.nameKh}</span>
                  </span>
                </div>
                {checkMedium2 ? (
                  <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                ) : (
                  <span className="w-5 h-5 rounded-full border-2 border-slate-200 shrink-0"></span>
                )}
              </div>

              {/* Condition 3: Light Source */}
              {activeTask.targetSetup.lightType && (
                <div className={`p-4 rounded-xl border flex items-center justify-between transition ${
                  checkLightType 
                    ? 'bg-emerald-50/50 border-emerald-200 text-emerald-950' 
                    : 'bg-white border-slate-200/80 text-slate-700'
                }`}>
                  <div className="flex flex-col gap-0.5">
                    <span className="text-[10px] text-slate-400 font-mono">ឡាស៊ែរប្រភពពន្លឺ</span>
                    <span className="text-xs font-bold font-sans">
                      តម្រូវឱ្យជ្រើស៖ <span className="text-indigo-700 underline font-extrabold">{LIGHT_SOURCES.find(l => l.type === activeTask.targetSetup.lightType)?.nameKh}</span>
                    </span>
                  </div>
                  {checkLightType ? (
                    <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                  ) : (
                    <span className="w-5 h-5 rounded-full border-2 border-slate-200 shrink-0"></span>
                  )}
                </div>
              )}

              {/* Condition 4: Angle or TIR */}
              <div className={`p-4 rounded-xl border flex items-center justify-between transition ${
                (checkAngle && checkTIR) 
                  ? 'bg-emerald-50/50 border-emerald-200 text-emerald-950' 
                  : 'bg-white border-slate-200/80 text-slate-700'
              }`}>
                <div className="flex flex-col gap-0.5">
                  <span className="text-[10px] text-slate-400 font-mono">មុំពន្លឺ និង បាតុភូតរូបវិទ្យា</span>
                  <span className="text-xs font-bold font-sans">
                    {activeTask.targetSetup.isTotalInternalReflection ? (
                      <span>តម្រូវឱ្យកើត៖ <span className="text-red-700 font-bold decoration-wavy underline">ចំណាំងផ្លាតត្រឡប់ស្រុង</span></span>
                    ) : (
                      <span>តម្រូវឱ្យមុំចាំងប៉ះ i៖ <span className="text-indigo-700 font-mono font-bold">{activeTask.targetSetup.angleMin}° ដល់ {activeTask.targetSetup.angleMax}°</span></span>
                    )}
                  </span>
                </div>
                {(checkAngle && checkTIR) ? (
                  <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                ) : (
                  <span className="w-5 h-5 rounded-full border-2 border-slate-200 shrink-0"></span>
                )}
              </div>
            </div>
          </div>

          {/* Reward Success Box */}
          {isCompleted ? (
            <div className="bg-emerald-50 border-2 border-emerald-200 rounded-2xl p-5 shadow-sm animate-fade-in" id="rewards_success_completed">
              <div className="flex items-start gap-4">
                <div className="p-2.5 bg-emerald-600 text-white rounded-xl shadow-md shrink-0">
                  <Trophy className="w-6 h-6" />
                </div>
                <div className="flex flex-col">
                  <h3 className="text-base font-extrabold text-emerald-800 font-sans">🎉 លំហាត់បានសម្រេចជោគជ័យ!</h3>
                  <p className="text-xs sm:text-sm text-emerald-700 mt-1 font-sans font-semibold leading-relaxed">
                    {activeTask.successMessageKh}
                  </p>
                </div>
              </div>
            </div>
          ) : (
            /* Hint Box */
            <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 flex gap-3">
              <AlertCircle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
              <div className="flex flex-col gap-1">
                <span className="text-xs font-extrabold text-amber-800 font-sans">តម្រុយរៀនសូត្រ (Hint)</span>
                <p className="text-xs text-amber-700 leading-relaxed font-sans font-medium">
                  {activeTask.hintKh}
                </p>
              </div>
            </div>
          )}

          {/* Action Footer */}
          <div className="mt-8 pt-5 border-t border-slate-100 flex justify-end">
            <button
              onClick={handleGoToSimulationLab}
              className="px-6 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs rounded-xl flex items-center justify-center gap-2 transition hover:shadow-md active:scale-98 cursor-pointer"
              id="btn_back_to_lab"
            >
              <Play className="w-3.5 h-3.5 fill-current" />
              <span>បើកតុពិសោធន៍សាកល្បងលំហាត់សកម្ម</span>
            </button>
          </div>

        </div>
      </div>
    </div>
  );
}
