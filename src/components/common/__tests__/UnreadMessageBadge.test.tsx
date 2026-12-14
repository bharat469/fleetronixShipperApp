import React from 'react';
import renderer, { act } from 'react-test-renderer';
import { UnreadMessageBadge, formatUnreadCount } from '../UnreadMessageBadge';

describe('UnreadMessageBadge', () => {
  describe('formatUnreadCount', () => {
    it('returns empty string for undefined, 0, or negative counts', () => {
      expect(formatUnreadCount(undefined)).toBe('');
      expect(formatUnreadCount(null)).toBe('');
      expect(formatUnreadCount(0)).toBe('');
      expect(formatUnreadCount(-5)).toBe('');
    });

    it('returns exact count for numbers 1 to 99', () => {
      expect(formatUnreadCount(1)).toBe('1');
      expect(formatUnreadCount(5)).toBe('5');
      expect(formatUnreadCount(12)).toBe('12');
      expect(formatUnreadCount(99)).toBe('99');
    });

    it('returns "99+" for counts exceeding 99', () => {
      expect(formatUnreadCount(100)).toBe('99+');
      expect(formatUnreadCount(250)).toBe('99+');
    });
  });

  describe('Component Rendering', () => {
    let tree: any = null;

    afterEach(() => {
      if (tree) {
        act(() => {
          tree.unmount();
        });
        tree = null;
      }
    });

    it('renders null when count is zero or negative', () => {
      act(() => {
        tree = renderer.create(<UnreadMessageBadge count={0} />);
      });
      expect(tree.toJSON()).toBeNull();

      act(() => {
        tree = renderer.create(<UnreadMessageBadge count={-1} />);
      });
      expect(tree.toJSON()).toBeNull();

      act(() => {
        tree = renderer.create(<UnreadMessageBadge />);
      });
      expect(tree.toJSON()).toBeNull();
    });

    it('renders tab variant badge with correct text and pointerEvents="none"', () => {
      act(() => {
        tree = renderer.create(<UnreadMessageBadge count={5} variant="tab" />);
      });
      const json: any = tree.toJSON();

      expect(json).not.toBeNull();
      expect(json.props.pointerEvents).toBe('none');

      const textNode = tree.root.findByType('Text' as any);
      expect(textNode.props.children).toBe('5');
    });

    it('renders bot variant badge with "99+" when count exceeds 99', () => {
      act(() => {
        tree = renderer.create(<UnreadMessageBadge count={150} variant="bot" />);
      });
      const textNode = tree.root.findByType('Text' as any);
      expect(textNode.props.children).toBe('99+');
    });
  });
});
