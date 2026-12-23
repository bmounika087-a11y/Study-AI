import { useState } from 'react';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  GraduationCap,
  Languages,
  ShieldCheck,
  Trophy,
} from 'lucide-react';
import {
  WELCOME_AI_CARD_URL,
  WELCOME_HERO_IMAGE_URL,
} from '../shared/catalog';

interface AuthScreenProps {
  onSignIn: () => void;
  signingIn: boolean;
  error: string | null;
}

const HIGHLIGHTS = [
  {
    icon: GraduationCap,
    title: 'B.Tech Sem 1–8',
    description: 'CSE, AI & ML, Data Science, ECE, EEE, MECH, CIVIL & configurable syllabus.',
    iconBoxClass: 'bg-gradient-to-br from-blue-600 to-teal-600 text-white shadow-sm shadow-teal-600/25',
  },
  {
    icon: Languages,
    title: '4 Subject Languages',
    description: 'Learn smoothly in English, తెలుగు, हिन्दी, or தமிழ் with voice support.',
    iconBoxClass: 'bg-gradient-to-br from-violet-600 to-indigo-600 text-white shadow-sm shadow-indigo-600/25',
  },
  {
    icon: Trophy,
    title: 'Smart Achievements',
    description: 'Gold trophy, silver star & supportive feedback with live score moods.',
    iconBoxClass: 'bg-gradient-to-br from-amber-500 to-orange-500 text-white shadow-sm shadow-amber-500/25',
  },
];

export function AuthScreen({ onSignIn, signingIn, error }: AuthScreenProps) {
  const [authTab, setAuthTab] = useState<'login' | 'register'>('login');
  const [heroFailed, setHeroFailed] = useState(false);
  const [cardFailed, setCardFailed] = useState(false);

  return (
    <div className="min-h-screen w-full bg-[#f6f7fb] flex flex-col lg:flex-row">
      {/* Left: Premium Welcome, Login & Registration */}
      <div className="w-full lg:w-[52%] flex flex-col justify-between p-6 sm:p-10 lg:p-14 xl:p-16 study-auth-canvas">
        <header className="flex items-center justify-between gap-4">
          <span className="font-display text-2xl font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0">
            Study<span className="study-gradient-text">AI</span>
          </span>
          <span className="text-xs font-semibold text-indigo-700 whitespace-nowrap">
            By Team Zenith
          </span>
        </header>

        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
          className="my-10 lg:my-6 max-w-xl"
        >
          <p className="text-sm font-semibold text-indigo-600 mb-3">
            B.Tech AI Learning & Assessment Platform
          </p>
          <h1 className="font-display text-3xl sm:text-5xl font-bold tracking-tight text-slate-900 leading-[1.1] mb-4">
            Learn engineering concepts with{' '}
            <span className="study-gradient-text">clarity and confidence</span>.
          </h1>
          <p className="text-sm sm:text-base text-slate-600 leading-relaxed mb-7">
            Organize your 1st to Final Year semester subjects, study with an AI tutor and interactive visual lab, test your recall with smart quizzes, and watch your mastery grow every day.
          </p>

          {/* Login / New Student Registration Segmented Switch */}
          <div className="inline-flex p-1 rounded-xl bg-indigo-100/70 border border-indigo-200/70 mb-5">
            <button
              type="button"
              onClick={() => setAuthTab('login')}
              className={`px-4 py-2 rounded-lg text-xs font-semibold transition-all cursor-pointer whitespace-nowrap ${
                authTab === 'login'
                  ? 'study-gradient-bg text-white shadow-sm'
                  : 'text-indigo-900/75 hover:text-indigo-900'
              }`}
            >
              Student Login
            </button>
            <button
              type="button"
              onClick={() => setAuthTab('register')}
              className={`px-4 py-2 rounded-lg text-xs font-semibold transition-all cursor-pointer whitespace-nowrap ${
                authTab === 'register'
                  ? 'bg-gradient-to-r from-teal-600 to-blue-600 text-white shadow-sm'
                  : 'text-indigo-900/75 hover:text-indigo-900'
              }`}
            >
              New Student Register
            </button>
          </div>

          <div className="space-y-3">
            <p className="text-xs text-slate-600 leading-relaxed">
              {authTab === 'login'
                ? 'Welcome back! Sign in with your Google account to resume your saved progress, roadmap, and quiz history.'
                : 'New here? Continue with Google to create your private student workspace automatically and pick your B.Tech branch and semester.'}
            </p>

            <motion.button
              type="button"
              whileHover={{ scale: 1.015, y: -1 }}
              whileTap={{ scale: 0.99 }}
              onClick={onSignIn}
              disabled={signingIn}
              className={`w-full sm:w-auto inline-flex items-center justify-center gap-3 px-7 py-3.5 rounded-xl text-white text-sm font-semibold shadow-lg transition-all disabled:opacity-60 cursor-pointer whitespace-nowrap ${
                authTab === 'login'
                  ? 'study-gradient-bg shadow-indigo-600/25 hover:opacity-95'
                  : 'bg-gradient-to-r from-teal-600 via-sky-600 to-blue-600 shadow-teal-600/25 hover:opacity-95'
              }`}
            >
              <span>
                {signingIn
                  ? 'Connecting your account...'
                  : authTab === 'login'
                    ? 'Sign in with Google'
                    : 'Register with Google'}
              </span>
              <ArrowRight className="w-4 h-4" />
            </motion.button>
          </div>

          {error && (
            <div
              role="alert"
              className="mt-4 p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-sm text-rose-700"
            >
              {error}
            </div>
          )}

          {/* Highlights Strip */}
          <div className="mt-9 pt-7 border-t border-indigo-100/90 grid grid-cols-1 sm:grid-cols-3 gap-6">
            {HIGHLIGHTS.map((item, idx) => {
              const Icon = item.icon;
              return (
                <motion.div
                  key={item.title}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.35, delay: 0.12 + idx * 0.06, ease: [0.16, 1, 0.3, 1] }}
                  className="space-y-2 p-3 -m-3 rounded-xl hover:bg-white/70 transition-colors"
                >
                  <div className={`w-9 h-9 rounded-xl flex items-center justify-center ${item.iconBoxClass}`}>
                    <Icon className="w-4 h-4" />
                  </div>
                  <h2 className="text-sm font-semibold text-slate-900">{item.title}</h2>
                  <p className="text-xs text-slate-600 leading-relaxed">{item.description}</p>
                </motion.div>
              );
            })}
          </div>
        </motion.div>

        <footer className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-indigo-600 shrink-0" />
            <span>Your study history, quiz scores, and notes stay private to your account.</span>
          </div>
          <span className="font-semibold text-indigo-600 whitespace-nowrap">Team Zenith</span>
        </footer>
      </div>

      {/* Right: Illustrated AI Engineering Studio Visual */}
      <div className="relative w-full lg:w-[48%] min-h-[380px] lg:min-h-screen overflow-hidden bg-gradient-to-br from-[#0f1535] via-[#151a3f] to-[#241654]">
        {!heroFailed && (
          <img
            src={WELCOME_HERO_IMAGE_URL}
            alt="Modern engineering university studio illuminated in cobalt blue and warm gold"
            referrerPolicy="no-referrer"
            onError={() => setHeroFailed(true)}
            className="absolute inset-0 w-full h-full object-cover"
          />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-[#0f1535]/95 via-[#151a3f]/55 to-[#191645]/30" />

        <div className="relative z-10 h-full flex flex-col justify-between p-6 sm:p-10 lg:p-12 xl:p-14 text-white">
          <div className="flex items-center justify-end">
            <p className="text-xs font-medium text-blue-100/90">
              1st Year to Final Year · Sem 1–8
            </p>
          </div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.14, ease: [0.16, 1, 0.3, 1] }}
            className="space-y-6 max-w-md mt-auto"
          >
            {/* Floating AI Concept Preview Card */}
            <div className="rounded-2xl overflow-hidden bg-white/10 backdrop-blur-md border border-white/15 shadow-2xl">
              {!cardFailed && (
                <img
                  src={WELCOME_AI_CARD_URL}
                  alt="Isometric engineering concept graph floating over a digital tablet"
                  referrerPolicy="no-referrer"
                  onError={() => setCardFailed(true)}
                  className="w-full h-40 object-cover"
                />
              )}
              <div className="p-4 space-y-1">
                <p className="text-[11px] font-semibold text-blue-200">
                  Interactive Visual Learning
                </p>
                <p className="text-sm font-semibold text-white">
                  AI Tutor · Visual Lab · 3D Flashcards · Smart Roadmap
                </p>
              </div>
            </div>

            <div className="space-y-2.5">
              <h2 className="font-display text-2xl sm:text-3xl font-bold leading-snug">
                Turn every semester into a clear, motivating journey.
              </h2>
              <p className="text-sm text-indigo-100/85 leading-relaxed">
                Practice quizzes automatically reveal strong, average, and focus topics—complete with encouraging milestones, study streaks, and voice explanations.
              </p>
            </div>
          </motion.div>
        </div>
      </div>
    </div>
  );
}
