import type { Meta, StoryObj } from '@storybook/react';
import { useState } from 'react';
import { Modal } from '../Modal';
import { Select } from '../Select';

import './material/index.css';

const meta: Meta<typeof Modal> = {
  title: 'Components/Modal',
  component: Modal,
  parameters: {
    layout: 'centered',
    docs: {
      description: {
        component: `화면을 덮고 사용자의 응답을 기다리는 대화 상자입니다. 확인, 삭제, 짧은 입력처럼 다음 단계로 가기 전에 답이 필요할 때 사용하세요.

**구성** — \`open\`과 \`onClose\`로 열고 닫습니다. \`onClose\`에서 \`open\`을 false로 내리세요. 제목은 \`Modal.Title\`, 닫기 버튼은 \`Modal.Close\`입니다.

**닫는 방법** — \`closedBy\`로 정합니다. 기본값 \`closerequest\`는 Esc 키와 모바일 뒤로 가기 제스처로 닫히고, \`any\`는 바깥 클릭까지 받고, \`none\`은 닫기 버튼으로만 닫힙니다.

**접근성** — 네이티브 \`<dialog>\`를 \`showModal()\`로 열어서 배경 비활성화, 포커스 가둠, Esc 키, 닫은 뒤 포커스 복귀를 브라우저가 처리합니다. \`Modal.Title\`을 넣으면 모달에 이름이 붙습니다. 제목이 없는 모달에는 \`aria-label\`을 직접 넘기세요.`,
      },
    },
  },
  tags: ['autodocs'],
  argTypes: {
    open: {
      description: '모달을 열지 여부입니다. true면 showModal()로 엽니다.',
      control: 'boolean',
    },
    onClose: {
      description:
        'Esc 키, 바깥 클릭, Modal.Close로 모달이 닫혔을 때 호출됩니다. 여기서 open을 false로 내리세요.',
    },
    closedBy: {
      description: '모달을 닫을 수 있는 조작을 지정합니다.',
      control: 'inline-radio',
      options: ['closerequest', 'any', 'none'],
      table: { defaultValue: { summary: 'closerequest' } },
    },
    children: {
      description: 'Modal.Title, Modal.Close를 포함하는 모달 내용입니다.',
    },
  },
};

export default meta;
type Story = StoryObj<typeof Modal>;

export const Default: Story = {
  name: '확인 받기',
  args: { closedBy: 'closerequest' },
  render: ({ closedBy }) => {
    const [open, setOpen] = useState(false);
    const [answer, setAnswer] = useState('아직 묻지 않았습니다');

    return (
      <div className="md-stack">
        <button className="md-modal-opener" onClick={() => setOpen(true)}>
          항목 삭제
        </button>
        <p className="md-caption">{answer}</p>

        <Modal
          className="md-modal"
          open={open}
          closedBy={closedBy}
          onClose={() => {
            setAnswer('취소했습니다');
            setOpen(false);
          }}
        >
          <Modal.Title className="md-modal__title">항목을 삭제할까요?</Modal.Title>
          <p className="md-modal__body">삭제한 항목은 되돌릴 수 없습니다.</p>
          <div className="md-modal__actions">
            <Modal.Close autoFocus>취소</Modal.Close>
            <Modal.Close className="md-modal__danger" onClick={() => setAnswer('삭제했습니다')}>
              삭제
            </Modal.Close>
          </div>
        </Modal>
      </div>
    );
  },
};

export const LightDismiss: Story = {
  name: '바깥을 눌러 닫기',
  parameters: {
    docs: {
      description: {
        story:
          '`closedBy`를 `any`로 두면 모달 바깥을 눌러도 닫힙니다. Esc 키도 그대로 동작합니다. Safari에는 아직 `closedby` 속성이 없어서, 그 경우에만 Modal이 포인터 좌표로 바깥 클릭을 직접 판정합니다.',
      },
    },
  },
  render: () => {
    const [open, setOpen] = useState(false);

    return (
      <div className="md-stack">
        <button className="md-modal-opener" onClick={() => setOpen(true)}>
          단축키 보기
        </button>

        <Modal className="md-modal" open={open} closedBy="any" onClose={() => setOpen(false)}>
          <Modal.Title className="md-modal__title">키보드 단축키</Modal.Title>
          <p className="md-modal__body">
            바깥 어두운 영역을 누르거나 Esc 키를 눌러 닫을 수 있습니다.
          </p>
          <div className="md-modal__actions">
            <Modal.Close autoFocus>닫기</Modal.Close>
          </div>
        </Modal>
      </div>
    );
  },
};

export const NoDismiss: Story = {
  name: '버튼으로만 닫기',
  parameters: {
    docs: {
      description: {
        story:
          '`closedBy`를 `none`으로 두면 Esc 키와 바깥 클릭이 모두 막히고 `Modal.Close`로만 닫힙니다. 저장하지 않은 입력이 있는 폼처럼 실수로 닫히면 안 되는 모달에 쓰세요. 이때는 닫기 버튼을 반드시 화면에 보여야 합니다.',
      },
    },
  },
  render: () => {
    const [open, setOpen] = useState(false);
    const [name, setName] = useState('');

    return (
      <div className="md-stack">
        <button className="md-modal-opener" onClick={() => setOpen(true)}>
          이름 바꾸기
        </button>
        <p className="md-caption">현재 이름: {name || '(비어 있음)'}</p>

        <Modal className="md-modal" open={open} closedBy="none" onClose={() => setOpen(false)}>
          <Modal.Title className="md-modal__title">이름 바꾸기</Modal.Title>
          <p className="md-modal__body">Esc 키와 바깥 클릭으로는 닫히지 않습니다.</p>
          <input
            className="md-field__input"
            aria-label="새 이름"
            value={name}
            autoFocus
            onChange={(e) => setName(e.target.value)}
          />
          <div className="md-modal__actions">
            <Modal.Close>닫기</Modal.Close>
          </div>
        </Modal>
      </div>
    );
  },
};

export const WithoutTitle: Story = {
  name: '제목 없이 이름 붙이기',
  parameters: {
    docs: {
      description: {
        story:
          '`Modal.Title`을 넣지 않으면 모달에 이름이 붙지 않습니다. 이때는 `aria-label`을 직접 넘기세요. 이름이 없는 모달은 스크린 리더가 "dialog"로만 읽습니다.',
      },
    },
  },
  render: () => {
    const [open, setOpen] = useState(false);

    return (
      <div className="md-stack">
        <button className="md-modal-opener" onClick={() => setOpen(true)}>
          이미지 크게 보기
        </button>

        <Modal
          className="md-modal"
          open={open}
          closedBy="any"
          aria-label="고양이 사진 크게 보기"
          onClose={() => setOpen(false)}
        >
          <p className="md-modal__body" aria-hidden style={{ fontSize: 64, textAlign: 'center' }}>
            🐈
          </p>
          <div className="md-modal__actions">
            <Modal.Close autoFocus>닫기</Modal.Close>
          </div>
        </Modal>
      </div>
    );
  },
};

export const ScrollContainment: Story = {
  name: '배경 스크롤 막기',
  parameters: {
    docs: {
      description: {
        story: `모달을 열고 바깥 어두운 영역이나 모달 안쪽에서 스크롤해 보세요. 뒤 목록이 따라 움직이지 않습니다.

\`showModal()\`은 배경을 비활성화하지만 스크롤은 막지 않습니다. 예제 CSS의 \`dialog:modal { overscroll-behavior: contain }\`과 \`dialog::backdrop { overflow: hidden; overscroll-behavior: contain }\`이 그 일을 합니다. \`html\`이나 \`body\`에 \`overflow: hidden\`을 걸면 스크롤바가 사라지면서 페이지가 가로로 흔들립니다.`,
      },
    },
  },
  render: () => {
    const [open, setOpen] = useState(false);

    return (
      <div className="md-modal-page">
        <button className="md-modal-opener" onClick={() => setOpen(true)}>
          약관 보기
        </button>
        {Array.from({ length: 24 }, (_, i) => (
          <p className="md-caption" key={i}>
            뒤 페이지 {i + 1}번째 줄
          </p>
        ))}

        <Modal className="md-modal" open={open} closedBy="any" onClose={() => setOpen(false)}>
          <Modal.Title className="md-modal__title">서비스 약관</Modal.Title>
          <div className="md-modal__scroller">
            {Array.from({ length: 20 }, (_, i) => (
              <p className="md-modal__body" key={i}>
                제{i + 1}조 모달 안쪽을 끝까지 스크롤해도 뒤 페이지는 움직이지 않습니다.
              </p>
            ))}
          </div>
          <div className="md-modal__actions">
            <Modal.Close autoFocus>닫기</Modal.Close>
          </div>
        </Modal>
      </div>
    );
  },
};

/*
 * `showModal()`로 연 dialog는 top layer에 올라가고, 그 위는 일반 쌓임 맥락이
 * 닿지 못한다. 드롭다운을 body에 띄우면 목록은 DOM에 있고 크기도 있는데 모달에
 * 완전히 가려 보이지도 눌리지도 않는다. `z-index`로 이기는 싸움이 아니다.
 *
 * 그래서 `Modal`은 자기 dialog를 자손의 mount 자리로 내려보낸다. 호출자가 할
 * 일은 없다. 이 스토리는 그것이 실제로 보이는지를 눈으로 확인하는 자리다.
 */
export const WithSelectInside: Story = {
  name: '모달 안에서 고르기',
  parameters: {
    docs: {
      description: {
        story: `모달 안의 \`Select\`는 목록을 모달 위에 띄웁니다. 떠 있는 레이어가 dialog 안에 mount되기 때문입니다. 열어서 방향키나 마우스로 골라 보세요.

목록이 모달 바깥까지 나가면 잘립니다. 브라우저가 \`dialog\`에 기본으로 거는 \`overflow: auto\` 때문이고, 넘치는 만큼 모달이 스크롤됩니다. 목록이 모달을 벗어나 떠야 한다면 \`dialog\`에 \`overflow: visible\`을 직접 주세요. 모달 안의 내용이 길어 스크롤이 필요한 경우와는 양립할 수 없어서, 어느 쪽인지는 호출자가 정합니다.`,
      },
    },
  },
  render: () => {
    const [open, setOpen] = useState(false);
    const [fruit, setFruit] = useState<string | null>(null);

    return (
      <div className="md-stack">
        <button className="md-modal-opener" onClick={() => setOpen(true)}>
          과일 고르기
        </button>
        <p className="md-caption">지금 값: {fruit ?? '(없음)'}</p>

        <Modal className="md-modal" open={open} onClose={() => setOpen(false)}>
          <Modal.Title className="md-modal__title">과일을 고르세요</Modal.Title>
          <div className="md-modal__body">
            <Select value={fruit} onChange={setFruit}>
              <Select.Trigger className="md-menu__trigger" aria-label="과일">
                {fruit ?? '과일을 선택하세요'}
              </Select.Trigger>
              <Select.Options className="md-menu__surface">
                <Select.Option className="md-menu__item" value="사과">
                  사과
                </Select.Option>
                <Select.Option className="md-menu__item" value="바나나">
                  바나나
                </Select.Option>
                <Select.Option className="md-menu__item" value="포도">
                  포도
                </Select.Option>
              </Select.Options>
            </Select>
          </div>
          <div className="md-modal__actions">
            <Modal.Close>닫기</Modal.Close>
          </div>
        </Modal>
      </div>
    );
  },
};
