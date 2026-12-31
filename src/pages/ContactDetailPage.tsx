import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  CalendarDays,
  Clock,
  Download,
  ExternalLink,
  Globe,
  Lock,
  Mail,
  MapPin,
  Pencil,
  Phone,
  Star,
  Trash2,
} from 'lucide-react';
import { useConnection, useEvents } from '@/hooks/useAppData';
import { deleteConnection, toggleFavourite, updateConnection } from '@/db/connectionService';
import { generateVCard } from '@/services/vcard';
import { getPlatformLabel } from '@/lib/socialPlatforms';
import { downloadTextFile, formatDateTime, sanitizeHref, slugifyFilename } from '@/lib/utils';
import { Avatar } from '@/components/common/Avatar';
import { SocialIcon } from '@/components/common/SocialIcon';
import { ContactForm, type ContactFormValues } from '@/components/common/ContactForm';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { LimeStrokes } from '@/components/common/Doodles';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { useToast } from '@/components/ui/toast';

export function ContactDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { connection, loading } = useConnection(id);
  const { events } = useEvents();
  const navigate = useNavigate();
  const { toast } = useToast();

  const [editOpen, setEditOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);

  if (loading) {
    return (
      <div className="py-16 text-center text-sm font-semibold text-[var(--muted-fg)]">
        Loading connection...
      </div>
    );
  }

  if (!connection) {
    return (
      <div className="max-w-md mx-auto py-16 text-center space-y-4">
        <h1 className="font-display text-2xl font-bold">Connection not found</h1>
        <p className="text-sm text-[var(--muted-fg)]">
          This contact may have been removed from your local database.
        </p>
        <Button asChild variant="outline">
          <Link to="/connections">Back to Connections</Link>
        </Button>
      </div>
    );
  }

  const event = connection.eventId ? events.find((e) => e.id === connection.eventId) : undefined;
  const safeWebsite = sanitizeHref(connection.website);

  const handleEdit = async (values: ContactFormValues) => {
    await updateConnection(connection.id, values);
    setEditOpen(false);
    toast({ title: 'Connection updated!', variant: 'success' });
  };

  const handleDelete = async () => {
    await deleteConnection(connection.id);
    toast({ title: 'Connection deleted' });
    navigate('/connections', { replace: true });
  };

  const handleExport = () => {
    const vcf = generateVCard(connection);
    downloadTextFile(`${slugifyFilename(connection.fullName)}.vcf`, vcf, 'text/vcard;charset=utf-8');
  };

  return (
    <div className="space-y-5 max-w-2xl mx-auto">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Button variant="outline" size="sm" asChild>
          <Link to="/connections">
            <ArrowLeft className="h-4 w-4" />
            Back
          </Link>
        </Button>
        <div className="flex items-center gap-1.5">
          <Button
            variant={connection.isFavourite ? 'default' : 'outline'}
            size="icon-sm"
            onClick={() => toggleFavourite(connection.id)}
            aria-label={connection.isFavourite ? 'Remove favourite' : 'Add favourite'}
          >
            <Star className={`h-4 w-4 ${connection.isFavourite ? 'fill-current' : ''}`} />
          </Button>
          <Button variant="outline" size="sm" onClick={handleExport}>
            <Download className="h-4 w-4" />
            .vcf
          </Button>
          <Button variant="lavender" size="sm" onClick={() => setEditOpen(true)}>
            <Pencil className="h-3.5 w-3.5" />
            Edit
          </Button>
          <Button variant="outline" size="icon-sm" onClick={() => setDeleteOpen(true)} aria-label="Delete">
            <Trash2 className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {/* Lavender hero card */}
      <div className="relative rounded-3xl border-2 border-[var(--border)] bg-[var(--lavender)] p-6 text-[#171717] shadow-[5px_5px_0px_var(--shadow-color)] -rotate-[0.7deg]">
        <LimeStrokes className="absolute right-4 bottom-4 h-6 w-7" />
        <div className="flex flex-col sm:flex-row sm:items-center gap-4">
          <Avatar
            src={connection.avatar}
            name={connection.fullName}
            size="xl"
            className="border-[#171717] shadow-[3px_3px_0px_#171717]"
          />
          <div className="min-w-0 flex-1 space-y-2">
            <div>
              <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight">
                {connection.fullName}
              </h1>
              {(connection.designation || connection.organisation) && (
                <p className="text-sm font-semibold text-[#171717]/80">
                  {[connection.designation, connection.organisation].filter(Boolean).join(' · ')}
                </p>
              )}
            </div>
            {connection.bio && <p className="text-sm leading-relaxed">{connection.bio}</p>}
            <div className="flex flex-wrap items-center gap-1.5 pt-1">
              {event && (
                <Link to={`/connections?event=${event.id}`}>
                  <Badge variant="default">
                    <CalendarDays className="h-3 w-3" />
                    {event.name}
                  </Badge>
                </Link>
              )}
              {connection.tags.map((tag) => (
                <Badge key={tag} variant="accent">
                  #{tag}
                </Badge>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* How we met */}
      <Card className="bg-[var(--peach)] text-[#171717]">
        <CardHeader className="flex-row items-center justify-between pb-2">
          <CardTitle className="text-lg">How we met</CardTitle>
          <span className="inline-flex items-center gap-1 rounded-full border-[1.5px] border-[#171717] bg-[#FFFCF6] px-2.5 py-0.5 text-[11px] font-bold">
            <Lock className="h-3 w-3" /> Private
          </span>
        </CardHeader>
        <CardContent className="space-y-4">
          {connection.notes ? (
            <p className="text-sm font-medium leading-relaxed whitespace-pre-wrap">{connection.notes}</p>
          ) : (
            <p className="text-sm opacity-80">
              No note yet.{' '}
              <button
                type="button"
                onClick={() => setEditOpen(true)}
                className="font-bold underline underline-offset-4 cursor-pointer"
              >
                Add a memory
              </button>{' '}
              so you remember what you chatted about!
            </p>
          )}
          <div className="flex flex-wrap gap-3 border-t-2 border-[#171717]/15 pt-3 text-xs font-semibold">
            <span className="inline-flex items-center gap-1.5">
              <Clock className="h-3.5 w-3.5" />
              Met {formatDateTime(connection.metAt)}
            </span>
            {event && (
              <span className="inline-flex items-center gap-1.5">
                <CalendarDays className="h-3.5 w-3.5" />
                {event.name}
              </span>
            )}
            {connection.location && (
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="h-3.5 w-3.5" />
                {connection.location}
              </span>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Contact details & Social links */}
      <div className="grid gap-4 sm:grid-cols-2">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base">Contact details</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2.5">
            {connection.phone && (
              <a
                href={`tel:${connection.phone}`}
                className="flex items-center gap-3 rounded-2xl border-2 border-[var(--border)] bg-[var(--bg)] px-3.5 py-2.5 text-sm font-semibold neo-press"
              >
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border-2 border-[#171717] bg-[var(--accent)] text-[#171717]">
                  <Phone className="h-4 w-4" />
                </span>
                <span className="truncate">{connection.phone}</span>
              </a>
            )}
            {connection.email && (
              <a
                href={`mailto:${connection.email}`}
                className="flex items-center gap-3 rounded-2xl border-2 border-[var(--border)] bg-[var(--bg)] px-3.5 py-2.5 text-sm font-semibold neo-press"
              >
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border-2 border-[#171717] bg-[var(--soft-blue)] text-[#171717]">
                  <Mail className="h-4 w-4" />
                </span>
                <span className="truncate">{connection.email}</span>
              </a>
            )}
            {safeWebsite && (
              <a
                href={safeWebsite}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-3 rounded-2xl border-2 border-[var(--border)] bg-[var(--bg)] px-3.5 py-2.5 text-sm font-semibold neo-press"
              >
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border-2 border-[#171717] bg-[var(--peach)] text-[#171717]">
                  <Globe className="h-4 w-4" />
                </span>
                <span className="truncate flex-1">{connection.website}</span>
                <ExternalLink className="h-3.5 w-3.5 shrink-0" />
              </a>
            )}
            {!connection.phone && !connection.email && !safeWebsite && (
              <p className="text-sm text-[var(--muted-fg)]">No direct contact info saved.</p>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base">Social links</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2.5">
            {connection.socialLinks.length > 0 ? (
              connection.socialLinks.map((link) => {
                const href = sanitizeHref(link.url);
                if (!href) return null;
                return (
                  <a
                    key={link.id}
                    href={href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-3 rounded-2xl border-2 border-[var(--border)] bg-[var(--bg)] px-3.5 py-2.5 text-sm font-semibold neo-press"
                  >
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border-2 border-[#171717] bg-[var(--accent)] text-[#171717]">
                      <SocialIcon platform={link.platform} className="h-4 w-4" />
                    </span>
                    <span className="truncate flex-1">
                      {getPlatformLabel(link.platform, link.label)}
                    </span>
                    <ExternalLink className="h-3.5 w-3.5 shrink-0" />
                  </a>
                );
              })
            ) : (
              <p className="text-sm text-[var(--muted-fg)]">No social links saved.</p>
            )}
          </CardContent>
        </Card>
      </div>

      <Dialog open={editOpen} onOpenChange={setEditOpen}>
        <DialogContent className="sm:max-w-xl">
          <DialogHeader>
            <DialogTitle>Edit connection</DialogTitle>
            <DialogDescription>Update contact details, notes, tags, or event.</DialogDescription>
          </DialogHeader>
          <ContactForm
            initialValues={{
              fullName: connection.fullName,
              phone: connection.phone ?? '',
              email: connection.email ?? '',
              organisation: connection.organisation ?? '',
              designation: connection.designation ?? '',
              location: connection.location ?? '',
              website: connection.website ?? '',
              bio: connection.bio ?? '',
              notes: connection.notes ?? '',
              tags: connection.tags,
              eventId: connection.eventId ?? null,
              metAt: connection.metAt,
              isFavourite: connection.isFavourite,
              socialLinks: connection.socialLinks,
            }}
            events={events}
            submitLabel="Save changes"
            onSubmit={handleEdit}
            onCancel={() => setEditOpen(false)}
          />
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
        title={`Delete ${connection.fullName}?`}
        description="This permanently removes this connection and its private notes from your device."
        confirmLabel="Delete connection"
        destructive
        onConfirm={handleDelete}
      />
    </div>
  );
}
