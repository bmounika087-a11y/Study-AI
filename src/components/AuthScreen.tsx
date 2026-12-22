import { motion } from 'framer-motion';
import { ArrowRight, BookOpenCheck, Mic, ShieldCheck, Target } from 'lucide-react';
import { HERO_IMAGE_URL } from '../shared/catalog';

interface AuthScreenProps {
  onSignIn: () => void;
  signingIn: boolean;
  error: string | null;
}

const HIGHLIGHTS = [
  {
    icon: BookOpenCheck,
    title: 'Adaptive tutoring',
    description: 'Step-by-step explanations tailored to your active subject and pace.',
  },
  {
    icon: Target,
    title: 'Smart assessments',
    description: 'Custom quizzes with automatic grading and targeted concept feedback.',
  },
  {
    icon: Mic,
    title: 'Voice study mode',
    description: 'Ask questions out loud and hear clear spoken walkthroughs.',
  },
];

export function AuthScreen({ onSignIn, signingIn, error }: AuthScreenProps) {
  return (
    <div className="min-h-screen w-full bg-[#f6f7fb] flex flex-col lg:flex-row">
      {/* Left: Editorial Welcome & Google Sign-In */}
      <div className="w-full lg:w-[50%] flex flex-col justify-between p-8 sm:p-12 lg:p-16 bg-white">
        <div className="flex items-center justify-between">
          <span className="font-display text-xl font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0">
            Study<span className="study-gradient-text">AI</span>
          </span>
          <span className="text-xs font-medium text-slate-500">
            By Team Zenith
          </span>
        </div>

        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
          className="my-12 lg:my-0 max-w-lg"
        >
          <p className="text-sm font-semibold text-indigo-600 mb-3">
            Learn smarter, retain longer
          </p>
          <h1 className="font-display text-4xl sm:text-5xl font-bold tracking-tight text-slate-900 leading-[1.1] mb-5">
            Your personal tutor, quiz studio, and study strategist.
          </h1>
          <p className="text-base text-slate-600 leading-relaxed mb-8">
            Master mathematics, science, computer science, and humanities with adaptive explanations, automated quiz assessment, performance analytics, and natural voice assistance.
          </p>

          <button
            type="button"
            onClick={onSignIn}
            disabled={signingIn}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-3 px-6 py-3.5 rounded-xl study-gradient-bg text-white text-sm font-semibold shadow-lg shadow-indigo-600/20 hover:opacity-95 active:scale-[0.99] transition-all disabled:opacity-60 cursor-pointer whitespace-nowrap"
          >
            <span>{signingIn ? 'Connecting your account...' : 'Continue with Google'}</span>
            <ArrowRight className="w-4 h-4" />
          </button>

          {error && (
            <div
              role="alert"
              className="mt-4 p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-sm text-rose-700"
            >
              {error}
            </div>
          )}

          <div className="mt-10 pt-8 border-t border-slate-100 grid grid-cols-1 sm:grid-cols-3 gap-6">
            {HIGHLIGHTS.map((item) => {
              const Icon = item.icon;
              return (
                <div key={item.title} className="space-y-1.5">
                  <div className="w-8 h-8 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center">
                    <Icon className="w-4 h-4" />
                  </div>
                  <h2 className="text-sm font-semibold text-slate-900">{item.title}</h2>
                  <p className="text-xs text-slate-500 leading-relaxed">{item.description}</p>
                </div>
              );
            })}
          </div>
        </motion.div>

        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-indigo-600 shrink-0" />
            <span>Your study history, quiz scores, and notes stay private to your account.</span>
          </div>
          <span className="font-semibold text-indigo-600 whitespace-nowrap">Team Zenith</span>
        </div>
      </div>

      {/* Right: Architectural Twilight Blue/Purple Visual */}
      <div className="relative w-full lg:w-[50%] min-h-[320px] lg:min-h-screen overflow-hidden bg-[#0f1535]">
        <img
          src={HERO_IMAGE_URL}
          alt="Modern university library bathed in calm cobalt blue and violet twilight light"
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#0f1535]/90 via-[#151a3f]/35 to-[#191645]/25" />

        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55, delay: 0.1, ease: [0.16, 1, 0.3, 1] }}
          className="relative z-10 h-full flex flex-col justify-end p-8 sm:p-12 lg:p-16 text-white"
        >
          <div className="max-w-md space-y-3">
            <p className="text-xs font-semibold tracking-wide text-blue-200">
              Focused study loop
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-bold leading-snug">
              Explore a concept, test your recall, and close every gap.
            </h2>
            <p className="text-sm text-indigo-100/85 leading-relaxed">
              Every quiz attempt automatically updates your analytics and shapes tailored study recommendations for your next session.
            </p>
          </div>
        </motion.div>
      </div>
    </div>
  );
}
