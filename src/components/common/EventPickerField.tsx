import { useState } from 'react';
import { Plus, X } from 'lucide-react';
import type { NetworkingEvent } from '@/types';
import { createEvent } from '@/db/eventService';
import { toLocalDateInput } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Input, Label } from '@/components/ui/input';
import { useToast } from '@/components/ui/toast';

const CREATE_NEW_SENTINEL = '__pingme_create_new_event__';

interface EventPickerFieldProps {
  id?: string;
  label?: string;
  value: string;
  onChange: (eventId: string) => void;
  events: NetworkingEvent[];
}

export function EventPickerField({
  id = 'event-picker',
  label = 'Event where you met',
  value,
  onChange,
  events,
}: EventPickerFieldProps) {
  const { toast } = useToast();
  const [creating, setCreating] = useState(false);
  const [name, setName] = useState('');
  const [location, setLocation] = useState('');
  const [startDate, setStartDate] = useState(() => toLocalDateInput(new Date().toISOString()));
  const [endDate, setEndDate] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSelectChange = (nextVal: string) => {
    if (nextVal === CREATE_NEW_SENTINEL) {
      setCreating(true);
      setError(null);
      return;
    }
    onChange(nextVal);
  };

  const handleCreateEvent = async () => {
    setError(null);
    if (!name.trim()) {
      setError('Enter an event name.');
      return;
    }
    setBusy(true);
    try {
      const startIso = startDate
        ? new Date(`${startDate}T00:00:00`).toISOString()
        : new Date().toISOString();
      const endIso = endDate ? new Date(`${endDate}T23:59:59`).toISOString() : undefined;

      const created = await createEvent({
        name: name.trim(),
        location: location.trim() || undefined,
        startDate: startIso,
        endDate: endIso,
      });
      onChange(created.id);
      setName('');
      setLocation('');
      setStartDate(toLocalDateInput(new Date().toISOString()));
      setEndDate('');
      setCreating(false);
      toast({
        title: 'Event created & selected!',
        description: created.name,
        variant: 'success',
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not create event.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-2.5">
      <div className="flex items-center justify-between gap-2">
        <Label htmlFor={id}>{label}</Label>
        {!creating && (
          <button
            type="button"
            onClick={() => {
              setCreating(true);
              setError(null);
            }}
            className="inline-flex items-center gap-1 text-xs font-bold underline underline-offset-4 hover:opacity-75 cursor-pointer"
          >
            <Plus className="h-3 w-3" />
            New event
          </button>
        )}
      </div>

      <select
        id={id}
        value={value}
        onChange={(e) => handleSelectChange(e.target.value)}
        className="flex h-11 w-full rounded-2xl border-2 border-[var(--border)] bg-[var(--card)] px-3.5 text-base sm:text-sm font-medium text-[var(--fg)] focus:outline-none focus:shadow-[3px_3px_0px_var(--shadow-color)]"
      >
        <option value="">No event</option>
        {events.map((ev) => (
          <option key={ev.id} value={ev.id}>
            {ev.name}
          </option>
        ))}
        <option value={CREATE_NEW_SENTINEL}>+ Create new event...</option>
      </select>

      {creating && (
        <div className="rounded-2xl border-2 border-[var(--border)] bg-[var(--lavender)]/55 p-3.5 space-y-2.5">
          <div className="flex items-center justify-between">
            <p className="font-display text-sm font-bold">Quick create event</p>
            <button
              type="button"
              onClick={() => {
                setCreating(false);
                setError(null);
              }}
              aria-label="Cancel creating event"
              className="rounded-full p-1 hover:bg-black/10 cursor-pointer"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
          <div className="grid gap-2 sm:grid-cols-2">
            <Input
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                if (error) setError(null);
              }}
              placeholder="Event name (e.g. IEDC Summit)"
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  handleCreateEvent();
                }
              }}
            />
            <Input
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder="Location (optional)"
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  handleCreateEvent();
                }
              }}
            />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <Label htmlFor={`${id}-start`} className="text-[11px]">
                Event date
              </Label>
              <Input
                id={`${id}-start`}
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="mt-1"
              />
            </div>
            <div>
              <Label htmlFor={`${id}-end`} className="text-[11px]">
                End date (optional)
              </Label>
              <Input
                id={`${id}-end`}
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="mt-1"
              />
            </div>
          </div>
          {error && <p className="text-xs font-semibold text-red-700">{error}</p>}
          <div className="flex items-center gap-2">
            <Button type="button" size="sm" disabled={busy} onClick={handleCreateEvent}>
              <Plus className="h-3.5 w-3.5" />
              {busy ? 'Creating...' : 'Create & Select'}
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => {
                setCreating(false);
                setError(null);
              }}
            >
              Cancel
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
