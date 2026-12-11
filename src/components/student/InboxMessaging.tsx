import React, { useState, useEffect } from 'react';
import {
  MessageSquare,
  Send,
  Search,
  Users,
  Paperclip,
  Lock,
  ExternalLink,
} from 'lucide-react';
import { useTeamSync } from '../../context/TeamSyncContext';
import { StudentProfile } from '../../types';

interface Props {
  student: StudentProfile;
}

export const InboxMessaging: React.FC<Props> = ({ student }) => {
  const { conversations, messages, students, sendMessage, markConversationRead } = useTeamSync();

  // Strictly enforce participant-only visibility
  const myConversations = conversations
    .filter((c) => c.participantIds.includes(student.id))
    .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());

  const [selectedId, setSelectedId] = useState<string>(myConversations[0]?.id || '');
  const [searchQuery, setSearchQuery] = useState('');
  const [draft, setDraft] = useState('');
  const [attachName, setAttachName] = useState('');
  const [attachUrl, setAttachUrl] = useState('');
  const [showAttach, setShowAttach] = useState(false);

  const activeConv = myConversations.find((c) => c.id === selectedId) || myConversations[0];

  useEffect(() => {
    if (activeConv && (activeConv.unreadBy[student.id] || 0) > 0) {
      markConversationRead(activeConv.id);
    }
  }, [activeConv, student.id, markConversationRead]);

  const filteredConvs = myConversations.filter((c) =>
    c.title.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const threadMessages = activeConv
    ? messages.filter((m) => m.conversationId === activeConv.id)
    : [];

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeConv) return;
    if (!draft.trim() && !attachName.trim()) return;
    sendMessage(
      activeConv.id,
      draft,
      attachName.trim() && attachUrl.trim()
        ? { name: attachName.trim(), url: attachUrl.trim() }
        : undefined
    );
    setDraft('');
    setAttachName('');
    setAttachUrl('');
    setShowAttach(false);
  };

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold text-white">Team & Direct Inbox</h1>
        <p className="text-sm text-slate-400 mt-1">
          Private group chats for accepted team members and authorized direct messaging.
        </p>
      </div>

      <div className="glass-card overflow-hidden grid md:grid-cols-3 min-h-[540px]">
        {/* Left Conversation List */}
        <div className="border-b md:border-b-0 md:border-r border-slate-800 p-4 flex flex-col">
          <div className="relative mb-3">
            <Search className="w-4 h-4 text-slate-500 absolute left-3 top-2.5" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search conversations..."
              className="input-dark pl-9 py-2 text-xs"
            />
          </div>

          <div className="space-y-1.5 overflow-y-auto flex-1">
            {filteredConvs.length === 0 ? (
              <p className="text-xs text-slate-500 p-3">No authorized conversations found.</p>
            ) : (
              filteredConvs.map((conv) => {
                const unread = conv.unreadBy[student.id] || 0;
                const active = activeConv?.id === conv.id;
                const otherParticipant =
                  conv.type === 'direct'
                    ? students.find(
                        (s) => s.id !== student.id && conv.participantIds.includes(s.id)
                      )
                    : null;

                return (
                  <button
                    key={conv.id}
                    onClick={() => setSelectedId(conv.id)}
                    className={`w-full text-left p-3 rounded-xl transition flex items-start justify-between gap-2 ${
                      active
                        ? 'bg-indigo-600/20 border border-indigo-500/40'
                        : 'hover:bg-slate-800/60 border border-transparent'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        {conv.type === 'team_group' ? (
                          <Users className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                        ) : (
                          <MessageSquare className="w-3.5 h-3.5 text-indigo-400 shrink-0" />
                        )}
                        <span className="text-xs font-bold text-white truncate">
                          {otherParticipant ? otherParticipant.fullName : conv.title}
                        </span>
                      </div>
                      <div className="text-[11px] text-slate-400 mt-0.5 truncate">
                        {conv.type === 'team_group'
                          ? `${conv.participantIds.length} accepted members`
                          : conv.title}
                      </div>
                    </div>
                    {unread > 0 && (
                      <span className="px-2 py-0.5 rounded-full bg-indigo-600 text-white text-[10px] font-bold">
                        {unread}
                      </span>
                    )}
                  </button>
                );
              })
            )}
          </div>
        </div>

        {/* Right Message Thread */}
        <div className="md:col-span-2 flex flex-col justify-between bg-slate-950/40">
          {activeConv ? (
            <>
              <div className="p-4 border-b border-slate-800 flex items-center justify-between">
                <div>
                  <h2 className="text-sm font-bold text-white flex items-center gap-2">
                    <Lock className="w-3.5 h-3.5 text-emerald-400" />
                    {activeConv.title}
                  </h2>
                  <p className="text-[11px] text-slate-400 mt-0.5">
                    Participants:{' '}
                    {activeConv.participantIds
                      .map((id) => students.find((s) => s.id === id)?.fullName)
                      .filter(Boolean)
                      .join(', ')}
                  </p>
                </div>
              </div>

              <div className="p-4 space-y-3 overflow-y-auto flex-1 max-h-[380px]">
                {threadMessages.map((msg) => {
                  const mine = msg.senderId === student.id;
                  const sender = students.find((s) => s.id === msg.senderId);
                  return (
                    <div
                      key={msg.id}
                      className={`flex flex-col ${mine ? 'items-end' : 'items-start'}`}
                    >
                      <span className="text-[10px] text-slate-500 mb-1">
                        {mine ? 'You' : sender?.fullName} •{' '}
                        {new Date(msg.createdAt).toLocaleTimeString([], {
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </span>
                      <div
                        className={`max-w-md rounded-2xl px-4 py-2.5 text-xs leading-relaxed ${
                          mine
                            ? 'bg-indigo-600 text-white rounded-br-sm'
                            : 'bg-slate-900 border border-slate-800 text-slate-200 rounded-bl-sm'
                        }`}
                      >
                        {msg.content && <p>{msg.content}</p>}
                        {msg.attachmentName && msg.attachmentUrl && (
                          <a
                            href={msg.attachmentUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="mt-2 inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-black/25 hover:bg-black/40 text-[11px] font-medium underline"
                          >
                            <Paperclip className="w-3 h-3" />
                            {msg.attachmentName}
                            <ExternalLink className="w-3 h-3" />
                          </a>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              <form onSubmit={handleSend} className="p-4 border-t border-slate-800 space-y-2.5">
                {showAttach && (
                  <div className="grid sm:grid-cols-2 gap-2">
                    <input
                      type="text"
                      value={attachName}
                      onChange={(e) => setAttachName(e.target.value)}
                      placeholder="Resource / Doc label"
                      className="input-dark text-xs py-1.5"
                    />
                    <input
                      type="url"
                      value={attachUrl}
                      onChange={(e) => setAttachUrl(e.target.value)}
                      placeholder="https://link-to-resource"
                      className="input-dark text-xs py-1.5"
                    />
                  </div>
                )}
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setShowAttach((v) => !v)}
                    className="btn-secondary p-2.5"
                    title="Attach link or document"
                  >
                    <Paperclip className="w-4 h-4" />
                  </button>
                  <input
                    type="text"
                    value={draft}
                    onChange={(e) => setDraft(e.target.value)}
                    placeholder="Type a message or share project notes..."
                    className="input-dark text-xs"
                  />
                  <button type="submit" className="btn-primary py-2.5 px-4">
                    <Send className="w-4 h-4" />
                  </button>
                </div>
              </form>
            </>
          ) : (
            <div className="flex-1 flex items-center justify-center text-xs text-slate-500">
              Select a conversation to view messages.
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
