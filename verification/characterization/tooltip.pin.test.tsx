/**
 * Characterization pin for Tooltip.
 *
 * Records what Tooltip does TODAY, dead props included, so a structural
 * refactor can prove it changed nothing. PINNED DEAD PROP marks a prop the type
 * advertises and the implementation never reads.
 */
import { fireEvent, render, screen } from '@testing-library/react';
import { Tooltip } from '../../src/Tooltip';

const target = () => screen.getByText('target');
const popoverText = 'the popover';

describe('Tooltip — hover lifecycle', () => {
  test('popover is absent until the target is hovered', () => {
    render(
      <Tooltip direction='top' popover={popoverText}>
        <span>target</span>
      </Tooltip>,
    );

    expect(screen.queryByText(popoverText)).toBeNull();
  });

  test('mouseEnter shows the popover, mouseLeave removes it', () => {
    render(
      <Tooltip direction='top' popover={popoverText}>
        <span>target</span>
      </Tooltip>,
    );

    fireEvent.mouseEnter(target().parentElement as HTMLElement);
    expect(screen.getByText(popoverText)).toBeTruthy();

    fireEvent.mouseLeave(target().parentElement as HTMLElement);
    expect(screen.queryByText(popoverText)).toBeNull();
  });

  test('the popover mounts into document.body, outside the component subtree', () => {
    const { container } = render(
      <Tooltip direction='top' popover={popoverText}>
        <span>target</span>
      </Tooltip>,
    );

    fireEvent.mouseEnter(target().parentElement as HTMLElement);

    const popover = screen.getByText(popoverText);
    expect(container.contains(popover)).toBe(false);
    expect(document.body.contains(popover)).toBe(true);
  });

  test('the popover is absolutely positioned by inline style', () => {
    render(
      <Tooltip direction='bottom' popover={popoverText}>
        <span>target</span>
      </Tooltip>,
    );

    fireEvent.mouseEnter(target().parentElement as HTMLElement);

    const wrapper = screen.getByText(popoverText).closest('span') as HTMLElement;
    expect(wrapper.style.position).toBe('absolute');
    expect(wrapper.style.top).toMatch(/px$/);
    expect(wrapper.style.left).toMatch(/px$/);
  });
});

describe('Tooltip — props the type advertises are real', () => {
  test('rootId mounts the popover into that element', () => {
    const host = document.createElement('div');
    host.id = 'custom-host';
    document.body.appendChild(host);

    render(
      <Tooltip direction='top' popover={popoverText} rootId='custom-host'>
        <span>target</span>
      </Tooltip>,
    );
    fireEvent.mouseEnter(target().parentElement as HTMLElement);

    expect(host.contains(screen.getByText(popoverText))).toBe(true);

    host.remove();
  });

  test('an unknown rootId falls back to document.body', () => {
    render(
      <Tooltip direction='top' popover={popoverText} rootId='nope'>
        <span>target</span>
      </Tooltip>,
    );
    fireEvent.mouseEnter(target().parentElement as HTMLElement);

    expect(screen.getByText(popoverText).closest('span')?.parentElement).toBe(document.body);
  });

  test('direction can be omitted because the implementation defaults it', () => {
    render(
      <Tooltip popover={popoverText}>
        <span>target</span>
      </Tooltip>,
    );
    fireEvent.mouseEnter(target().parentElement as HTMLElement);

    expect(screen.getByText(popoverText)).toBeTruthy();
  });
});
