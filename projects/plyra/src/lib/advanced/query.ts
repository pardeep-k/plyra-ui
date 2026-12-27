import {
  ChangeDetectionStrategy,
  Component,
  ViewEncapsulation,
  computed,
  forwardRef,
  input,
  model,
} from '@angular/core';
import { PlIcon } from '../core/icons';
import { PlOption } from '../forms/choices';

export interface PlQueryField {
  key: string;
  label: string;
  type: 'text' | 'number' | 'date' | 'choice' | 'boolean';
  options?: PlOption[];
}
export type PlOperator =
  | 'is'
  | 'isNot'
  | 'contains'
  | 'startsWith'
  | 'gt'
  | 'lt'
  | 'before'
  | 'after'
  | 'empty'
  | 'notEmpty';
export interface PlRule {
  field: string;
  operator: PlOperator;
  value: string;
}
export interface PlRuleGroup {
  match: 'all' | 'any';
  rules: (PlRule | PlRuleGroup)[];
}
const TEXT: Record<PlOperator, string> = {
  is: 'is',
  isNot: 'is not',
  contains: 'contains',
  startsWith: 'starts with',
  gt: 'is more than',
  lt: 'is less than',
  before: 'is before',
  after: 'is after',
  empty: 'is empty',
  notEmpty: 'is not empty',
};
const BY_TYPE: Record<PlQueryField['type'], PlOperator[]> = {
  text: ['contains', 'is', 'isNot', 'startsWith', 'empty', 'notEmpty'],
  number: ['is', 'isNot', 'gt', 'lt', 'empty', 'notEmpty'],
  date: ['is', 'before', 'after', 'empty', 'notEmpty'],
  choice: ['is', 'isNot', 'empty', 'notEmpty'],
  boolean: ['is'],
};
export const plIsGroup = (rule: PlRule | PlRuleGroup): rule is PlRuleGroup => 'rules' in rule;

/** Whether a row passes the rules. Rules without a value are ignored, so a half-written rule hides nothing. */
export function plMatchesRules(row: Record<string, unknown>, group: PlRuleGroup): boolean {
  const checks = group.rules
    .filter(
      (rule) =>
        plIsGroup(rule) ||
        rule.value !== '' ||
        rule.operator === 'empty' ||
        rule.operator === 'notEmpty',
    )
    .map((rule) => (plIsGroup(rule) ? plMatchesRules(row, rule) : test(row[rule.field], rule)));
  return !checks.length || (group.match === 'all' ? checks.every(Boolean) : checks.some(Boolean));
}
function test(raw: unknown, { operator, value }: PlRule): boolean {
  const blank = raw === null || raw === undefined || raw === '';
  const [a, b] = [String(raw ?? '').toLowerCase(), value.toLowerCase()];
  const numeric = typeof raw === 'number';
  switch (operator) {
    case 'empty':
      return blank;
    case 'notEmpty':
      return !blank;
    case 'is':
      return numeric ? raw === Number(value) : a === b;
    case 'isNot':
      return numeric ? raw !== Number(value) : a !== b;
    case 'contains':
      return a.includes(b);
    case 'startsWith':
      return a.startsWith(b);
    case 'gt':
      return !blank && Number(raw) > Number(value);
    case 'lt':
      return !blank && Number(raw) < Number(value);
    case 'after':
      return !blank && a > b;
    case 'before':
      return !blank && a < b;
  }
}

/** One condition: field, comparison and value. */
@Component({
  selector: 'pl-rule-row',
  imports: [PlIcon],
  template: `<div class="pl-rule" role="group" [attr.aria-label]="'Condition ' + position()">
    <select
      class="pl-input"
      data-size="sm"
      aria-label="Field"
      (change)="setField($any($event.target).value)"
    >
      @for (field of fields(); track field.key) {
        <option [value]="field.key" [selected]="field.key === rule().field">
          {{ field.label }}
        </option>
      }
    </select>
    <select
      class="pl-input"
      data-size="sm"
      aria-label="Comparison"
      (change)="patch({ operator: $any($event.target).value })"
    >
      @for (operator of operators(); track operator) {
        <option [value]="operator" [selected]="operator === rule().operator">
          {{ text[operator] }}
        </option>
      }
    </select>
    @if (rule().operator !== 'empty' && rule().operator !== 'notEmpty') {
      @if (choices(); as options) {
        <select
          class="pl-input"
          data-size="sm"
          aria-label="Value"
          (change)="patch({ value: $any($event.target).value })"
        >
          <option value="" [selected]="!rule().value">Choose…</option>
          @for (option of options; track option.value) {
            <option [value]="option.value" [selected]="option.value === rule().value">
              {{ option.label }}
            </option>
          }
        </select>
      } @else {
        <input
          class="pl-input"
          data-size="sm"
          aria-label="Value"
          [type]="field().type"
          [value]="rule().value"
          (input)="patch({ value: $any($event.target).value })"
        />
      }
    }
    <button
      type="button"
      class="pl-button pl-icon-button"
      data-variant="ghost"
      data-size="sm"
      [attr.aria-label]="'Remove condition ' + position()"
      (click)="rule.set(null!)"
    >
      <pl-icon name="close" />
    </button>
  </div>`,
  host: { class: 'pl-block' },
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
})
export class PlRuleRow {
  readonly fields = input.required<PlQueryField[]>();
  /** Set to null when the person removes it. */
  readonly rule = model.required<PlRule>();
  readonly position = input(1);
  protected readonly text = TEXT;
  protected readonly field = computed(
    () => this.fields().find((f) => f.key === this.rule().field) ?? this.fields()[0],
  );
  protected readonly operators = computed(() => BY_TYPE[this.field().type]);
  protected readonly choices = computed(() =>
    this.field().type === 'boolean'
      ? [
          { value: 'true', label: 'Yes' },
          { value: 'false', label: 'No' },
        ]
      : this.field().type === 'choice'
        ? (this.field().options ?? [])
        : null,
  );
  protected setField(key: string): void {
    const type = this.fields().find((f) => f.key === key)!.type;
    this.rule.set({ field: key, operator: BY_TYPE[type][0], value: '' });
  }
  protected patch(change: Partial<PlRule>): void {
    this.rule.update((rule) => ({ ...rule, ...change }));
  }
}
const newRule = (fields: PlQueryField[]): PlRule => ({
  field: fields[0].key,
  operator: BY_TYPE[fields[0].type][0],
  value: '',
});

/** A flat list of conditions that must all, or any, be true. */
@Component({
  selector: 'pl-filter-builder',
  imports: [PlRuleRow, PlIcon],
  template: `<fieldset class="pl-query">
    <legend>
      Show items where
      <select
        class="pl-input"
        data-size="sm"
        aria-label="Match"
        (change)="setMatch($any($event.target).value)"
      >
        <option value="all" [selected]="value().match === 'all'">all</option>
        <option value="any" [selected]="value().match === 'any'">any</option>
      </select>
      are true
    </legend>
    @for (rule of value().rules; track $index; let i = $index) {
      <pl-rule-row
        [fields]="fields()"
        [rule]="$any(rule)"
        [position]="i + 1"
        (ruleChange)="set(i, $event)"
      />
    }
    <div class="pl-query-actions">
      <button type="button" class="pl-button" data-variant="ghost" data-size="sm" (click)="add()">
        <pl-icon name="add" />Add condition
      </button>
      @if (value().rules.length) {
        <button
          type="button"
          class="pl-button"
          data-variant="ghost"
          data-size="sm"
          (click)="value.set({ match: value().match, rules: [] })"
        >
          Clear all
        </button>
      }
    </div>
  </fieldset>`,
  host: { class: 'pl-block' },
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
})
export class PlFilterBuilder {
  readonly fields = input.required<PlQueryField[]>();
  readonly value = model<PlRuleGroup>({ match: 'all', rules: [] });
  protected setMatch(match: 'all' | 'any'): void {
    this.value.update((group) => ({ ...group, match }));
  }
  protected add(): void {
    this.value.update((group) => ({ ...group, rules: [...group.rules, newRule(this.fields())] }));
  }
  protected set(index: number, rule: PlRule | null): void {
    this.value.update((group) => ({
      ...group,
      rules: rule
        ? group.rules.map((r, i) => (i === index ? rule : r))
        : group.rules.filter((_, i) => i !== index),
    }));
  }
}

/** Conditions in nested groups, for people who need "this and (that or that)". */
@Component({
  selector: 'pl-query-builder',
  imports: [PlRuleRow, PlIcon, forwardRef(() => PlQueryBuilder)],
  template: `<fieldset class="pl-query" [attr.data-depth]="depth()">
      <legend>
        {{ depth() ? 'Group' : 'Match' }}
        <select
          class="pl-input"
          data-size="sm"
          aria-label="Match"
          (change)="setMatch($any($event.target).value)"
        >
          <option value="all" [selected]="value().match === 'all'">all of</option>
          <option value="any" [selected]="value().match === 'any'">any of</option>
        </select>
      </legend>
      @for (rule of value().rules; track $index; let i = $index) {
        @if (isGroup(rule)) {
          <div class="pl-query-nested">
            <pl-query-builder
              [fields]="fields()"
              [value]="rule"
              [depth]="depth() + 1"
              [maxDepth]="maxDepth()"
              (valueChange)="set(i, $event)"
            /><button
              type="button"
              class="pl-button pl-icon-button"
              data-variant="ghost"
              data-size="sm"
              aria-label="Remove group"
              (click)="set(i, null)"
            >
              <pl-icon name="close" />
            </button>
          </div>
        } @else {
          <pl-rule-row
            [fields]="fields()"
            [rule]="rule"
            [position]="i + 1"
            (ruleChange)="set(i, $event)"
          />
        }
      }
      <div class="pl-query-actions">
        <button
          type="button"
          class="pl-button"
          data-variant="ghost"
          data-size="sm"
          (click)="add(false)"
        >
          <pl-icon name="add" />Add condition
        </button>
        @if (depth() < maxDepth()) {
          <button
            type="button"
            class="pl-button"
            data-variant="ghost"
            data-size="sm"
            (click)="add(true)"
          >
            <pl-icon name="add" />Add group
          </button>
        }
      </div>
    </fieldset>
    @if (!depth()) {
      <p class="pl-hint" role="status">{{ sentence() }}</p>
    }`,
  host: { class: 'pl-block' },
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
})
export class PlQueryBuilder {
  readonly fields = input.required<PlQueryField[]>();
  readonly value = model<PlRuleGroup>({ match: 'all', rules: [] });
  /** How deep groups can nest. */
  readonly maxDepth = input(2);
  /** Used by the component itself for nested groups. */
  readonly depth = input(0);
  protected readonly isGroup = plIsGroup;
  protected readonly sentence = computed(() => {
    const say = (group: PlRuleGroup): string =>
      group.rules
        .map((rule) => {
          if (plIsGroup(rule)) return rule.rules.length ? `(${say(rule)})` : '';
          const field = this.fields().find((f) => f.key === rule.field);
          const value = field?.options?.find((o) => o.value === rule.value)?.label ?? rule.value;
          return rule.operator === 'empty' || rule.operator === 'notEmpty'
            ? `${field?.label} ${TEXT[rule.operator]}`
            : value
              ? `${field?.label} ${TEXT[rule.operator]} ${value}`
              : '';
        })
        .filter(Boolean)
        .join(group.match === 'all' ? ' and ' : ' or ');
    return say(this.value()) || 'No conditions yet, so everything matches.';
  });
  protected setMatch(match: 'all' | 'any'): void {
    this.value.update((group) => ({ ...group, match }));
  }
  protected add(group: boolean): void {
    const rule = newRule(this.fields());
    this.value.update((value) => ({
      ...value,
      rules: [...value.rules, group ? { match: 'any', rules: [rule] } : rule],
    }));
  }
  protected set(index: number, rule: PlRule | PlRuleGroup | null): void {
    this.value.update((group) => ({
      ...group,
      rules: rule
        ? group.rules.map((r, i) => (i === index ? rule : r))
        : group.rules.filter((_, i) => i !== index),
    }));
  }
}
