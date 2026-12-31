import { useEffect, useState } from 'react';
import { ArrowDown, ArrowUp, Plus, Trash2, Eye, EyeOff } from 'lucide-react';
import type { SocialLink, SocialPlatform } from '@/types';
import { SOCIAL_PLATFORMS, getPlatformLabel, normalizeSocialUrl } from '@/lib/socialPlatforms';
import { createId, isSafeUrl } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Input, Label } from '@/components/ui/input';
import { SocialIcon } from './SocialIcon';

export interface PendingSocialDraft {
  platform: SocialPlatform;
  urlInput: string;
  customLabel: string;
}

interface SocialLinksEditorProps {
  value: SocialLink[];
  onChange: (next: SocialLink[]) => void;
  showShareToggle?: boolean;
  onPendingDraftChange?: (draft: PendingSocialDraft | null) => void;
}

export function buildSocialLinkFromDraft(draft: PendingSocialDraft): SocialLink | null {
  const raw = draft.urlInput.trim();
  if (!raw) return null;
  const normalized = normalizeSocialUrl(draft.platform, raw);
  if (!isSafeUrl(normalized)) return null;
  return {
    id: createId(),
    platform: draft.platform,
    url: normalized,
    label: draft.platform === 'custom' && draft.customLabel.trim() ? draft.customLabel.trim() : undefined,
    share: true,
  };
}

export function SocialLinksEditor({
  value,
  onChange,
  showShareToggle = false,
  onPendingDraftChange,
}: SocialLinksEditorProps) {
  const [platform, setPlatform] = useState<SocialPlatform>('instagram');
  const [urlInput, setUrlInput] = useState('');
  const [customLabel, setCustomLabel] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);

  const selectedMeta = SOCIAL_PLATFORMS.find((p) => p.id === platform) ?? SOCIAL_PLATFORMS[0];

  useEffect(() => {
    if (!onPendingDraftChange) return;
    if (urlInput.trim()) {
      onPendingDraftChange({ platform, urlInput, customLabel });
    } else {
      onPendingDraftChange(null);
    }
  }, [platform, urlInput, customLabel, onPendingDraftChange]);

  const handleAdd = () => {
    setError(null);
    if (!urlInput.trim()) {
      setError('Enter a profile URL or username.');
      return;
    }
    const normalized = normalizeSocialUrl(platform, urlInput);
    if (!isSafeUrl(normalized)) {
      setError('Only http, https, mailto, and tel URLs are allowed.');
      return;
    }
    const newLink: SocialLink = {
      id: createId(),
      platform,
      url: normalized,
      label: platform === 'custom' && customLabel.trim() ? customLabel.trim() : undefined,
      share: true,
    };
    onChange([...value, newLink]);
    setUrlInput('');
    setCustomLabel('');
  };

  const handleRemove = (id: string) => {
    onChange(value.filter((item) => item.id !== id));
    if (editingId === id) setEditingId(null);
  };

  const handleMove = (index: number, delta: -1 | 1) => {
    const target = index + delta;
    if (target < 0 || target >= value.length) return;
    const copy = [...value];
    const [moved] = copy.splice(index, 1);
    copy.splice(target, 0, moved);
    onChange(copy);
  };

  const handleUpdate = (id: string, patch: Partial<SocialLink>) => {
    onChange(value.map((item) => (item.id === id ? { ...item, ...patch } : item)));
  };

  return (
    <div className="space-y-3">
      {value.length > 0 && (
        <div className="space-y-2">
          {value.map((link, idx) => {
            const isEditing = editingId === link.id;
            return (
              <div
                key={link.id}
                className="rounded-2xl border-2 border-[var(--border)] bg-[var(--bg)] p-3 transition-colors"
              >
                <div className="flex items-center gap-2.5">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border-2 border-[#171717] bg-[var(--accent)] text-[#171717]">
                    <SocialIcon platform={link.platform} className="h-4 w-4" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <button
                      type="button"
                      onClick={() => setEditingId(isEditing ? null : link.id)}
                      className="text-left w-full cursor-pointer"
                    >
                      <p className="text-sm font-bold truncate">
                        {getPlatformLabel(link.platform, link.label)}
                      </p>
                      <p className="text-xs text-[var(--muted-fg)] truncate">{link.url}</p>
                    </button>
                  </div>
                  <div className="flex items-center gap-0.5">
                    {showShareToggle && (
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        title={link.share === false ? 'Hidden from QR' : 'Included in QR'}
                        aria-label={link.share === false ? 'Include link in shared QR' : 'Hide link from shared QR'}
                        onClick={() => handleUpdate(link.id, { share: link.share === false ? true : false })}
                      >
                        {link.share === false ? (
                          <EyeOff className="h-3.5 w-3.5 text-[var(--muted-fg)]" />
                        ) : (
                          <Eye className="h-3.5 w-3.5 text-lime-600" />
                        )}
                      </Button>
                    )}
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      disabled={idx === 0}
                      aria-label="Move up"
                      onClick={() => handleMove(idx, -1)}
                    >
                      <ArrowUp className="h-3.5 w-3.5" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      disabled={idx === value.length - 1}
                      aria-label="Move down"
                      onClick={() => handleMove(idx, 1)}
                    >
                      <ArrowDown className="h-3.5 w-3.5" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      aria-label="Remove link"
                      onClick={() => handleRemove(link.id)}
                    >
                      <Trash2 className="h-3.5 w-3.5 text-red-500" />
                    </Button>
                  </div>
                </div>

                {isEditing && (
                  <div className="mt-3 grid gap-2 border-t border-[var(--border)] pt-3 sm:grid-cols-2">
                    <div>
                      <Label>Label</Label>
                      <Input
                        value={link.label ?? ''}
                        placeholder={getPlatformLabel(link.platform)}
                        onChange={(e) => handleUpdate(link.id, { label: e.target.value })}
                        className="mt-1"
                      />
                    </div>
                    <div>
                      <Label>URL</Label>
                      <Input
                        value={link.url}
                        onChange={(e) => handleUpdate(link.id, { url: e.target.value })}
                        className="mt-1"
                      />
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      <div className="rounded-2xl border-2 border-dashed border-[var(--border)] bg-[var(--muted)]/50 p-3 space-y-2.5">
        <div className="grid gap-2 sm:grid-cols-[160px_1fr]">
          <select
            value={platform}
            onChange={(e) => setPlatform(e.target.value as SocialPlatform)}
            className="h-11 rounded-2xl border-2 border-[var(--border)] bg-[var(--card)] px-3 text-base sm:text-sm font-semibold text-[var(--fg)] focus:outline-none focus:shadow-[3px_3px_0px_var(--shadow-color)]"
            aria-label="Social platform"
          >
            {SOCIAL_PLATFORMS.map((p) => (
              <option key={p.id} value={p.id}>
                {p.label}
              </option>
            ))}
          </select>
          <Input
            value={urlInput}
            onChange={(e) => {
              setUrlInput(e.target.value);
              if (error) setError(null);
            }}
            placeholder={selectedMeta.placeholder}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                handleAdd();
              }
            }}
          />
        </div>
        {platform === 'custom' && (
          <Input
            value={customLabel}
            onChange={(e) => setCustomLabel(e.target.value)}
            placeholder="Custom label (e.g. Portfolio, Blog, Substack)"
          />
        )}
        {error && <p className="text-xs font-semibold text-red-600">{error}</p>}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Button type="button" size="sm" onClick={handleAdd}>
            <Plus className="h-3.5 w-3.5" />
            Add link
          </Button>
          {urlInput.trim() && (
            <span className="text-[11px] font-medium text-[var(--muted-fg)]">
              Will also be saved automatically when you submit
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
