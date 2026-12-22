/**
 * Characterization pin for BooleanInput's styling surface.
 *
 * This records what BooleanInput does TODAY, bugs included, so a structural
 * refactor can prove it changed nothing. A test marked PINNED BUG is not an
 * endorsement: it is the current contract, and changing it is a behaviour
 * change that ships separately from the refactor.
 *
 * Why this file exists: the Material stories in src/stories/material/ are built
 * on top of these exact facts. className and style land on DIFFERENT elements
 * here, and the switch thumb's geometry is arithmetic the story cannot see.
 * If any of this moves, the Material switch silently goes crooked instead of
 * failing loudly. These tests make it fail loudly.
 *
 * The switch has three styleable elements and one routing rule per element:
 * className -> the hidden input, trackClassName -> the track, thumbClassName
 * -> the thumb. The stylesheet hangs :focus-visible and :has() off the input's
 * class, so the three must stay on three separate elements.
 */
import { render, screen } from '@testing-library/react';
import { BooleanInput } from '../../src/Input/BooleanInput';

const checkbox = () => screen.getByRole('checkbox') as HTMLInputElement;
const switchInput = () => screen.getByRole('switch') as HTMLInputElement;
const track = () => switchInput().parentElement as HTMLElement;
const thumb = () => track().querySelector('span[aria-hidden]') as HTMLElement;

describe('BooleanInput: where className lands', () => {
  it('checkbox: className reaches the real input', () => {
    render(<BooleanInput className='md-checkbox__input' label='약관' />);
    expect(checkbox()).toHaveClass('md-checkbox__input');
  });

  it('switch: className reaches the HIDDEN input, not the visible track', () => {
    render(<BooleanInput variant='switch' className='md-switch__input' label='알림' />);

    expect(switchInput()).toHaveClass('md-switch__input');
    expect(track()).not.toHaveClass('md-switch__input');
  });

  it('switch: the track and the thumb carry no class when none is asked for', () => {
    render(<BooleanInput variant='switch' className='md-switch__input' label='알림' />);

    // Not an empty class attribute. Nothing at all, so a consumer stylesheet
    // cannot accidentally match on class="".
    expect(track().getAttribute('class')).toBeNull();
    expect(thumb().getAttribute('class')).toBeNull();
  });

  it('switch: trackClassName reaches the track and not the input', () => {
    render(<BooleanInput variant='switch' trackClassName='md-switch__track' label='알림' />);

    expect(track()).toHaveClass('md-switch__track');
    expect(switchInput().getAttribute('class')).toBeNull();
  });

  it('switch: thumbClassName reaches the thumb and not the track', () => {
    render(<BooleanInput variant='switch' thumbClassName='md-switch__thumb' label='알림' />);

    expect(thumb()).toHaveClass('md-switch__thumb');
    expect(track().getAttribute('class')).toBeNull();
    expect(switchInput().getAttribute('class')).toBeNull();
  });

  it('switch: the three class props land on three different elements', () => {
    render(
      <BooleanInput
        variant='switch'
        className='md-switch__input'
        trackClassName='md-switch__track'
        thumbClassName='md-switch__thumb'
        label='알림'
      />,
    );

    // One class each, and no bleed. `.md-switch__input:focus-visible` and the
    // `:has()` rules against the input only work while these stay separate.
    expect(switchInput().getAttribute('class')).toBe('md-switch__input');
    expect(track().getAttribute('class')).toBe('md-switch__track');
    expect(thumb().getAttribute('class')).toBe('md-switch__thumb');
  });
});

describe('BooleanInput: where style lands', () => {
  it('checkbox: style reaches the real input', () => {
    render(<BooleanInput style={{ backgroundColor: 'rgb(103, 80, 164)' }} label='약관' />);
    expect(checkbox().style.backgroundColor).toBe('rgb(103, 80, 164)');
  });

  it('switch: style goes to the track and beats the internal background', () => {
    render(
      <BooleanInput
        variant='switch'
        defaultChecked
        switchActiveColor='#5f5f5f'
        style={{ backgroundColor: 'rgb(103, 80, 164)' }}
        label='알림'
      />,
    );

    // `...style` is spread last into the track object, so the consumer wins.
    expect(track().style.backgroundColor).toBe('rgb(103, 80, 164)');
  });

  it('switch: style does NOT reach the hidden input', () => {
    render(
      <BooleanInput variant='switch' style={{ backgroundColor: 'rgb(103, 80, 164)' }} label='알림' />,
    );

    expect(switchInput().style.backgroundColor).toBe('');
  });

  it('custom checkbox: style goes to the visible wrapper, not the hidden input', () => {
    render(
      <BooleanInput
        checkboxInput={<span data-testid='box' />}
        style={{ backgroundColor: 'rgb(103, 80, 164)' }}
        label='약관'
      />,
    );

    // The rule across this component is "style targets what you can see".
    // With a custom checkbox the wrapper span is the visible box, so the
    // consumer style lands there and beats the internal position/display.
    const wrapper = checkbox().parentElement as HTMLElement;
    expect(wrapper.style.backgroundColor).toBe('rgb(103, 80, 164)');
    expect(wrapper.style.position).toBe('relative');

    // Not on the hidden input: it is opacity:0 and absolutely positioned, so
    // a style there would be invisible and deliver nothing.
    expect(checkbox().style.backgroundColor).toBe('');

    // And the input keeps its own internal style, so nothing was displaced.
    expect(checkbox().style.opacity).toBe('0');
  });
});

describe('BooleanInput: switch geometry the Material layer depends on', () => {
  it('pads the thumb by a fixed 2px that no prop can change', () => {
    render(<BooleanInput variant='switch' thumbSize={28} switchWidth={52} switchHeight={32} />);

    expect(thumb().style.top).toBe('2px');
    expect(thumb().style.left).toBe('2px');
  });

  it('derives travel as width - thumbSize - 4', () => {
    render(
      <BooleanInput variant='switch' defaultChecked thumbSize={28} switchWidth={52} switchHeight={32} />,
    );

    // 52 - 28 - 4 = 20. The Material switch places its visible 24px circle at
    // x=16 unchecked and x=36 checked by riding exactly this number.
    expect(thumb().style.transform).toBe('translateX(20px)');
  });

  it('sits the thumb container centred when height is thumbSize + 4', () => {
    render(<BooleanInput variant='switch' thumbSize={28} switchWidth={52} switchHeight={32} />);

    // top:2 + height:28 + 2 = 32 = track height. Any other thumbSize/height
    // pair puts the Material circle off-centre.
    expect(track().style.height).toBe('32px');
    expect(thumb().style.height).toBe('28px');
  });

  it('clamps the track to the thumb, so a small switchWidth is not honoured', () => {
    render(<BooleanInput variant='switch' thumbSize={28} switchWidth={10} switchHeight={10} />);

    expect(track().style.width).toBe('32px');
    expect(track().style.height).toBe('32px');
  });
});
