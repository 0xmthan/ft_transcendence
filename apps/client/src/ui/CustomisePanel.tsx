import { useState } from 'react';
import { choose, optionText, TABS, valueOf, type Choice, type TabId } from '../character/choices.ts';
import { codeOf, decode } from '../character/config.ts';
import type { Character } from '../character/useCharacter.ts';
import { t } from '../i18n/index.ts';
import Button from './Button.tsx';
import Icon, { type IconName } from './Icon.tsx';
import Input from './Input.tsx';
import { RoomMessage } from './RoomPanels.tsx';
import Tabs, { tabId } from './Tabs.tsx';
import { useCopy } from './useCopy.ts';

const PANEL_ID = 'customise';

function IconButton({ icon, label, onClick }: { icon: IconName; label: string; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-md border border-snow/10 bg-night-950/70 text-snow/60 hover:border-snow/25 hover:text-snow focus-visible:ring-2 focus-visible:ring-frost-400 focus-visible:outline-none"
    >
      <Icon name={icon} label={label} />
    </button>
  );
}

function Swatches({ choice, character }: { choice: Choice; character: Character }) {
  const { draft, change, lookAt } = character;
  const { colorKey } = choice;
  const colors = choice.colors?.(draft) ?? [];
  if (colorKey === undefined || colors.length < 2) return null;
  return (
    <div role="group" aria-label={t('character.colours', { part: t(choice.label) })} className="flex flex-wrap gap-1.5">
      {colors.map((parts, i) => (
        <button
          key={i}
          type="button"
          aria-label={t('character.colour', { part: t(choice.label), number: i + 1 })}
          aria-pressed={draft[colorKey] === i}
          onClick={() => {
            change({ ...draft, [colorKey]: i });
            lookAt(choice);
          }}
          className={`flex size-7 cursor-pointer overflow-hidden rounded-md border-2 focus-visible:ring-2 focus-visible:ring-frost-400 focus-visible:outline-none ${draft[colorKey] === i ? 'border-snow' : 'border-snow/10 hover:border-snow/30'}`}
        >
          {parts.map((color, part) => (
            <span key={part} className="h-full flex-1" style={{ backgroundColor: color }} />
          ))}
        </button>
      ))}
    </div>
  );
}

function ChoiceRow({ choice, character }: { choice: Choice; character: Character }) {
  const { draft, change, lookAt } = character;
  const { options } = choice;
  const label = t(choice.label);
  const at = options.findIndex(([value]) => value === valueOf(draft, choice));

  const step = (by: number) => {
    const from = at < 0 && by > 0 ? -1 : Math.max(at, 0);
    change(choose(draft, choice, options[(from + by + options.length) % options.length][0]));
    lookAt(choice);
  };

  return (
    <div role="group" aria-label={label} className="flex flex-col gap-2">
      <span className="text-caption tracking-wide text-snow/60">{label}</span>
      <div className="flex items-center gap-2">
        <IconButton icon="chevronLeft" label={t('character.previous', { part: label })} onClick={() => step(-1)} />
        <span aria-live="polite" className="min-w-0 flex-1 truncate text-center text-body text-snow">
          {at < 0 ? t('character.own') : optionText(choice, at)}
        </span>
        <IconButton icon="chevronRight" label={t('character.next', { part: label })} onClick={() => step(1)} />
      </div>
      <Swatches choice={choice} character={character} />
    </div>
  );
}

// shows the code of the character.. a code typed or pasted here changes the character
function CodeField({ character }: { character: Character }) {
  const { draft, change, lookAt } = character;
  const code = codeOf(draft) ?? '';
  const { copied, copy } = useCopy(code);
  const [typed, setTyped] = useState({ text: '', draft, checked: false });
  // what was typed is gone once the character changes
  const typing = typed.text !== '' && typed.draft === draft;

  const type = (text: string) => {
    const config = decode(text);
    if (config === null) return setTyped({ text, draft, checked: false });
    setTyped({ text: '', draft, checked: false });
    change(config);
    lookAt(TABS.body.choices[0]);
  };

  return (
    <div className="flex items-start gap-2">
      <div className="min-w-0 flex-1">
        <Input
          label={t('character.code')}
          name="character-code"
          autoComplete="off"
          autoCapitalize="characters"
          spellCheck={false}
          value={typing ? typed.text : code}
          error={typing && typed.checked && t('character.codeInvalid')}
          className="w-full text-caption tabular-nums"
          onFocus={(event) => event.target.select()}
          onChange={(event) => type(event.target.value)}
          onBlur={() => setTyped((t) => ({ ...t, checked: true }))}
          onKeyDown={(event) => {
            if (event.key === 'Enter') setTyped((t) => ({ ...t, checked: true }));
            if (event.key !== 'Escape' || !typing) return;
            event.stopPropagation();
            setTyped({ text: '', draft, checked: false });
          }}
        />
      </div>
      <div className="pt-6">
        <IconButton
          icon={copied ? 'check' : 'copy'}
          label={copied ? t('room.copied') : t('character.copyCode')}
          onClick={() => void copy()}
        />
      </div>
    </div>
  );
}

// the character itself is drawn by the game, behind the menu
export default function CustomisePanel({ character, onSave }: { character: Character; onSave: () => void }) {
  const [tab, setTab] = useState<TabId>('body');
  const { saving, error, surpriseMe, lookAt, turn } = character;
  const choices: Choice[] = TABS[tab].choices;
  const tabs = Object.entries(TABS).map(([id, { label }]) => ({ id: id as TabId, label: t(label) }));

  const openTab = (id: TabId) => {
    setTab(id);
    lookAt(TABS[id].choices[0]);
  };

  return (
    <section
      aria-label={t('character.title')}
      className="flex w-full max-w-sm flex-col gap-5 max-sm:h-[44vh] max-sm:max-w-none"
    >
      <div inert={saving} className={`flex min-h-0 flex-col gap-5 ${saving ? 'opacity-60' : ''}`}>
        <div className="shrink-0 whitespace-nowrap max-sm:overflow-x-auto">
          <Tabs label={t('character.tabs')} panelId={PANEL_ID} tabs={tabs} value={tab} onChange={openTab} />
        </div>
        <div
          id={PANEL_ID}
          role="tabpanel"
          aria-labelledby={tabId(PANEL_ID, tab)}
          className="flex max-h-[52vh] flex-col gap-4 overflow-y-auto p-1 max-sm:min-h-0"
        >
          {choices.map((choice) => (
            <ChoiceRow key={choice.key} choice={choice} character={character} />
          ))}
        </div>
        <div className="flex items-center gap-2">
          <IconButton icon="turnLeft" label={t('character.turnLeft')} onClick={() => turn(-1)} />
          <IconButton icon="turnRight" label={t('character.turnRight')} onClick={() => turn(1)} />
          <span className="flex-1" />
          <Button variant="text" active={false} onClick={surpriseMe}>
            {t('character.surprise')}
          </Button>
        </div>
        <CodeField character={character} />
      </div>
      <div className="shrink-0">
        <Button onClick={onSave} disabled={saving}>
          {saving ? t('character.saving') : t('character.save')}
        </Button>
      </div>
      <RoomMessage>{error}</RoomMessage>
    </section>
  );
}
