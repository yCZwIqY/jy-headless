/*
 * Compile-time proof that BooleanInputProps is a discriminated union.
 *
 * Nothing here renders and nothing here runs. Every `@ts-expect-error` below
 * is an assertion: if the union ever loosens back into one flat interface,
 * the error it expects disappears and `pnpm typecheck` fails on the unused
 * directive. That is the whole mechanism -- a `@ts-expect-error` over a line
 * that compiles is itself an error.
 *
 * Why it lives in src/stories: tsconfig.stories.json includes src/stories/**
 * with no excludes, and the root tsconfig excludes the same directory, so
 * `pnpm typecheck` covers this file and `rollup -c` never emits it into dist.
 * The name deliberately avoids `.stories.` and `.test.` so neither Storybook's
 * glob nor jest's testMatch picks it up.
 */
import { BooleanInput } from '../Input';
import type {
  BooleanInputCheckboxProps,
  BooleanInputProps,
  BooleanInputSwitchProps,
} from '../Input';

/* The union is exactly the two branches, in both directions. */
const asUnionFromCheckbox: BooleanInputProps = { variant: 'checkbox' } as BooleanInputCheckboxProps;
const asUnionFromSwitch: BooleanInputProps = { variant: 'switch' } as BooleanInputSwitchProps;
void asUnionFromCheckbox;
void asUnionFromSwitch;

/* ------------------------------------------------------------------ */
/* Legal: a checkbox using checkbox props.                             */
/* ------------------------------------------------------------------ */

export const LegalCheckbox = () => (
  <>
    <BooleanInput label='약관' />
    <BooleanInput variant='checkbox' label='약관' className='c' />
    <BooleanInput variant='checkbox' checkboxInput={<span />} />
    <BooleanInput variant='checkbox' checkboxInput={({ checked }) => <span>{String(checked)}</span>} />
  </>
);

/* ------------------------------------------------------------------ */
/* Legal: a switch using all nine switch props.                        */
/* ------------------------------------------------------------------ */

export const LegalSwitch = () => (
  <BooleanInput
    variant='switch'
    label='알림'
    switchWidth={52}
    switchHeight={32}
    thumbSize={28}
    switchActiveColor='#5f5f5f'
    switchInactiveColor='#c3c3c3'
    switchThumbColor='#ffffff'
    switchThumb={<span />}
    trackClassName='t'
    thumbClassName='th'
  />
);

/* ------------------------------------------------------------------ */
/* Illegal: switch-only props on an explicit checkbox.                 */
/* ------------------------------------------------------------------ */

export const CheckboxRejectsSwitchGeometry = () => (
  // @ts-expect-error switchWidth is switch-only
  <BooleanInput variant='checkbox' switchWidth={50} />
);

export const CheckboxRejectsSwitchHeight = () => (
  // @ts-expect-error switchHeight is switch-only
  <BooleanInput variant='checkbox' switchHeight={32} />
);

export const CheckboxRejectsThumbSize = () => (
  // @ts-expect-error thumbSize is switch-only
  <BooleanInput variant='checkbox' thumbSize={28} />
);

export const CheckboxRejectsSwitchActiveColor = () => (
  // @ts-expect-error switchActiveColor is switch-only
  <BooleanInput variant='checkbox' switchActiveColor='#000' />
);

export const CheckboxRejectsSwitchInactiveColor = () => (
  // @ts-expect-error switchInactiveColor is switch-only
  <BooleanInput variant='checkbox' switchInactiveColor='#000' />
);

export const CheckboxRejectsSwitchThumbColor = () => (
  // @ts-expect-error switchThumbColor is switch-only
  <BooleanInput variant='checkbox' switchThumbColor='#000' />
);

export const CheckboxRejectsSwitchThumb = () => (
  // @ts-expect-error switchThumb is switch-only
  <BooleanInput variant='checkbox' switchThumb={<span />} />
);

export const CheckboxRejectsTrackClassName = () => (
  // @ts-expect-error trackClassName is switch-only
  <BooleanInput variant='checkbox' trackClassName='x' />
);

export const CheckboxRejectsThumbClassName = () => (
  // @ts-expect-error thumbClassName is switch-only
  <BooleanInput variant='checkbox' thumbClassName='x' />
);

/*
 * The combination from the bug report, with every switch prop at once. One
 * element, so one expected error.
 */
export const CheckboxRejectsAllSwitchPropsAtOnce = () => (
  <BooleanInput
    variant='checkbox'
    // @ts-expect-error none of the switch props exist on a checkbox
    switchWidth={50}
    switchHeight={32}
    thumbSize={28}
    switchActiveColor='#000'
    switchInactiveColor='#111'
    switchThumbColor='#fff'
    switchThumb={<span />}
    trackClassName='x'
    thumbClassName='y'
  />
);

/* ------------------------------------------------------------------ */
/* Illegal: switch-only props with variant omitted.                    */
/*                                                                     */
/* variant defaults to 'checkbox', modelled as `variant?: 'checkbox'`, */
/* so leaving it out must be rejected the same way writing it out is.  */
/* ------------------------------------------------------------------ */

export const DefaultVariantRejectsTrackClassName = () => (
  // @ts-expect-error variant defaults to checkbox, so trackClassName is still switch-only
  <BooleanInput trackClassName='x' />
);

export const DefaultVariantRejectsSwitchWidth = () => (
  // @ts-expect-error variant defaults to checkbox, so switchWidth is still switch-only
  <BooleanInput switchWidth={50} />
);

/* ------------------------------------------------------------------ */
/* Illegal: checkbox-only props on a switch.                           */
/* ------------------------------------------------------------------ */

export const SwitchRejectsCheckboxInput = () => (
  // @ts-expect-error checkboxInput is checkbox-only
  <BooleanInput variant='switch' checkboxInput={<span />} />
);

/* ------------------------------------------------------------------ */
/* Illegal: variant outside the two the component renders.             */
/* ------------------------------------------------------------------ */

export const RejectsUnknownVariant = () => (
  // @ts-expect-error 'toggle' is not a variant
  <BooleanInput variant='toggle' />
);

/* ------------------------------------------------------------------ */
/* The same rules hold on the plain props type, not just in JSX.       */
/* ------------------------------------------------------------------ */

// @ts-expect-error switch props are not reachable through the checkbox branch
const illegalCheckboxProps: BooleanInputProps = { variant: 'checkbox', trackClassName: 'x' };
void illegalCheckboxProps;

// @ts-expect-error checkboxInput is not reachable through the switch branch
const illegalSwitchProps: BooleanInputProps = { variant: 'switch', checkboxInput: null };
void illegalSwitchProps;
