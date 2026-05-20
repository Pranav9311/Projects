import React, { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { FiUser, FiMail, FiCalendar, FiSettings, FiStar, FiActivity, FiZap } from 'react-icons/fi';
import PageHero from '../components/PageHero';
import { useAuth } from '../contexts/AuthContext';
import './BrowsePage.css';

const ProfilePage = () => {
  const { currentUser, userProfile, isPremium } = useAuth();
  const navigate = useNavigate();

  const displayName = useMemo(() => {
    if (userProfile?.firstName) {
      return `${userProfile.firstName} ${userProfile.lastName || ''}`.trim();
    }
    if (currentUser?.displayName) return currentUser.displayName;
    return currentUser?.email || 'Member';
  }, [currentUser, userProfile]);

  const memberSince = useMemo(() => {
    const created = userProfile?.createdAt || currentUser?.metadata?.creationTime;
    if (!created) return 'Unknown';
    const date = created.seconds ? new Date(created.seconds * 1000) : new Date(created);
    if (Number.isNaN(date.getTime())) return 'Unknown';
    return date.toLocaleDateString();
  }, [currentUser, userProfile]);

  const preferredTheme = userProfile?.preferences?.theme || 'Default';
  const bannerText = userProfile?.preferences?.bannerText || 'Add a custom banner message to personalise your workspace.';

  return (
    <div className="browse-page">
      <PageHero
        title="Your Profile"
        subtitle="Manage your DEV@Deakin identity and premium preferences."
        icon={<FiUser />}
        accent={isPremium ? 'amber' : 'indigo'}
      />

      <main className="browse-page__body">
        <section className="grid gap-5 lg:grid-cols-3">
          <article className="post-card lg:col-span-2">
            <header className="flex items-start justify-between mb-6">
              <div>
                <h2 className="text-xl font-semibold text-slate-900">Account overview</h2>
                <p className="text-sm text-slate-500">Your basic information is kept private and secure.</p>
              </div>
              {isPremium ? (
                <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold bg-amber-100 text-amber-700">
                  <FiStar /> Premium member
                </span>
              ) : (
                <button
                  onClick={() => navigate('/pricing')}
                  className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold text-indigo-600 hover:text-indigo-700"
                >
                  Upgrade to Premium →
                </button>
              )}
            </header>
            <dl className="grid gap-4">
              <InfoRow icon={<FiUser />} label="Name" value={displayName} />
              <InfoRow icon={<FiMail />} label="Email" value={currentUser?.email || 'Unknown'} />
              <InfoRow icon={<FiCalendar />} label="Member since" value={memberSince} />
            </dl>
          </article>

          <article className="post-card">
            <h3 className="text-lg font-semibold text-slate-900 mb-4">Workspace preferences</h3>
            <dl className="grid gap-4">
              <InfoRow icon={<FiSettings />} label="Theme" value={preferredTheme} />
              <InfoRow icon={<FiActivity />} label="Banner message" value={bannerText} />
            </dl>
          </article>
        </section>

        {isPremium ? (
          <section className="post-card">
            <header className="flex items-center gap-3 mb-4">
              <div className="inline-flex items-center justify-center w-10 h-10 rounded-full bg-amber-100 text-amber-600">
                <FiZap />
              </div>
              <div>
                <h3 className="text-lg font-semibold text-slate-900">Premium toolkit</h3>
                <p className="text-sm text-slate-500">Enjoy your exclusive perks tailored for power users.</p>
              </div>
            </header>
            <ul className="grid gap-3 md:grid-cols-2">
              <PremiumPerk title="Advanced editor" description="Rich CodeMirror editor with language themes and live Markdown preview." />
              <PremiumPerk title="Analytics dashboard" description="Track community engagement with question and article insights." />
              <PremiumPerk title="Custom banners" description="Personalise your workspace with bespoke welcome messages." />
              <PremiumPerk title="Priority roadmap" description="Early access to beta features and premium roadmap updates." />
            </ul>
          </section>
        ) : (
          <section className="post-card bg-gradient-to-br from-indigo-50 via-white to-blue-50 border-indigo-100">
            <h3 className="text-lg font-semibold text-slate-900 mb-3">Unlock premium</h3>
            <p className="text-sm text-slate-600 mb-4">
              Gain access to the premium analytics dashboard, advanced post editor, and custom workspace personalisation.
            </p>
            <button
              onClick={() => navigate('/pricing')}
              className="inline-flex items-center justify-center px-4 py-2 rounded-full bg-gradient-to-r from-indigo-600 to-blue-500 text-white font-semibold shadow-md hover:from-indigo-700 hover:to-blue-600 transition"
            >
              See premium plans
            </button>
          </section>
        )}
      </main>
    </div>
  );
};

const InfoRow = ({ icon, label, value }) => (
  <div className="flex items-start gap-3">
    <div className="mt-1 text-slate-400">{icon}</div>
    <div>
      <dt className="text-xs uppercase tracking-wide text-slate-400">{label}</dt>
      <dd className="text-sm font-medium text-slate-800">{value || '—'}</dd>
    </div>
  </div>
);

const PremiumPerk = ({ title, description }) => (
  <li className="rounded-xl border border-amber-100 bg-white/70 px-4 py-3">
    <h4 className="text-sm font-semibold text-slate-900">{title}</h4>
    <p className="text-xs text-slate-500 mt-1">{description}</p>
  </li>
);

export default ProfilePage;
