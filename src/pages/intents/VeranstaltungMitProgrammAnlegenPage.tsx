/**
 * Veranstaltung mit Programm anlegen — 3-Schritt-Wizard + Prüfen.
 * Steps: 1) Eckdaten der Veranstaltung → 2) Hauptspielort wählen → 3) Programmpunkte erfassen → 4) Prüfen & anlegen.
 * Reads: spielorte. Writes: veranstaltungen, programmpunkte (several per run, via flow.lists).
 * Composes: IntentWizardShell, Bound, Field, EntitySelectStep, ListEntries, StepNav, SummaryStep, SuccessStep.
 */
import { useState } from 'react';
import { IntentWizardShell, WizardStep } from '@/components/blocks/IntentWizardShell';
import { EntitySelectStep } from '@/components/blocks/EntitySelectStep';
import { Bound } from '@/components/blocks/Bound';
import { Field } from '@/components/blocks/Field';
import { ListEntries } from '@/components/blocks/ListEntries';
import { StepNav } from '@/components/blocks/StepNav';
import { SummaryStep } from '@/components/blocks/SummaryStep';
import { SuccessStep } from '@/components/blocks/SuccessStep';
import { fieldText } from '@/lib/journey';
import { useVeranstaltungMitProgrammAnlegenFlow } from '@/lib/journey/flows/VeranstaltungMitProgrammAnlegen';
import { tx } from '@/i18n';

export default function VeranstaltungMitProgrammAnlegenPage() {
  const [step, setStep] = useState(1);

  const spielortItem = (r: Parameters<typeof fieldText>[0]) => ({
    id: r.id,
    title: fieldText(r, 'ortsname'),
    subtitle: [fieldText(r, 'strasse'), fieldText(r, 'stadt')].filter(Boolean).join(', '),
  });

  const flow = useVeranstaltungMitProgrammAnlegenFlow({
    steps: {
      titel: 1, sparte: 1, beschreibung: 1, beginn: 1, veranstalter: 1, maximale_plaetze: 1,
      hauptspielort: 2,
      zeitpunkt: 3, spielort: 3,
    },
    items: {
      hauptspielort: spielortItem,
      spielort: spielortItem,
    },
  });

  return (
    <IntentWizardShell
      title={tx('Veranstaltung mit Programm anlegen')}
      currentStep={step}
      onStepChange={setStep}
      forms={flow.formList}
      draftKey={flow.draftKey}
      intro={{
        description: tx('Veranstaltung, Spielort und alle Programmpunkte in einem Zug erfassen.'),
        needs: [tx('Titel und Termin'), tx('Spielort'), tx('Uhrzeiten der Programmpunkte')],
      }}
    >
      <WizardStep label={tx('Veranstaltung')} description={tx('Titel, Sparte, Termin und Plätze eingeben.')}>
        <div className="space-y-4">
          <Bound form={flow.forms.veranstaltungen} name="titel" />
          <Bound form={flow.forms.veranstaltungen} name="sparte" />
          <Bound form={flow.forms.veranstaltungen} name="beschreibung" />
          <Bound form={flow.forms.veranstaltungen} name="beginn" />
          <Bound form={flow.forms.veranstaltungen} name="veranstalter" />
          <Bound form={flow.forms.veranstaltungen} name="maximale_plaetze" />
          <StepNav
            hideBack
            onNext={() => flow.validateStep(1)}
            nextStepLabel={tx('Hauptspielort')}
          />
        </div>
      </WizardStep>

      <WizardStep label={tx('Hauptspielort')} description={tx('Wähle den Spielort, an dem die Veranstaltung hauptsächlich stattfindet.')}>
        <div className="space-y-4">
          <EntitySelectStep
            {...flow.picks.hauptspielort.select}
            {...flow.pick('hauptspielort')}
            searchPlaceholder={tx('Spielort suchen …')}
          />
          <StepNav
            onBack={() => setStep(1)}
            onNext={() => flow.validateStep(2)}
            nextStepLabel={tx('Programmpunkte')}
          />
        </div>
      </WizardStep>

      <WizardStep label={tx('Programmpunkte')} description={tx('Erfasse einen Programmpunkt nach dem anderen mit Uhrzeit, Titel und Spielort.')}>
        <div className="space-y-4">
          <ListEntries list={flow.lists.programmpunkte} addLabel={tx('Programmpunkt hinzufügen')}>
            <Bound form={flow.forms.programmpunkte} name="titel" />
            <Bound form={flow.forms.programmpunkte} name="zeitpunkt" />
            <Field form={flow.forms.programmpunkte} name="spielort">
              <EntitySelectStep
                {...flow.picks.spielort.select}
                {...flow.pick('spielort')}
                searchPlaceholder={tx('Spielort suchen …')}
              />
            </Field>
            <Bound form={flow.forms.programmpunkte} name="beschreibung" />
          </ListEntries>
          <StepNav
            onBack={() => setStep(2)}
            onNext={() => flow.validateStep(3)}
            nextStepLabel={tx('Prüfen')}
          />
        </div>
      </WizardStep>

      <WizardStep label={tx('Prüfen')}>
        {!flow.submit.done && (
          <SummaryStep
            forms={flow.formList}
            submit={flow.submit}
            whatHappensNext={tx('Die Veranstaltung wird mit allen Programmpunkten angelegt.')}
          />
        )}
      </WizardStep>

      {flow.submit.result && (
        <SuccessStep
          result={flow.submit.result}
          forms={flow.formList}
          submit={flow.submit}
          next={[
            { label: tx('Anmeldung erfassen'), href: '#/intents/anmeldung-erfassen' },
            { label: tx('Zum Dashboard'), href: '#/' },
          ]}
        />
      )}
    </IntentWizardShell>
  );
}
