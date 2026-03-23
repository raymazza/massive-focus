'use client';

import { useState, useRef, useCallback, type KeyboardEvent } from 'react';

interface ChatInputProps {
  onSend: (message: string) => void;
  disabled?: boolean;
  placeholder?: string;
  suggestedProbes?: string[];
  questionQueue?: { text: string; phase: string }[];
  totalQuestions?: number;
}

const PHASE_COLORS: Record<string, string> = {
  'Warm-Up': 'bg-emerald-500/15 text-emerald-400 border-emerald-500/20',
  'Transition': 'bg-sky-500/15 text-sky-400 border-sky-500/20',
  'Key': 'bg-amber-500/15 text-amber-400 border-amber-500/20',
  'Closing': 'bg-violet-500/15 text-violet-400 border-violet-500/20',
};

export function ChatInput({
  onSend,
  disabled = false,
  placeholder = 'Type a message to the group...',
  suggestedProbes,
  questionQueue,
  totalQuestions,
}: ChatInputProps) {
  const [value, setValue] = useState('');
  const [showUpcoming, setShowUpcoming] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const adjustHeight = useCallback(() => {
    const textarea = textareaRef.current;
    if (!textarea) return;
    textarea.style.height = 'auto';
    textarea.style.height = `${Math.min(textarea.scrollHeight, 160)}px`;
  }, []);

  const handleSend = useCallback(() => {
    const trimmed = value.trim();
    if (!trimmed || disabled) return;
    onSend(trimmed);
    setValue('');
    // Reset textarea height after clearing
    requestAnimationFrame(() => {
      if (textareaRef.current) {
        textareaRef.current.style.height = 'auto';
      }
    });
  }, [value, disabled, onSend]);

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleProbeClick = (probe: string) => {
    if (disabled) return;
    onSend(probe);
  };

  // Compute the question number for the "up next" question
  const usedCount = totalQuestions ? totalQuestions - (questionQueue?.length ?? 0) : 0;

  return (
    <div className="flex flex-col gap-2">
      {/* Question Queue */}
      {questionQueue && questionQueue.length > 0 && (
        <div className="flex flex-col gap-1.5 px-1">
          {/* Next question - prominent clickable card */}
          <button
            type="button"
            disabled={disabled}
            onClick={() => handleProbeClick(questionQueue[0].text)}
            className="
              w-full text-left px-4 py-2.5 rounded-lg
              bg-accent-muted border border-accent/30 text-text-primary
              hover:border-accent hover:bg-accent-muted/80
              transition-colors duration-150
              disabled:opacity-40 disabled:cursor-not-allowed
              cursor-pointer group
            "
          >
            <div className="flex items-center gap-2 mb-1.5">
              <span className="text-[10px] font-bold text-accent uppercase tracking-wider">
                Up Next
              </span>
              <span className={`text-[10px] font-medium px-1.5 py-0.5 rounded border ${PHASE_COLORS[questionQueue[0].phase] || 'bg-accent-muted text-accent border-accent/20'}`}>
                {questionQueue[0].phase}
              </span>
              <span className="text-[10px] text-text-muted ml-auto">
                {usedCount + 1} of {totalQuestions || questionQueue.length}
              </span>
            </div>
            <p className="text-sm leading-snug">
              <span className="font-semibold text-accent mr-1.5 group-hover:text-accent-hover">ASK:</span>
              {questionQueue[0].text}
            </p>
          </button>

          {/* Upcoming questions - collapsible list */}
          {questionQueue.length > 1 && (
            <div>
              <button
                type="button"
                onClick={() => setShowUpcoming(!showUpcoming)}
                className="flex items-center gap-1.5 px-2 py-1 text-[11px] text-text-muted hover:text-text-secondary transition-colors"
              >
                <svg
                  width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"
                  className={`transition-transform duration-200 ${showUpcoming ? 'rotate-90' : ''}`}
                >
                  <polyline points="9 18 15 12 9 6" />
                </svg>
                {questionQueue.length - 1} upcoming question{questionQueue.length - 1 !== 1 ? 's' : ''}
              </button>

              {showUpcoming && (
                <div className="mt-1 space-y-1 max-h-[160px] overflow-y-auto">
                  {questionQueue.slice(1).map((q, i) => (
                    <button
                      key={i}
                      type="button"
                      disabled={disabled}
                      onClick={() => handleProbeClick(q.text)}
                      className="
                        w-full text-left px-3 py-2 rounded-md
                        bg-surface-raised/50 border border-border-subtle text-text-secondary
                        hover:border-accent/30 hover:text-text-primary hover:bg-surface-raised
                        transition-colors duration-150
                        disabled:opacity-40 disabled:cursor-not-allowed
                        cursor-pointer flex items-start gap-2 group
                      "
                    >
                      <span className="text-[10px] font-medium text-text-muted shrink-0 mt-0.5 w-4 text-right">
                        {usedCount + i + 2}
                      </span>
                      <span className={`text-[9px] font-medium px-1.5 py-0.5 rounded border shrink-0 mt-0.5 ${PHASE_COLORS[q.phase] || 'bg-accent-muted text-accent border-accent/20'}`}>
                        {q.phase}
                      </span>
                      <span className="text-xs leading-relaxed">
                        <span className="font-semibold text-accent/60 mr-1 group-hover:text-accent/80">ASK:</span>
                        {q.text}
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Suggested probes */}
      {suggestedProbes && suggestedProbes.length > 0 && (
        <div className="flex flex-wrap gap-1.5 px-1">
          {suggestedProbes.map((probe) => (
            <button
              key={probe}
              type="button"
              disabled={disabled}
              onClick={() => handleProbeClick(probe)}
              className="
                px-3 py-1.5 text-xs rounded-full
                bg-surface-raised border border-border text-text-secondary
                hover:border-accent/50 hover:text-accent hover:bg-accent-muted
                transition-colors duration-150
                disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:border-border
                disabled:hover:text-text-secondary disabled:hover:bg-surface-raised
                cursor-pointer
              "
            >
              {probe}
            </button>
          ))}
        </div>
      )}

      {/* Input row */}
      <div className="flex items-end gap-2 bg-surface-raised border border-border rounded-xl p-2 focus-within:border-accent/50 transition-colors duration-200">
        <textarea
          ref={textareaRef}
          value={value}
          onChange={(e) => {
            setValue(e.target.value);
            adjustHeight();
          }}
          onKeyDown={handleKeyDown}
          disabled={disabled}
          placeholder={placeholder}
          rows={1}
          className="
            flex-1 resize-none bg-transparent text-sm text-text-primary
            placeholder-text-muted outline-none
            min-h-[36px] max-h-[160px] py-1.5 px-2
            disabled:cursor-not-allowed disabled:opacity-50
          "
        />
        <button
          type="button"
          onClick={handleSend}
          disabled={disabled || !value.trim()}
          className="
            flex-shrink-0 w-8 h-8 rounded-lg flex items-center justify-center
            bg-accent text-white transition-all duration-150
            hover:bg-accent-hover active:scale-95
            disabled:opacity-30 disabled:cursor-not-allowed disabled:hover:bg-accent
            cursor-pointer
          "
          aria-label="Send message"
        >
          <SendIcon />
        </button>
      </div>

      {/* Hint */}
      <p className="text-[10px] text-text-muted px-2">
        Press <kbd className="px-1 py-0.5 rounded bg-surface-overlay text-text-tertiary text-[10px]">Enter</kbd> to send,{' '}
        <kbd className="px-1 py-0.5 rounded bg-surface-overlay text-text-tertiary text-[10px]">Shift+Enter</kbd> for new line
      </p>
    </div>
  );
}

function SendIcon() {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <line x1="22" y1="2" x2="11" y2="13" />
      <polygon points="22 2 15 22 11 13 2 9 22 2" />
    </svg>
  );
}
