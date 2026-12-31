import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  CalendarDays,
  CheckCircle2,
  FileText,
  MapPin,
  Pencil,
  Plus,
  Star,
  Trash2,
  Users,
} from 'lucide-react';
import { useConnections, useEvents, useSettings } from '@/hooks/useAppData';
import { createConnection, toggleFavourite } from '@/db/connectionService';
import { createEvent, deleteEvent, setActiveEvent, updateEvent } from '@/db/eventService';
import { formatDateRange, toLocalDateInput } from '@/lib/utils';
import type { NetworkingEvent } from '@/types';
import { Avatar } from '@/components/common/Avatar';
import { EmptyState } from '@/components/common/EmptyState';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { ContactForm, type ContactFormValues } from '@/components/common/ContactForm';
import { BadgeLanyardDoodle, LimeStrokes, SparkleBurst } from '@/components/common/Doodles';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input, Label, Textarea } from '@/components/ui/input';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { useToast } from '@/components/ui/toast';

export function EventsPage() {
  const { events, loading } = useEvents();
  const { connections } = useConnections();
  const { settings } = useSettings();
  const { toast } = useToast();
  const navigate = useNavigate();

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<NetworkingEvent | null>(null);
  const [deleting, setDeleting] = useState<NetworkingEvent | null>(null);
  const [addingContactFor, setAddingContactFor] = useState<NetworkingEvent | null>(null);
  const [tabByEvent, setTabByEvent] = useState<Record<string, 'people' | 'notes'>>({});

  const [name, setName] = useState('');
  const [location, setLocation] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [description, setDescription] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  const connectionsByEvent = useMemo(() => {
    const map = new Map<string, typeof connections>();
    for (const c of connections) {
      if (!c.eventId) continue;
      const list = map.get(c.eventId) ?? [];
      list.push(c);
      map.set(c.eventId, list);
    }
    return map;
  }, [connections]);

  const openCreate = () => {
    setEditing(null);
    setName('');
    setLocation('');
    setStartDate(toLocalDateInput(new Date().toISOString()));
    setEndDate('');
    setDescription('');
    setFormError(null);
    setFormOpen(true);
  };

  const openEdit = (ev: NetworkingEvent) => {
    setEditing(ev);
    setName(ev.name);
    setLocation(ev.location ?? '');
    setStartDate(toLocalDateInput(ev.startDate));
    setEndDate(toLocalDateInput(ev.endDate));
    setDescription(ev.description ?? '');
    setFormError(null);
    setFormOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (!name.trim()) {
      setFormError('Event name is required.');
      return;
    }
    const startIso = startDate ? new Date(`${startDate}T00:00:00`).toISOString() : new Date().toISOString();
    const endIso = endDate ? new Date(`${endDate}T23:59:59`).toISOString() : undefined;

    if (editing) {
      await updateEvent(editing.id, {
        name: name.trim(),
        location: location.trim(),
        description: description.trim(),
        startDate: startIso,
        endDate: endIso,
      });
      toast({ title: 'Event updated!', variant: 'success' });
    } else {
      const created = await createEvent({
        name: name.trim(),
        location: location.trim(),
        description: description.trim(),
        startDate: startIso,
        endDate: endIso,
      });
      if (!settings.activeEventId) {
        await setActiveEvent(created.id);
      }
      toast({ title: 'Event created!', description: created.name, variant: 'success' });
    }
    setFormOpen(false);
  };

  const handleToggleActive = async (ev: NetworkingEvent) => {
    const isCurrentlyActive = settings.activeEventId === ev.id;
    await setActiveEvent(isCurrentlyActive ? null : ev.id);
    toast({
      title: isCurrentlyActive ? 'Active event cleared' : 'Event set as active!',
      description: isCurrentlyActive
        ? 'New contacts will not be auto-tagged.'
        : `New contacts will link to ${ev.name}.`,
      variant: 'success',
    });
  };

  const handleDelete = async () => {
    if (!deleting) return;
    await deleteEvent(deleting.id);
    toast({ title: 'Event deleted', description: 'Connections were kept safely.' });
    setDeleting(null);
  };

  const handleAddContactForEvent = async (values: ContactFormValues) => {
    const created = await createConnection(values);
    setAddingContactFor(null);
    toast({
      title: 'Connection saved!',
      description: `${created.fullName} linked to event.`,
      variant: 'success',
    });
    navigate(`/connections/${created.id}`);
  };

  return (
    <div className="space-y-6 max-w-2xl mx-auto">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-start gap-1">
          <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight">Events</h1>
          <SparkleBurst color="#D4FA38" className="-mt-1 h-6 w-6" />
        </div>
        <Button size="sm" onClick={openCreate}>
          <Plus className="h-4 w-4" strokeWidth={2.6} />
          New Event
        </Button>
      </div>

      {loading ? (
        <div className="py-12 text-center text-sm font-semibold text-[var(--muted-fg)]">
          Loading events...
        </div>
      ) : events.length === 0 ? (
        <EmptyState
          icon={CalendarDays}
          title="No events yet!"
          description="Add a summit, hackathon, or meetup to auto-tag everyone you meet there."
          action={
            <Button onClick={openCreate}>
              <Plus className="h-4 w-4" />
              Create first event
            </Button>
          }
        />
      ) : (
        <div className="space-y-10 pt-2">
          {events.map((ev) => {
            const isActive = settings.activeEventId === ev.id;
            const people = connectionsByEvent.get(ev.id) ?? [];
            const activeTab = tabByEvent[ev.id] ?? 'people';

            return (
              <section key={ev.id} className="space-y-4">
                {/* Action row above lanyard badge */}
                <div className="flex flex-wrap items-center justify-end gap-1.5 pb-1">
                  <Button
                    size="sm"
                    variant={isActive ? 'default' : 'outline'}
                    onClick={() => handleToggleActive(ev)}
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    {isActive ? 'Active' : 'Set active'}
                  </Button>
                  <Button
                    variant="outline"
                    size="icon-sm"
                    onClick={() => openEdit(ev)}
                    aria-label="Edit event"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                  </Button>
                  <Button
                    variant="outline"
                    size="icon-sm"
                    onClick={() => setDeleting(ev)}
                    aria-label="Delete event"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>

                {/* Tilted lavender event hero card with hanging lanyard badge doodle (Screen 4) */}
                <div className="relative pt-5">
                  <div className="absolute -top-4 left-1/2 -translate-x-1/2 z-10">
                    <BadgeLanyardDoodle label={ev.name} />
                  </div>
                  <div className="relative rounded-3xl border-2 border-[var(--border)] bg-[var(--lavender)] px-6 pb-5 pt-9 text-[#171717] shadow-[5px_5px_0px_var(--shadow-color)] -rotate-[0.8deg]">
                    <div className="flex items-start justify-between gap-2">
                      <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight">
                        {ev.name}
                      </h2>
                      {isActive && (
                        <Badge variant="accent" className="shrink-0">
                          Active
                        </Badge>
                      )}
                    </div>

                    <div className="mt-3 space-y-1.5 text-sm font-semibold text-[#171717]/85">
                      {ev.location && (
                        <p className="flex items-center gap-2">
                          <MapPin className="h-4 w-4 shrink-0" />
                          <span>{ev.location}</span>
                        </p>
                      )}
                      <p className="flex items-center gap-2">
                        <CalendarDays className="h-4 w-4 shrink-0" />
                        <span>{formatDateRange(ev.startDate, ev.endDate)}</span>
                      </p>
                      <p className="flex items-center gap-2">
                        <Users className="h-4 w-4 shrink-0" />
                        <span>
                          {people.length} {people.length === 1 ? 'Connection' : 'Connections'}
                        </span>
                      </p>
                    </div>

                    <LimeStrokes className="absolute right-5 bottom-4 h-7 w-9" />
                  </div>
                </div>

                {/* Segmented Pill Tabs: People (N) | Notes */}
                <div className="grid grid-cols-2 rounded-full border-2 border-[var(--border)] bg-[var(--card)] p-1 shadow-[3px_3px_0px_var(--shadow-color)]">
                  <button
                    type="button"
                    onClick={() => setTabByEvent((prev) => ({ ...prev, [ev.id]: 'people' }))}
                    className={`flex items-center justify-center gap-1.5 rounded-full py-2 text-xs font-bold transition-colors cursor-pointer ${
                      activeTab === 'people'
                        ? 'bg-[var(--accent)] text-[#171717] border-2 border-[#171717]'
                        : 'text-[var(--fg)] border-2 border-transparent hover:bg-[var(--muted)]'
                    }`}
                  >
                    <Users className="h-3.5 w-3.5" />
                    People ({people.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setTabByEvent((prev) => ({ ...prev, [ev.id]: 'notes' }))}
                    className={`flex items-center justify-center gap-1.5 rounded-full py-2 text-xs font-bold transition-colors cursor-pointer ${
                      activeTab === 'notes'
                        ? 'bg-[var(--accent)] text-[#171717] border-2 border-[#171717]'
                        : 'text-[var(--fg)] border-2 border-transparent hover:bg-[var(--muted)]'
                    }`}
                  >
                    <FileText className="h-3.5 w-3.5" />
                    Notes
                  </button>
                </div>

                {activeTab === 'people' ? (
                  people.length === 0 ? (
                    <div className="rounded-3xl border-2 border-dashed border-[var(--border)] bg-[var(--card)] p-5 text-center text-sm text-[var(--muted-fg)]">
                      No people saved from this event yet.
                    </div>
                  ) : (
                    <div className="space-y-2.5">
                      {people.map((person) => (
                        <div
                          key={person.id}
                          className="flex items-center gap-3 rounded-2xl border-2 border-[var(--border)] bg-[var(--card)] px-3.5 py-2.5 shadow-[3px_3px_0px_var(--shadow-color)] neo-press"
                        >
                          <Link to={`/connections/${person.id}`} className="shrink-0">
                            <Avatar src={person.avatar} name={person.fullName} size="md" />
                          </Link>
                          <Link to={`/connections/${person.id}`} className="min-w-0 flex-1">
                            <p className="font-display text-base font-bold truncate">
                              {person.fullName}
                            </p>
                            <p className="text-xs text-[var(--muted-fg)] truncate">
                              {[person.designation, person.organisation].filter(Boolean).join(' · ') ||
                                'Connection'}
                            </p>
                          </Link>
                          <button
                            type="button"
                            onClick={() => toggleFavourite(person.id)}
                            aria-label="Toggle favourite"
                            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full hover:bg-[var(--muted)] cursor-pointer"
                          >
                            <Star
                              className={`h-5 w-5 stroke-[2.2] ${
                                person.isFavourite
                                  ? 'fill-[#D4FA38] text-[#171717]'
                                  : 'text-[var(--fg)]'
                              }`}
                            />
                          </button>
                        </div>
                      ))}
                    </div>
                  )
                ) : (
                  <div className="rounded-3xl border-2 border-[var(--border)] bg-[var(--card)] p-5 shadow-[3px_3px_0px_var(--shadow-color)]">
                    <p className="text-sm leading-relaxed text-[var(--fg)]">
                      {ev.description || 'No description or event notes added yet.'}
                    </p>
                  </div>
                )}

                {/* Full-width lime CTA button matching reference */}
                <Button
                  size="lg"
                  className="w-full"
                  onClick={() => setAddingContactFor(ev)}
                >
                  <Plus className="h-5 w-5" strokeWidth={2.6} />
                  Add Connection
                </Button>
              </section>
            );
          })}
        </div>
      )}

      {/* Create / Edit event modal */}
      <Dialog open={formOpen} onOpenChange={setFormOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{editing ? 'Edit event' : 'New event'}</DialogTitle>
            <DialogDescription>
              Group everyone you meet at a summit, hackathon, or meetup.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSave} className="space-y-4">
            <div>
              <Label htmlFor="ev-name">Event name *</Label>
              <Input
                id="ev-name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="IEDC Summit"
                className="mt-1"
                required
              />
            </div>
            <div>
              <Label htmlFor="ev-loc">Location</Label>
              <Input
                id="ev-loc"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="Thrissur"
                className="mt-1"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label htmlFor="ev-start">Start date</Label>
                <Input
                  id="ev-start"
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="mt-1"
                />
              </div>
              <div>
                <Label htmlFor="ev-end">End date</Label>
                <Input
                  id="ev-end"
                  type="date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  className="mt-1"
                />
              </div>
            </div>
            <div>
              <Label htmlFor="ev-desc">Description / notes</Label>
              <Textarea
                id="ev-desc"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Maker meetup, hardware demos, and cool founders..."
                className="mt-1 min-h-[72px]"
              />
            </div>
            {formError && <p className="text-xs font-semibold text-red-600">{formError}</p>}
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setFormOpen(false)}>
                Cancel
              </Button>
              <Button type="submit">{editing ? 'Save changes' : 'Create event'}</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Quick add connection for a specific event */}
      <Dialog open={Boolean(addingContactFor)} onOpenChange={(open) => !open && setAddingContactFor(null)}>
        <DialogContent className="sm:max-w-xl">
          <DialogHeader>
            <DialogTitle>Add connection to {addingContactFor?.name}</DialogTitle>
            <DialogDescription>
              This person will be automatically linked to {addingContactFor?.name}.
            </DialogDescription>
          </DialogHeader>
          {addingContactFor && (
            <ContactForm
              events={events}
              defaultEventId={addingContactFor.id}
              onSubmit={handleAddContactForEvent}
              onCancel={() => setAddingContactFor(null)}
            />
          )}
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={Boolean(deleting)}
        onOpenChange={(open) => !open && setDeleting(null)}
        title={`Delete "${deleting?.name}"?`}
        description="The event will be removed, while all connections met there stay safe in your directory."
        confirmLabel="Delete event"
        destructive
        onConfirm={handleDelete}
      />
    </div>
  );
}
