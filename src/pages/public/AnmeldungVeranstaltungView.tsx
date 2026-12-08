import { useEffect, useRef, type ReactNode } from 'react';
import { IconClock, IconLoader2, IconMapPin, IconUsers } from '@tabler/icons-react';
import { Button } from '@/components/ui/button';
import { tx } from '@/i18n';
import { useAnmeldungVeranstaltungPage } from '@/lib/journey/pages/AnmeldungVeranstaltung';
import { Bound } from '@/components/blocks/Bound';
import { FieldErrorSummary } from '@/components/blocks/FieldErrorSummary';
import { SuccessCard } from '@/components/blocks/SuccessStep';
import { PublicShell, PublicCard } from '@/components/PublicShell';
import { CustomSlot } from '@/components/public/CustomSlot';

const SLUG = 'anmeldung-veranstaltung';

export default function AnmeldungVeranstaltungView() {
  const page = useAnmeldungVeranstaltungPage();
  const e = page.entry;
  const thanksRef = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    if (page.state === 'sent') thanksRef.current?.focus?.();
  }, [page.state]);

  if (page.state === 'loading') return <PublicShell loading />;
  if (page.state === 'unavailable') {
    return (
      <PublicShell>
        <div className="flex flex-col items-start gap-3" role="alert">
          <p className="text-sm">{tx('Die Seite konnte gerade nicht geladen werden.')}</p>
          <Button type="button" variant="outline" className="min-h-11 min-w-11" onClick={page.retry}>{tx('Erneut versuchen')}</Button>
        </div>
      </PublicShell>
    );
  }
  if (page.state === 'missing-link') {
    return (
      <PublicShell>
        <p className="text-sm" role="alert" data-public-link-invalid="">
          {page.base.linkedId
            ? tx('Dieser Link ist nicht mehr gültig. Bitte nutze den aktuellen Link oder QR-Code.')
            : tx('Dieser Link ist unvollständig. Bitte öffne den Link, den du bekommen hast.')}
        </p>
      </PublicShell>
    );
  }

  const free = e.subject ? e.capacity?.free(e.subject) ?? null : null;
  const places: ReactNode = free === null ? null : (
    <p className={`flex items-center gap-2 rounded-xl px-3 py-2 text-sm font-medium ${free > 0 ? 'bg-accent text-accent-foreground' : 'bg-destructive/10 text-destructive'}`} data-entry-places={free}>
      <IconUsers size={18} stroke={1.5} className="shrink-0" aria-hidden="true" />
      {free > 0
        ? (free === 1 ? tx('Noch 1 Platz frei') : tx('Noch {n} Plätze frei').replace('{n}', String(free)))
        : e.capacity?.waitlist ? tx('Ausgebucht — Anmeldung auf die Warteliste') : tx('Leider ausgebucht')}
    </p>
  );

  const program = page.lists.programmpunkte;
  const programme: ReactNode = program && program.records.length > 0 ? (
    <section className="flex flex-col gap-3" data-entry-program="">
      <h2 className="text-base font-semibold">{tx('Programm')}</h2>
      <ol className="flex flex-col divide-y divide-border rounded-2xl border border-border">
        {program.records.map(r => {
          const when = program.text(r, 'zeitpunkt');
          const where = program.text(r, 'spielort');
          const note = program.text(r, 'beschreibung');
          return (
            <li key={r.id} className="flex flex-col gap-1 p-3 sm:p-4">
              <p className="font-medium leading-snug">{program.text(r, 'titel')}</p>
              <p className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted-foreground">
                {when ? <span className="inline-flex items-center gap-1"><IconClock size={16} stroke={1.5} aria-hidden="true" />{when}</span> : null}
                {where ? <span className="inline-flex items-center gap-1"><IconMapPin size={16} stroke={1.5} aria-hidden="true" />{where}</span> : null}
              </p>
              {note ? <p className="whitespace-pre-line text-sm text-muted-foreground">{note}</p> : null}
            </li>
          );
        })}
      </ol>
    </section>
  ) : null;

  const blocks = (place: 'before' | 'after'): ReactNode => e.displayBlocks.filter(b => b.place === place).map(b => (
    <CustomSlot key={b.contract.id} slot={`${SLUG}/${b.contract.id}`} contract={b.contract} fallback={null} />
  ));

  let body: ReactNode;
  if (e.uncertain && page.state !== 'sent') {
    body = (
      <div className="flex flex-col items-start gap-3" role="alert">
        <p className="text-sm">{e.uncertain}</p>
        <Button type="button" variant="outline" className="min-h-11 min-w-11" onClick={page.retry}>{tx('Neu laden')}</Button>
      </div>
    );
  } else if (page.state === 'empty') {
    body = (
      <div className="flex flex-col items-start gap-3">
        <p className="text-sm text-muted-foreground">{tx('Gerade ist hier keine Veranstaltung offen. Schau später noch einmal vorbei.')}</p>
        <Button type="button" variant="outline" className="min-h-11 min-w-11" onClick={page.retry}>{tx('Neu laden')}</Button>
      </div>
    );
  } else if (page.state === 'sent') {
    body = (
      <div className="flex flex-col gap-4" data-entry-state="done">
        <SuccessCard focusRef={thanksRef} tabIndex={-1} className="outline-none" role="status"
          heading={e.waiting ? tx('Danke — du stehst auf der Warteliste.') : tx('Danke — du bist angemeldet.')}
          rows={e.sent.map(row => ({ key: row.key, label: row.label, value: row.value }))}
          actions={(
            <Button type="button" variant="outline" className="min-h-11 min-w-11" onClick={e.another} data-journey-again="">
              {tx('Weitere Person anmelden')}
            </Button>
          )} />
        {programme}
      </div>
    );
  } else {
    body = (
      <div className="flex flex-col gap-6">
        {places}
        {programme}
        {blocks('before')}
        <form onSubmit={ev => { void e.send(ev); }} noValidate className="flex flex-col gap-4" data-entry-state="form">
          <h2 className="text-base font-semibold">{tx('Jetzt anmelden')}</h2>
          {e.tried ? <FieldErrorSummary forms={[e.form]} /> : null}
          <div className="grid gap-3 sm:grid-cols-2" data-entry-fields="">
            {e.fields.map(k => {
              const fb = e.fieldBlock(k);
              const wide = k === 'anmerkung' || k === 'email';
              const drawn = <Bound key={k} form={e.form} name={k} rows={3} className={wide ? 'sm:col-span-2' : undefined} />;
              return fb ? <div key={k} className="sm:col-span-2"><CustomSlot slot={`${SLUG}/${fb.id}`} contract={fb} fallback={drawn} /></div> : drawn;
            })}
          </div>
          {e.submit.offline ? (
            <p role="status" className="rounded-xl bg-muted px-3 py-2 text-sm">{tx('Keine Verbindung — deine Eingaben sind gesichert. Sobald das Netz wieder da ist, senden wir sie automatisch.')}</p>
          ) : e.submit.limited ? (
            <p role="status" className="rounded-xl bg-muted px-3 py-2 text-sm">{tx('Gerade sind viele gleichzeitig hier — wir senden gleich noch einmal.')}</p>
          ) : e.submit.error ? (
            <p role="alert" className="rounded-xl bg-destructive/10 px-3 py-2 text-sm text-destructive">{e.submit.error.message}</p>
          ) : null}
          <div>
            <Button type="submit" disabled={e.submit.submitting} className="min-h-11 min-w-11 w-full sm:w-auto" data-journey-confirm="">
              {e.submit.submitting ? <IconLoader2 size={16} stroke={1.5} className="mr-2 animate-spin" aria-hidden="true" /> : null}
              {e.submit.submitting ? tx('Wird gesendet …') : tx('Anmelden')}
            </Button>
          </div>
        </form>
        {blocks('after')}
      </div>
    );
  }

  const link = page.base.linkedId ? `#/public/programmuebersicht?veranstaltung=${page.base.linkedId}` : null;
  return (
    <PublicShell title={page.heading} description={page.lead || undefined} head="invitation"
      facts={page.facts}
      below={link ? (
        <PublicCard as="section" strip={false} className="p-4 sm:p-5">
          <a href={link} className="inline-flex min-h-11 items-center text-sm font-medium text-primary underline underline-offset-4">
            {tx('Alle Programmpunkte und Spielorte ansehen')}
          </a>
        </PublicCard>
      ) : undefined}>
      {body}
    </PublicShell>
  );
}
