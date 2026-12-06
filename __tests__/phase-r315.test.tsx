/**
 * Phase R3.1.5 — empty Today keeps banner in flow and scrolls overflow.
 */

import React from 'react';
import { ScrollView } from 'react-native';
import TestRenderer, { act } from 'react-test-renderer';

import TodayScreen from '@/app/(tabs)/index';

let mockListItems: unknown[] = [];

jest.mock('expo-router', () => ({
  router: {
    push: jest.fn(),
    back: jest.fn(),
    replace: jest.fn(),
  },
  useFocusEffect: (cb: () => void | (() => void)) => {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const ReactLocal = require('react');
    ReactLocal.useEffect(() => cb(), [cb]);
  },
  useIsFocused: () => true,
  useSegments: () => ['(tabs)'],
}));

jest.mock('@/hooks/useProjectList', () => ({
  useProjectList: () => ({
    items: mockListItems,
    loading: false,
    reload: jest.fn(),
  }),
}));

jest.mock('@/hooks/useProjectDetail', () => ({
  useProjectDetail: () => ({
    detail: null,
    loading: false,
    reload: jest.fn(),
  }),
}));

jest.mock('@/providers/DatabaseProvider', () => ({
  useDatabase: () => ({
    projectService: {
      createProjectWithDefaults: jest.fn(),
    },
    db: null,
  }),
}));

jest.mock('@/activation/settings', () => ({
  dismissFirstRunHint: jest.fn(),
  getLastKnitProjectId: () => null,
  isFirstRunHintDismissed: () => false,
}));

jest.mock('react-native-safe-area-context', () => {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const ReactLocal = require('react');
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { View } = require('react-native');
  return {
    SafeAreaView: ({ children, ...props }: { children: React.ReactNode }) =>
      ReactLocal.createElement(View, props, children),
    useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }),
  };
});

jest.mock('@/components/ads/AppBanner', () => {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const ReactLocal = require('react');
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { View } = require('react-native');
  return {
    AppBanner: () =>
      ReactLocal.createElement(View, { testID: 'today-banner' }),
  };
});

describe('R3.1.5 Today banner layout', () => {
  afterEach(() => {
    mockListItems = [];
  });

  it('scrolls empty Today content and keeps the banner mounted', () => {
    let tree: TestRenderer.ReactTestRenderer;
    act(() => {
      tree = TestRenderer.create(<TodayScreen />);
    });

    expect(tree!.root.findAllByType(ScrollView).length).toBeGreaterThan(0);
    expect(
      tree!.root.findAll(
        (node) =>
          String(node.type) === 'View' && node.props.testID === 'today-banner'
      ).length
    ).toBe(1);

    const createButtons = tree!.root.findAll(
      (node) =>
        node.props.accessibilityLabel === 'Создать проект' &&
        typeof node.props.onPress === 'function'
    );
    expect(createButtons.length).toBe(1);

    act(() => {
      tree!.unmount();
    });
  });

  it('keeps filled Today scrollable with the banner mounted', () => {
    mockListItems = [
      {
        project: {
          id: 'proj-1',
          name: 'Моё вязание',
          status: 'active',
          craftType: 'knitting',
          projectType: null,
          updatedAt: '2026-12-06T00:00:00.000Z',
        },
        primaryCounter: {
          id: 'c1',
          name: 'Ряд',
          currentValue: 0,
          isPrimary: true,
        },
      },
    ];

    let tree: TestRenderer.ReactTestRenderer;
    act(() => {
      tree = TestRenderer.create(<TodayScreen />);
    });

    expect(tree!.root.findAllByType(ScrollView).length).toBeGreaterThan(0);
    expect(
      tree!.root.findAll(
        (node) =>
          String(node.type) === 'View' && node.props.testID === 'today-banner'
      ).length
    ).toBe(1);

    act(() => {
      tree!.unmount();
    });
  });
});
