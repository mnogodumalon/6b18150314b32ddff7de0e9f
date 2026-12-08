import { IconClock, IconMapPin } from '@tabler/icons-react';
import { Button } from '@/components/ui/button';
import { tx } from '@/i18n';
import { useProgrammuebersichtPage } from '@/lib/journey/pages/Programmuebersicht';
import { MapWidget } from '@/components/widgets/MapWidget';
import { PublicShell, PublicCard } from '@/components/PublicShell';

export default function ProgrammuebersichtView() {
  const page = useProgrammuebersichtPage();

  if (page.state === 'loading') return <PublicShell loading />;
  if (page.state === 'missing-link') {
    return (
      <PublicShell>
        <p className="text-sm" role="alert" data-public-link-invalid="">
          {tx('Dieser Link ist unvollständig. Bitte öffne den Link, den du bekommen hast.')}
        </p>
      </PublicShell>
    );
  }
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

  const l = page.list;
  const event = l.records[0] ?? null;
  const punkte = page.lists.programmpunkte?.records ?? [];
  const orte = page.lists.spielorte?.records ?? [];
  const punkteText = page.lists.programmpunkte?.text;
  const orteText = page.lists.spielorte?.text;

  const facts = event
    ? [
        { key: 'beginn', label: tx('Beginn'), text: l.text(event, 'beginn') },
        { key: 'sparte', label: tx('Sparte'), text: l.text(event, 'sparte') },
        { key: 'ort', label: tx('Hauptspielort'), text: l.text(event, 'hauptspielort') },
      ].filter(f => f.text)
    : [];
  const description = event ? l.text(event, 'beschreibung') : '';

  const markers = orte.flatMap(r => {
    const g = r.fields.standort as { lat?: number; long?: number; info?: string } | null | undefined;
    if (!g || typeof g.lat !== 'number' || typeof g.long !== 'number') return [];
    return [{ id: r.id, lat: g.lat, long: g.long, title: orteText?.(r, 'ortsname') || '—', subtitle: g.info || undefined }];
  });

  return (
    <PublicShell
      title={event ? l.text(event, 'titel') || page.heading : page.heading}
      description={description || page.lead || undefined}
      head="invitation"
      facts={facts}
      wide
    >
      <div className="flex flex-col gap-6">
        <section aria-labelledby="programm-h" className="flex flex-col gap-3">
          <h2 id="programm-h" className="text-lg font-semibold">{tx('Programm')}</h2>
          {punkte.length === 0 ? (
            <p className="text-sm text-muted-foreground" data-list-empty="">{tx('Das Programm ist noch in Arbeit – schau bald wieder vorbei.')}</p>
          ) : (
            <ul className="flex flex-col divide-y divide-border rounded-2xl border border-border bg-card" data-list-records="list">
              {punkte.map(r => (
                <li key={r.id} className="flex flex-col gap-1 p-3 sm:p-4" data-list-record={r.id}>
                  <p className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
                    <IconClock size={16} stroke={1.5} className="shrink-0" aria-hidden="true" />
                    {punkteText?.(r, 'zeitpunkt')}
                  </p>
                  <p className="font-semibold leading-snug">{punkteText?.(r, 'titel') || '—'}</p>
                  {punkteText?.(r, 'spielort') ? (
                    <p className="flex items-center gap-2 text-sm">
                      <IconMapPin size={16} stroke={1.5} className="shrink-0" aria-hidden="true" />
                      {punkteText(r, 'spielort')}
                    </p>
                  ) : null}
                  {punkteText?.(r, 'beschreibung') ? (
                    <p className="whitespace-pre-line text-sm text-muted-foreground">{punkteText(r, 'beschreibung')}</p>
                  ) : null}
                </li>
              ))}
            </ul>
          )}
        </section>

        {orte.length > 0 ? (
          <section aria-labelledby="orte-h" className="flex flex-col gap-3">
            <h2 id="orte-h" className="text-lg font-semibold">{tx('Spielorte')}</h2>
            {markers.length > 0 ? (
              <div className="h-80 overflow-hidden rounded-2xl border border-border sm:h-96" data-list-map="">
                <MapWidget markers={markers} />
              </div>
            ) : null}
            <ul className="grid gap-3 sm:grid-cols-2">
              {orte.map(r => {
                const adresse = [
                  [orteText?.(r, 'strasse'), orteText?.(r, 'hausnummer')].filter(Boolean).join(' '),
                  [orteText?.(r, 'postleitzahl'), orteText?.(r, 'stadt')].filter(Boolean).join(' '),
                ].filter(Boolean).join(', ');
                return (
                  <li key={r.id} className="overflow-hidden rounded-2xl border border-border bg-card p-4" data-list-record={r.id}>
                    <p className="font-semibold leading-snug">{orteText?.(r, 'ortsname') || '—'}</p>
                    {adresse ? <p className="mt-1 text-sm text-muted-foreground">{adresse}</p> : null}
                    {orteText?.(r, 'barrierefreiheit') ? (
                      <p className="mt-2 whitespace-pre-line text-sm">{orteText(r, 'barrierefreiheit')}</p>
                    ) : null}
                  </li>
                );
              })}
            </ul>
          </section>
        ) : null}
      </div>
    </PublicShell>
  );
}
