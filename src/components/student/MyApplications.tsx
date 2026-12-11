import React from 'react';
import { FileCheck2, RotateCcw, CheckCircle2, Clock, XCircle, Ban } from 'lucide-react';
import { useTeamSync } from '../../context/TeamSyncContext';
import { StudentProfile } from '../../types';

interface Props {
  student: StudentProfile;
  onNavigate: (tab: string) => void;
}

export const MyApplications: React.FC<Props> = ({ student, onNavigate }) => {
  const { applications, projects, withdrawApplication } = useTeamSync();

  const myApps = applications.filter((a) => a.applicantId === student.id);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white">My Applications</h1>
        <p className="text-sm text-slate-400 mt-1">
          Track submitted project applications. You can withdraw any pending application before a
          decision is made.
        </p>
      </div>

      {myApps.length === 0 ? (
        <div className="glass-card p-10 text-center space-y-3">
          <FileCheck2 className="w-10 h-10 text-slate-600 mx-auto" />
          <h3 className="text-base font-bold text-white">No Applications Yet</h3>
          <p className="text-xs text-slate-400 max-w-md mx-auto">
            Browse open projects across departments and apply with your skills and preferred role.
          </p>
          <button onClick={() => onNavigate('explore')} className="btn-primary mt-2">
            Explore Projects
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {myApps.map((app) => {
            const proj = projects.find((p) => p.id === app.projectId);
            if (!proj) return null;

            const badge =
              app.status === 'Accepted'
                ? {
                    cls: 'bg-emerald-500/10 text-emerald-300 border-emerald-500/30',
                    icon: CheckCircle2,
                  }
                : app.status === 'Pending'
                ? {
                    cls: 'bg-amber-500/10 text-amber-300 border-amber-500/30',
                    icon: Clock,
                  }
                : app.status === 'Rejected'
                ? {
                    cls: 'bg-rose-500/10 text-rose-300 border-rose-500/30',
                    icon: XCircle,
                  }
                : {
                    cls: 'bg-slate-800 text-slate-400 border-slate-700',
                    icon: Ban,
                  };
            const StatusIcon = badge.icon;

            return (
              <div
                key={app.id}
                className="glass-card p-5 flex flex-col md:flex-row md:items-center justify-between gap-4"
              >
                <div className="space-y-1.5">
                  <div className="flex items-center gap-2.5 flex-wrap">
                    <span
                      className={`inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-full border ${badge.cls}`}
                    >
                      <StatusIcon className="w-3.5 h-3.5" />
                      {app.status}
                    </span>
                    <span className="text-xs text-indigo-300 font-medium">
                      Role: {app.preferredRole}
                    </span>
                    <span className="text-xs text-slate-500">
                      Applied {new Date(app.createdAt).toLocaleDateString()}
                    </span>
                  </div>

                  <h3 className="text-base font-bold text-white">{proj.title}</h3>
                  <p className="text-xs text-slate-400">
                    Team Leader: {proj.leaderName} • {proj.domain}
                  </p>
                  <p className="text-xs text-slate-300 pt-1">
                    <span className="text-slate-500">Pitch:</span> {app.motivation}
                  </p>
                </div>

                <div className="flex items-center gap-2.5 shrink-0">
                  {app.status === 'Accepted' && (
                    <button
                      onClick={() => onNavigate('my-teams')}
                      className="btn-primary text-xs py-2 px-3.5"
                    >
                      Enter Team Workspace
                    </button>
                  )}
                  {app.status === 'Pending' && (
                    <button
                      onClick={() => withdrawApplication(app.id)}
                      className="btn-secondary text-xs py-2 px-3.5 text-rose-300 hover:border-rose-500/40"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      Withdraw Application
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
