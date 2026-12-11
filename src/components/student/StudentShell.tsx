import React, { useEffect, useState } from 'react';
import {
  LayoutDashboard,
  Compass,
  PlusCircle,
  FileCheck2,
  Users,
  Inbox,
  Bell,
  UserCircle,
  Settings,
  LogOut,
  Menu,
  X,
  Database,
} from 'lucide-react';
import { useTeamSync } from '../../context/TeamSyncContext';
import { StudentProfile } from '../../types';
import { StudentDashboardHome } from './StudentDashboardHome';
import { ExploreProjects } from './ExploreProjects';
import { CreateProject } from './CreateProject';
import { MyApplications } from './MyApplications';
import { MyTeamsWorkspace } from './MyTeamsWorkspace';
import { InboxMessaging } from './InboxMessaging';
import { NotificationsPage } from './NotificationsPage';
import { ProfilePortfolioResume } from './ProfilePortfolioResume';
import { PrivacySettingsPage } from './PrivacySettingsPage';

interface Props {
  student: StudentProfile;
}

export const StudentShell: React.FC<Props> = ({ student }) => {
  const { logout, notifications, conversations, isCloudMode } = useTeamSync();
  const [activeTab, setActiveTab] = useState<string>('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    if (
      !student.registrationNumber ||
      !student.department ||
      !student.course ||
      !student.academicYear
    ) {
      setActiveTab('profile');
    }
  }, [student]);

  const unreadNotifs = notifications.filter(
    (n) => n.userId === student.id && !n.isRead
  ).length;
  const unreadMessages = conversations
    .filter((c) => c.participantIds.includes(student.id))
    .reduce((sum, c) => sum + (c.unreadBy[student.id] || 0), 0);

  const navItems = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'explore', label: 'Explore Projects', icon: Compass },
    { id: 'create-project', label: 'Create Project', icon: PlusCircle },
    { id: 'my-applications', label: 'My Applications', icon: FileCheck2 },
    { id: 'my-teams', label: 'My Teams', icon: Users },
    { id: 'inbox', label: 'Inbox', icon: Inbox, badge: unreadMessages },
    { id: 'notifications', label: 'Notifications', icon: Bell, badge: unreadNotifs },
    { id: 'profile', label: 'My Profile', icon: UserCircle },
    { id: 'settings', label: 'Settings', icon: Settings },
  ];

  const handleNav = (id: string) => {
    setActiveTab(id);
    setMobileMenuOpen(false);
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0 bg-slate-900/60 border-r border-slate-800/80 backdrop-blur-xl">
        <div className="p-5 border-b border-slate-800/80 flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-indigo-600 to-cyan-500 flex items-center justify-center shadow-md shadow-indigo-600/20">
            <Users className="w-5 h-5 text-white" />
          </div>
          <div>
            <div className="font-extrabold text-white tracking-tight leading-none">TeamSync</div>
            <div className="text-[11px] text-indigo-300 mt-1">Student Workspace</div>
          </div>
        </div>

        <nav className="flex-1 p-3.5 space-y-1 overflow-y-auto">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => handleNav(item.id)}
                className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-semibold transition ${
                  active
                    ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/20'
                    : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
                }`}
              >
                <span className="flex items-center gap-3">
                  <Icon className="w-4 h-4" />
                  {item.label}
                </span>
                {item.badge && item.badge > 0 ? (
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                      active ? 'bg-white text-indigo-700' : 'bg-indigo-600 text-white'
                    }`}
                  >
                    {item.badge}
                  </span>
                ) : null}
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-800/80 space-y-3">
          <div className="flex items-center gap-2 text-[11px] text-slate-400 px-1">
            <Database className="w-3.5 h-3.5 text-amber-400 shrink-0" />
            <span>
              {isCloudMode
                ? 'Supabase Auth/Profile; workspace data is local'
                : 'Local Demo Persistence'}
            </span>
          </div>
          <div className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-slate-950/70 border border-slate-800">
            <div className="min-w-0">
              <div className="text-xs font-bold text-white truncate">{student.fullName}</div>
              <div className="text-[10px] text-slate-400 truncate">
                {student.registrationNumber}
              </div>
            </div>
            <button
              onClick={logout}
              className="p-2 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-slate-800"
              title="Logout"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* Mobile Header & Drawer */}
      <div className="flex-1 lg:pl-64 flex flex-col min-w-0">
        <header className="lg:hidden sticky top-0 z-30 bg-slate-950/90 backdrop-blur-xl border-b border-slate-800 px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-indigo-600 flex items-center justify-center">
              <Users className="w-4 h-4 text-white" />
            </div>
            <span className="font-extrabold text-white">TeamSync</span>
          </div>
          <button
            onClick={() => setMobileMenuOpen((v) => !v)}
            className="p-2 rounded-lg bg-slate-900 text-slate-200"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </header>

        {mobileMenuOpen && (
          <div className="lg:hidden fixed inset-0 z-40 bg-slate-950/95 pt-16 p-4 space-y-1.5 overflow-y-auto">
            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  onClick={() => handleNav(item.id)}
                  className={`w-full flex items-center justify-between px-4 py-3 rounded-xl text-sm font-semibold ${
                    activeTab === item.id
                      ? 'bg-indigo-600 text-white'
                      : 'text-slate-300 hover:bg-slate-900'
                  }`}
                >
                  <span className="flex items-center gap-3">
                    <Icon className="w-4 h-4" />
                    {item.label}
                  </span>
                  {item.badge ? (
                    <span className="px-2 py-0.5 rounded-full bg-indigo-500 text-white text-xs">
                      {item.badge}
                    </span>
                  ) : null}
                </button>
              );
            })}
            <button
              onClick={logout}
              className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-semibold text-rose-400"
            >
              <LogOut className="w-4 h-4" /> Logout
            </button>
          </div>
        )}

        {/* Main Content Viewport */}
        <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-8 py-6 sm:py-8">
          {activeTab === 'dashboard' && (
            <StudentDashboardHome student={student} onNavigate={handleNav} />
          )}
          {activeTab === 'explore' && (
            <ExploreProjects student={student} onNavigate={handleNav} />
          )}
          {activeTab === 'create-project' && (
            <CreateProject student={student} onCreated={() => handleNav('my-teams')} />
          )}
          {activeTab === 'my-applications' && (
            <MyApplications student={student} onNavigate={handleNav} />
          )}
          {activeTab === 'my-teams' && (
            <MyTeamsWorkspace student={student} onNavigate={handleNav} />
          )}
          {activeTab === 'inbox' && <InboxMessaging student={student} />}
          {activeTab === 'notifications' && (
            <NotificationsPage student={student} onNavigate={handleNav} />
          )}
          {activeTab === 'profile' && <ProfilePortfolioResume student={student} />}
          {activeTab === 'settings' && <PrivacySettingsPage student={student} />}
        </main>
      </div>
    </div>
  );
};
