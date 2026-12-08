import { useMemo, useState } from 'react';
import { format, parseISO } from 'date-fns';
import { IconCalendarEvent, IconTicket, IconAlertTriangle, IconPlus, IconUserPlus, IconQrcode, IconMapPin, IconClock } from '@tabler/icons-react';
import type { DashboardData } from '@/hooks/useDashboardData';
import { useEntityCrud } from '@/components/EntityCrud';
import type { EnrichedVeranstaltungen, EnrichedProgrammpunkte } from '@/types/enriched';
import { LOOKUP_OPTIONS } from '@/types/app';
import { extractRecordId } from '@/services/livingAppsService';
import { tx, appLabel, dateFnsLocale } from '@/i18n';
import { gruss, namen, useClock } from '@/lib/polish';
import { countOf } from '@/config/plan';
import { DashboardGrid } from '@/components/DashboardGrid';
import { StatStrip, StatStripItem } from '@/components/StatCard';
import { WorkList } from '@/components/WorkList';
import { Button } from '@/components/ui/button';
import { ChartWidget, type ChartRow } from '@/components/widgets/ChartWidget';
import { RecordDoorLink } from '@/components/widgets/RecordDoorLink';

type CapFilter = 'alle' | 'ausgebucht' | 'fast';

const FLOW_NEW_EVENT = '#/intents/veranstaltung-mit-programm-anlegen';
const FLOW_NEW_REG = '#/intents/anmeldung-erfassen';

export default function DashboardOverview({ data }: { data: DashboardData }) {
  const { anmeldungen } = data;
  const crud = useEntityCrud(data);
  const enrichedVeranstaltungen = crud.enriched.veranstaltungen;
  const enrichedProgrammpunkte = crud.enriched.programmpunkte;
  const clock = useClock();
  const [capFilter, setCapFilter] = useState<CapFilter>('alle');
  const [sparte, setSparte] = useState<string | null>(null);
  const [linkOpen, setLinkOpen] = useState<string | null>(null);

  const todayKey = format(clock, 'yyyy-MM-dd');
  const nowKey = format(clock, "yyyy-MM-dd'T'HH:mm");

  // Registered persons per event
  const taken = useMemo(() => {
    const m = new Map<string, number>();
    for (const a of anmeldungen) {
      const id = extractRecordId(a.fields.veranstaltung);
      if (!id) continue;
      m.set(id, (m.get(id) ?? 0) + (a.fields.anzahl_personen ?? 1));
    }
    return m;
  }, [anmeldungen]);

  const cards = useMemo(() => {
    const list = enrichedVeranstaltungen.map((v: EnrichedVeranstaltungen) => {
      const max = v.fields.maximale_plaetze ?? 0;
      const used = taken.get(v.record_id) ?? 0;
      const free = Math.max(0, max - used);
      const full = max > 0 && used >= max;
      const almost = max > 0 && !full && used / max >= 0.8;
      const upcoming = (v.fields.beginn ?? '').slice(0, 10) >= todayKey;
      return { v, max, used, free, full, almost, upcoming };
    });
    const up = list.filter(c => c.upcoming).sort((a, b) => (a.v.fields.beginn ?? '').localeCompare(b.v.fields.beginn ?? ''));
    const past = list.filter(c => !c.upcoming).sort((a, b) => (b.v.fields.beginn ?? '').localeCompare(a.v.fields.beginn ?? ''));
    return [...up, ...past];
  }, [enrichedVeranstaltungen, taken, todayKey]);

  const upcoming = cards.filter(c => c.upcoming);
  const fullOnes = upcoming.filter(c => c.full);
  const almostOnes = upcoming.filter(c => c.almost);
  const freeTotal = upcoming.reduce((s, c) => s + c.free, 0);

  const visible = cards.filter(c =>
    (capFilter === 'alle' || (capFilter === 'ausgebucht' && c.full) || (capFilter === 'fast' && c.almost))
    && (!sparte || c.v.fields.sparte?.key === sparte));

  const nextPoints = useMemo(() => enrichedProgrammpunkte
    .filter((p: EnrichedProgrammpunkte) => (p.fields.zeitpunkt ?? '') >= nowKey)
    .sort((a, b) => (a.fields.zeitpunkt ?? '').localeCompare(b.fields.zeitpunkt ?? '')), [enrichedProgrammpunkte, nowKey]);

  const chartRows = useMemo<ChartRow<EnrichedProgrammpunkte>[]>(
    () => enrichedProgrammpunkte.map(p => ({ id: `programmpunkt:${p.record_id}`, data: p })),
    [enrichedProgrammpunkte],
  );

  const fmt = (iso?: string, pattern = 'EEE dd.MM., HH:mm') => {
    if (!iso) return '';
    try { return format(parseISO(iso), pattern, { locale: dateFnsLocale() }); } catch { return iso; }
  };

  const sparteOptions = LOOKUP_OPTIONS['veranstaltungen']?.sparte ?? [];

  let context: string;
  if (cards.length === 0) {
    context = tx('Lege die erste Veranstaltung der Kulturtage an.');
  } else if (fullOnes.length > 0) {
    context = tx`Ausgebucht: ${namen(fullOnes.map(c => c.v.fields.titel ?? ''))} — noch ${freeTotal} freie Plätze in den übrigen Veranstaltungen.`;
  } else if (upcoming.length > 0) {
    context = tx`Als Nächstes: ${namen(upcoming.map(c => c.v.fields.titel ?? ''))} — ${countOf('veranstaltungen', upcoming.length, appLabel('veranstaltungen'))} stehen noch an.`;
  } else {
    context = tx('Alle Veranstaltungen liegen hinter euch — danke fürs Organisieren!');
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-2xl font-semibold tracking-tight">{gruss(clock)}</h1>
          <p className="text-sm text-muted-foreground">{context}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button asChild>
            <a href={FLOW_NEW_EVENT}><IconPlus size={16} className="shrink-0" />{tx('Veranstaltung mit Programm anlegen')}</a>
          </Button>
          <Button asChild variant="outline">
            <a href={FLOW_NEW_REG}><IconUserPlus size={16} className="shrink-0" />{tx('Anmeldung erfassen')}</a>
          </Button>
        </div>
      </div>

      <DashboardGrid
        variant="split"
        kpis={
          <StatStrip>
            <StatStripItem
              title={tx('Kommende Veranstaltungen')}
              value={upcoming.length}
              icon={<IconCalendarEvent size={18} className="text-muted-foreground" />}
            />
            <StatStripItem
              title={tx('Freie Plätze')}
              value={freeTotal}
              icon={<IconTicket size={18} className="text-muted-foreground" />}
            />
            <StatStripItem
              title={tx('Fast voll')}
              value={almostOnes.length}
              tone={almostOnes.length > 0 ? 'warning' : 'default'}
              onClick={() => setCapFilter(f => (f === 'fast' ? 'alle' : 'fast'))}
              active={capFilter === 'fast'}
            />
            <StatStripItem
              title={tx('Ausgebucht')}
              value={fullOnes.length}
              icon={<IconAlertTriangle size={18} className="text-muted-foreground" />}
              tone={fullOnes.length > 0 ? 'destructive' : 'default'}
              onClick={() => setCapFilter(f => (f === 'ausgebucht' ? 'alle' : 'ausgebucht'))}
              active={capFilter === 'ausgebucht'}
            />
          </StatStrip>
        }
        aside={
          <>
            <WorkList
              title={tx('Nächste Programmpunkte')}
              icon={<IconClock size={16} />}
              max={6}
              items={nextPoints.map(p => ({
                id: p.record_id,
                title: p.fields.titel ?? '',
                secondLine: (
                  <>
                    <span className="font-medium text-foreground">{fmt(p.fields.zeitpunkt)}</span>
                    <span className="text-muted-foreground"> · {p.spielortName || p.veranstaltungName}</span>
                  </>
                ),
              }))}
              onItemClick={id => {
                const r = enrichedProgrammpunkte.find(p => p.record_id === id);
                if (r) crud.programmpunkte.openDetail(r);
              }}
              empty={{
                text: tx('Keine weiteren Programmpunkte geplant.'),
                action: crud.programmpunkte.canWrite
                  ? { label: tx('Programmpunkt anlegen'), onClick: () => crud.programmpunkte.openCreate({}) }
                  : undefined,
              }}
            />
            <ChartWidget<EnrichedProgrammpunkte>
              title={tx('Programmpunkte pro Spielort')}
              rows={chartRows}
              dimension={{ kind: 'category', accessor: r => r.data.spielortName, label: tx('Spielort') }}
            />
          </>
        }
        primary={
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              <Button size="sm" variant={sparte === null ? 'default' : 'outline'} onClick={() => setSparte(null)}>{tx('Alle Sparten')}</Button>
              {sparteOptions.map(o => (
                <Button key={o.key} size="sm" variant={sparte === o.key ? 'default' : 'outline'} onClick={() => setSparte(s => (s === o.key ? null : o.key))}>
                  {o.label}
                </Button>
              ))}
            </div>
            {visible.length === 0 ? (
              <div className="flex flex-col items-center gap-3 rounded-[27px] bg-card p-10 text-center shadow-lg">
                <IconCalendarEvent size={48} className="text-muted-foreground" />
                <p className="text-sm text-muted-foreground">
                  {cards.length === 0 ? tx('Noch keine Veranstaltung angelegt.') : tx('Keine Veranstaltung passt zu diesem Filter.')}
                </p>
                <Button asChild>
                  <a href={FLOW_NEW_EVENT}>{tx('Erste Veranstaltung anlegen')}</a>
                </Button>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
                {visible.map(({ v, max, used, free, full, almost, upcoming: isUp }) => {
                  const pct = max > 0 ? Math.min(100, Math.round((used / max) * 100)) : 0;
                  const barColor = full ? 'bg-red-500' : almost ? 'bg-amber-500' : 'bg-emerald-500';
                  const open = linkOpen === v.record_id;
                  return (
                    <div
                      key={v.record_id}
                      className={`overflow-hidden rounded-[27px] bg-card p-5 shadow-lg ${isUp ? '' : 'opacity-70'} ${full ? 'ring-2 ring-red-500/60' : ''}`}
                    >
                      <button type="button" className="block w-full min-w-0 text-left" onClick={() => crud.veranstaltungen.openDetail(v)}>
                        <div className="flex flex-wrap items-center gap-2">
                          {v.fields.sparte?.label && (
                            <span className="rounded-full bg-primary/10 px-2 py-0.5 text-xs font-medium text-primary">{v.fields.sparte.label}</span>
                          )}
                          {full && <span className="rounded-full bg-red-100 px-2 py-0.5 text-xs font-semibold text-red-700">{tx('Ausgebucht')}</span>}
                          {almost && <span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs font-semibold text-amber-700">{tx('Fast voll')}</span>}
                        </div>
                        <h3 className="mt-2 truncate text-base font-semibold">{v.fields.titel}</h3>
                        <p className="mt-0.5 flex flex-wrap items-center gap-x-3 text-sm text-muted-foreground">
                          <span>{fmt(v.fields.beginn)}</span>
                          {v.hauptspielortName && (
                            <span className="inline-flex min-w-0 items-center gap-1"><IconMapPin size={14} className="shrink-0" /><span className="truncate">{v.hauptspielortName}</span></span>
                          )}
                        </p>
                      </button>
                      <div className="mt-4">
                        <div className="flex items-baseline justify-between text-sm">
                          <span className="text-muted-foreground">{tx`${used} von ${max} Plätzen belegt`}</span>
                          <span className={`font-semibold ${full ? 'text-red-600' : ''}`}>{full ? tx('Keine Plätze mehr') : tx`${free} frei`}</span>
                        </div>
                        <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-muted" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}>
                          <div className={`h-full rounded-full ${barColor}`} style={{ width: `${pct}%` }} />
                        </div>
                      </div>
                      <div className="mt-3 flex flex-wrap gap-2">
                        <Button size="sm" variant="outline" onClick={() => setLinkOpen(open ? null : v.record_id)}>
                          <IconQrcode size={16} className="shrink-0" />{open ? tx('Link & QR ausblenden') : tx('Anmeldelink & QR')}
                        </Button>
                      </div>
                      {open && (
                        <div className="mt-3">
                          <RecordDoorLink page="anmeldung-veranstaltung" recordId={v.record_id} qr />
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        }
      />
      {crud.surfaces}
    </div>
  );
}
