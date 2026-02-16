import { Link } from 'react-router-dom';
import { ROUTES } from '@/constants';
import { env } from '@/config/env';
import { AnimatedLogo } from '@/components/common/AnimatedLogo';
import {
  GitPullRequest,
  GitMerge,
  FileText,
  ShieldAlert,
  Zap,
  ArrowRight,
  Github,
  BarChart3,
} from 'lucide-react';

const features = [
  {
    icon: GitPullRequest,
    title: 'GitHub & GitLab Sync',
    description: 'Automatically pulls issues, PRs, merge requests, and commits from your repositories in real time.',
    color: 'text-blue-500',
    bg: 'bg-blue-50',
  },
  {
    icon: FileText,
    title: 'AI Documentation',
    description: 'Generates sprint summaries, release notes, and technical docs powered by AI.',
    color: 'text-indigo-500',
    bg: 'bg-indigo-50',
  },
  {
    icon: ShieldAlert,
    title: 'Risk Detection',
    description: 'Identifies delivery risks: carry-overs, blockers, late merges, and inactive items.',
    color: 'text-amber-500',
    bg: 'bg-amber-50',
  },
  {
    icon: Zap,
    title: 'Auto-Publish',
    description: 'Publishes docs back to GitHub or GitLab as commits, discussions, or wiki pages automatically.',
    color: 'text-emerald-500',
    bg: 'bg-emerald-50',
  },
];

const stats = [
  { value: '10x', label: 'Faster Reports' },
  { value: '100%', label: 'Sprint Coverage' },
  { value: '0', label: 'Manual Effort' },
  { value: '24/7', label: 'AI Monitoring' },
];

const platformIntegrations = [
  { icon: Github, name: 'GitHub' },
  { icon: BarChart3, name: 'GitLab' },
];

export function Home() {
  return (
    <div className="overflow-hidden">
      {/* Hero */}
      <section className="relative pb-20 pt-16">
        {/* Background gradient blobs */}
        <div className="pointer-events-none absolute inset-0 overflow-hidden">
          <div
            className="absolute -left-32 -top-32 h-96 w-96 rounded-full bg-blue-100 opacity-40 blur-3xl"
            style={{ animation: 'fadeIn 2s ease-out' }}
          />
          <div
            className="absolute -right-32 top-20 h-80 w-80 rounded-full bg-indigo-100 opacity-30 blur-3xl"
            style={{ animation: 'fadeIn 2s ease-out 0.5s both' }}
          />
          <div
            className="absolute bottom-0 left-1/3 h-64 w-64 rounded-full bg-blue-50 opacity-50 blur-3xl"
            style={{ animation: 'fadeIn 2s ease-out 1s both' }}
          />
        </div>

        <div className="relative mx-auto max-w-6xl px-4 text-center">
          {/* Animated Logo */}
          <div
            className="mb-8 flex justify-center"
            style={{ animation: 'fadeInUp 0.8s ease-out both' }}
          >
            <div style={{ animation: 'pulseGlow 3s ease-in-out infinite' }} className="rounded-full">
              <AnimatedLogo size={96} />
            </div>
          </div>

          {/* Headline */}
          <h1
            className="mb-6 text-5xl font-extrabold leading-tight tracking-tight text-gray-900 sm:text-6xl lg:text-7xl"
            style={{ animation: 'fadeInUp 0.8s ease-out 0.15s both' }}
          >
            Sprint Intelligence,{' '}
            <span className="bg-gradient-to-r from-blue-500 to-indigo-600 bg-clip-text text-transparent">
              Automated
            </span>
          </h1>

          {/* Subtitle */}
          <p
            className="mx-auto mb-10 max-w-2xl text-xl leading-relaxed text-gray-600"
            style={{ animation: 'fadeInUp 0.8s ease-out 0.3s both' }}
          >
            {env.APP_NAME} transforms your GitHub and GitLab activity into living documentation
            and actionable risk insights. No more manual sprint reports.
          </p>

          {/* CTA Buttons */}
          <div
            className="flex flex-wrap justify-center gap-4"
            style={{ animation: 'fadeInUp 0.8s ease-out 0.45s both' }}
          >
            <Link
              to={ROUTES.DASHBOARD}
              className="group inline-flex items-center rounded-xl bg-gradient-to-r from-blue-500 to-indigo-600 px-8 py-4 text-lg font-semibold text-white shadow-lg shadow-blue-500/25 transition-all hover:shadow-xl hover:shadow-blue-500/30"
            >
              Get Started
              <ArrowRight className="ml-2 h-5 w-5 transition-transform group-hover:translate-x-1" />
            </Link>
            <Link
              to={ROUTES.INTEGRATIONS}
              className="inline-flex items-center rounded-xl border-2 border-gray-200 bg-white px-8 py-4 text-lg font-semibold text-gray-700 transition-all hover:border-blue-300 hover:text-blue-600"
            >
              Connect GitHub & GitLab
            </Link>
          </div>

          {/* Integrations strip */}
          <div
            className="mt-12 flex items-center justify-center gap-8 text-gray-400"
            style={{ animation: 'fadeInUp 0.8s ease-out 0.6s both' }}
          >
            <span className="text-xs font-semibold uppercase tracking-widest">Works with</span>
            {platformIntegrations.map((item) => (
              <div key={item.name} className="flex items-center gap-2 text-gray-500">
                <item.icon className="h-5 w-5" />
                <span className="text-sm font-medium">{item.name}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Stats bar */}
      <section className="border-y border-gray-100 bg-gray-50/50 py-12">
        <div className="mx-auto grid max-w-4xl grid-cols-2 gap-8 px-4 sm:grid-cols-4">
          {stats.map((stat, i) => (
            <div
              key={stat.label}
              className="text-center"
              style={{ animation: `fadeInUp 0.6s ease-out ${0.1 * i}s both` }}
            >
              <div className="text-3xl font-extrabold text-gray-900 sm:text-4xl">{stat.value}</div>
              <div className="mt-1 text-sm font-medium text-gray-500">{stat.label}</div>
            </div>
          ))}
        </div>
      </section>

      {/* Features */}
      <section className="py-24">
        <div className="mx-auto max-w-6xl px-4">
          <div className="mb-16 text-center">
            <h2
              className="mb-4 text-3xl font-extrabold text-gray-900 sm:text-4xl"
              style={{ animation: 'fadeInUp 0.8s ease-out both' }}
            >
              Everything you need for sprint visibility
            </h2>
            <p
              className="mx-auto max-w-xl text-lg text-gray-600"
              style={{ animation: 'fadeInUp 0.8s ease-out 0.15s both' }}
            >
              From code sync to published documentation, all in one intelligent pipeline.
            </p>
          </div>

          <div className="grid gap-6 sm:grid-cols-2">
            {features.map((feature, i) => (
              <div
                key={feature.title}
                className="group rounded-2xl border border-gray-200 bg-white p-8 transition-all hover:border-blue-200 hover:shadow-lg"
                style={{
                  animation: `${i % 2 === 0 ? 'slideInLeft' : 'slideInRight'} 0.7s ease-out ${0.15 * i}s both`,
                }}
              >
                <div className={`mb-5 inline-flex h-12 w-12 items-center justify-center rounded-xl ${feature.bg} transition-transform group-hover:scale-110`}>
                  <feature.icon className={`h-6 w-6 ${feature.color}`} />
                </div>
                <h3 className="mb-3 text-xl font-bold text-gray-900">{feature.title}</h3>
                <p className="leading-relaxed text-gray-600">{feature.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* How it works */}
      <section className="border-t border-gray-100 bg-gray-50/50 py-24">
        <div className="mx-auto max-w-4xl px-4">
          <h2
            className="mb-16 text-center text-3xl font-extrabold text-gray-900 sm:text-4xl"
            style={{ animation: 'fadeInUp 0.8s ease-out both' }}
          >
            How it works
          </h2>

          <div className="relative">
            {/* Connecting line */}
            <div className="absolute left-8 top-0 hidden h-full w-px bg-gradient-to-b from-blue-200 via-indigo-200 to-transparent sm:block" />

            {[
              {
                step: '01',
                icon: GitMerge,
                title: 'Connect Your Repos',
                desc: 'Link your GitHub or GitLab projects in one click through OAuth.',
              },
              {
                step: '02',
                icon: ShieldAlert,
                title: 'AI Analyzes Activity',
                desc: 'Our AI engine scans PRs, merge requests, issues, commits, and sprint boards automatically.',
              },
              {
                step: '03',
                icon: FileText,
                title: 'Get Instant Intelligence',
                desc: 'Receive sprint summaries, risk alerts, and generated documentation in real time.',
              },
            ].map((item, i) => (
              <div
                key={item.step}
                className="relative mb-12 flex items-start gap-6 last:mb-0"
                style={{ animation: `fadeInUp 0.7s ease-out ${0.2 * i}s both` }}
              >
                <div className="relative z-10 flex h-16 w-16 flex-shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-500 to-indigo-600 text-lg font-bold text-white shadow-lg shadow-blue-500/20">
                  {item.step}
                </div>
                <div className="pt-2">
                  <h3 className="mb-2 text-xl font-bold text-gray-900">{item.title}</h3>
                  <p className="text-gray-600">{item.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA bottom */}
      <section className="py-24">
        <div
          className="mx-auto max-w-3xl rounded-3xl bg-gradient-to-r from-blue-500 to-indigo-600 px-8 py-16 text-center shadow-2xl shadow-blue-500/20 sm:px-16"
          style={{ animation: 'fadeInUp 0.8s ease-out both' }}
        >
          <AnimatedLogo size={56} className="mx-auto mb-6 [&_svg_circle]:!stroke-white/30 [&_svg_path]:!fill-white" />
          <h2 className="mb-4 text-3xl font-extrabold text-white sm:text-4xl">
            Ready to automate your sprint reports?
          </h2>
          <p className="mx-auto mb-8 max-w-lg text-lg text-blue-100">
            Join teams who save hours every sprint with AI-powered documentation and risk detection.
          </p>
          <Link
            to={ROUTES.DASHBOARD}
            className="group inline-flex items-center rounded-xl bg-white px-8 py-4 text-lg font-semibold text-blue-600 shadow-lg transition-all hover:shadow-xl"
          >
            Start Free
            <ArrowRight className="ml-2 h-5 w-5 transition-transform group-hover:translate-x-1" />
          </Link>
        </div>
      </section>
    </div>
  );
}
