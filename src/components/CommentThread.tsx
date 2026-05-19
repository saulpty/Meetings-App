'use client';

import React, { useState } from 'react';
import { useMutateAction, useLoadAction } from '@uibakery/data';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { MessageSquare, ChevronDown, ChevronUp, Send } from 'lucide-react';
import getTaskCommentsAction from '@/actions/getTaskComments';
import createTaskCommentAction from '@/actions/createTaskComment';

type Comment = {
  id: number;
  task_id: number;
  author: string;
  comment_text: string;
  created_at: string;
};

type Props = {
  taskId: number;
  commentCount?: number;
};

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export default function CommentThread({ taskId, commentCount = 0 }: Props) {
  const [open, setOpen] = useState(false);
  const [newComment, setNewComment] = useState('');
  const [author, setAuthor] = useState('Saul');

  const [comments, loading, , reloadComments] = useLoadAction(
    getTaskCommentsAction,
    [],
    { taskId },
    { enabled: false },
  );

  const [mutateComment, saving] = useMutateAction(createTaskCommentAction);

  const handleToggle = () => {
    if (!open) reloadComments();
    setOpen(prev => !prev);
  };

  const handleSubmit = async () => {
    if (!newComment.trim()) return;
    await mutateComment({ taskId, author, commentText: newComment.trim() });
    setNewComment('');
    await reloadComments();
  };

  const typedComments: Comment[] = Array.isArray(comments) ? comments : [];

  return (
    <div className="mt-1">
      <button
        onClick={handleToggle}
        className="flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground transition-colors"
      >
        <MessageSquare className="h-3 w-3" />
        <span>{commentCount > 0 ? `${commentCount} comment${commentCount !== 1 ? 's' : ''}` : 'Add comment'}</span>
        {open ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
      </button>

      {open && (
        <div className="mt-2 pl-3 border-l-2 border-muted space-y-2">
          {loading && <p className="text-xs text-muted-foreground">Loading…</p>}
          {typedComments.map((c) => (
            <div key={c.id} className="text-sm">
              <span className="font-medium text-[#7c4dff]">{c.author}</span>
              <span className="text-muted-foreground text-xs ml-2">{formatDate(c.created_at)}</span>
              <p className="text-foreground mt-0.5">{c.comment_text}</p>
            </div>
          ))}
          {typedComments.length === 0 && !loading && (
            <p className="text-xs text-muted-foreground italic">No comments yet.</p>
          )}
          <div className="flex gap-2 pt-1">
            <input
              className="text-xs border border-input rounded px-2 py-1 w-20 bg-background"
              placeholder="Your name"
              value={author}
              onChange={e => setAuthor(e.target.value)}
            />
            <Textarea
              className="text-xs min-h-[32px] h-8 resize-none flex-1 py-1"
              placeholder="Add a comment…"
              value={newComment}
              onChange={e => setNewComment(e.target.value)}
              onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSubmit(); } }}
            />
            <Button
              size="sm"
              className="h-8 w-8 p-0 bg-[#7c4dff] hover:bg-[#5a2fd4]"
              onClick={handleSubmit}
              disabled={saving || !newComment.trim()}
            >
              <Send className="h-3 w-3" />
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
