import { useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  CalendarDays,
  FileUp,
  Plus,
  Search,
  Star,
  Users,
  X,
} from 'lucide-react';
import { useActiveEvent, useConnections, useEvents } from '@/hooks/useAppData';
import { createConnection, mergeIntoConnection, toggleFavourite } from '@/db/connectionService';
import { findDuplicateMatches } from '@/services/duplicates';
import { parseVCards } from '@/services/vcard';
import type { DuplicateMatch } from '@/types';
import { Avatar } from '@/components/common/Avatar';
import { EmptyState } from '@/components/common/EmptyState';
import { ContactForm, type ContactFormValues } from '@/components/common/ContactForm';
import { DuplicateDialog } from '@/components/common/DuplicateDialog';
import { SparkleBurst } from '@/components/common/Doodles';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { useToast } from '@/components/ui/toast';

const TAG_VARIANTS = ['accent', 'blue', 'peach'] as const;

export function ConnectionsPage() {
  const { connections, loading } = useConnections();
  const { events } = useEvents();
  const activeEvent = useActiveEvent();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { toast } = useToast();
  const vcardInputRef = useRef<HTMLInputElement>(null);

  const [query, setQuery] = useState('');
  const [selectedEventId, setSelectedEventId] = useState<string>(searchParams.get('event') ?? '');
  const [selectedTag, setSelectedTag] = useState<string>('');
  const [onlyFavourites, setOnlyFavourites] = useState(false);
  const [sortBy, setSortBy] = useState<'recent' | 'name'>('recent');
  const [addOpen, setAddOpen] = useState(false);

  const [duplicateMatches, setDuplicateMatches] = useState<DuplicateMatch[]>([]);
  const [pendingValues, setPendingValues] = useState<ContactFormValues | null>(null);

  const eventMap = useMemo(() => new Map(events.map((e) => [e.id, e])), [events]);

  const allTags = useMemo(() => {
    const set = new Set<string>();
    connections.forEach((c) => c.tags.forEach((t) => set.add(t)));
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [connections]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = connections.filter((c) => {
      if (onlyFavourites && !c.isFavourite) return false;
      if (selectedEventId && c.eventId !== selectedEventId) return false;
      if (selectedTag && !c.tags.includes(selectedTag)) return false;
      if (q) {
        const hay = [
          c.fullName,
          c.designation,
          c.organisation,
          c.email,
          c.phone,
          c.location,
          c.notes,
          ...c.tags,
        ]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    if (sortBy === 'name') {
      return [...list].sort((a, b) => a.fullName.localeCompare(b.fullName));
    }
    return [...list].sort((a, b) => new Date(b.metAt).getTime() - new Date(a.metAt).getTime());
  }, [connections, query, selectedEventId, selectedTag, onlyFavourites, sortBy]);

  const handleCreate = async (values: ContactFormValues) => {
    const matches = findDuplicateMatches(values, connections);
    if (matches.length > 0) {
      setPendingValues(values);
      setDuplicateMatches(matches);
      return;
    }
    const created = await createConnection(values);
    setAddOpen(false);
    toast({ title: 'Ini marakkanda!', description: `${created.fullName} added to your connections.`, variant: 'success' });
    navigate(`/connections/${created.id}`);
  };

  const handleMerge = async (existingId: string) => {
    if (!pendingValues) return;
    const merged = await mergeIntoConnection(existingId, pendingValues);
    setDuplicateMatches([]);
    setPendingValues(null);
    setAddOpen(false);
    toast({ title: 'Connections merged!', description: `Updated ${merged.fullName}.`, variant: 'success' });
    navigate(`/connections/${merged.id}`);
  };

  const handleKeepBoth = async () => {
    if (!pendingValues) return;
    const created = await createConnection(pendingValues);
    setDuplicateMatches([]);
    setPendingValues(null);
    setAddOpen(false);
    toast({ title: 'Ini marakkanda!', description: `Added ${created.fullName}.`, variant: 'success' });
    navigate(`/connections/${created.id}`);
  };

  const handleImportVCard = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      if (file.size > 5 * 1024 * 1024) throw new Error('vCard file exceeds 5 MB limit.');
      const text = await file.text();
      const parsed = parseVCards(text);
      if (parsed.length === 0) throw new Error('No valid vCard contacts found.');
      let added = 0;
      let merged = 0;
      const working = [...connections];
      for (const card of parsed) {
        const dupes = findDuplicateMatches(card, working);
        if (dupes.length > 0) {
          const updated = await mergeIntoConnection(dupes[0].existing.id, {
            fullName: card.fullName,
            phone: card.phone,
            email: card.email,
            organisation: card.organisation,
            designation: card.designation,
            location: card.location,
            website: card.website,
            bio: card.bio,
            socialLinks: card.socialLinks,
          });
          const idx = working.findIndex((w) => w.id === updated.id);
          if (idx >= 0) working[idx] = updated;
          merged++;
        } else {
          const created = await createConnection({
            fullName: card.fullName,
            phone: card.phone,
            email: card.email,
            organisation: card.organisation,
            designation: card.designation,
            location: card.location,
            website: card.website,
            bio: card.bio,
            socialLinks: card.socialLinks,
            eventId: activeEvent?.id ?? null,
          });
          working.push(created);
          added++;
        }
      }
      toast({
        title: 'vCard imported!',
        description: `Added ${added}${merged ? `, merged ${merged}` : ''} contact${added + merged === 1 ? '' : 's'}.`,
        variant: 'success',
      });
    } catch (err) {
      toast({
        title: 'Import failed',
        description: err instanceof Error ? err.message : 'Could not parse vCard file.',
        variant: 'error',
      });
    } finally {
      e.target.value = '';
    }
  };

  const hasFilters = Boolean(query || selectedEventId || selectedTag || onlyFavourites);

  const clearFilters = () => {
    setQuery('');
    setSelectedEventId('');
    setSelectedTag('');
    setOnlyFavourites(false);
    setSearchParams({});
  };

  return (
    <div className="space-y-5 max-w-2xl mx-auto">
      {/* Header matching reference Screen 3 */}
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-start gap-1">
          <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight">
            Connections
          </h1>
          <SparkleBurst color="#D4FA38" className="-mt-1 h-6 w-6" />
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="icon"
            onClick={() => vcardInputRef.current?.click()}
            title="Import .vcf"
            aria-label="Import vCard"
          >
            <FileUp className="h-4.5 w-4.5" />
          </Button>
          <input
            ref={vcardInputRef}
            type="file"
            accept=".vcf,text/vcard"
            className="hidden"
            onChange={handleImportVCard}
          />
          <Button
            size="icon"
            onClick={() => setAddOpen(true)}
            aria-label="Add connection"
            className="h-11 w-11"
          >
            <Plus className="h-5 w-5" strokeWidth={2.8} />
          </Button>
        </div>
      </div>

      {/* Search bar */}
      <div className="relative">
        <Search className="pointer-events-none absolute left-4 top-1/2 h-4.5 w-4.5 -translate-y-1/2 text-[var(--fg)]" />
        <Input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Aareya nokkunne?"
          className="pl-11 h-12 rounded-full"
        />
      </div>

      {/* Horizontal pill filters matching reference (edge-to-edge thumb scroll) */}
      <div className="-mx-4 px-4 flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar">
        <button
          type="button"
          onClick={clearFilters}
          className={`shrink-0 inline-flex items-center gap-1 rounded-full border-2 border-[var(--border)] px-4 py-1.5 text-xs font-bold transition-colors cursor-pointer ${
            !hasFilters
              ? 'bg-[var(--accent)] text-[#171717] shadow-[2px_2px_0px_var(--shadow-color)]'
              : 'bg-[var(--card)] text-[var(--fg)] hover:bg-[var(--muted)]'
          }`}
        >
          All
        </button>

        <button
          type="button"
          onClick={() => setOnlyFavourites((v) => !v)}
          className={`shrink-0 inline-flex items-center gap-1.5 rounded-full border-2 border-[var(--border)] px-4 py-1.5 text-xs font-bold transition-colors cursor-pointer ${
            onlyFavourites
              ? 'bg-[var(--accent)] text-[#171717] shadow-[2px_2px_0px_var(--shadow-color)]'
              : 'bg-[var(--card)] text-[var(--fg)] hover:bg-[var(--muted)]'
          }`}
        >
          <Star className={`h-3.5 w-3.5 ${onlyFavourites ? 'fill-current' : ''}`} />
          Favourites
        </button>

        <div className="relative shrink-0 inline-flex items-center">
          <CalendarDays className="pointer-events-none absolute left-3 h-3.5 w-3.5 text-[var(--fg)]" />
          <select
            value={selectedEventId}
            onChange={(e) => setSelectedEventId(e.target.value)}
            aria-label="Filter by event"
            className={`rounded-full border-2 border-[var(--border)] pl-8 pr-3 py-1.5 text-sm sm:text-xs font-bold focus:outline-none cursor-pointer ${
              selectedEventId
                ? 'bg-[var(--lavender)] text-[#171717] shadow-[2px_2px_0px_var(--shadow-color)]'
                : 'bg-[var(--card)] text-[var(--fg)]'
            }`}
          >
            <option value="">Events</option>
            {events.map((ev) => (
              <option key={ev.id} value={ev.id}>
                {ev.name}
              </option>
            ))}
          </select>
        </div>

        <select
          value={sortBy}
          onChange={(e) => setSortBy(e.target.value as 'recent' | 'name')}
          aria-label="Sort connections"
          className="shrink-0 rounded-full border-2 border-[var(--border)] bg-[var(--card)] px-3 py-1.5 text-sm sm:text-xs font-bold text-[var(--fg)] focus:outline-none cursor-pointer"
        >
          <option value="recent">Recent</option>
          <option value="name">A–Z</option>
        </select>

        {allTags.map((tag) => (
          <button
            key={tag}
            type="button"
            onClick={() => setSelectedTag((prev) => (prev === tag ? '' : tag))}
            className={`shrink-0 inline-flex items-center rounded-full border-2 border-[var(--border)] px-3.5 py-1.5 text-xs font-bold transition-colors cursor-pointer ${
              selectedTag === tag
                ? 'bg-[var(--soft-blue)] text-[#171717] shadow-[2px_2px_0px_var(--shadow-color)]'
                : 'bg-[var(--card)] text-[var(--fg)] hover:bg-[var(--muted)]'
            }`}
          >
            #{tag}
          </button>
        ))}

        {hasFilters && (
          <button
            type="button"
            onClick={clearFilters}
            className="shrink-0 inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-bold text-[var(--muted-fg)] hover:text-[var(--fg)] cursor-pointer"
          >
            <X className="h-3.5 w-3.5" />
            Clear
          </button>
        )}
      </div>

      {/* Connections stacked neo-brutalist cards */}
      {loading ? (
        <div className="py-12 text-center text-sm font-semibold text-[var(--muted-fg)]">
          Loading connections...
        </div>
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={Users}
          title={connections.length === 0 ? 'Machaanmaar evide?' : 'No matches found'}
          description={
            connections.length === 0
              ? 'Scan a friend’s QR code, import a .vcf file, or tap + to add someone manually.'
              : 'Try a different search term or clear your active filters.'
          }
          action={
            connections.length === 0 ? (
              <div className="flex gap-2.5">
                <Button asChild variant="lavender">
                  <Link to="/scan">Scan QR</Link>
                </Button>
                <Button onClick={() => setAddOpen(true)}>Add contact</Button>
              </div>
            ) : (
              <Button variant="outline" onClick={clearFilters}>
                Clear filters
              </Button>
            )
          }
        />
      ) : (
        <div className="space-y-3.5">
          {filtered.map((person) => {
            const event = person.eventId ? eventMap.get(person.eventId) : undefined;
            return (
              <div
                key={person.id}
                className="flex items-center gap-3.5 rounded-3xl border-2 border-[var(--border)] bg-[var(--card)] p-3.5 shadow-[4px_4px_0px_var(--shadow-color)] neo-press"
              >
                <Link to={`/connections/${person.id}`} className="shrink-0">
                  <Avatar src={person.avatar} name={person.fullName} size="lg" />
                </Link>

                <Link to={`/connections/${person.id}`} className="min-w-0 flex-1 space-y-1.5">
                  <div>
                    <h3 className="font-display text-lg font-bold tracking-tight leading-tight truncate">
                      {person.fullName}
                    </h3>
                    <p className="text-xs font-medium text-[var(--muted-fg)] truncate">
                      {[person.designation, person.organisation].filter(Boolean).join(' · ') ||
                        person.email ||
                        person.phone ||
                        'Saved connection'}
                    </p>
                  </div>

                  {(event || person.tags.length > 0) && (
                    <div className="flex flex-wrap items-center gap-1.5">
                      {event && <Badge variant="lavender">{event.name}</Badge>}
                      {person.tags.slice(0, 3).map((tag, i) => (
                        <Badge key={tag} variant={TAG_VARIANTS[i % TAG_VARIANTS.length]}>
                          {tag}
                        </Badge>
                      ))}
                    </div>
                  )}
                </Link>

                <button
                  type="button"
                  onClick={() => toggleFavourite(person.id)}
                  aria-label={person.isFavourite ? 'Remove from favourites' : 'Mark as favourite'}
                  className="shrink-0 flex h-11 w-11 items-center justify-center rounded-full hover:bg-[var(--muted)] transition-colors cursor-pointer"
                >
                  <Star
                    className={`h-5.5 w-5.5 stroke-[2.2] ${
                      person.isFavourite
                        ? 'fill-[#D4FA38] text-[#171717]'
                        : 'text-[var(--fg)]'
                    }`}
                  />
                </button>
              </div>
            );
          })}
        </div>
      )}

      <Dialog open={addOpen} onOpenChange={setAddOpen}>
        <DialogContent className="sm:max-w-xl">
          <DialogHeader>
            <DialogTitle>Puthiya machaa?</DialogTitle>
            <DialogDescription>
              {activeEvent
                ? `Automatically linked to ${activeEvent.name}.`
                : 'Add a new connection privately on this device.'}
            </DialogDescription>
          </DialogHeader>
          <ContactForm
            events={events}
            defaultEventId={activeEvent?.id ?? null}
            onSubmit={handleCreate}
            onCancel={() => setAddOpen(false)}
          />
        </DialogContent>
      </Dialog>

      <DuplicateDialog
        open={duplicateMatches.length > 0}
        onOpenChange={(open) => {
          if (!open) {
            setDuplicateMatches([]);
            setPendingValues(null);
          }
        }}
        matches={duplicateMatches}
        incomingName={pendingValues?.fullName ?? ''}
        onMerge={handleMerge}
        onKeepBoth={handleKeepBoth}
      />
    </div>
  );
}
