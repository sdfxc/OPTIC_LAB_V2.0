import React, { useState } from 'react';
import { Award, HelpCircle, CheckCircle, XCircle, ArrowRight, RotateCcw, AlertCircle, BookOpen } from 'lucide-react';
import { QUIZ_REFLECTION, QUIZ_REFRACTION } from '../constants';

export default function Quiz() {
  const [selectedLessonClass, setSelectedLessonClass] = useState<'reflection' | 'refraction'>('reflection');
  
  const activeQuizList = selectedLessonClass === 'reflection' ? QUIZ_REFLECTION : QUIZ_REFRACTION;

  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [selectedAnswers, setSelectedAnswers] = useState<(number | null)[]>(new Array(activeQuizList.length).fill(null));
  const [isSubmitted, setIsSubmitted] = useState<boolean[]>(new Array(activeQuizList.length).fill(false));
  const [quizFinished, setQuizFinished] = useState(false);

  const currentQuestion = activeQuizList[currentQuestionIndex] || activeQuizList[0];
  const userChoice = selectedAnswers[currentQuestionIndex];
  const answered = isSubmitted[currentQuestionIndex];

  const handleSwitchLessonClass = (lesson: 'reflection' | 'refraction') => {
    setSelectedLessonClass(lesson);
    const newList = lesson === 'reflection' ? QUIZ_REFLECTION : QUIZ_REFRACTION;
    setCurrentQuestionIndex(0);
    setSelectedAnswers(new Array(newList.length).fill(null));
    setIsSubmitted(new Array(newList.length).fill(false));
    setQuizFinished(false);
  };

  const handleSelectOption = (index: number) => {
    if (answered) return; 
    const newAnswers = [...selectedAnswers];
    newAnswers[currentQuestionIndex] = index;
    setSelectedAnswers(newAnswers);

    const newSubmissions = [...isSubmitted];
    newSubmissions[currentQuestionIndex] = true;
    setIsSubmitted(newSubmissions);
  };

  const handleNext = () => {
    if (currentQuestionIndex < activeQuizList.length - 1) {
      setCurrentQuestionIndex(prev => prev + 1);
    } else {
      setQuizFinished(true);
    }
  };

  const handleRetake = () => {
    setCurrentQuestionIndex(0);
    setSelectedAnswers(new Array(activeQuizList.length).fill(null));
    setIsSubmitted(new Array(activeQuizList.length).fill(false));
    setQuizFinished(false);
  };

  // Calculate scores
  const getScore = () => {
    return selectedAnswers.reduce((total, ans, idx) => {
      if (ans === activeQuizList[idx].correctIndex) {
        return total + 1;
      }
      return total;
    }, 0);
  };

  const score = getScore();
  const percentage = Math.round((score / activeQuizList.length) * 100);

  // Khmer appraisal messages matches score
  const getAppraisal = () => {
    if (score === activeQuizList.length) {
      return {
        title: 'ពិតជាអស្ចារ្យណាស់! 🏆',
        text: 'អ្នកបានឆ្លើយត្រូវគ្រប់សំណួរទាំងអស់! អ្នកបានយល់ដឹងពីមេរៀនរូបវិទ្យា ច្បាប់ពន្លឺ និងបាតុភូតពាក់ព័ន្ធបានល្អឥតខ្ចោះខ្ពស់បំផុត។'
      };
    } else if (score >= 4) {
      return {
        title: 'ធ្វើបានល្អណាស់! 🌟',
        text: 'អ្នកយល់ច្បាស់ពីមេរៀនរូបវិទ្យាគ្រឹះភាគច្រើនហើយ។ សាកល្បងអានសំណួរដែលខុសបន្ថែមទៀត ដើម្បីបង្កើនការយល់ដឹង។'
      };
    } else {
      return {
        title: 'ព្យាយាមម្តងទៀតណា! 💪',
        text: 'កុំទាន់បាក់ទឹកចិត្ត! រូបវិទ្យាទាមទារការសង្កេត និងអនុវត្ត។ សាកល្បងទៅអាន «មេរៀនសង្ខេប» រួចមកធ្វើតេស្តម្តងទៀត ដើម្បីទទួលបានពិន្ទុប្រសើរជាងនេះ!'
      };
    }
  };

  const appraisal = getAppraisal();

  return (
    <div className="max-w-3xl mx-auto flex flex-col gap-6" id="quiz_view_container">
      
      {/* Lesson Quiz Switcher */}
      <div className="bg-white border border-slate-200 rounded-2xl p-2 flex flex-col sm:flex-row items-center justify-between gap-3 shadow-xs">
        <span className="text-xs font-bold text-slate-500 pl-2 flex items-center gap-1.5 font-sans">
          <HelpCircle className="w-4 h-4 text-indigo-600" />
          ជ្រើសរើសតេស្តវាស់ដឹងមេរៀន៖
        </span>
        <div className="flex gap-1.5 w-full sm:w-auto">
          <button
            onClick={() => handleSwitchLessonClass('reflection')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition flex-1 sm:flex-none cursor-pointer text-center ${
              selectedLessonClass === 'reflection'
                ? 'bg-indigo-600 text-white shadow-sm'
                : 'bg-slate-50 text-slate-600 hover:text-slate-900 hover:bg-slate-100'
            }`}
            id="btn_quiz_select_reflection"
          >
            តេស្តមេរៀនទី ២ ៖ ចំណាំងផ្លាត
          </button>
          <button
            onClick={() => handleSwitchLessonClass('refraction')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition flex-1 sm:flex-none cursor-pointer text-center ${
              selectedLessonClass === 'refraction'
                ? 'bg-indigo-600 text-white shadow-sm'
                : 'bg-slate-50 text-slate-600 hover:text-slate-900 hover:bg-slate-100'
            }`}
            id="btn_quiz_select_refraction"
          >
            តេស្តមេរៀនទី ៣ ៖ ចំណាំងបង្វែរ
          </button>
        </div>
      </div>

      {/* Quiz Game Active Screen */}
      {!quizFinished ? (
        <div className="bg-white border border-slate-200 rounded-3xl p-6 sm:p-8 shadow-sm">
          
          {/* Header Progress Tracker */}
          <div className="flex justify-between items-center border-b border-slate-100 pb-4 mb-6">
            <div className="flex items-center gap-2">
              <span className="p-2 bg-indigo-50 text-indigo-600 rounded-xl">
                <HelpCircle className="w-5 h-5" />
              </span>
              <div className="flex flex-col">
                <span className="text-xs font-bold text-slate-500 uppercase tracking-widest font-sans">កម្រងសំណួរស្ទង់ការយល់ដឹង</span>
                <span className="text-[11px] font-bold text-indigo-600 font-sans">
                  {selectedLessonClass === 'reflection' ? 'មេរៀនទី ២ ៖ ចំណាំងផ្លាតនៃពន្លឺ' : 'មេរៀនទី ៣ ៖ ចំណាំងបង្វែរនៃពន្លឺ'}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-slate-500 font-mono">សំណួរ {currentQuestionIndex + 1}/{activeQuizList.length}</span>
              <div className="w-24 bg-slate-100 rounded-full h-1.5 overflow-hidden">
                <div 
                  className="bg-indigo-600 h-full transition-all duration-300"
                  style={{ width: `${((currentQuestionIndex + 1) / activeQuizList.length) * 100}%` }}
                />
              </div>
            </div>
          </div>

          {/* Question Text */}
          <div className="mb-6">
            <h2 className="text-base sm:text-lg font-bold text-slate-900 leading-relaxed font-sans">
              {currentQuestion.questionKh}
            </h2>
          </div>

          {/* Answer Options list */}
          <div className="flex flex-col gap-3 mb-6" id="quiz_options_container">
            {currentQuestion.optionsKh.map((opt, idx) => {
              const isSelected = userChoice === idx;
              const isCorrect = currentQuestion.correctIndex === idx;
              
              let borderClass = 'border-slate-200 hover:border-slate-300 hover:bg-slate-50';
              let bgClass = 'bg-white';
              let iconElement = null;

              if (answered) {
                if (isCorrect) {
                  borderClass = 'border-emerald-500 ring-1 ring-emerald-500';
                  bgClass = 'bg-emerald-50/50 text-emerald-950 font-medium';
                  iconElement = <CheckCircle className="w-5 h-5 text-emerald-600 shrink-0" />;
                } else if (isSelected) {
                  borderClass = 'border-rose-500 ring-1 ring-rose-500';
                  bgClass = 'bg-rose-50/50 text-rose-950';
                  iconElement = <XCircle className="w-5 h-5 text-rose-600 shrink-0" />;
                } else {
                  borderClass = 'border-slate-100 opacity-60';
                  bgClass = 'bg-white';
                }
              } else if (isSelected) {
                borderClass = 'border-indigo-600 ring-2 ring-indigo-500/20';
                bgClass = 'bg-indigo-50/30';
              }

              return (
                <button
                  key={idx}
                  onClick={() => handleSelectOption(idx)}
                  disabled={answered}
                  className={`w-full text-left p-4 rounded-2xl border transition text-sm flex items-start gap-3.5 focus:outline-none ${borderClass} ${bgClass} ${
                    !answered ? 'active:scale-99 cursor-pointer' : ''
                  }`}
                  id={`btn_option_${idx}`}
                >
                  <span className={`w-6 h-6 rounded-lg text-xs font-bold font-mono flex items-center justify-center border shrink-0 ${
                    isSelected 
                      ? 'bg-indigo-600 text-white border-indigo-600' 
                      : answered && isCorrect
                        ? 'bg-emerald-600 text-white border-emerald-600'
                        : answered && isSelected
                          ? 'bg-rose-600 text-white border-rose-600'
                          : 'bg-slate-50 text-slate-500 border-slate-200'
                  }`}>
                    {String.fromCharCode(65 + idx)} 
                  </span>
                  
                  <div className="flex-1 flex flex-col gap-0.5">
                    <span className="font-sans font-medium">{opt}</span>
                  </div>

                  {iconElement}
                </button>
              );
            })}
          </div>

          {/* Answer Explanation Panel */}
          {answered && (
            <div className="bg-slate-50 border border-slate-100 rounded-2xl p-5 mb-6 animate-fade-in text-slate-700" id="explanation_panel">
              <div className="flex gap-2.5 items-start mb-2">
                <BookOpen className="w-5 h-5 text-indigo-600 shrink-0 mt-0.5" />
                <h4 className="text-xs font-bold text-slate-500 uppercase tracking-widest font-sans">ការពន្យល់បែបវិទ្យាសាស្ត្រ</h4>
              </div>
              <p className="text-xs sm:text-sm font-sans leading-relaxed text-slate-700">
                {currentQuestion.explanationKh}
              </p>
            </div>
          )}

          {/* Footer Action Bar */}
          <div className="flex justify-end pt-2">
            {!answered ? (
              <div className="text-xs text-slate-400 flex items-center gap-1.5 font-sans">
                <AlertCircle className="w-4 h-4 text-slate-300" />
                <span>សូមជ្រើសរើសចម្លើយមួយ ដើម្បីបង្ហាញការពន្យល់ និងបន្តទៅសំណួរបន្ទាប់</span>
              </div>
            ) : (
              <button
                onClick={handleNext}
                className="px-6 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-sm rounded-xl flex items-center gap-2 shadow hover:shadow-indigo-50 active:scale-98 transition cursor-pointer"
                id="btn_next_question"
              >
                <span>
                  {currentQuestionIndex === activeQuizList.length - 1 ? 'បង្ហាញលទ្ធផលសរុប' : 'សំណួរបន្ទាប់'}
                </span>
                <ArrowRight className="w-4 h-4" />
              </button>
            )}
          </div>

        </div>
      ) : (
        /* Final Score Evaluation Screen */
        <div className="bg-white border border-slate-200 rounded-3xl p-6 sm:p-10 shadow-sm text-center" id="quiz_results_screen">
          <div className="flex justify-center mb-6">
            <div className="relative flex items-center justify-center">
              <svg className="w-32 h-32 transform -rotate-90">
                <circle
                  cx="64"
                  cy="64"
                  r="54"
                  className="stroke-slate-100 fill-none"
                  strokeWidth="8"
                />
                <circle
                  cx="64"
                  cy="64"
                  r="54"
                  className={`fill-none transition-stroke duration-500 ${
                    percentage >= 80 
                      ? 'stroke-emerald-500' 
                      : percentage >= 50 
                        ? 'stroke-indigo-500' 
                        : 'stroke-amber-500'
                  }`}
                  strokeWidth="10"
                  strokeDasharray={2 * Math.PI * 54}
                  strokeDashoffset={2 * Math.PI * 54 * (1 - percentage / 100)}
                  strokeLinecap="round"
                />
              </svg>
              
              <div className="absolute flex flex-col items-center">
                <span className="text-3xl font-extrabold text-slate-900 font-mono">{score}/{activeQuizList.length}</span>
                <span className="text-[10px] text-slate-400 font-sans font-bold tracking-wider uppercase">ពិន្ទុសរុប</span>
              </div>
            </div>
          </div>

          <div className="inline-flex p-3 bg-indigo-50 text-indigo-600 rounded-2xl mb-4 shadow-sm">
            <Award className="w-8 h-8" />
          </div>

          <h2 className="text-xl sm:text-2xl font-black text-slate-900 mb-2 font-sans">
            {appraisal.title}
          </h2>
          <p className="text-sm text-slate-600 max-w-md mx-auto leading-relaxed font-sans mb-8">
            {appraisal.text}
          </p>

          {/* Breakdown summary of questions */}
          <div className="bg-slate-50 border border-slate-100 rounded-2xl p-4 max-w-md mx-auto mb-8 text-left">
            <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-3.5 pl-1 font-sans">ការវិភាគលទ្ធផលចម្លើយ</h3>
            
            <div className="flex flex-col gap-2.5">
              {activeQuizList.map((q, idx) => {
                const ans = selectedAnswers[idx];
                const isCorrect = ans === q.correctIndex;
                return (
                  <div key={q.id} className="flex justify-between items-center text-xs text-slate-700 bg-white p-2.5 rounded-xl border border-slate-100">
                    <span className="font-medium line-clamp-1 flex-1 pr-4 font-sans">សំណួរទី {idx + 1}៖ {q.questionKh}</span>
                    {isCorrect ? (
                      <span className="text-emerald-700 font-bold bg-emerald-50 px-2 py-0.5 rounded flex items-center gap-1 shrink-0">
                        ✓ ត្រឹមត្រូវ
                      </span>
                    ) : (
                      <span className="text-rose-700 font-bold bg-rose-50 px-2 py-0.5 rounded flex items-center gap-1 shrink-0">
                        ✗ មិនត្រឹមត្រូវ
                      </span>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          <button
            onClick={handleRetake}
            className="inline-flex px-6 py-3 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-sm rounded-xl items-center gap-2 transition hover:shadow-md active:scale-98 cursor-pointer font-sans"
            id="btn_quiz_retake"
          >
            <RotateCcw className="w-4 h-4" />
            <span>ធ្វើតេស្តមេរៀននេះឡើងវិញ</span>
          </button>
        </div>
      )}

    </div>
  );
}
