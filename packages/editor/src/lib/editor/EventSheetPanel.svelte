<script lang="ts">
  import { tick } from 'svelte';

  import {
    BLOCK_DEFINITIONS,
    createBlockParams,
    getBlockDefinition,
    validateEventSheet,
    type BlockDefinition,
    type BlockIssue,
    type BlockParamDescriptor,
  } from '@faisca/blocks';
  import {
    addEvent,
    addEventBlock,
    addEventVariable,
    getEventSheet,
    moveEvent as moveEventRecord,
    moveEventBlock,
    removeEvent,
    removeEventBlock,
    removeEventVariable,
    renameEventSheet,
    updateEvent,
    updateEventBlock,
    updateEventVariable,
    type EventBlockRecord,
    type EventRecord,
    type EventValue,
    type EventVariableType,
    type ProjectDocument,
  } from '@faisca/project';

  import type { MessageKey } from '../i18n';
  import Icon from '../ui/Icon.svelte';

  let {
    doc,
    sceneId,
    m,
    onCommit,
  }: {
    doc: ProjectDocument;
    sceneId: string;
    m: Record<MessageKey, string>;
    onCommit: (mutate: () => void) => boolean;
  } = $props();

  type PickerState = { eventId: string; role: 'condition' | 'action' };

  let root = $state<HTMLDivElement>();
  let pickerPanel = $state<HTMLDivElement>();
  let picker = $state<PickerState | null>(null);
  let pickerTrigger = $state<HTMLButtonElement | null>(null);

  const sheet = $derived(getEventSheet(doc, sceneId));
  const issues = $derived(
    validateEventSheet(sheet, {
      objectIds: doc.project.objects,
      variableIds: sheet.variables.map((variable) => variable.id),
    }),
  );
  const errors = $derived(issues.filter((issue) => issue.severity === 'error'));
  const conditionBlocks = $derived(BLOCK_DEFINITIONS.filter((block) => block.role === 'condition'));
  const actionBlocks = $derived(BLOCK_DEFINITIONS.filter((block) => block.role === 'action'));
  const triggerBlocks = $derived(conditionBlocks.filter((block) => block.trigger));
  const nonTriggerConditions = $derived(conditionBlocks.filter((block) => !block.trigger));

  const issueKeys: Partial<Record<string, MessageKey>> = {
    W_NO_CONDITION: 'events.issue.noCondition',
    W_NO_ACTION: 'events.issue.noAction',
    W_MULTIPLE_TRIGGERS: 'events.issue.multipleTriggers',
    E_BLOCK_UNKNOWN: 'events.issue.unknownBlock',
    E_BLOCK_PARAM_MISSING: 'events.issue.missingParam',
    E_BLOCK_OBJECT: 'events.issue.objectReference',
    E_BLOCK_VARIABLE: 'events.issue.variableReference',
  };

  function label(key: string): string {
    return m[key as MessageKey] ?? key;
  }

  function issueText(issue: BlockIssue): string {
    const key = issueKeys[issue.code];
    return key ? m[key] : issue.message;
  }

  function eventIssues(eventId: string): BlockIssue[] {
    return issues.filter((issue) => issue.eventId === eventId && !issue.blockId);
  }

  function blockIssues(blockId: string): BlockIssue[] {
    return issues.filter((issue) => issue.blockId === blockId);
  }

  function definitionFor(block: EventBlockRecord): BlockDefinition | undefined {
    return getBlockDefinition(block.type);
  }

  function blockTitle(block: EventBlockRecord): string {
    const definition = definitionFor(block);
    return definition ? label(definition.labelKey) : block.type;
  }

  function eventErrorCount(eventId: string): number {
    return errors.filter((issue) => issue.eventId === eventId).length;
  }

  function blockOptions(blocks: readonly BlockDefinition[]): readonly BlockDefinition[] {
    return blocks;
  }

  async function focusBlock(blockId: string): Promise<void> {
    await tick();
    root?.querySelector<HTMLElement>(`[data-block-id="${blockId}"]`)?.focus();
  }

  async function addNewEvent(): Promise<void> {
    let created: string | null = null;

    const ok = onCommit(() => {
      created = addEvent(doc, sceneId).id;
    });

    if (!ok || !created) {
      return;
    }

    await tick();
    root?.querySelector<HTMLElement>(`[data-event-id="${created}"]`)?.focus();
  }

  function removeEventAction(eventId: string): void {
    onCommit(() => removeEvent(doc, sceneId, eventId));
  }

  function moveEventAction(eventId: string, direction: -1 | 1): void {
    onCommit(() => moveEventRecord(doc, sceneId, eventId, direction));
  }

  function setEventEnabled(eventId: string, enabled: boolean): void {
    onCommit(() => updateEvent(doc, sceneId, eventId, { enabled }));
  }

  function setEventComment(eventId: string, input: HTMLInputElement): void {
    onCommit(() => updateEvent(doc, sceneId, eventId, { comment: input.value }));
  }

  function setSheetName(input: HTMLInputElement): void {
    if (!onCommit(() => renameEventSheet(doc, sceneId, input.value))) {
      input.value = sheet.name;
    }
  }

  function setVariableName(variableId: string, input: HTMLInputElement): void {
    if (!onCommit(() => updateEventVariable(doc, sceneId, variableId, { name: input.value }))) {
      input.value = sheet.variables.find((variable) => variable.id === variableId)?.name ?? '';
    }
  }

  function nextVariableName(): string {
    const taken = new Set(
      sheet.variables.map((variable) => variable.name.trim().toLocaleLowerCase()),
    );
    let index = sheet.variables.length + 1;
    let name = `${label('events.defaultVariableName')} ${index}`;

    while (taken.has(name.toLocaleLowerCase())) {
      index += 1;
      name = `${label('events.defaultVariableName')} ${index}`;
    }

    return name;
  }

  function setVariableType(variableId: string, input: HTMLSelectElement): void {
    onCommit(() =>
      updateEventVariable(doc, sceneId, variableId, {
        type: input.value as EventVariableType,
      }),
    );
  }

  function setVariableInitial(variableId: string, value: EventValue): void {
    onCommit(() => updateEventVariable(doc, sceneId, variableId, { initial: value }));
  }

  function setVariableInitialFromInput(
    variableId: string,
    type: EventVariableType,
    input: HTMLInputElement,
  ): void {
    if (type === 'number') {
      const value = input.valueAsNumber;

      if (!Number.isFinite(value)) {
        return;
      }

      setVariableInitial(variableId, value);
      return;
    }

    setVariableInitial(variableId, input.value);
  }

  async function addVariableAction(): Promise<void> {
    let created: string | null = null;

    const ok = onCommit(() => {
      created = addEventVariable(doc, sceneId, {
        name: nextVariableName(),
        type: 'number',
        initial: 0,
      }).id;
    });

    if (!ok || !created) {
      return;
    }

    await tick();
    root?.querySelector<HTMLElement>(`[data-variable-input="${created}"]`)?.focus();
  }

  function removeVariableAction(variableId: string): void {
    onCommit(() => removeEventVariable(doc, sceneId, variableId));
  }

  async function openPicker(
    trigger: HTMLButtonElement,
    eventId: string,
    role: 'condition' | 'action',
  ): Promise<void> {
    pickerTrigger = trigger;
    picker = { eventId, role };
    await tick();
    pickerPanel?.querySelector<HTMLButtonElement>('.picker-option')?.focus();
  }

  function closePicker(): void {
    const trigger = pickerTrigger;
    picker = null;
    pickerTrigger = null;
    trigger?.focus();
  }

  function handlePickerKeyDown(event: KeyboardEvent): void {
    if (event.key === 'Escape') {
      event.preventDefault();
      closePicker();
      return;
    }

    if (event.key !== 'Tab' || !pickerPanel) {
      return;
    }

    const focusable = Array.from(
      pickerPanel.querySelectorAll<HTMLElement>(
        'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
      ),
    );

    if (focusable.length === 0) {
      return;
    }

    const first = focusable[0]!;
    const last = focusable[focusable.length - 1]!;
    const active = document.activeElement;

    if (event.shiftKey && (active === first || !pickerPanel.contains(active))) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && active === last) {
      event.preventDefault();
      first.focus();
    }
  }

  async function chooseBlock(definition: BlockDefinition): Promise<void> {
    if (!picker) {
      return;
    }

    const state = picker;
    const params = createBlockParams(definition, {
      objectIds: doc.project.objects,
      variableIds: sheet.variables.map((variable) => variable.id),
    });
    let created: string | null = null;

    const ok = onCommit(() => {
      created = addEventBlock(doc, sceneId, state.eventId, state.role, definition.type, params).id;
    });

    if (!ok || !created) {
      return;
    }

    picker = null;
    pickerTrigger = null;
    await focusBlock(created);
  }

  function removeBlockAction(eventId: string, blockId: string): void {
    onCommit(() => removeEventBlock(doc, sceneId, eventId, blockId));
  }

  function moveBlockAction(eventId: string, blockId: string, direction: -1 | 1): void {
    onCommit(() => moveEventBlock(doc, sceneId, eventId, blockId, direction));
  }

  function setParam(
    eventId: string,
    block: EventBlockRecord,
    key: string,
    value: EventValue,
  ): void {
    const params = { ...block.params, [key]: value };
    onCommit(() => updateEventBlock(doc, sceneId, eventId, block.id, block.type, params));
  }

  function setNumberParam(
    eventId: string,
    block: EventBlockRecord,
    descriptor: BlockParamDescriptor,
    input: HTMLInputElement,
  ): void {
    const value = input.valueAsNumber;

    if (
      !Number.isFinite(value) ||
      (descriptor.min !== undefined && value < descriptor.min) ||
      (descriptor.max !== undefined && value > descriptor.max)
    ) {
      input.value = String(block.params[descriptor.key] ?? descriptor.default);
      return;
    }

    setParam(eventId, block, descriptor.key, value);
  }

  function setTextParam(
    eventId: string,
    block: EventBlockRecord,
    descriptor: BlockParamDescriptor,
    input: HTMLInputElement,
  ): void {
    if (descriptor.maxLength !== undefined && input.value.length > descriptor.maxLength) {
      input.value = String(block.params[descriptor.key] ?? descriptor.default);
      return;
    }

    setParam(eventId, block, descriptor.key, input.value);
  }

  function eventErrorText(eventId: string): string {
    const eventIssue = eventIssues(eventId).find((issue) => issue.severity === 'error');
    return eventIssue ? issueText(eventIssue) : '';
  }
</script>

<div class="event-sheet" bind:this={root}>
  <header class="sheet-header">
    <div class="sheet-identity">
      <span class="sheet-icon" aria-hidden="true"><Icon name="events" size={18} /></span>
      <div>
        <h3>{label('events.title')}</h3>
        <p>{label('events.description')}</p>
      </div>
    </div>

    <div class="sheet-meta">
      <span>{sheet.events.length} {label('events.eventCount')}</span>
      <span>{sheet.variables.length} {label('events.variables')}</span>
      <span class:has-errors={errors.length > 0} class="validation">
        {errors.length === 0
          ? label('events.valid')
          : `${errors.length} ${label('events.issueError')}`}
      </span>
    </div>

    <label class="sheet-name">
      <span>{label('events.sheetName')}</span>
      <input
        type="text"
        maxlength="80"
        data-field="sheet-name"
        value={sheet.name}
        onchange={(event) => setSheetName(event.currentTarget)}
      />
    </label>

    <button type="button" class="action accent" data-action="add-event" onclick={addNewEvent}>
      <Icon name="plus" size={14} />
      <span>{label('events.addEvent')}</span>
    </button>
  </header>

  <section class="variables" aria-labelledby="event-variables-title">
    <div class="variables-head">
      <div>
        <h4 id="event-variables-title">{label('events.variables')}</h4>
        <p>{label('events.variablesHint')}</p>
      </div>
      <button
        type="button"
        class="action"
        data-action="add-event-variable"
        onclick={addVariableAction}
      >
        <Icon name="plus" size={13} />
        <span>{label('events.addVariable')}</span>
      </button>
    </div>

    {#if sheet.variables.length === 0}
      <p class="muted">{label('events.noVariables')}</p>
    {:else}
      <div class="variable-table-wrap">
        <table class="variable-table">
          <thead>
            <tr>
              <th scope="col">{label('events.variableName')}</th>
              <th scope="col">{label('events.variableType')}</th>
              <th scope="col">{label('events.variableInitial')}</th>
              <th scope="col"><span class="sr-only">{label('events.removeVariable')}</span></th>
            </tr>
          </thead>
          <tbody>
            {#each sheet.variables as variable (variable.id)}
              <tr>
                <td>
                  <input
                    type="text"
                    maxlength="64"
                    value={variable.name}
                    data-variable-input={variable.id}
                    aria-label={`${label('events.variableName')}: ${variable.name}`}
                    onchange={(event) => setVariableName(variable.id, event.currentTarget)}
                  />
                </td>
                <td>
                  <select
                    value={variable.type}
                    data-variable-type={variable.id}
                    aria-label={`${label('events.variableType')}: ${variable.name}`}
                    onchange={(event) => setVariableType(variable.id, event.currentTarget)}
                  >
                    <option value="number">{label('events.variableNumber')}</option>
                    <option value="text">{label('events.variableText')}</option>
                    <option value="boolean">{label('events.variableBoolean')}</option>
                  </select>
                </td>
                <td>
                  {#if variable.type === 'boolean'}
                    <label class="checkbox-row">
                      <input
                        type="checkbox"
                        checked={variable.initial === true}
                        data-variable-initial={variable.id}
                        onchange={(event) =>
                          setVariableInitial(variable.id, event.currentTarget.checked)}
                      />
                      <span>{m['editor.booleanOn']}/{m['editor.booleanOff']}</span>
                    </label>
                  {:else if variable.type === 'number'}
                    <input
                      type="number"
                      step="any"
                      value={variable.initial}
                      data-variable-initial={variable.id}
                      aria-label={`${label('events.variableInitial')}: ${variable.name}`}
                      onchange={(event) =>
                        setVariableInitialFromInput(
                          variable.id,
                          variable.type,
                          event.currentTarget,
                        )}
                    />
                  {:else}
                    <input
                      type="text"
                      maxlength="200"
                      value={String(variable.initial)}
                      data-variable-initial={variable.id}
                      aria-label={`${label('events.variableInitial')}: ${variable.name}`}
                      onchange={(event) =>
                        setVariableInitialFromInput(
                          variable.id,
                          variable.type,
                          event.currentTarget,
                        )}
                    />
                  {/if}
                </td>
                <td class="row-actions">
                  <button
                    type="button"
                    class="icon danger"
                    title={label('events.removeVariable')}
                    aria-label={`${label('events.removeVariable')}: ${variable.name}`}
                    onclick={() => removeVariableAction(variable.id)}
                  >
                    <Icon name="trash" size={13} />
                  </button>
                </td>
              </tr>
            {/each}
          </tbody>
        </table>
      </div>
    {/if}
  </section>

  {#if sheet.events.length === 0}
    <div class="empty">
      <span class="empty-icon" aria-hidden="true"><Icon name="events" size={28} /></span>
      <h4>{label('events.emptyTitle')}</h4>
      <p>{label('events.emptyBody')}</p>
      <button type="button" class="action accent" onclick={addNewEvent}>
        <Icon name="plus" size={14} />
        <span>{label('events.addEvent')}</span>
      </button>
    </div>
  {:else}
    <ol class="event-list" aria-label={label('events.title')}>
      {#each sheet.events as event, index (event.id)}
        <li
          class="event-card"
          class:disabled={!event.enabled}
          data-event-id={event.id}
          tabindex="-1"
          aria-labelledby={`event-title-${event.id}`}
        >
          <header class="event-head">
            <label class="event-enabled">
              <input
                type="checkbox"
                checked={event.enabled}
                data-event-enabled={event.id}
                onchange={(changeEvent) =>
                  setEventEnabled(event.id, changeEvent.currentTarget.checked)}
              />
              <span class="sr-only">{label('events.enabled')}</span>
            </label>

            <strong id={`event-title-${event.id}`}>
              {label('events.event')}
              {index + 1}
            </strong>

            {#if !event.enabled}
              <span class="badge">{label('events.disabled')}</span>
            {/if}

            {#if eventErrorCount(event.id) > 0}
              <span class="badge error" title={eventErrorText(event.id)}>
                {label('events.incomplete')}
              </span>
            {/if}

            <label class="event-comment">
              <span class="sr-only">{label('events.comment')}</span>
              <input
                type="text"
                maxlength="500"
                placeholder={label('events.commentPlaceholder')}
                data-event-comment={event.id}
                value={event.comment}
                onchange={(changeEvent) => setEventComment(event.id, changeEvent.currentTarget)}
              />
            </label>

            <span class="event-actions">
              <button
                type="button"
                class="icon"
                title={label('events.moveUp')}
                aria-label={`${label('events.moveUp')}: ${index + 1}`}
                disabled={index === 0}
                data-action="event-up"
                onclick={() => moveEventAction(event.id, -1)}
              >
                <Icon name="chevronDown" size={13} strokeWidth={2} />
              </button>
              <button
                type="button"
                class="icon"
                title={label('events.moveDown')}
                aria-label={`${label('events.moveDown')}: ${index + 1}`}
                disabled={index === sheet.events.length - 1}
                data-action="event-down"
                onclick={() => moveEventAction(event.id, 1)}
              >
                <Icon name="chevronDown" size={13} strokeWidth={2} />
              </button>
              <button
                type="button"
                class="icon danger"
                title={label('events.removeEvent')}
                aria-label={`${label('events.removeEvent')}: ${index + 1}`}
                data-action="remove-event"
                onclick={() => removeEventAction(event.id)}
              >
                <Icon name="trash" size={13} />
              </button>
            </span>
          </header>

          {#if eventIssues(event.id).length > 0}
            <ul class="issues">
              {#each eventIssues(event.id) as issue, index (index)}
                <li class:error={issue.severity === 'error'}>
                  <Icon name="warning" size={12} />
                  <span>{issueText(issue)}</span>
                </li>
              {/each}
            </ul>
          {/if}

          <div class="event-body">
            <section class="event-column conditions" aria-labelledby={`conditions-${event.id}`}>
              <header>
                <h4 id={`conditions-${event.id}`}>{label('events.conditions')}</h4>
                <button
                  type="button"
                  class="action subtle"
                  data-action="add-condition"
                  onclick={(clickEvent) =>
                    openPicker(clickEvent.currentTarget, event.id, 'condition')}
                >
                  <Icon name="plus" size={12} />
                  <span>{label('events.addCondition')}</span>
                </button>
              </header>

              {#if event.conditions.length === 0}
                <p class="column-empty">{label('events.noConditions')}</p>
              {:else}
                <div class="block-stack">
                  {#each event.conditions as block (block.id)}
                    {@render blockCard(event, block, 'condition')}
                  {/each}
                </div>
              {/if}
            </section>

            <section class="event-column actions" aria-labelledby={`actions-${event.id}`}>
              <header>
                <h4 id={`actions-${event.id}`}>{label('events.actions')}</h4>
                <button
                  type="button"
                  class="action subtle"
                  data-action="add-action"
                  onclick={(clickEvent) => openPicker(clickEvent.currentTarget, event.id, 'action')}
                >
                  <Icon name="plus" size={12} />
                  <span>{label('events.addAction')}</span>
                </button>
              </header>

              {#if event.actions.length === 0}
                <p class="column-empty">{label('events.noActions')}</p>
              {:else}
                <div class="block-stack">
                  {#each event.actions as block (block.id)}
                    {@render blockCard(event, block, 'action')}
                  {/each}
                </div>
              {/if}
            </section>
          </div>
        </li>
      {/each}
    </ol>
  {/if}

  {#if picker}
    <div class="picker-backdrop" role="presentation">
      <div
        class="picker"
        role="dialog"
        aria-modal="true"
        aria-labelledby="block-picker-title"
        tabindex="-1"
        bind:this={pickerPanel}
        onkeydown={handlePickerKeyDown}
      >
        <header class="picker-head">
          <div>
            <h4 id="block-picker-title">
              {picker.role === 'condition'
                ? label('events.pickCondition')
                : label('events.pickAction')}
            </h4>
            <p>{label('events.pickHint')}</p>
          </div>
          <button
            type="button"
            class="icon"
            title={label('events.pickerClose')}
            aria-label={label('events.pickerClose')}
            onclick={closePicker}
          >
            <Icon name="close" size={14} />
          </button>
        </header>

        {#if picker.role === 'condition'}
          {@render pickerGroup(label('events.trigger'), triggerBlocks)}
          {@render pickerGroup(label('events.conditions'), nonTriggerConditions)}
        {:else}
          {@render pickerGroup(label('events.actions'), actionBlocks)}
        {/if}
      </div>
    </div>
  {/if}
</div>

{#snippet pickerGroup(title: string, blocks: readonly BlockDefinition[])}
  <fieldset class="picker-group">
    <legend>{title}</legend>
    <div class="picker-grid">
      {#each blockOptions(blocks) as definition (definition.type)}
        <button
          type="button"
          class="picker-option"
          data-block-type={definition.type}
          onclick={() => chooseBlock(definition)}
        >
          <strong>{label(definition.labelKey)}</strong>
          <span>{label(definition.descriptionKey)}</span>
        </button>
      {/each}
    </div>
  </fieldset>
{/snippet}

{#snippet blockCard(event: EventRecord, block: EventBlockRecord, role: 'condition' | 'action')}
  {@const definition = definitionFor(block)}
  {@const blockIssueList = blockIssues(block.id)}
  <article
    class="block-card"
    class:trigger={definition?.trigger}
    class:unknown={!definition}
    data-block-id={block.id}
    data-block-type={block.type}
    tabindex="-1"
    aria-labelledby={`block-title-${block.id}`}
  >
    <header class="block-head">
      <span class="block-kind" aria-hidden="true">
        <Icon
          name={definition?.trigger ? 'play' : role === 'condition' ? 'sliders' : 'spark'}
          size={12}
        />
      </span>
      <strong id={`block-title-${block.id}`}>{blockTitle(block)}</strong>
      {#if definition?.trigger}
        <span class="badge trigger">{label('events.trigger')}</span>
      {/if}
      <span class="block-actions">
        <button
          type="button"
          class="icon"
          title={label('events.moveUp')}
          aria-label={`${label('events.moveUp')}: ${blockTitle(block)}`}
          data-action="block-up"
          onclick={() => moveBlockAction(event.id, block.id, -1)}
        >
          <Icon name="chevronDown" size={11} strokeWidth={2} />
        </button>
        <button
          type="button"
          class="icon"
          title={label('events.moveDown')}
          aria-label={`${label('events.moveDown')}: ${blockTitle(block)}`}
          data-action="block-down"
          onclick={() => moveBlockAction(event.id, block.id, 1)}
        >
          <Icon name="chevronDown" size={11} strokeWidth={2} />
        </button>
        <button
          type="button"
          class="icon danger"
          title={label('events.removeBlock')}
          aria-label={`${label('events.removeBlock')}: ${blockTitle(block)}`}
          data-action="remove-block"
          onclick={() => removeBlockAction(event.id, block.id)}
        >
          <Icon name="trash" size={11} />
        </button>
      </span>
    </header>

    {#if !definition}
      <p class="block-warning">{label('events.issue.unknownBlock')}</p>
    {:else if definition.params.length > 0}
      <div class="param-grid">
        {#each definition.params as descriptor (descriptor.key)}
          <label class="param" class:wide={descriptor.type === 'text'}>
            <span>{label(descriptor.labelKey)}</span>

            {#if descriptor.type === 'number'}
              <input
                type="number"
                min={descriptor.min}
                max={descriptor.max}
                step={descriptor.step ?? 'any'}
                data-param={descriptor.key}
                value={block.params[descriptor.key] ?? descriptor.default}
                onchange={(changeEvent) =>
                  setNumberParam(event.id, block, descriptor, changeEvent.currentTarget)}
              />
            {:else if descriptor.type === 'boolean'}
              <span class="checkbox-row">
                <input
                  type="checkbox"
                  checked={block.params[descriptor.key] === true}
                  data-param={descriptor.key}
                  onchange={(changeEvent) =>
                    setParam(event.id, block, descriptor.key, changeEvent.currentTarget.checked)}
                />
                <span>{m['editor.booleanOn']}</span>
              </span>
            {:else if descriptor.type === 'enum'}
              <select
                value={String(block.params[descriptor.key] ?? descriptor.default)}
                data-param={descriptor.key}
                onchange={(changeEvent) =>
                  setParam(event.id, block, descriptor.key, changeEvent.currentTarget.value)}
              >
                {#each descriptor.options ?? [] as option (option.value)}
                  <option value={option.value}>{label(option.labelKey)}</option>
                {/each}
              </select>
            {:else if descriptor.type === 'object'}
              <select
                value={String(block.params[descriptor.key] ?? '')}
                data-param={descriptor.key}
                onchange={(changeEvent) =>
                  setParam(event.id, block, descriptor.key, changeEvent.currentTarget.value)}
              >
                {#if doc.project.objects.length === 0}
                  <option value="">{label('events.noObjectOptions')}</option>
                {:else}
                  <option value="">{label('events.selectObject')}</option>
                  {#each doc.project.objects as objectId (objectId)}
                    {@const object = doc.objects[objectId]}
                    <option value={objectId}>{object?.name ?? objectId}</option>
                  {/each}
                {/if}
              </select>
            {:else if descriptor.type === 'variable'}
              <select
                value={String(block.params[descriptor.key] ?? '')}
                data-param={descriptor.key}
                onchange={(changeEvent) =>
                  setParam(event.id, block, descriptor.key, changeEvent.currentTarget.value)}
              >
                {#if sheet.variables.length === 0}
                  <option value="">{label('events.noVariableOptions')}</option>
                {:else}
                  <option value="">{label('events.selectVariable')}</option>
                  {#each sheet.variables as variable (variable.id)}
                    <option value={variable.id}>{variable.name}</option>
                  {/each}
                {/if}
              </select>
            {:else}
              <input
                type="text"
                maxlength={descriptor.maxLength}
                data-param={descriptor.key}
                value={String(block.params[descriptor.key] ?? descriptor.default)}
                onchange={(changeEvent) =>
                  setTextParam(event.id, block, descriptor, changeEvent.currentTarget)}
              />
            {/if}
          </label>
        {/each}
      </div>
    {/if}

    {#if blockIssueList.length > 0}
      <ul class="issues">
        {#each blockIssueList as issue, index (index)}
          <li class:error={issue.severity === 'error'}>
            <Icon name="warning" size={11} />
            <span>{issueText(issue)}</span>
          </li>
        {/each}
      </ul>
    {/if}
  </article>
{/snippet}

<style>
  .event-sheet {
    position: relative;
    display: flex;
    flex: 1;
    flex-direction: column;
    gap: 14px;
    min-height: 0;
    padding: 16px;
    overflow: auto;
    background: var(--bg);
  }

  .sheet-header {
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto auto;
    gap: 12px 18px;
    align-items: end;
    padding: 14px;
    border: 1px solid var(--border);
    border-radius: var(--radius);
    background: var(--surface);
  }

  .sheet-identity {
    display: flex;
    gap: 10px;
    align-items: flex-start;
    min-width: 0;
  }

  .sheet-icon {
    display: grid;
    place-items: center;
    width: 32px;
    height: 32px;
    border: 1px solid var(--accent-border);
    border-radius: var(--radius-sm);
    background: var(--accent-soft);
    color: var(--accent);
  }

  h3,
  h4,
  p {
    margin: 0;
  }

  h3 {
    font-size: 1rem;
    color: var(--fg-strong);
  }

  .sheet-identity p,
  .variables-head p,
  .picker-head p {
    margin-top: 2px;
    color: var(--muted-2);
    font-size: 0.75rem;
  }

  .sheet-meta {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
    align-items: center;
    font-family: var(--font-mono);
    font-size: 0.68rem;
    color: var(--muted-2);
  }

  .sheet-meta > span {
    padding: 3px 7px;
    border: 1px solid var(--border);
    border-radius: 999px;
    background: var(--surface-2);
  }

  .sheet-meta .validation.has-errors {
    border-color: var(--danger);
    color: var(--danger);
  }

  .sheet-name {
    display: flex;
    flex-direction: column;
    gap: 4px;
    font-size: 0.7rem;
    color: var(--muted-2);
  }

  input,
  select {
    min-height: 30px;
    padding: 5px 7px;
    border: 1px solid var(--border);
    border-radius: var(--radius-sm);
    background: var(--surface-2);
    color: var(--fg);
    font: inherit;
  }

  input:focus-visible,
  select:focus-visible,
  button:focus-visible {
    outline: 2px solid var(--focus);
    outline-offset: 1px;
  }

  .action {
    display: inline-flex;
    gap: 5px;
    align-items: center;
    justify-content: center;
    min-height: 30px;
    padding: 5px 10px;
    border: 1px solid var(--border-strong);
    border-radius: var(--radius-sm);
    background: var(--surface-2);
    color: var(--fg);
    font: inherit;
    font-size: 0.72rem;
    cursor: pointer;
  }

  .action:hover {
    border-color: var(--accent-border);
    background: var(--surface-3);
  }

  .action.accent {
    border-color: var(--accent-border);
    background: var(--accent-soft);
    color: var(--accent-strong);
  }

  .action.subtle {
    min-height: 26px;
    padding: 3px 7px;
    font-size: 0.68rem;
  }

  .icon {
    display: inline-grid;
    place-items: center;
    width: 26px;
    height: 26px;
    padding: 0;
    border: 1px solid transparent;
    border-radius: var(--radius-sm);
    background: transparent;
    color: var(--muted);
    cursor: pointer;
  }

  .icon:hover:not(:disabled) {
    border-color: var(--border);
    background: var(--surface-3);
    color: var(--fg);
  }

  .icon.danger:hover:not(:disabled) {
    border-color: var(--danger);
    color: var(--danger);
  }

  .icon:disabled {
    opacity: 0.35;
    cursor: not-allowed;
  }

  .icon:first-child :global(svg),
  .event-actions .icon:first-child :global(svg) {
    transform: rotate(180deg);
  }

  button:disabled {
    cursor: not-allowed;
    opacity: 0.45;
  }

  .variables {
    padding: 12px 14px;
    border: 1px solid var(--border);
    border-radius: var(--radius);
    background: var(--surface);
  }

  .variables-head {
    display: flex;
    gap: 12px;
    align-items: start;
    justify-content: space-between;
  }

  .variables h4 {
    font-size: 0.82rem;
    color: var(--fg-strong);
  }

  .muted,
  .column-empty {
    padding: 10px 2px 2px;
    color: var(--muted-2);
    font-size: 0.75rem;
  }

  .variable-table-wrap {
    margin-top: 10px;
    overflow-x: auto;
  }

  .variable-table {
    width: 100%;
    border-collapse: collapse;
    font-size: 0.75rem;
  }

  .variable-table th {
    padding: 4px 6px;
    color: var(--muted-2);
    font-size: 0.65rem;
    font-weight: 600;
    text-align: left;
    text-transform: uppercase;
    letter-spacing: 0.05em;
  }

  .variable-table td {
    padding: 4px 6px;
    border-top: 1px solid var(--border);
  }

  .variable-table input,
  .variable-table select {
    width: 100%;
    min-height: 28px;
  }

  .row-actions {
    width: 34px;
    text-align: right;
  }

  .checkbox-row {
    display: inline-flex;
    gap: 6px;
    align-items: center;
    min-height: 28px;
    color: var(--muted);
    font-size: 0.72rem;
  }

  .checkbox-row input {
    width: 16px;
    min-height: 16px;
    accent-color: var(--accent);
  }

  .empty {
    display: flex;
    flex-direction: column;
    gap: 8px;
    align-items: center;
    justify-content: center;
    min-height: 220px;
    padding: 24px;
    border: 1px dashed var(--border-strong);
    border-radius: var(--radius);
    background: var(--surface);
    text-align: center;
  }

  .empty-icon {
    color: var(--accent);
  }

  .empty h4 {
    color: var(--fg-strong);
    font-size: 0.95rem;
  }

  .empty p {
    max-width: 46ch;
    color: var(--muted-2);
    font-size: 0.78rem;
  }

  .event-list {
    display: flex;
    flex-direction: column;
    gap: 12px;
    margin: 0;
    padding: 0;
    list-style: none;
  }

  .event-card {
    border: 1px solid var(--border);
    border-radius: var(--radius);
    background: var(--surface);
    overflow: hidden;
  }

  .event-card:focus-visible {
    outline: 2px solid var(--focus);
    outline-offset: 2px;
  }

  .event-card.disabled {
    opacity: 0.65;
  }

  .event-head {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    align-items: center;
    padding: 8px 10px;
    border-bottom: 1px solid var(--border);
    background: var(--surface-2);
  }

  .event-enabled input {
    width: 16px;
    min-height: 16px;
    accent-color: var(--accent);
  }

  .event-head strong {
    color: var(--fg-strong);
    font-size: 0.8rem;
  }

  .event-comment {
    flex: 1 1 180px;
    min-width: 120px;
  }

  .event-comment input {
    width: 100%;
    min-height: 28px;
  }

  .event-actions {
    display: flex;
    gap: 2px;
  }

  .badge {
    padding: 2px 6px;
    border: 1px solid var(--border-strong);
    border-radius: 999px;
    color: var(--muted-2);
    font-family: var(--font-mono);
    font-size: 0.62rem;
  }

  .badge.error {
    border-color: var(--danger);
    color: var(--danger);
  }

  .badge.trigger {
    border-color: var(--accent-border);
    color: var(--accent);
    text-transform: uppercase;
    letter-spacing: 0.05em;
  }

  .event-body {
    display: grid;
    grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
    gap: 0;
  }

  .event-column {
    min-width: 0;
    padding: 10px;
  }

  .event-column + .event-column {
    border-left: 1px solid var(--border);
    background: color-mix(in srgb, var(--surface-2) 35%, transparent);
  }

  .event-column header {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
    align-items: center;
    justify-content: space-between;
    margin-bottom: 8px;
  }

  .event-column h4 {
    color: var(--muted);
    font-size: 0.68rem;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.06em;
  }

  .block-stack {
    display: flex;
    flex-direction: column;
    gap: 8px;
  }

  .block-card {
    padding: 8px;
    border: 1px solid var(--border);
    border-left: 3px solid var(--border-strong);
    border-radius: var(--radius-sm);
    background: var(--surface-2);
  }

  .block-card.trigger {
    border-left-color: var(--accent);
    background: var(--accent-soft);
  }

  .block-card.unknown {
    border-left-color: var(--danger);
  }

  .block-card:focus-visible {
    outline: 2px solid var(--focus);
    outline-offset: 1px;
  }

  .block-head {
    display: flex;
    gap: 6px;
    align-items: center;
  }

  .block-kind {
    display: grid;
    place-items: center;
    width: 22px;
    height: 22px;
    border: 1px solid var(--border);
    border-radius: 5px;
    color: var(--accent);
  }

  .block-head strong {
    min-width: 0;
    overflow: hidden;
    color: var(--fg);
    font-size: 0.76rem;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .block-actions {
    display: flex;
    gap: 0;
    margin-left: auto;
  }

  .block-actions .icon {
    width: 22px;
    height: 22px;
  }

  .param-grid {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(92px, 1fr));
    gap: 7px;
    margin-top: 8px;
  }

  .param {
    display: flex;
    flex-direction: column;
    gap: 3px;
    min-width: 0;
    color: var(--muted-2);
    font-size: 0.64rem;
  }

  .param.wide {
    grid-column: span 2;
  }

  .param input,
  .param select {
    width: 100%;
    min-height: 27px;
    font-size: 0.72rem;
  }

  .issues {
    display: flex;
    flex-direction: column;
    gap: 3px;
    margin: 7px 0 0;
    padding: 6px 7px;
    border-radius: var(--radius-sm);
    background: color-mix(in srgb, var(--warning) 8%, transparent);
    color: var(--warning);
    font-size: 0.68rem;
    list-style: none;
  }

  .issues li {
    display: flex;
    gap: 5px;
    align-items: flex-start;
  }

  .issues li.error {
    color: var(--danger);
  }

  .block-warning {
    margin-top: 6px;
    color: var(--danger);
    font-size: 0.7rem;
  }

  .picker-backdrop {
    position: fixed;
    z-index: 30;
    inset: 0;
    display: grid;
    place-items: center;
    padding: 20px;
    background: rgb(0 0 0 / 55%);
  }

  .picker {
    width: min(860px, 100%);
    max-height: min(720px, 86vh);
    padding: 14px;
    border: 1px solid var(--border-strong);
    border-radius: var(--radius-lg);
    background: var(--surface);
    box-shadow: var(--shadow-lg);
    overflow: auto;
  }

  .picker-head {
    display: flex;
    gap: 12px;
    align-items: start;
    justify-content: space-between;
    margin-bottom: 10px;
  }

  .picker-head h4 {
    color: var(--fg-strong);
    font-size: 0.95rem;
  }

  .picker-group {
    margin: 10px 0 0;
    padding: 8px;
    border: 1px solid var(--border);
    border-radius: var(--radius-sm);
  }

  .picker-group legend {
    padding: 0 4px;
    color: var(--muted);
    font-size: 0.68rem;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.06em;
  }

  .picker-grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(220px, 1fr));
    gap: 6px;
  }

  .picker-option {
    display: flex;
    flex-direction: column;
    gap: 2px;
    padding: 8px;
    border: 1px solid var(--border);
    border-radius: var(--radius-sm);
    background: var(--surface-2);
    color: var(--fg);
    text-align: left;
    cursor: pointer;
  }

  .picker-option:hover,
  .picker-option:focus-visible {
    border-color: var(--accent-border);
    background: var(--surface-3);
  }

  .picker-option strong {
    font-size: 0.76rem;
  }

  .picker-option span {
    color: var(--muted-2);
    font-size: 0.68rem;
    line-height: 1.35;
  }

  @media (max-width: 1000px) {
    .sheet-header {
      grid-template-columns: minmax(0, 1fr) auto;
    }

    .sheet-identity {
      grid-column: 1 / -1;
    }

    .event-body {
      grid-template-columns: 1fr;
    }

    .event-column + .event-column {
      border-top: 1px solid var(--border);
      border-left: 0;
    }
  }

  @media (max-width: 560px) {
    .event-sheet {
      padding: 10px;
    }

    .sheet-header {
      grid-template-columns: 1fr;
    }

    .param.wide {
      grid-column: auto;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .action,
    .picker-option {
      transition: none;
    }
  }
</style>
