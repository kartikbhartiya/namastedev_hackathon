"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/contexts/AuthContext";
import { db } from "@/lib/supabase";
import { StudyHeatmap } from "@/components/dashboard/StudyHeatmap";
import {
  Bot,
  Network,
  Code2,
  ShieldCheck,
  Swords,
  ShieldAlert,
  ArrowRight,
  Clock,
  Flame,
  Trophy,
  Award,
  Terminal,
  Activity,
  Cpu,
  ChevronRight,
  Zap,
  BookOpen,
  Sparkles
} from "lucide-react";

// Micro monochrome sparkline vector for clean trends
function MetricSparkline() {
  return (
    <svg className="w-12 h-6 text-neutral-600" viewBox="0 0 60 30" fill="none">
      <path
        d="M2 28 Q 15 24, 25 14 T 45 8 T 58 4"
        stroke="currentColor"
        strokeWidth="1.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

// Quiet, elegant metric card
function MetricWidget({ label, value, trend, icon: Icon }: any) {
  return (
    <div className="w-full p-4 sm:p-6 rounded-xl bg-[#0b0b0b] border border-white/5 hover:bg-[#101010] hover:border-white/10 transition-all duration-200 flex flex-col justify-between select-none group">
      <div className="flex justify-between items-center text-[#707070] group-hover:text-neutral-300 transition-colors mb-3">
        <span className="text-[11px] font-semibold uppercase tracking-wider">{label}</span>
        <Icon className="h-4 w-4 text-[#ff6c37]" />
      </div>
      <div>
        <h4 className="text-[28px] sm:text-[32px] font-bold text-white tracking-tight leading-none mb-2">
          {value}
        </h4>
        <div className="flex items-center justify-between text-[11px] text-[#9B9B9B]">
          <span>{trend}</span>
          <MetricSparkline />
        </div>
      </div>
    </div>
  );
}

// Editorial Category Section Divider
function SectionHeader({ label, title, description }: { label: string; title: string; description: string }) {
  return (
    <div className="border-b border-white/5 pb-4 mb-6">
      <span className="text-[11px] font-bold uppercase tracking-widest text-[#707070] block">
        {label}
      </span>
      <h3 className="text-[24px] font-semibold text-white tracking-tight mt-1">
        {title}
      </h3>
      <p className="text-[#9B9B9B] text-[13px] mt-1 font-normal">
        {description}
      </p>
    </div>
  );
}

// Handcrafted quiet item card
function EditorialCard({ item, onClick }: any) {
  const Icon = item.icon;
  return (
    <div
      onClick={onClick}
      className="p-[28px] rounded-xl bg-[#0b0b0b] border border-white/5 hover:bg-[#101010] hover:border-white/10 transition-colors duration-150 cursor-pointer flex flex-col justify-between h-[200px]"
    >
      <div>
        <div className="flex justify-between items-start mb-4">
          <Icon className="h-5 w-5 text-[#707070]" />
          {item.badge && (
            <span className="text-[9px] font-bold tracking-widest text-[#ff6c37]">
              {item.badge}
            </span>
          )}
        </div>
        <h4 className="text-[15px] font-semibold text-white tracking-tight mb-2">
          {item.label}
        </h4>
        <p className="text-[13px] text-[#9B9B9B] leading-relaxed line-clamp-3">
          {item.description}
        </p>
      </div>
      <div className="flex items-center justify-between text-[11px] text-[#707070] font-medium border-t border-white/5 pt-3">
        <span className="flex items-center gap-1">
          <Clock className="h-3 w-3" /> {item.estTime || "15 mins"}
        </span>
        <span>{item.difficulty || "medium"}</span>
      </div>
    </div>
  );
}

export default function Dashboard() {
  const router = useRouter();
  const { user, profile, isGuest, skipSignIn } = useAuth();
  
  const [logsExpanded, setLogsExpanded] = useState(false);
  const [logs, setLogs] = useState<string[]>([]);
  const [latestSession, setLatestSession] = useState<any>(null);
  const [sessionLoading, setSessionLoading] = useState(true);
  const [activityLevels, setActivityLevels] = useState<number[]>(new Array(364).fill(0));
  const [timelineEvents, setTimelineEvents] = useState<any[]>([]);

  useEffect(() => {
    setLogs([
      "INFERENCE: meta-llama/Llama-3.3-70B-Instruct active over Groq core.",
      "DATABASE: Connected to Supabase schemas.",
      "ENV CHECKS: Active session flags configured."
    ]);

    if (user?.id) {
      Promise.all([
        db.aiSessions.getAll(user.id, 50),
        db.interviews.getByUser(user.id, 20)
      ])
        .then(([sessions, interviews]) => {
          if (sessions && sessions.length > 0) {
            setLatestSession(sessions[0]);
          }
          
          // 1. Calculate Activity Heatmap for last 364 days (52 weeks)
          const now = new Date();
          now.setHours(0, 0, 0, 0);
          const dayCounts = new Array(364).fill(0);
          
          const countActivity = (dateStr: string) => {
            if (!dateStr) return;
            const d = new Date(dateStr);
            d.setHours(0, 0, 0, 0);
            const diffTime = now.getTime() - d.getTime();
            const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));
            if (diffDays >= 0 && diffDays < 364) {
              dayCounts[363 - diffDays]++; // 363 is today, 0 is 364 days ago
            }
          };

          (sessions || []).forEach((s: any) => countActivity(s.created_at || s.updated_at));
          (interviews || []).forEach((i: any) => countActivity(i.created_at));

          const levels = dayCounts.map(count => {
            if (count === 0) return 0;
            if (count <= 2) return 1;
            if (count <= 5) return 2;
            return 3;
          });
          setActivityLevels(levels);

          // 2. Build Timeline Events
          const allEvents = [
            ...(sessions || []).map((s: any) => ({
              id: `session-${s.id}`,
              date: new Date(s.created_at || s.updated_at),
              title: `AI Session: ${s.title || 'Untitled'}`,
              subtitle: `Mode: ${s.mode || 'text'}`,
              icon: Network,
            })),
            ...(interviews || []).map((i: any) => ({
              id: `interview-${i.id}`,
              date: new Date(i.created_at),
              title: `Mock Interview: ${i.role_target || 'Role'} (${i.seniority || 'Level'})`,
              subtitle: `Score: ${i.score !== null ? i.score : 'Incomplete'}`,
              icon: ShieldAlert,
            }))
          ].sort((a, b) => b.date.getTime() - a.date.getTime()).slice(0, 3);

          const timeAgo = (date: Date) => {
            const seconds = Math.floor((new Date().getTime() - date.getTime()) / 1000);
            if (seconds < 60) return `Just now`;
            const minutes = Math.floor(seconds / 60);
            if (minutes < 60) return `${minutes}m ago`;
            const hours = Math.floor(minutes / 60);
            if (hours < 24) return `${hours}h ago`;
            const days = Math.floor(hours / 24);
            return `${days}d ago`;
          };

          setTimelineEvents(allEvents.map(e => ({
            ...e,
            timeString: timeAgo(e.date)
          })));

        })
        .catch((err) => console.error("Error loading real dashboard data:", err))
        .finally(() => setSessionLoading(false));
    } else {
      setSessionLoading(false);
    }
  }, [user]);

  const learnModules = [
    { label: "AI Tutor", icon: Bot, href: "/ai-tutor", description: "Learn visual algorithm walkthroughs and tailored lessons.", estTime: "20 mins", difficulty: "beginner", badge: "ACTIVE" },
    { label: "Concept Graph", icon: Network, href: "/concept-graph", description: "Map out dynamic visual connections representing your study topics.", estTime: "15 mins", difficulty: "intermediate" },
    { label: "Debate Arena", icon: Swords, href: "/debate", description: "Challenge AI fallacies in timed logical argument modules.", estTime: "25 mins", difficulty: "advanced" },
  ];

  const practiceModules = [
    { label: "Code Tracer", icon: Code2, href: "/code", description: "Trace algorithm stack executions visually, showing memory steps.", estTime: "15 mins", difficulty: "intermediate" },
    { label: "DSA challenges", icon: Trophy, href: "/quizzes", description: "Complete data structure challenges mapped to your syllabus.", estTime: "30 mins", difficulty: "advanced" },
    { label: "Flashcards", icon: BookOpen, href: "/quizzes", description: "Recall key terms and formulas utilizing spacing logic.", estTime: "10 mins", difficulty: "beginner" },
  ];

  const assessmentModules = [
    { label: "AI Interview", icon: ShieldAlert, href: "/interview", description: "Timed mock behavioral and technical grading interviews.", estTime: "40 mins", difficulty: "advanced" },
    { label: "Exam Hall", icon: ShieldCheck, href: "/exam", description: "Simulate proctored examinations customized for logic check.", estTime: "60 mins", difficulty: "hard" },
    { label: "Mock Tests", icon: Zap, href: "/quizzes", description: "Take standard adaptive test wrappers built to assess speed.", estTime: "45 mins", difficulty: "hard", badge: "NEW" },
  ];

  const scholarName = profile?.name?.split(' ')[0] || user?.email?.split('@')[0] || "Scholar";
  const activeCourseLabel = profile?.course ? profile.course.toUpperCase() : "BTECH";

  return (
    <div className="w-full max-w-5xl mx-auto space-y-12 sm:space-y-24 pb-10 sm:pb-16 px-4 sm:px-6 vignette-bg select-none">
      
      {/* 1. HERO SPLIT SECTION - High contrast & catchy */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-8 pt-10 items-stretch">
        
        {/* Left Editorial Text Column (2/3 width) */}
        <div className="md:col-span-2 flex flex-col justify-center space-y-4">
          <div className="flex items-center gap-2">
            <span className="text-[10px] font-extrabold tracking-widest text-[#ff6c37] bg-[#ff6c37]/10 px-2.5 py-1 rounded-md uppercase">
              ORBIT SYSTEM V3.0
            </span>
            <span className="text-[10px] font-medium tracking-wide text-neutral-500">
              Active Connection: meta-llama-3.3
            </span>
          </div>
          
          <h1 className="text-[24px] sm:text-[38px] font-extrabold tracking-tight text-white leading-tight">
            An intelligent operating workspace for computer science.
          </h1>
          <p className="text-[14px] text-neutral-400 max-w-lg leading-relaxed">
            Orbit maps your syllabus, traces code executions in real-time, grades interactive mock exams, and tutors you with contextual feedback.
          </p>
        </div>

        {/* Right User Card Panel (1/3 width) - Eye-Catching Mini Box */}
        {user ? (
          <div className="p-6 rounded-xl bg-[#0b0b0b] border border-white/5 flex flex-col justify-between gap-6">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-neutral-950 border border-white/10 flex items-center justify-center font-bold text-sm text-[#ff6c37] uppercase">
                  {scholarName[0]}
                </div>
                <div>
                  <span className="text-neutral-500 text-[10px] uppercase font-bold tracking-wider block">
                    {isGuest ? "Guest Mode" : "Logged in as"}
                  </span>
                  <span className="text-white text-sm font-semibold block">{scholarName}</span>
                </div>
              </div>
              {isGuest && (
                <button
                  onClick={() => router.push("/auth")}
                  className="text-[11px] font-semibold px-2.5 py-1 rounded-md bg-white/5 hover:bg-white/10 text-neutral-300 hover:text-white border border-white/10 transition-colors"
                >
                  Sign In
                </button>
              )}
            </div>

            <div className="space-y-2 border-t border-white/5 pt-4 text-xs text-neutral-400">
              <div className="flex justify-between">
                <span>Track Course:</span>
                <span className="text-white font-semibold uppercase">{activeCourseLabel}</span>
              </div>
              <div className="flex justify-between">
                <span>Current Streak:</span>
                <span className="text-[#ff6c37] font-bold">{profile?.study_streak || 0} Days</span>
              </div>
            </div>
          </div>
        ) : (
          <div className="p-6 rounded-xl bg-[#0b0b0b] border border-white/5 flex flex-col justify-between gap-6">
            <div className="space-y-2">
              <h3 className="text-white font-bold tracking-tight">Unlock Your Workspace</h3>
              <p className="text-[13px] text-neutral-400 leading-relaxed">
                Jump right in with Guest Mode or sign in to sync your progress across devices.
              </p>
            </div>
            <div className="space-y-2.5">
              <button
                onClick={() => skipSignIn()}
                className="w-full h-10 rounded-lg bg-[#ff6c37] hover:bg-[#ff8454] text-black font-semibold text-sm transition-colors flex items-center justify-center gap-1.5"
              >
                <Zap className="h-4 w-4" /> Skip Sign In (Fast Guest)
              </button>
              <button
                onClick={() => router.push("/auth")}
                className="w-full h-10 rounded-lg bg-white/5 hover:bg-white/10 text-white border border-white/10 font-semibold text-sm transition-colors"
              >
                Sign In / Register
              </button>
            </div>
          </div>
        )}

      </section>

      {/* 2. TODAY'S FOCUS (Primary Action card) */}
      <section className="space-y-4">
        <span className="text-[11px] font-bold uppercase tracking-widest text-[#707070] block">
          Today's Focus
        </span>
        
        {/* Large Continue learning card - Hooked to db */}
        <div className="p-[28px] rounded-xl bg-[#0b0b0b] border border-white/5 flex flex-col md:flex-row justify-between items-start md:items-center gap-6 hover:bg-[#101010] transition-colors duration-150">
          <div className="space-y-2">
            <span className="text-[11px] font-bold uppercase tracking-widest text-[#ff6c37]">
              {latestSession ? "Resume Active Session" : "Start Learning"}
            </span>
            <h3 className="text-[20px] font-semibold text-white tracking-tight">
              {latestSession ? latestSession.title : "Data Structures & Visual Pathfinding"}
            </h3>
            <div className="flex items-center gap-4 text-[13px] text-[#9B9B9B] font-medium">
              <span className="flex items-center gap-1.5">
                <Clock className="h-4 w-4" /> {latestSession ? "Session active" : "Syllabus ready"}
              </span>
              {latestSession && (
                <>
                  <span>•</span>
                  <span className="text-[#ff6c37] font-semibold uppercase tracking-wider text-[11px]">
                    Mode: {latestSession.mode}
                  </span>
                </>
              )}
            </div>
          </div>

          <button
            onClick={() => router.push("/ai-tutor")}
            className="h-11 px-6 rounded-lg bg-[#ff6c37] hover:bg-[#ff8454] text-black font-semibold text-[14px] flex items-center gap-1.5 transition-colors duration-150 shrink-0"
          >
            {latestSession ? "Resume Learning" : "Launch AI Tutor"} <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </section>

      {/* 3. QUICK ACTIONS HUB */}
      <section className="space-y-4">
        <span className="text-[11px] font-bold uppercase tracking-widest text-[#707070] block">
          Quick Actions
        </span>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          
          <div
            onClick={() => router.push("/ai-tutor")}
            className="p-[28px] rounded-xl bg-[#0b0b0b] border border-white/5 hover:bg-[#101010] hover:border-white/10 transition-colors duration-150 cursor-pointer group flex justify-between items-center"
          >
            <div>
              <h4 className="text-[15px] font-semibold text-white">Resume Learning</h4>
              <p className="text-[12px] text-[#9B9B9B] mt-1">AI Tutor Coach</p>
            </div>
            <ChevronRight className="h-4 w-4 text-[#707070] group-hover:text-white transition-colors" />
          </div>

          <div
            onClick={() => router.push("/interview")}
            className="p-[28px] rounded-xl bg-[#0b0b0b] border border-white/5 hover:bg-[#101010] hover:border-white/10 transition-colors duration-150 cursor-pointer group flex justify-between items-center"
          >
            <div>
              <h4 className="text-[15px] font-semibold text-white">Start AI Interview</h4>
              <p className="text-[12px] text-[#9B9B9B] mt-1">Immersive Behavioral</p>
            </div>
            <ChevronRight className="h-4 w-4 text-[#707070] group-hover:text-white transition-colors" />
          </div>

          <div
            onClick={() => router.push("/quizzes")}
            className="p-[28px] rounded-xl bg-[#0b0b0b] border border-white/5 hover:bg-[#101010] hover:border-white/10 transition-colors duration-150 cursor-pointer group flex justify-between items-center"
          >
            <div>
              <h4 className="text-[15px] font-semibold text-white">Practice DSA</h4>
              <p className="text-[12px] text-[#9B9B9B] mt-1">Adaptive Quizzes</p>
            </div>
            <ChevronRight className="h-4 w-4 text-[#707070] group-hover:text-white transition-colors" />
          </div>

        </div>
      </section>

      {/* 4. PROGRESS OVERVIEW - Hooked to db */}
      <section className="space-y-6">
        <span className="text-[11px] font-bold uppercase tracking-widest text-[#707070] block">
          Progress & Learning Activity
        </span>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <MetricWidget label="Streak" value={`${profile?.study_streak || 0} days`} trend="Active Streak" icon={Flame} />
          <MetricWidget label="Orbit XP" value={`${profile?.xp || 0}`} trend="Accumulated" icon={Trophy} />
          <MetricWidget label="Achievements" value={`${profile?.earned_badge_ids?.length || 0} unlocked`} trend="Milestones" icon={Award} />
          <MetricWidget label="Focus Time" value={`${((profile?.total_uptime || 0) / 60).toFixed(1)}h`} trend="Focus session" icon={Clock} />
        </div>
        <StudyHeatmap streak={profile?.study_streak || 1} activityLevels={activityLevels} />
      </section>

      {/* 5. MODULAR SECTIONS */}
      <section className="space-y-12 sm:space-y-24">
        
        {/* LEARN */}
        <div className="space-y-4">
          <SectionHeader label="LEARN" title="AI Study Suite" description="Interactive syllabus lessons, concept mind-maps, and logical debate wrappers." />
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {learnModules.map((item) => (
              <EditorialCard key={item.label} item={item} onClick={() => router.push(item.href)} />
            ))}
          </div>
        </div>

        {/* PRACTICE */}
        <div className="space-y-4">
          <SectionHeader label="PRACTICE" title="Active Skill Practice" description="Step trace execution stacks, algorithmic coding quizzes, and flashcard recall indexers." />
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {practiceModules.map((item) => (
              <EditorialCard key={item.label} item={item} onClick={() => router.push(item.href)} />
            ))}
          </div>
        </div>

        {/* ASSESS */}
        <div className="space-y-4">
          <SectionHeader label="ASSESS" title="Grading & Evaluation" description="Simulated behavior technical interviews, proctored mock exams, and speed test wrappers." />
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {assessmentModules.map((item) => (
              <EditorialCard key={item.label} item={item} onClick={() => router.push(item.href)} />
            ))}
          </div>
        </div>

        {/* SIH TOOLS */}
        <div className="space-y-4">
          <SectionHeader label="SIH TOOLS" title="Smart India Hackathon 2026" description="AI-powered tools to help you prepare and submit winning SIH presentations." />
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <EditorialCard
              item={{ label: "SIH PPT Maker", icon: Sparkles, href: "/sih-ppt", description: "AI generates a professional SIH presentation from your idea — matching the official template.", estTime: "5 mins", difficulty: "easy", badge: "HOT" }}
              onClick={() => router.push("/sih-ppt")}
            />
          </div>
        </div>

      </section>

      {/* 6. TIMELINE ACTIVITY */}
      <section className="space-y-4">
        <span className="text-[11px] font-bold uppercase tracking-widest text-[#707070] block">
          Recent Activity Timeline
        </span>
        
        <div className="p-6 rounded-xl bg-[#0b0b0b] border border-white/5 space-y-6">
          {timelineEvents.length > 0 ? (
            timelineEvents.map((event) => {
              const EventIcon = event.icon;
              return (
                <div key={event.id} className="flex items-start gap-4">
                  <div className="p-1.5 rounded-md bg-white/5 text-[#9B9B9B] mt-0.5 shrink-0">
                    <EventIcon className="h-4 w-4" />
                  </div>
                  <div>
                    <span className="text-[13px] font-semibold text-white block">{event.title}</span>
                    <span className="text-[11px] text-[#707070]">{event.timeString} • {event.subtitle}</span>
                  </div>
                </div>
              );
            })
          ) : (
            <div className="text-[12px] text-neutral-500 italic">No recent activity found. Launch the AI Tutor or start a mock interview!</div>
          )}
        </div>

        {/* Collapsed Developer Console Logs */}
        <div className="border border-white/5 rounded-xl bg-[#0b0b0b]/30 overflow-hidden">
          <button
            onClick={() => setLogsExpanded(!logsExpanded)}
            className="w-full flex items-center justify-between px-6 py-4 text-[12px] font-mono text-[#707070] hover:text-[#9B9B9B] transition-colors focus:outline-none"
          >
            <span>CONSOLE TRACE LOGS</span>
            <span>{logsExpanded ? "[ collapse ]" : "[ expand ]"}</span>
          </button>
          
          {logsExpanded && (
            <div className="border-t border-white/5 p-6 bg-black/40 font-mono text-[12px] text-[#707070] space-y-2 select-none">
              {logs.map((log, idx) => (
                <div key={idx} className="flex gap-2 items-center">
                  <span>{`>`}</span>
                  <span>{log}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* 7. FOOTER */}
      <footer className="text-center text-[12px] text-[#707070] pt-10 select-none">
        <p>© Orbit Study OS. Intelligent Workspace for Computer Science.</p>
      </footer>

    </div>
  );
}
