import {
  correctStickyContainingBlock,
  createsFixedContainingBlock,
  findFixedContainingBlock,
  toContainingBlockTop
} from './stickyContainingBlock';

const style = values => ({
  transform: 'none',
  translate: 'none',
  rotate: 'none',
  scale: 'none',
  perspective: 'none',
  filter: 'none',
  backdropFilter: 'none',
  webkitBackdropFilter: 'none',
  offsetPath: 'none',
  contain: 'none',
  containerType: 'normal',
  willChange: 'auto',
  borderTopWidth: '0px',
  ...values
});

describe('sticky containing block', () => {
  test('transform and container-type create a fixed containing block', () => {
    expect(createsFixedContainingBlock(style({ transform: 'matrix(1, 0, 0, 1, 0, 0)' }))).toBe(true);
    expect(createsFixedContainingBlock(style({ containerType: 'inline-size' }))).toBe(true);
    expect(createsFixedContainingBlock(style({ filter: 'blur(0px)' }))).toBe(true);
    expect(createsFixedContainingBlock(style({}))).toBe(false);
  });

  test('finds the nearest ancestor that contains fixed descendants', () => {
    const root = document.createElement('div');
    const modal = document.createElement('div');
    const toolbar = document.createElement('div');
    root.appendChild(modal);
    modal.appendChild(toolbar);
    document.body.appendChild(root);

    const computed = window.getComputedStyle.bind(window);
    jest.spyOn(window, 'getComputedStyle').mockImplementation(element => {
      if (element === modal) {
        return style({ transform: 'scale(1)' });
      }
      return computed(element);
    });

    expect(findFixedContainingBlock(toolbar)).toBe(modal);

    window.getComputedStyle.mockRestore();
    root.remove();
  });

  test('subtracts the containing block offset from the viewport top', () => {
    const block = document.createElement('div');
    block.style.borderTopWidth = '2px';
    block.style.borderTopStyle = 'solid';
    document.body.appendChild(block);
    jest.spyOn(block, 'getBoundingClientRect').mockReturnValue({ top: 36 });

    expect(toContainingBlockTop(119, block)).toBe(81);

    block.remove();
  });

  test('rewrites sticky top only while the panel is fixed to the top', () => {
    const block = document.createElement('div');
    const toolbar = document.createElement('div');
    block.appendChild(toolbar);
    document.body.appendChild(block);

    jest.spyOn(window, 'getComputedStyle').mockImplementation(element => {
      if (element === block) {
        return style({ transform: 'scale(1)', borderTopWidth: '0px' });
      }
      return style({});
    });
    jest.spyOn(block, 'getBoundingClientRect').mockReturnValue({ top: 40 });

    const panel = {
      contentPanelElement: toolbar,
      isSticky: true,
      _isStickyToTheBottomOfLimiter: false,
      _stickyTopOffset: 120
    };

    correctStickyContainingBlock(panel);
    expect(toolbar.style.top).toBe('80px');

    panel._isStickyToTheBottomOfLimiter = true;
    toolbar.style.top = '120px';
    correctStickyContainingBlock(panel);
    expect(toolbar.style.top).toBe('120px');

    window.getComputedStyle.mockRestore();
    block.remove();
  });
});
