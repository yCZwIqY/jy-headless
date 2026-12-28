import { createContext, useContext, useId } from 'react';
import {
  DisclosureButtonProps,
  DisclosurePanelProps,
  DisclosureProps,
} from './Disclosure.type.js';

/** 버튼과 패널의 id. 한 뿌리에서 계산하므로 aria-controls가 짝을 놓치지 않는다. */
const buttonId = (baseId: string) => `${baseId}-button`;
const panelId = (baseId: string) => `${baseId}-panel`;

/**
 * Disclosure 내부 상태 공유용 Context
 */
type DisclosureContextValue = {
  /** 패널이 펼쳐져 있는지 */
  open: boolean;

  /** 펼침과 접힘을 뒤집는다 */
  toggle: () => void;

  /** 버튼과 패널 id의 뿌리 */
  baseId: string;
};

const DisclosureContext = createContext<DisclosureContextValue | null>(null);

/**
 * Disclosure Context 접근 훅
 *
 * @throws Disclosure 외부에서 사용할 경우 에러
 */
const useDisclosureContext = () => {
  const ctx = useContext(DisclosureContext);
  if (!ctx) throw new Error('Disclosure components must be used within <Disclosure>');
  return ctx;
};

/**
 * Disclosure 루트 컨테이너
 *
 * - 상태 관리 담당
 * - Context Provider 역할
 *
 * 엘리먼트를 만들지 않는다. 버튼과 패널을 어떻게 감쌀지는 호출자 몫이다.
 */
const DisclosureContainer = ({ open, onOpenChange, children }: DisclosureProps) => {
  const baseId = useId();

  return (
    <DisclosureContext.Provider value={{ open, toggle: () => onOpenChange(!open), baseId }}>
      {children}
    </DisclosureContext.Provider>
  );
};

/**
 * 펼침 버튼
 *
 * 키보드 핸들러가 없다. 네이티브 `<button>`은 Enter와 Space를 이미 click으로
 * 바꾼다. 여기에 keydown 핸들러를 더하면 같은 키가 keydown과 click 두 경로로
 * 처리되어 `onOpenChange`가 두 번 불리고, 패널이 열렸다가 바로 닫힌다.
 *
 * `aria-controls`는 열림 여부와 상관없이 늘 붙는다. 패널이 접혀 있어도 DOM에
 * 남아 있으므로 가리키는 id가 언제나 살아 있다.
 */
const Button = ({ children, onClick, ...props }: DisclosureButtonProps) => {
  const { open, toggle, baseId } = useDisclosureContext();

  return (
    <button
      {...props}
      type="button"
      id={buttonId(baseId)}
      aria-expanded={open}
      aria-controls={panelId(baseId)}
      onClick={(e) => {
        toggle();
        onClick?.(e);
      }}
    >
      {children}
    </button>
  );
};

/**
 * 펼쳐지는 패널
 *
 * 접혀도 mount된 채로 남고 `hidden` 속성만 붙는다. 선택되지 않은 패널을 통째로
 * unmount하는 `Tabs.Panel`과 반대다. 셋 다 이 차이 때문이다.
 *
 * - disclosure의 패널은 하나다. tablist는 N개라 전부 mount하는 비용이 들지만
 *   여기에는 그 비용이 없다.
 * - 접힌 내용은 "여전히 거기 있는 것"으로 읽힌다. mount를 유지하면 패널 안
 *   입력란의 값이 접었다 펴는 동안 살아남고, 그것이 다시 폈을 때 사용자가
 *   기대하는 모습이다.
 * - 접힌 동안에도 `aria-controls`가 가리키는 id가 살아 있어, 스크린 리더가
 *   펴기 전에 그 영역으로 건너뛸 수 있다. `aria-expanded`와 `aria-controls`를
 *   함께 쓰는 이유가 그것이다. `Tabs`는 선택되지 않은 탭에서 `aria-controls`를
 *   떼야 했는데, unmount가 가리킬 대상을 없애기 때문이다.
 *
 * `hidden`은 UA 스타일시트의 `display: none`이라 특정도가 가장 낮다. 패널에
 * `display`를 지정하는 규칙(`.panel { display: flex }`)을 걸면 접혀도 보인다.
 * 그 경우 `[hidden] { display: none }`을 함께 둔다.
 */
const Panel = ({ children, ...props }: DisclosurePanelProps) => {
  const { open, baseId } = useDisclosureContext();

  return (
    <div {...props} id={panelId(baseId)} hidden={!open}>
      {children}
    </div>
  );
};

/**
 * Compound Disclosure 컴포넌트
 *
 * 버튼 하나로 영역 하나를 펴고 접는다. APG disclosure 패턴이다.
 *
 * - a11y: 버튼은 네이티브 `<button type="button">`에 `aria-expanded`와
 *   `aria-controls`가 붙고, 패널은 그 `aria-controls`가 가리키는 id를 가진다.
 *   버튼의 이름은 children이 만들므로 `aria-label`이 따로 필요하지 않다.
 * - 키보드: 네이티브 button의 Enter와 Space가 전부다. 방향키나 Esc는 받지
 *   않는다. 펼쳐진 패널은 레이어가 아니라 문서의 일부라 닫는 키가 없다.
 * - 패널은 접혀도 mount된 채 `hidden`만 붙는다. 패널 안의 입력 상태가 접었다
 *   펴는 동안 유지된다.
 *
 * 아코디언은 이 컴포넌트가 하지 않는다. `Disclosure`를 여러 개 두고 열린
 * 하나를 호출자가 기억하면 그것이 아코디언이다. 여는 애니메이션도 없다.
 * `hidden`이 붙고 떨어지는 것이 전부이므로, 높이를 재서 움직이고 싶으면
 * 호출자가 패널에 자기 전환을 건다.
 *
 * 사용 예시:
 *
 * @example
 * <Disclosure open={open} onOpenChange={setOpen}>
 *   <Disclosure.Button>자세히</Disclosure.Button>
 *   <Disclosure.Panel>배송은 2~3일 걸립니다.</Disclosure.Panel>
 * </Disclosure>
 */
export const Disclosure = Object.assign(DisclosureContainer, {
  Button,
  Panel,
});
