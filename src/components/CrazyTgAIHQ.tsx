
import { X, ShieldCheck, Code2, Globe, Bug, MessageSquare, ClipboardCheck, Users } from 'lucide-react';

interface CrazyTgAIHQProps {
  open: boolean;
  onClose: () => void;
  error?: string;
}

const agents = [
  {
    name: 'Project Manager',
    description: 'Coordinates tasks and tracks project progress.',
    icon: ClipboardCheck,
  },
  {
    name: 'Game Developer',
    description: 'Will help build and update CrazyTG games.',
    icon: Code2,
  },
  {
    name: 'Website Engineer',
    description: 'Will help maintain the CrazyTG website.',
    icon: Globe,
  },
  {
    name: 'QA Tester',
    description: 'Will check games and website changes.',
    icon: Bug,
  },
  {
    name: 'Feedback Manager',
    description: 'Will organize player feedback and suggestions.',
    icon: MessageSquare,
  },
  {
    name: 'Security Agent',
    description: 'Will review changes for security concerns.',
    icon: ShieldCheck,
  },
];

export default function CrazyTgAIHQ({
  open,
  onClose,
  error = '',
}: CrazyTgAIHQProps) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[100] bg-black/80 backdrop-blur-sm p-3 sm:p-6 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="crazytg-aihq-title"
    >
      <div className="min-h-full flex items-center justify-center">
        <section className="w-full max-w-6xl rounded-3xl border border-violet-400/30 bg-[#090e1d] shadow-2xl overflow-hidden">
          <header className="p-5 sm:p-7 border-b border-white/10 flex items-start justify-between gap-4">
            <div>
              <div className="inline-flex items-center gap-2 text-violet-300 text-xs font-bold uppercase tracking-[0.2em]">
                <ShieldCheck className="w-4 h-4" />
                Private owner workspace
              </div>
              <h1
                id="crazytg-aihq-title"
                className="mt-2 text-2xl sm:text-3xl font-black text-white"
              >
                CrazyTG <span className="text-violet-400">AI HQ</span>
              </h1>
              <p className="mt-2 text-sm text-slate-400">
                Your central workspace for managing the CrazyTG AI team.
              </p>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close AI HQ"
              className="p-2 rounded-xl bg-white/5 hover:bg-white/10 text-slate-300"
            >
              <X className="w-5 h-5" />
            </button>
          </header>

          <div className="p-5 sm:p-7 space-y-7">
            {error && (
              <div
                role="alert"
                className="rounded-xl border border-rose-400/30 bg-rose-400/10 p-3 text-sm text-rose-200"
              >
                {error}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="rounded-2xl border border-emerald-400/20 bg-emerald-400/5 p-4">
                <p className="text-xs text-slate-400">Owner access</p>
                <p className="mt-1 font-bold text-emerald-300">Verified</p>
              </div>
              <div className="rounded-2xl border border-amber-400/20 bg-amber-400/5 p-4">
                <p className="text-xs text-slate-400">AI agents</p>
                <p className="mt-1 font-bold text-amber-300">Not connected</p>
              </div>
              <div className="rounded-2xl border border-sky-400/20 bg-sky-400/5 p-4">
                <p className="text-xs text-slate-400">Deployment</p>
                <p className="mt-1 font-bold text-sky-300">Manual approval</p>
              </div>
            </div>

            <div>
              <div className="flex items-center gap-2 mb-4">
                <Users className="w-5 h-5 text-violet-300" />
                <h2 className="text-lg font-extrabold text-white">
                  Your AI Team
                </h2>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                {agents.map((agent) => {
                  const Icon = agent.icon;

                  return (
                    <article
                      key={agent.name}
                      className="rounded-2xl border border-white/10 bg-[#10172c] p-5"
                    >
                      <div className="flex items-center justify-between gap-3">
                        <div className="p-2.5 rounded-xl bg-violet-400/10 text-violet-300">
                          <Icon className="w-5 h-5" />
                        </div>
                        <span className="text-[10px] font-bold uppercase tracking-wider text-amber-300 bg-amber-300/10 border border-amber-300/20 px-2 py-1 rounded-full">
                          Setup pending
                        </span>
                      </div>
                      <h3 className="mt-4 font-bold text-white">
                        {agent.name}
                      </h3>
                      <p className="mt-2 text-sm leading-relaxed text-slate-400">
                        {agent.description}
                      </p>
                    </article>
                  );
                })}
              </div>
            </div>

            <div className="rounded-2xl border border-violet-400/20 bg-violet-400/5 p-5">
              <h2 className="font-bold text-white">Next setup stage</h2>
              <p className="mt-2 text-sm leading-relaxed text-slate-300">
                Connect the AI provider, configure secure server-side access,
                and build the agent workflows. Repository changes and live
                deployments must remain subject to testing and your approval.
              </p>
              <p className="mt-3 text-xs text-violet-200">
                This dashboard is currently an interface only. No AI agents
                are running yet.
              </p>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
