import { useState } from 'react';
import { Star } from 'lucide-react';
import type { NetworkingEvent, SocialLink } from '@/types';
import { toLocalDateTimeInput } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Input, Label, Textarea } from '@/components/ui/input';
import { SocialLinksEditor } from './SocialLinksEditor';

export interface ContactFormValues {
  fullName: string;
  phone: string;
  email: string;
  organisation: string;
  designation: string;
  location: string;
  website: string;
  bio: string;
  notes: string;
  tags: string[];
  eventId: string | null;
  metAt: string;
  isFavourite: boolean;
  socialLinks: SocialLink[];
}

interface ContactFormProps {
  initialValues?: Partial<ContactFormValues>;
  events: NetworkingEvent[];
  defaultEventId?: string | null;
  submitLabel?: string;
  onSubmit: (values: ContactFormValues) => Promise<void> | void;
  onCancel?: () => void;
}

export function ContactForm({
  initialValues,
  events,
  defaultEventId = null,
  submitLabel = 'Save connection',
  onSubmit,
  onCancel,
}: ContactFormProps) {
  const [fullName, setFullName] = useState(initialValues?.fullName ?? '');
  const [phone, setPhone] = useState(initialValues?.phone ?? '');
  const [email, setEmail] = useState(initialValues?.email ?? '');
  const [organisation, setOrganisation] = useState(initialValues?.organisation ?? '');
  const [designation, setDesignation] = useState(initialValues?.designation ?? '');
  const [location, setLocation] = useState(initialValues?.location ?? '');
  const [website, setWebsite] = useState(initialValues?.website ?? '');
  const [notes, setNotes] = useState(initialValues?.notes ?? '');
  const [tagsInput, setTagsInput] = useState((initialValues?.tags ?? []).join(', '));
  const [eventId, setEventId] = useState<string>(
    initialValues?.eventId !== undefined
      ? initialValues.eventId ?? ''
      : defaultEventId ?? '',
  );
  const [metAt, setMetAt] = useState(toLocalDateTimeInput(initialValues?.metAt));
  const [isFavourite, setIsFavourite] = useState(Boolean(initialValues?.isFavourite));
  const [socialLinks, setSocialLinks] = useState<SocialLink[]>(initialValues?.socialLinks ?? []);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!fullName.trim()) {
      setError('Full name is required.');
      return;
    }
    if (email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError('Please enter a valid email address.');
      return;
    }

    let normalizedWebsite = website.trim();
    if (normalizedWebsite && !/^(https?:|mailto:|tel:)/i.test(normalizedWebsite)) {
      normalizedWebsite = `https://${normalizedWebsite}`;
    }

    const parsedTags = Array.from(
      new Set(
        tagsInput
          .split(',')
          .map((t) => t.trim())
          .filter(Boolean),
      ),
    );

    setSaving(true);
    try {
      await onSubmit({
        fullName: fullName.trim(),
        phone: phone.trim(),
        email: email.trim(),
        organisation: organisation.trim(),
        designation: designation.trim(),
        location: location.trim(),
        website: normalizedWebsite,
        bio: initialValues?.bio ?? '',
        notes: notes.trim(),
        tags: parsedTags,
        eventId: eventId || null,
        metAt: metAt ? new Date(metAt).toISOString() : new Date().toISOString(),
        isFavourite,
        socialLinks,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save contact.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <div className="flex-1">
          <Label htmlFor="cf-name">Full name *</Label>
          <Input
            id="cf-name"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            placeholder="Fathima Nair"
            className="mt-1"
            required
          />
        </div>
        <div className="pt-5">
          <Button
            type="button"
            variant={isFavourite ? 'default' : 'outline'}
            size="icon"
            onClick={() => setIsFavourite((v) => !v)}
            aria-label={isFavourite ? 'Remove from favourites' : 'Mark as favourite'}
            title="Favourite"
          >
            <Star className={`h-4 w-4 ${isFavourite ? 'fill-current' : ''}`} />
          </Button>
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <Label htmlFor="cf-role">Designation</Label>
          <Input
            id="cf-role"
            value={designation}
            onChange={(e) => setDesignation(e.target.value)}
            placeholder="UI/UX designer"
            className="mt-1"
          />
        </div>
        <div>
          <Label htmlFor="cf-org">Organisation</Label>
          <Input
            id="cf-org"
            value={organisation}
            onChange={(e) => setOrganisation(e.target.value)}
            placeholder="Studio North"
            className="mt-1"
          />
        </div>
        <div>
          <Label htmlFor="cf-phone">Phone</Label>
          <Input
            id="cf-phone"
            type="tel"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="+91 98765 43210"
            className="mt-1"
          />
        </div>
        <div>
          <Label htmlFor="cf-email">Email</Label>
          <Input
            id="cf-email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="name@example.com"
            className="mt-1"
          />
        </div>
        <div>
          <Label htmlFor="cf-location">Location</Label>
          <Input
            id="cf-location"
            value={location}
            onChange={(e) => setLocation(e.target.value)}
            placeholder="Kochi, India"
            className="mt-1"
          />
        </div>
        <div>
          <Label htmlFor="cf-web">Website</Label>
          <Input
            id="cf-web"
            value={website}
            onChange={(e) => setWebsite(e.target.value)}
            placeholder="https://example.com"
            className="mt-1"
          />
        </div>
        <div>
          <Label htmlFor="cf-event">Event</Label>
          <select
            id="cf-event"
            value={eventId}
            onChange={(e) => setEventId(e.target.value)}
            className="mt-1 flex h-11 w-full rounded-2xl border-2 border-[var(--border)] bg-[var(--card)] px-3.5 text-base sm:text-sm font-medium text-[var(--fg)] focus:outline-none focus:shadow-[3px_3px_0px_var(--shadow-color)]"
          >
            <option value="">No event</option>
            {events.map((ev) => (
              <option key={ev.id} value={ev.id}>
                {ev.name}
              </option>
            ))}
          </select>
        </div>
        <div>
          <Label htmlFor="cf-met">Met at</Label>
          <Input
            id="cf-met"
            type="datetime-local"
            value={metAt}
            onChange={(e) => setMetAt(e.target.value)}
            className="mt-1"
          />
        </div>
      </div>

      <div>
        <Label htmlFor="cf-tags">Tags (comma separated)</Label>
        <Input
          id="cf-tags"
          value={tagsInput}
          onChange={(e) => setTagsInput(e.target.value)}
          placeholder="hardware, hackathon, founder"
          className="mt-1"
        />
      </div>

      <div>
        <Label htmlFor="cf-notes">How we met / private notes</Label>
        <Textarea
          id="cf-notes"
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="Met at a hardware hackathon. Discussed ESP32 and a potential robotics collaboration."
          className="mt-1"
        />
      </div>

      <div className="space-y-2">
        <Label>Social links</Label>
        <SocialLinksEditor value={socialLinks} onChange={setSocialLinks} />
      </div>

      {error && (
        <div className="rounded-xl border border-red-500/30 bg-red-500/10 px-3.5 py-2 text-sm text-red-600 dark:text-red-300">
          {error}
        </div>
      )}

      <div className="flex flex-wrap items-center justify-end gap-2 pt-2">
        {onCancel && (
          <Button type="button" variant="outline" onClick={onCancel}>
            Cancel
          </Button>
        )}
        <Button type="submit" disabled={saving}>
          {saving ? 'Saving...' : submitLabel}
        </Button>
      </div>
    </form>
  );
}
