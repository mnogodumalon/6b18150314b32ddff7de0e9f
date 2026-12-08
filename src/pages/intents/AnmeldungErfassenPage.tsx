/**
 * Anmeldung erfassen — 4-Schritt-Wizard.
 * Steps: 1) Veranstaltung wählen → 2) Name, E-Mail und Personenzahl → 3) Anmerkung → 4) Prüfen & anlegen.
 * Reads: veranstaltungen (Auswahl), anmeldungen (freie Plätze). Writes: anmeldungen.
 * Composes: IntentWizardShell, EntitySelectStep, Bound, StepNav, SummaryStep, SuccessStep.
 */
import { useRef, useState } from 'react';
import { format, parseISO } from 'date-fns';
import { IntentWizardShell, WizardStep } from '@/components/blocks/IntentWizardShell';
import { EntitySelectStep } from '@/components/blocks/EntitySelectStep';
import { Bound } from '@/components/blocks/Bound';
import { StepNav } from '@/components/blocks/StepNav';
import { SummaryStep } from '@/components/blocks/SummaryStep';
import { SuccessStep } from '@/components/blocks/SuccessStep';
import { fieldText, fieldDate, fieldNumber, refFilter, useLiveList } from '@/lib/journey';
import { useAnmeldungErfassenFlow } from '@/lib/journey/flows/AnmeldungErfassen';
import type { AnmeldungErfassenFlow } from '@/lib/journey/flows/AnmeldungErfassen';
import { tx } from '@/i18n';

function beginnText(iso: string | null): string {
  if (!iso) return '';
  try {
    return format(parseISO(iso), 'dd.MM.yyyy HH:mm');
  } catch {
    return iso;
  }
}

export default function AnmeldungErfassenPage() {
  const [step, setStep] = useState(1);
  const flowRef = useRef<AnmeldungErfassenFlow | null>(null);

  const flow = useAnmeldungErfassenFlow({
    steps: { veranstaltung: 1, vorname: 2, nachname: 2, email: 2, anzahl_personen: 2, anmerkung: 3 },
    items: {
      veranstaltung: r => ({
        id: r.id,
        title: fieldText(r, 'titel'),
        subtitle: [beginnText(fieldDate(r, 'beginn')), tx`${fieldNumber(r, 'maximale_plaetze') ?? '?'} Plätze`]
          .filter(Boolean)
          .join(' · '),
      }),
    },
    check: async ctx => {
      const f = flowRef.current?.forms.anmeldungen;
      const eventId = f?.get('veranstaltung');
      if (!f || typeof eventId !== 'string' || !eventId) return null;
      const event = await ctx.port.get('veranstaltungen', eventId);
      const max = event ? fieldNumber(event, 'maximale_plaetze') : null;
      if (max === null) return null;
      const taken = await ctx.port.list('anmeldungen', { filter: refFilter('veranstaltung', eventId) });
      const used = taken.reduce((sum, a) => sum + (fieldNumber(a, 'anzahl_personen') ?? 0), 0);
      const wanted = Number(f.get('anzahl_personen') ?? 0);
      if (used + wanted > max) return tx('Für diese Veranstaltung sind nicht mehr genug Plätze frei.');
      return null;
    },
  });
  flowRef.current = flow;

  const form = flow.forms.anmeldungen;
  const eventId = typeof form.get('veranstaltung') === 'string' ? (form.get('veranstaltung') as string) : '';
  const event = eventId ? flow.picks.veranstaltung.recordOf(eventId) : undefined;
  const max = event ? fieldNumber(event, 'maximale_plaetze') : null;

  const existing = useLiveList(flow.port, 'anmeldungen', {
    intervalMs: 0,
    list: { filter: eventId ? refFilter('veranstaltung', eventId) : undefined },
    enabled: Boolean(eventId),
  });
  const used = existing.records.reduce((sum, a) => sum + (fieldNumber(a, 'anzahl_personen') ?? 0), 0);
  const free = max !== null && existing.loaded ? Math.max(0, max - used) : null;
  const wanted = Number(form.get('anzahl_personen') ?? 0);

  const missingEvent = (
    <StepNav onBack={() => setStep(1)} nextDisabled>
      {tx('Dieser Schritt braucht die Auswahl aus Schritt 1.')}
    </StepNav>
  );

  return (
    <IntentWizardShell
      title={tx('Anmeldung erfassen')}
      currentStep={step}
      onStepChange={setStep}
      forms={flow.formList}
      draftKey={flow.draftKey}
      intro={{
        description: tx('Eine telefonische oder schriftliche Anmeldung eintragen und die Plätze prüfen.'),
        needs: [tx('Veranstaltung'), tx('Name und E-Mail'), tx('Anzahl Personen')],
      }}
    >
      <WizardStep label={tx('Veranstaltung')} description={tx('Für welche Veranstaltung ist die Anmeldung?')}>
        <EntitySelectStep
          {...flow.picks.veranstaltung.select}
          {...flow.pick('veranstaltung')}
          searchPlaceholder={tx('Titel der Veranstaltung …')}
        />
      </WizardStep>

      <WizardStep label={tx('Person')} description={tx('Wer meldet sich an und mit wie vielen Personen?')}>
        {eventId ? (
          <div className="space-y-4">
            {free !== null && (
              <p
                className={
                  wanted > free
                    ? 'rounded-xl bg-destructive/10 p-3 text-sm text-destructive'
                    : 'rounded-xl bg-muted p-3 text-sm text-muted-foreground'
                }
              >
                {wanted > free
                  ? tx`Nur noch ${free} Plätze frei — du trägst ${wanted} Personen ein.`
                  : tx`Noch ${free} von ${max ?? 0} Plätzen frei.`}
              </p>
            )}
            <Bound form={form} name="vorname" />
            <Bound form={form} name="nachname" />
            <Bound form={form} name="email" />
            <Bound form={form} name="anzahl_personen" />
            <StepNav
              onBack={() => setStep(1)}
              onNext={() => flow.validateStep(2)}
              nextStepLabel={tx('Anmerkung')}
            />
          </div>
        ) : (
          missingEvent
        )}
      </WizardStep>

      <WizardStep label={tx('Anmerkung')} description={tx('Gibt es etwas Besonderes zu notieren? Das ist freiwillig.')}>
        {eventId ? (
          <div className="space-y-4">
            <Bound form={form} name="anmerkung" rows={4} />
            <StepNav
              onBack={() => setStep(2)}
              onNext={() => flow.validateStep(3)}
              nextStepLabel={tx('Prüfen')}
            />
          </div>
        ) : (
          missingEvent
        )}
      </WizardStep>

      <WizardStep label={tx('Prüfen')}>
        {!flow.submit.done && (
          <SummaryStep
            forms={flow.formList}
            submit={flow.submit}
            whatHappensNext={tx('Die Anmeldung wird gespeichert, sobald die Plätze geprüft sind.')}
          />
        )}
      </WizardStep>

      {flow.submit.result && (
        <SuccessStep
          result={flow.submit.result}
          forms={flow.formList}
          submit={flow.submit}
          next={[
            { label: tx('Veranstaltung mit Programm anlegen'), href: '#/intents/veranstaltung-mit-programm-anlegen' },
            { label: tx('Zum Dashboard'), href: '#/' },
          ]}
        />
      )}
    </IntentWizardShell>
  );
}
