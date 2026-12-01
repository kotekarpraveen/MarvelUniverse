import { useState } from 'react';
import { CheckCircle2, RotateCcw, Sparkles, Trophy } from 'lucide-react';

interface QuizQuestion {
  question: string;
  choices: string[];
  correctIndex: number;
  explanation: string;
}

const QUESTIONS: QuizQuestion[] = [
  {
    question: 'Which film begins the MCU theatrical release order?',
    choices: ['Iron Man (2008)', 'Captain America: The First Avenger (2011)', 'Thor (2011)', 'The Avengers (2012)'],
    correctIndex: 0,
    explanation: 'Iron Man (2008) launched the MCU theatrical film sequence. Captain America: The First Avenger takes place earlier in the story, but was released later.',
  },
  {
    question: 'Which movie starts the MCU story chronology in this guide?',
    choices: ['Captain Marvel (2019)', 'Captain America: The First Avenger (2011)', 'Black Widow (2021)', 'Iron Man (2008)'],
    correctIndex: 1,
    explanation: 'The guide places Captain America: The First Avenger first, with its main story set during World War II (1942–1945).',
  },
  {
    question: 'Earth-10005 is associated with which film continuity?',
    choices: ['The Fox X-Men / Deadpool continuity', 'The Raimi Spider-Man trilogy', 'The MCU Sacred Timeline', 'The animated Spider-Verse'],
    correctIndex: 0,
    explanation: 'Earth-10005 identifies the Fox X-Men, Wolverine and Deadpool film continuity, which remains distinct from the MCU.',
  },
  {
    question: 'Which universe designation is used for the Raimi Spider-Man trilogy?',
    choices: ['Earth-616', 'Earth-120703', 'Earth-96283', 'Earth-1610B'],
    correctIndex: 2,
    explanation: 'The Sam Raimi Spider-Man trilogy is listed as Earth-96283. The Amazing Spider-Man films are Earth-120703.',
  },
  {
    question: 'Which film brings the Raimi and Webb Spider-Men into an MCU crossover?',
    choices: ['Spider-Man: Homecoming', 'Spider-Man: No Way Home', 'Doctor Strange in the Multiverse of Madness', 'The Amazing Spider-Man 2'],
    correctIndex: 1,
    explanation: 'Spider-Man: No Way Home (2021) brings Peter Parker variants from the Raimi and Webb continuities into the MCU story.',
  },
  {
    question: 'Are the 2005 Fox Fantastic Four films in the same continuity as MCU Fantastic Four: First Steps (2025)?',
    choices: ['Yes, they are one continuous series', 'No, they are separate film continuities', 'Only the 2007 sequel is MCU canon', 'The guide does not separate them'],
    correctIndex: 1,
    explanation: 'The guide treats the 2005–2007 Fox films and the 2015 reboot as separate pre-MCU continuities from the MCU Fantastic Four: First Steps.',
  },
  {
    question: 'Which viewing order is recommended for a first-time MCU watch?',
    choices: ['Strict in-universe chronology', 'Release order', 'Only crossover films', 'Start with Phase Six'],
    correctIndex: 1,
    explanation: 'Release order preserves the intended character introductions, reveals and post-credit teases. Chronology is presented as a rewatch option.',
  },
  {
    question: 'The animated Spider-Verse films are associated with which continuity in this guide?',
    choices: ['Earth-199999', 'Earth-10005', 'Earth-1610B', 'Earth-688'],
    correctIndex: 2,
    explanation: 'Miles Morales’s animated Spider-Verse continuity is identified as Earth-1610B and kept separate from the live-action MCU.',
  },
];

export function MultiverseKnowledgeQuiz() {
  const [questionIndex, setQuestionIndex] = useState(0);
  const [selectedChoice, setSelectedChoice] = useState<number | null>(null);
  const [score, setScore] = useState(0);
  const [finished, setFinished] = useState(false);

  const question = QUESTIONS[questionIndex];
  const answeredCount = questionIndex + (selectedChoice === null ? 0 : 1);
  const progress = finished ? 100 : Math.round((answeredCount / QUESTIONS.length) * 100);
  const percentage = Math.round((score / QUESTIONS.length) * 100);

  const chooseAnswer = (choiceIndex: number) => {
    if (selectedChoice !== null) return;
    setSelectedChoice(choiceIndex);
    if (choiceIndex === question.correctIndex) setScore((value) => value + 1);
  };

  const goNext = () => {
    if (selectedChoice === null) return;
    if (questionIndex === QUESTIONS.length - 1) {
      setFinished(true);
      return;
    }
    setQuestionIndex((value) => value + 1);
    setSelectedChoice(null);
  };

  const reset = () => {
    setQuestionIndex(0);
    setSelectedChoice(null);
    setScore(0);
    setFinished(false);
  };

  return (
    <section
      className="rounded-2xl bg-[#070C18]/94 border border-white/12 p-5 sm:p-7 space-y-5"
      aria-label="Marvel multiverse knowledge quiz"
    >
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
        <div className="space-y-1.5">
          <p className="text-xs text-[#C084FC] font-medium flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Interactive Multiverse Challenge</span>
          </p>
          <h3 className="font-display text-xl sm:text-2xl font-semibold text-white">
            Test Your Marvel Knowledge
          </h3>
          <p className="text-xs sm:text-sm text-[#A8B3C7] max-w-2xl leading-relaxed">
            8 quick questions about MCU watch order, separate film universes and multiverse crossovers.
          </p>
        </div>
        {!finished && (
          <div className="rounded-lg bg-[#0B1222] border border-white/10 px-3.5 py-2 text-xs font-mono-tabular text-[#C1CCDF] shrink-0">
            Score <span className="text-[#E2B76E] font-semibold">{score}</span> / {QUESTIONS.length}
          </div>
        )}
      </div>

      <div className="space-y-2">
        <div className="flex items-center justify-between text-[11px] font-mono-tabular text-[#8B98B0]">
          <span>{finished ? 'Challenge complete' : `Question ${questionIndex + 1} of ${QUESTIONS.length}`}</span>
          <span>{progress}%</span>
        </div>
        <div
          className="h-1.5 rounded-full bg-white/10 overflow-hidden"
          role="progressbar"
          aria-label="Quiz progress"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={progress}
        >
          <div className="h-full bg-gradient-to-r from-[#38BDF8] to-[#C084FC] transition-all duration-300" style={{ width: `${progress}%` }} />
        </div>
      </div>

      {finished ? (
        <div className="rounded-xl bg-[#0B1222]/90 border border-white/10 p-5 sm:p-6 text-center space-y-3">
          <Trophy className="w-8 h-8 text-[#E2B76E] mx-auto" aria-hidden="true" />
          <h4 className="font-display text-xl font-semibold text-white">
            {percentage >= 88 ? 'Multiverse Master!' : percentage >= 63 ? 'Hero-Level Knowledge!' : 'Your Journey Continues'}
          </h4>
          <p className="text-sm text-[#C1CCDF]">
            You scored <strong className="text-white">{score} / {QUESTIONS.length}</strong> ({percentage}%).
            {percentage === 100 ? ' Perfect run—every reality is clear to you.' : ' Review the watch guide and try again to improve your score.'}
          </p>
          <button
            type="button"
            onClick={reset}
            className="inline-flex items-center gap-2 rounded-lg bg-[#38BDF8] hover:bg-[#7DD3FC] text-[#04060B] px-4 py-2.5 text-xs font-semibold transition-colors cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            Play Again
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          <h4 className="font-display text-lg sm:text-xl font-semibold text-white leading-snug">
            {question.question}
          </h4>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5" role="group" aria-label="Answer choices">
            {question.choices.map((choice, index) => {
              const isCorrect = index === question.correctIndex;
              const isSelected = selectedChoice === index;
              const revealCorrect = selectedChoice !== null && isCorrect;
              const revealWrong = selectedChoice !== null && isSelected && !isCorrect;
              return (
                <button
                  key={choice}
                  type="button"
                  onClick={() => chooseAnswer(index)}
                  disabled={selectedChoice !== null}
                  aria-pressed={isSelected}
                  className={`min-h-14 rounded-xl border px-4 py-3 text-left text-sm transition-colors cursor-pointer disabled:cursor-default ${
                    revealCorrect
                      ? 'border-emerald-400/60 bg-emerald-400/10 text-emerald-100'
                      : revealWrong
                        ? 'border-rose-400/60 bg-rose-400/10 text-rose-100'
                        : 'border-white/10 bg-[#0B1222]/90 text-[#C1CCDF] hover:border-[#38BDF8]/50 hover:text-white'
                  }`}
                >
                  <span className="flex items-start gap-2.5">
                    <span className="font-mono-tabular text-[11px] text-[#8B98B0] pt-0.5">{String.fromCharCode(65 + index)}</span>
                    <span className="flex-1">{choice}</span>
                    {revealCorrect && <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-300" aria-hidden="true" />}
                  </span>
                </button>
              );
            })}
          </div>

          {selectedChoice !== null && (
            <div className="rounded-lg border border-white/10 bg-[#0B1222]/90 p-4 space-y-2" aria-live="polite">
              <p className={`text-sm font-semibold ${selectedChoice === question.correctIndex ? 'text-emerald-300' : 'text-rose-300'}`}>
                {selectedChoice === question.correctIndex ? 'Correct answer!' : `Not quite. Correct: ${question.choices[question.correctIndex]}`}
              </p>
              <p className="text-xs text-[#B8C4D8] leading-relaxed">{question.explanation}</p>
            </div>
          )}

          <div className="flex items-center justify-between gap-3 pt-1">
            <span className="text-[11px] text-[#8B98B0]">Your score stays in this quiz session.</span>
            <button
              type="button"
              onClick={goNext}
              disabled={selectedChoice === null}
              className="inline-flex items-center gap-2 rounded-lg bg-[#38BDF8] hover:bg-[#7DD3FC] disabled:opacity-40 disabled:cursor-not-allowed text-[#04060B] px-4 py-2.5 text-xs font-semibold transition-colors cursor-pointer"
            >
              {questionIndex === QUESTIONS.length - 1 ? 'See Results' : 'Next Question'}
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
