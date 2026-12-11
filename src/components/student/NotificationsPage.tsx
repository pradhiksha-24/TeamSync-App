import React from 'react';
import { Bell, CheckCheck, CheckCircle2 } from 'lucide-react';
import { useTeamSync } from '../../context/TeamSyncContext';
import { StudentProfile } from '../../types';

interface Props {
  student: StudentProfile;
  onNavigate: (tab: string) => void;
}

export const NotificationsPage: React.FC<Props> = ({ student, onNavigate }) => {
  const { notifications, markNotificationRead, markAllNotificationsRead } = useTeamSync();

  const myNotifs = notifications.filter((n) => n.userId === student.id);
  const unreadCount = myNotifs.filter((n) => !n.isRead).length;

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold text-white flex items-center gap-2">
            Notifications Center
            {unreadCount > 0 && (
              <span className="text-xs px-2.5 py-0.5 rounded-full bg-indigo-600 text-white">
                {unreadCount} unread
              </span>
            )}
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Real-time alerts for applications, team acceptances, messages, and project milestones.
          </p>
        </div>

        {unreadCount > 0 && (
          <button onClick={markAllNotificationsRead} className="btn-secondary text-xs py-2">
            <CheckCheck className="w-4 h-4 text-emerald-400" />
            Mark All as Read
          </button>
        )}
      </div>

      {myNotifs.length === 0 ? (
        <div className="glass-card p-10 text-center text-xs text-slate-400">
          <Bell className="w-8 h-8 text-slate-600 mx-auto mb-2" />
          You are all caught up!
        </div>
      ) : (
        <div className="space-y-3">
          {myNotifs.map((n) => (
            <div
              key={n.id}
              className={`glass-card p-4 flex items-start justify-between gap-4 transition ${
                n.isRead ? 'opacity-75' : 'border-indigo-500/40 bg-indigo-950/20'
              }`}
            >
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  {!n.isRead && <span className="w-2 h-2 rounded-full bg-indigo-400" />}
                  <h3 className="text-sm font-bold text-white">{n.title}</h3>
                  <span className="text-[11px] text-slate-500">
                    {new Date(n.createdAt).toLocaleString()}
                  </span>
                </div>
                <p className="text-xs text-slate-300">{n.message}</p>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                {n.linkTab && (
                  <button
                    onClick={() => {
                      markNotificationRead(n.id);
                      onNavigate(n.linkTab!);
                    }}
                    className="btn-secondary text-xs py-1.5 px-3"
                  >
                    Open
                  </button>
                )}
                {!n.isRead && (
                  <button
                    onClick={() => markNotificationRead(n.id)}
                    className="p-1.5 rounded-lg text-slate-400 hover:text-emerald-400"
                    title="Mark as read"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
