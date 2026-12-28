import { createContext, useContext } from 'react';

/**
 * 떠 있는 레이어가 mount될 자리를 조상이 정해 주는 통로.
 *
 * 값은 요소 하나이거나 null이다. null은 "정해 주지 않는다"는 뜻이고, 그러면
 * `usePortal`이 평소대로 `document.body`로 간다.
 *
 * 이 통로가 필요한 이유는 `<dialog>`의 top layer다. `showModal()`로 연 dialog는
 * top layer에 올라가고, 그 위는 일반 쌓임 맥락이 닿지 못한다. `z-index`로 이기는
 * 종류의 싸움이 아니다. body에 mount된 드롭다운이 모달 안의 트리거에서 열리면,
 * 목록은 DOM에도 있고 크기도 있는데 모달에 완전히 가려 보이지도 눌리지도 않는다.
 *
 * 그래서 겹침의 답은 좌표가 아니라 mount 위치다. `Modal`이 자기 dialog를 여기에
 * 넣어 주면 그 안의 `Select`와 `Autocomplete`와 `Tooltip`은 같은 top layer 안에
 * 뜬다.
 *
 * 내보내지 않는다. 호출자가 자리를 직접 정하고 싶으면 `usePortal`의 `rootId`가
 * 이미 있고, 그쪽이 이 통로보다 우선한다.
 */
const PortalRootContext = createContext<HTMLElement | null>(null);

export const PortalRootProvider = PortalRootContext.Provider;

/** 조상이 정해 준 mount 자리. 아무도 정해 주지 않았으면 null */
export const usePortalRootElement = () => useContext(PortalRootContext);
