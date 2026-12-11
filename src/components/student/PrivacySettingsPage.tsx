import React, { useState } from 'react';
import { Shield, CheckCircle2, RotateCcw } from 'lucide-react';
import { useTeamSync } from '../../context/TeamSyncContext';
import { ProfileVisibility, StudentProfile } from '../../types';

interface Props {
  student: StudentProfile;
}

export const PrivacySettingsPage: React.FC<Props> = ({ student }) => {
  const { updatePrivacySettings, resetDemoWorkspace, isCloudMode } = useTeamSync();
  const [privacy, setPrivacy] = useState(student.privacy);
  const [saved, setSaved] = useState(false);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    updatePrivacySettings(privacy);
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white">Account & Privacy Controls</h1>
        <p className="text-sm text-slate-400 mt-1">
          Control how your student profile, contact details, CGPA, and social links appear to
          peers and project leaders.
        </p>
      </div>

      <form onSubmit={handleSave} className="glass-card p-6 space-y-5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-indigo-300 font-semibold text-sm">
            <Shield className="w-4 h-4" />
            Profile Visibility & Field Sharing
          </div>
          {saved && (
            <span className="text-xs text-emerald-300 flex items-center gap-1 font-semibold">
              <CheckCircle2 className="w-4 h-4" /> Saved
            </span>
          )}
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-300 mb-1.5">
            Profile Discovery Visibility
          </label>
          <select
            value={privacy.profileVisibility}
            onChange={(e) =>
              setPrivacy({
                ...privacy,
                profileVisibility: e.target.value as ProfileVisibility,
              })
            }
            className="input-dark text-xs"
          >
            <option value="public">Public (All Campus Students & Faculty Oversight)</option>
            <option value="students_only">Students & Team Leaders Only</option>
            <option value="private">Private (Only Visible When I Apply to a Project)</option>
          </select>
        </div>

        <div className="space-y-3 pt-2">
          <label className="flex items-center justify-between p-3.5 rounded-xl bg-slate-950/70 border border-slate-800 cursor-pointer">
            <div>
              <div className="text-xs font-semibold text-white">Show Contact Information</div>
              <div className="text-[11px] text-slate-400">
                Allow Team Leaders to see your phone number and university email
              </div>
            </div>
            <input
              type="checkbox"
              checked={privacy.showContact}
              onChange={(e) => setPrivacy({ ...privacy, showContact: e.target.checked })}
            />
          </label>

          <label className="flex items-center justify-between p-3.5 rounded-xl bg-slate-950/70 border border-slate-800 cursor-pointer">
            <div>
              <div className="text-xs font-semibold text-white">
                Public GitHub, LinkedIn & Portfolio Links
              </div>
              <div className="text-[11px] text-slate-400">
                Display external developer links on your student profile card
              </div>
            </div>
            <input
              type="checkbox"
              checked={privacy.showSocialLinks}
              onChange={(e) => setPrivacy({ ...privacy, showSocialLinks: e.target.checked })}
            />
          </label>

          <label className="flex items-center justify-between p-3.5 rounded-xl bg-slate-950/70 border border-slate-800 cursor-pointer">
            <div>
              <div className="text-xs font-semibold text-white">Display CGPA on Profile</div>
              <div className="text-[11px] text-slate-400">
                Share cumulative GPA during project applications
              </div>
            </div>
            <input
              type="checkbox"
              checked={privacy.showCgpa}
              onChange={(e) => setPrivacy({ ...privacy, showCgpa: e.target.checked })}
            />
          </label>
        </div>

        <button type="submit" className="btn-primary">
          Save Privacy Preferences
        </button>
      </form>

      {!isCloudMode && (
        <div className="glass-card p-5 flex items-center justify-between gap-4">
          <div>
            <h3 className="text-xs font-bold text-white">Reset Local Demo Workspace</h3>
            <p className="text-[11px] text-slate-400 mt-0.5">
              Restore original sample projects, teams, and notifications.
            </p>
          </div>
          <button onClick={resetDemoWorkspace} className="btn-secondary text-xs py-2">
            <RotateCcw className="w-3.5 h-3.5" /> Reset Demo Data
          </button>
        </div>
      )}
    </div>
  );
};
