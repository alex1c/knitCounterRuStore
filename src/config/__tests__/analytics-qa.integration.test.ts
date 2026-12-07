/**
 * AnalyticsService integration: QA of both stores must not call native
 * AppMetrica activate/report. RuStore production analytics stays on.
 */

import AppMetrica from '@appmetrica/react-native-analytics';

import {
  setActiveAppVariantForTests,
  setActiveStoreIdForTests,
} from '@/config/active-store';
import {
  Analytics,
  initAnalytics,
  resetAnalyticsForTests,
} from '@/services/AnalyticsService';

describe('AnalyticsService native gates', () => {
  beforeEach(() => {
    process.env.NODE_ENV = 'test';
    resetAnalyticsForTests();
    setActiveStoreIdForTests(null);
    setActiveAppVariantForTests(undefined);
    jest.clearAllMocks();
  });

  afterEach(() => {
    resetAnalyticsForTests();
    setActiveStoreIdForTests(null);
    setActiveAppVariantForTests(undefined);
  });

  it('activates and reports AppMetrica for RuStore production', () => {
    setActiveAppVariantForTests('production');
    setActiveStoreIdForTests('rustore');
    initAnalytics();
    Analytics.appOpen();
    expect(AppMetrica.activate).toHaveBeenCalled();
    expect(AppMetrica.reportEvent).toHaveBeenCalled();
  });

  it('does not activate or report AppMetrica for Google Play production', () => {
    setActiveAppVariantForTests('production');
    setActiveStoreIdForTests('googleplay');
    initAnalytics();
    Analytics.appOpen();
    expect(AppMetrica.activate).not.toHaveBeenCalled();
    expect(AppMetrica.reportEvent).not.toHaveBeenCalled();
  });

  it('does not activate or report AppMetrica for RuStore QA', () => {
    setActiveAppVariantForTests('qa');
    setActiveStoreIdForTests('rustore');
    initAnalytics();
    Analytics.appOpen();
    Analytics.projectCreated();
    expect(AppMetrica.activate).not.toHaveBeenCalled();
    expect(AppMetrica.reportEvent).not.toHaveBeenCalled();
  });

  it('does not activate or report AppMetrica for Google Play QA', () => {
    setActiveAppVariantForTests('qa');
    setActiveStoreIdForTests('googleplay');
    initAnalytics();
    Analytics.appOpen();
    expect(AppMetrica.activate).not.toHaveBeenCalled();
    expect(AppMetrica.reportEvent).not.toHaveBeenCalled();
  });
});
