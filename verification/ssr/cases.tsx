/**
 * One element per public export, shared by the server-render suite and the
 * hydration suite so both prove the same tree.
 *
 * Every case is a component, not a bare element, because the server renderer
 * and the hydrating client each build their own tree from the same source.
 * Controlled components get their state from `useState` here for the same
 * reason: a server render and a hydration must start from identical props.
 */
import { ReactElement, useRef, useState } from 'react';
import {
  Autocomplete,
  BooleanInput,
  Disclosure,
  Modal,
  NumberInput,
  RadioGroup,
  Select,
  Tabs,
  TextInput,
  Tooltip,
  useDebounce,
  usePortal,
  useThrottle,
} from '../../src';

const FRUITS = [
  { value: 'apple', label: 'Apple' },
  { value: 'banana', label: 'Banana' },
  { value: 'orange', label: 'Orange' },
];

function TextInputCase() {
  const [value, setValue] = useState('사과');

  return (
    <TextInput
      aria-label='과일'
      value={value}
      maxLength={10}
      trimWhitespace='both'
      onChange={(e) => setValue(e.target.value)}
    />
  );
}

function NumberInputCase() {
  const [value, setValue] = useState('1234');

  return (
    <NumberInput
      aria-label='수량'
      value={value}
      max={9999}
      useThousandsSeparator
      onChange={(e) => setValue(e.target.value)}
    />
  );
}

function BooleanInputCheckboxCase() {
  const [checked, setChecked] = useState(true);

  return <BooleanInput label='동의' checked={checked} onChange={() => setChecked((v) => !v)} />;
}

function BooleanInputSwitchCase() {
  const [checked, setChecked] = useState(false);

  return (
    <BooleanInput
      variant='switch'
      label='알림'
      checked={checked}
      onChange={() => setChecked((v) => !v)}
    />
  );
}

function SelectSingleCase() {
  const [value, setValue] = useState<string | null>(null);

  return (
    <Select value={value} onChange={setValue}>
      <Select.Trigger aria-label='과일'>{value ?? '과일을 선택하세요'}</Select.Trigger>
      <Select.Options>
        {FRUITS.map((fruit) => (
          <Select.Option key={fruit.value} value={fruit.value}>
            {fruit.label}
          </Select.Option>
        ))}
      </Select.Options>
    </Select>
  );
}

function SelectMultipleCase() {
  const [value, setValue] = useState<string[]>(['apple']);

  return (
    <Select multiple value={value} onChange={setValue}>
      <Select.Trigger aria-label='과일 여럿'>{value.join(', ') || '고르세요'}</Select.Trigger>
      <Select.Options>
        {FRUITS.map((fruit) => (
          <Select.Option key={fruit.value} value={fruit.value}>
            {fruit.label}
          </Select.Option>
        ))}
      </Select.Options>
    </Select>
  );
}

function AutocompleteChildrenCase() {
  const [value, setValue] = useState<string | null>(null);

  return (
    <Autocomplete value={value} onChange={setValue}>
      <Autocomplete.Input aria-label='과일 검색' placeholder='과일 검색...' />
      <Autocomplete.Options>
        {FRUITS.map((fruit) => (
          <Autocomplete.Option key={fruit.value} value={fruit.value} label={fruit.label} />
        ))}
      </Autocomplete.Options>
    </Autocomplete>
  );
}

function AutocompleteItemsCase() {
  const [value, setValue] = useState<string | null>('banana');

  return (
    <Autocomplete value={value} onChange={setValue}>
      <Autocomplete.Input aria-label='과일 목록' />
      <Autocomplete.Options items={FRUITS} renderItem={(item) => <span>{item.label}</span>} />
    </Autocomplete>
  );
}

function TooltipCase() {
  return (
    <Tooltip direction='bottom-center' gap={8} popover={<span>삭제합니다</span>}>
      <button type='button'>삭제</button>
    </Tooltip>
  );
}

function ModalClosedCase() {
  return (
    <Modal open={false} onClose={() => {}}>
      <Modal.Title>삭제할까요?</Modal.Title>
      <p>되돌릴 수 없습니다.</p>
      <Modal.Close>취소</Modal.Close>
    </Modal>
  );
}

/**
 * A modal the caller opens on the first paint. `showModal()` lives in an
 * effect, so the server sees a closed `<dialog>` and the browser opens it
 * after hydration.
 */
function ModalOpenCase() {
  return (
    <Modal open onClose={() => {}} closedBy='any'>
      <Modal.Title>저장했습니다</Modal.Title>
      <Modal.Close>닫기</Modal.Close>
    </Modal>
  );
}

function TabsCase() {
  const [tab, setTab] = useState('general');

  return (
    <Tabs value={tab} onChange={setTab}>
      <Tabs.List aria-label='설정'>
        <Tabs.Tab value='general'>일반</Tabs.Tab>
        <Tabs.Tab value='account' disabled>
          계정
        </Tabs.Tab>
      </Tabs.List>
      <Tabs.Panel value='general'>일반 설정</Tabs.Panel>
      <Tabs.Panel value='account'>계정 설정</Tabs.Panel>
    </Tabs>
  );
}

/**
 * A collapsed disclosure. The panel is in the server markup with `hidden` on
 * it, which is what separates this component from `Tabs` on the server too.
 */
function DisclosureCase() {
  const [open, setOpen] = useState(false);

  return (
    <Disclosure open={open} onOpenChange={setOpen}>
      <Disclosure.Button>자세히</Disclosure.Button>
      <Disclosure.Panel>배송은 2~3일 걸립니다</Disclosure.Panel>
    </Disclosure>
  );
}

/**
 * A group with nothing checked, which is the shape that leans on the client.
 * `tabStop` is null through the server render, so every item ships
 * `tabindex="-1"`, and the layout effect that promotes the first enabled item
 * to `0` only runs once hydration has committed. The first item is disabled so
 * that promotion has to skip something.
 */
function RadioGroupCase() {
  const [plan, setPlan] = useState<string | null>(null);

  return (
    <RadioGroup value={plan} onChange={setPlan} aria-label='요금제'>
      <RadioGroup.Item value='free' disabled>
        무료
      </RadioGroup.Item>
      <RadioGroup.Item value='pro'>프로</RadioGroup.Item>
    </RadioGroup>
  );
}

function HooksCase() {
  const anchorRef = useRef<HTMLButtonElement>(null);
  const [count, setCount] = useState(0);
  const bump = () => setCount((n) => n + 1);
  const debounced = useDebounce(bump, 100);
  const throttled = useThrottle(bump, 100);
  const { render } = usePortal({ targetRef: anchorRef, visible: true, gap: 4 });

  return (
    <div>
      <button type='button' ref={anchorRef} onClick={debounced} onFocus={throttled}>
        {count}
      </button>
      {render(<span>떠 있는 내용</span>)}
    </div>
  );
}

export type SsrCase = {
  /** Reads as the test name, so a failure says which export broke. */
  name: string;
  element: ReactElement;
};

export const SSR_CASES: SsrCase[] = [
  { name: 'TextInput', element: <TextInputCase /> },
  { name: 'NumberInput', element: <NumberInputCase /> },
  { name: 'BooleanInput, checkbox', element: <BooleanInputCheckboxCase /> },
  { name: 'BooleanInput, switch', element: <BooleanInputSwitchCase /> },
  { name: 'Select, single', element: <SelectSingleCase /> },
  { name: 'Select, multiple', element: <SelectMultipleCase /> },
  { name: 'Autocomplete, children mode', element: <AutocompleteChildrenCase /> },
  { name: 'Autocomplete, items mode', element: <AutocompleteItemsCase /> },
  { name: 'Tooltip', element: <TooltipCase /> },
  { name: 'Modal, closed', element: <ModalClosedCase /> },
  { name: 'Modal, open', element: <ModalOpenCase /> },
  { name: 'Tabs', element: <TabsCase /> },
  { name: 'Disclosure', element: <DisclosureCase /> },
  { name: 'RadioGroup, nothing checked', element: <RadioGroupCase /> },
  { name: 'useDebounce, useThrottle and usePortal', element: <HooksCase /> },
];

export const caseNamed = (name: string): SsrCase => {
  const found = SSR_CASES.find((ssrCase) => ssrCase.name === name);
  if (!found) throw new Error(`no SSR case named ${name}`);

  return found;
};

export type MarkupPin = {
  name: string;
  contains: string[];
  omits: Array<string | RegExp>;
};

/**
 * What the markup must and must not hold, asserted by both suites.
 *
 * The server suite runs with no `window` at all and the hydration suite runs
 * under jsdom, so agreeing on these is what says the two environments build the
 * same markup. Without it the hydration suite would be hydrating markup it made
 * in a browser-shaped global and calling it a server render.
 *
 * Every `omits` entry is something the server withholds until the client takes
 * over, which is where a mismatch would show if there were one. For most cases
 * that is a layer `usePortal` or `<dialog>` holds back. For `RadioGroup` it is
 * an attribute: the roving tab stop is chosen by a layout effect, so no item
 * carries it until hydration has committed.
 */
export const MARKUP_PINS: MarkupPin[] = [
  { name: 'Select, single', contains: ['과일을 선택하세요'], omits: ['Apple'] },
  { name: 'Autocomplete, children mode', contains: ['과일 검색...'], omits: ['Banana'] },
  { name: 'Autocomplete, items mode', contains: ['과일 목록'], omits: ['Orange'] },
  { name: 'Tooltip', contains: ['삭제</button>'], omits: ['삭제합니다'] },
  { name: 'Modal, open', contains: ['<dialog'], omits: [/<dialog[^>]*\sopen/] },
  { name: 'useDebounce, useThrottle and usePortal', contains: ['<button'], omits: ['떠 있는 내용'] },
  {
    name: 'RadioGroup, nothing checked',
    contains: ['role="radiogroup"', 'tabindex="-1"'],
    omits: ['tabindex="0"'],
  },
];

/** Runs one pin against markup, so both suites fail the same way. */
export const assertMarkupPin = (pin: MarkupPin, html: string) => {
  for (const needle of pin.contains) expect(html).toContain(needle);
  for (const needle of pin.omits) {
    if (typeof needle === 'string') expect(html).not.toContain(needle);
    else expect(html).not.toMatch(needle);
  }
};
