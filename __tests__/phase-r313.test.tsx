/**
 * Phase R3.1.3 — integration regressions on real screens/components.
 * Native SDK, router, and repositories are mocked at the boundary.
 */

import fs from 'fs';
import path from 'path';
import React from 'react';
import TestRenderer, { act } from 'react-test-renderer';
import { Alert, Keyboard } from 'react-native';
import { BannerAdSize, BannerView } from 'yandex-mobile-ads';

import { resetQuickStartLockForTests } from '@/activation/quickStartLock';
import { AppBanner } from '@/components/ads/AppBanner';
import TodayScreen from '@/app/(tabs)/index';
import ProjectsScreen from '@/app/(tabs)/projects';
import KnittingScreen from '@/app/project/knit/[id]';
import PrivacyScreen from '@/app/privacy';
import { Analytics } from '@/services/AnalyticsService';

const mockPush = jest.fn();
const mockCreateProject = jest.fn();
const mockReloadList = jest.fn();
const mockReloadDetail = jest.fn();
const mockIncrement = jest.fn();
const focusCleanups: ((() => void) | void)[] = [];
const mountedTrees: TestRenderer.ReactTestRenderer[] = [];

let mockListItems: unknown[] = [];
let mockDetail: {
  project: { id: string; name: string };
  parts: unknown[];
  counters: {
    id: string;
    name: string;
    currentValue: number;
    isPrimary: boolean;
    projectPartId: string | null;
  }[];
  rules: unknown[];
  projectYarns: unknown[];
  documents: unknown[];
  totalKnittingSeconds: number;
  activeRuleCount: number;
} | null = null;

jest.mock('expo-router', () => {
  // Jest mock factories cannot use ESM imports.
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const ReactLocal = require('react');
  return {
    router: {
      push: (...args: unknown[]) => mockPush(...args),
      back: jest.fn(),
      replace: jest.fn(),
    },
    useFocusEffect: (cb: () => void | (() => void)) => {
      ReactLocal.useEffect(() => {
        const cleanup = cb();
        focusCleanups.push(cleanup);
        return cleanup;
      }, [cb]);
    },
    useIsFocused: () => true,
    useLocalSearchParams: () => ({ id: 'proj-1' }),
    useSegments: () => ['(tabs)'],
  };
});

jest.mock('@/hooks/useProjectList', () => ({
  useProjectList: () => ({
    items: mockListItems,
    loading: false,
    reload: mockReloadList,
  }),
}));

jest.mock('@/hooks/useProjectDetail', () => ({
  useProjectDetail: () => ({
    detail: mockDetail,
    loading: false,
    reload: mockReloadDetail,
  }),
}));

jest.mock('@/providers/DatabaseProvider', () => ({
  useDatabase: () => ({
    projectService: {
      createProjectWithDefaults: (...args: unknown[]) =>
        mockCreateProject(...args),
      touchProject: jest.fn(),
    },
    counterRepository: {
      incrementCounter: (...args: unknown[]) => mockIncrement(...args),
      decrementCounter: jest.fn(),
      undoLastChange: jest.fn(),
      getCounterById: () => mockDetail?.counters[0] ?? null,
    },
    knittingSessionRepository: {
      getActiveSession: () => null,
      getElapsedSeconds: () => 0,
      startSession: jest.fn(),
      stopSession: jest.fn(),
    },
    db: null,
  }),
}));

jest.mock('@/components/ui/Screen', () => {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const ReactLocal = require('react');
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { View } = require('react-native');
  return {
    Screen: ({ children }: { children: React.ReactNode }) =>
      ReactLocal.createElement(View, null, children),
  };
});

jest.mock('@/components/ads/AppBanner', () => {
  const actual = jest.requireActual('@/components/ads/AppBanner');
  return actual;
});

jest.mock('@/components/knitting/RowRuleBanner', () => ({
  RowRuleBanner: () => null,
}));

jest.mock('@/components/knitting/KnittingDocumentPickerModal', () => ({
  KnittingDocumentPickerModal: () => null,
}));

jest.mock('expo-keep-awake', () => ({
  activateKeepAwakeAsync: jest.fn(async () => undefined),
  deactivateKeepAwake: jest.fn(),
}));

jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }),
}));

jest.mock('@/services/InterstitialAdService', () => ({
  InterstitialAdService: {
    isSdkReady: () => true,
    onKnitLeave: jest.fn(),
  },
}));

jest.mock('@/services/AnalyticsService', () => ({
  Analytics: {
    projectResumed: jest.fn(),
    bannerRequested: jest.fn(),
    bannerLoaded: jest.fn(),
    bannerLoadFailed: jest.fn(),
    bannerImpression: jest.fn(),
    bannerRetry: jest.fn(),
    knittingSessionStarted: jest.fn(),
    knittingSessionFinished: jest.fn(),
    documentOpened: jest.fn(),
  },
}));

jest.mock('@/utils/haptics', () => ({
  hapticIncrementSuccess: jest.fn(async () => undefined),
  hapticCounterAdjust: jest.fn(async () => undefined),
}));

jest.mock('@/services/UsageAnalytics', () => {
  const actual = jest.requireActual('@/services/UsageAnalytics');
  return {
    ...actual,
    hasCounterBeenUsed: () => true,
    noteCounterUsed: jest.fn(),
    noteProjectResumed: () => actual.noteProjectResumed(),
  };
});

function pressStart(root: TestRenderer.ReactTestInstance): void {
  const buttons = root.findAll(
    (node) => node.props.accessibilityLabel === 'Начать вязание'
  );
  expect(buttons.length).toBeGreaterThan(0);
  buttons[0].props.onPress();
}

function leaveFocusedScreens(): void {
  for (const cleanup of focusCleanups) {
    if (typeof cleanup === 'function') cleanup();
  }
  focusCleanups.length = 0;
}

function unmountTrees(): void {
  act(() => {
    for (const tree of mountedTrees) {
      tree.unmount();
    }
  });
  mountedTrees.length = 0;
}

describe('R3.1.3 quick start integration', () => {
  beforeEach(() => {
    resetQuickStartLockForTests();
    mockPush.mockReset();
    mockCreateProject.mockReset();
    mockReloadList.mockReset();
    focusCleanups.length = 0;
    mockListItems = [];
    mockCreateProject.mockReturnValue({
      project: { id: 'created-1' },
    });
  });

  afterEach(() => {
    unmountTrees();
    resetQuickStartLockForTests();
  });

  it('creates one project and one navigation when Today start is pressed twice', () => {
    let tree: TestRenderer.ReactTestRenderer;
    act(() => {
      tree = TestRenderer.create(<TodayScreen />);
      mountedTrees.push(tree);
    });
    act(() => {
      pressStart(tree!.root);
      pressStart(tree!.root);
    });
    expect(mockCreateProject).toHaveBeenCalledTimes(1);
    expect(mockPush).toHaveBeenCalledTimes(1);
    act(() => {
      leaveFocusedScreens();
    });
  });

  it('creates one project and one navigation when Projects start is pressed twice', () => {
    let tree: TestRenderer.ReactTestRenderer;
    act(() => {
      tree = TestRenderer.create(<ProjectsScreen />);
      mountedTrees.push(tree);
    });
    act(() => {
      pressStart(tree!.root);
      pressStart(tree!.root);
    });
    expect(mockCreateProject).toHaveBeenCalledTimes(1);
    expect(mockPush).toHaveBeenCalledTimes(1);
  });

  it('releases the lock after a create error so the user can retry', () => {
    mockCreateProject.mockImplementation(() => {
      throw new Error('create failed');
    });
    const alertSpy = jest.spyOn(Alert, 'alert');
    let tree: TestRenderer.ReactTestRenderer;
    act(() => {
      tree = TestRenderer.create(<TodayScreen />);
      mountedTrees.push(tree);
    });
    act(() => {
      pressStart(tree!.root);
    });
    expect(mockCreateProject).toHaveBeenCalledTimes(1);
    expect(mockPush).not.toHaveBeenCalled();
    mockCreateProject.mockReturnValue({
      project: { id: 'created-1' },
    });
    act(() => {
      pressStart(tree!.root);
    });
    expect(mockCreateProject).toHaveBeenCalledTimes(2);
    expect(mockPush).toHaveBeenCalledTimes(1);
    alertSpy.mockRestore();
  });

  it('unlocks after leaving the screen so a later return can start again', () => {
    let tree: TestRenderer.ReactTestRenderer;
    act(() => {
      tree = TestRenderer.create(<TodayScreen />);
      mountedTrees.push(tree);
    });
    act(() => {
      pressStart(tree!.root);
    });
    expect(mockCreateProject).toHaveBeenCalledTimes(1);
    act(() => {
      leaveFocusedScreens();
    });
    act(() => {
      pressStart(tree!.root);
    });
    expect(mockCreateProject).toHaveBeenCalledTimes(2);
  });
});

describe('R3.1.3 AppBanner keyboard integration', () => {
  const keyboardListeners = new Map<string, (() => void)[]>();
  let pendingResolvers: ((value: { width: number; height: number }) => void)[];

  beforeEach(() => {
    keyboardListeners.clear();
    pendingResolvers = [];
    jest.spyOn(Keyboard, 'addListener').mockImplementation((event, handler) => {
      const list = keyboardListeners.get(event) ?? [];
      list.push(handler as () => void);
      keyboardListeners.set(event, list);
      return { remove: jest.fn() } as unknown as ReturnType<
        typeof Keyboard.addListener
      >;
    });
    (BannerAdSize.stickySize as jest.Mock).mockImplementation(
      () =>
        new Promise((resolve) => {
          pendingResolvers.push(resolve);
        })
    );
    (BannerView as unknown as jest.Mock).mockImplementation(
      (props: { onAdLoaded?: () => void }) => {
        // eslint-disable-next-line @typescript-eslint/no-require-imports
        const ReactLocal = require('react');
        ReactLocal.useEffect(() => {
          props.onAdLoaded?.();
        }, [props]);
        return ReactLocal.createElement('BannerView');
      }
    );
  });

  afterEach(() => {
    unmountTrees();
    jest.restoreAllMocks();
  });

  it('reloads native banner after keyboard cancels a pending stickySize', async () => {
    let tree: TestRenderer.ReactTestRenderer;
    await act(async () => {
      tree = TestRenderer.create(<AppBanner placement="projects" />);
      mountedTrees.push(tree);
    });
    expect(BannerAdSize.stickySize).toHaveBeenCalledTimes(1);

    await act(async () => {
      for (const event of ['keyboardDidShow', 'keyboardWillShow']) {
        for (const handler of keyboardListeners.get(event) ?? []) {
          handler();
        }
      }
    });
    await act(async () => {
      pendingResolvers[0]?.({ width: 320, height: 50 });
    });
    expect(tree!.root.findAllByType(BannerView as never).length).toBe(0);

    await act(async () => {
      for (const event of ['keyboardDidHide', 'keyboardWillHide']) {
        for (const handler of keyboardListeners.get(event) ?? []) {
          handler();
        }
      }
    });
    expect(BannerAdSize.stickySize).toHaveBeenCalledTimes(2);

    await act(async () => {
      pendingResolvers[1]?.({ width: 320, height: 50 });
    });
    expect(tree!.root.findAllByType(BannerView as never).length).toBe(1);
  });
});

describe('R3.1.3 project_resumed integration', () => {
  afterEach(() => {
    unmountTrees();
  });

  beforeEach(() => {
    jest.clearAllMocks();
    mockIncrement.mockImplementation(() => {
      if (!mockDetail) return;
      mockDetail = {
        ...mockDetail,
        counters: mockDetail.counters.map((counter) => ({
          ...counter,
          currentValue: counter.currentValue + 1,
        })),
      };
    });
    mockReloadDetail.mockImplementation(() => undefined);
  });

  it('does not emit resume while a new project goes 0 → 1 → 2', async () => {
    mockDetail = {
      project: { id: 'proj-1', name: 'Моё вязание' },
      parts: [],
      counters: [
        {
          id: 'c1',
          name: 'Ряд',
          currentValue: 0,
          isPrimary: true,
          projectPartId: null,
        },
      ],
      rules: [],
      projectYarns: [],
      documents: [],
      totalKnittingSeconds: 0,
      activeRuleCount: 0,
    };

    let tree: TestRenderer.ReactTestRenderer;
    await act(async () => {
      tree = TestRenderer.create(<KnittingScreen />);
      mountedTrees.push(tree);
    });
    expect(Analytics.projectResumed).not.toHaveBeenCalled();

    const plus = tree!.root.find(
      (node) => node.props.accessibilityLabel === 'Добавить ряд'
    );
    await act(async () => {
      plus.props.onPress();
    });
    await act(async () => {
      tree!.update(<KnittingScreen />);
    });
    await act(async () => {
      plus.props.onPress();
    });
    await act(async () => {
      tree!.update(<KnittingScreen />);
    });
    expect(mockDetail?.counters[0].currentValue).toBe(2);
    expect(Analytics.projectResumed).not.toHaveBeenCalled();
  });

  it('emits one resume when a project with progress is opened again', async () => {
    mockDetail = {
      project: { id: 'proj-1', name: 'Шарф' },
      parts: [],
      counters: [
        {
          id: 'c1',
          name: 'Ряд',
          currentValue: 4,
          isPrimary: true,
          projectPartId: null,
        },
      ],
      rules: [],
      projectYarns: [],
      documents: [],
      totalKnittingSeconds: 0,
      activeRuleCount: 0,
    };

    let tree: TestRenderer.ReactTestRenderer;
    await act(async () => {
      tree = TestRenderer.create(<KnittingScreen />);
      mountedTrees.push(tree);
    });
    expect(Analytics.projectResumed).toHaveBeenCalledTimes(1);
    await act(async () => {
      tree!.update(<KnittingScreen />);
    });
    expect(Analytics.projectResumed).toHaveBeenCalledTimes(1);
  });
});

describe('R3.1.3 privacy screen', () => {
  afterEach(() => {
    unmountTrees();
  });

  it('lists SDK data categories and vendor policy links', () => {
    let tree: TestRenderer.ReactTestRenderer;
    act(() => {
      tree = TestRenderer.create(<PrivacyScreen />);
      mountedTrees.push(tree);
    });
    const text = JSON.stringify(tree!.toJSON());
    expect(text).toContain('рекламный идентификатор');
    expect(text).toContain('https://yandex.ru/legal/confidential/');
    expect(text).toContain('https://yandex.ru/legal/mobileads_sdk_agreement/');
    expect(text).toContain('AppMetrica');
    expect(text).toContain(
      'https://forest-music.ru/privacy/knitcounter/ru.html'
    );
  });

  it('keeps the local Markdown draft aligned with the ForestMusic policy', () => {
    const markdown = fs.readFileSync(
      path.join(__dirname, '../docs/privacy.md'),
      'utf8'
    );
    expect(markdown).toContain('consent policy v2');
    expect(markdown).toContain('setLocationConsent(false)');
    expect(markdown).toContain('setUserConsent(false)');
    expect(markdown).toContain('setDataSendingEnabled(false)');
    expect(markdown).toContain('Interstitial в текущей конфигурации отключены');
    expect(markdown).toContain('https://yandex.ru/legal/confidential/');
    expect(markdown).toContain(
      'https://yandex.ru/legal/mobileads_sdk_agreement/'
    );
    expect(markdown).toContain('AppMetrica');
    expect(markdown).toContain(
      'https://forest-music.ru/privacy/knitcounter/ru.html'
    );
  });
});
