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
  setAnalyticsTransmissionEnabled,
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

  it.each(['rustore', 'googleplay'] as const)(
    'requires analytics grant and honors withdrawal for %s production',
    (store) => {
      setActiveAppVariantForTests('production');
      setActiveStoreIdForTests(store);
      initAnalytics();
      Analytics.appOpen();
      expect(AppMetrica.activate).not.toHaveBeenCalled();
      expect(AppMetrica.reportEvent).not.toHaveBeenCalled();

      setAnalyticsTransmissionEnabled(true);
      Analytics.appOpen();
      expect(AppMetrica.activate).toHaveBeenCalledTimes(1);
      expect(AppMetrica.setDataSendingEnabled).toHaveBeenCalledWith(true);
      expect(AppMetrica.reportEvent).toHaveBeenCalledWith('app_open', expect.any(Object));

      jest.clearAllMocks();
      setAnalyticsTransmissionEnabled(false);
      Analytics.projectCreated();
      expect(AppMetrica.setDataSendingEnabled).toHaveBeenCalledWith(false);
      expect(AppMetrica.reportEvent).not.toHaveBeenCalled();
    }
  );

  it('does not activate or report AppMetrica for RuStore QA', () => {
    setActiveAppVariantForTests('qa');
    setActiveStoreIdForTests('rustore');
    setAnalyticsTransmissionEnabled(true);
    initAnalytics();
    Analytics.appOpen();
    Analytics.projectCreated();
    expect(AppMetrica.activate).not.toHaveBeenCalled();
    expect(AppMetrica.reportEvent).not.toHaveBeenCalled();
  });

  it('does not activate or report AppMetrica for Google Play QA', () => {
    setActiveAppVariantForTests('qa');
    setActiveStoreIdForTests('googleplay');
    setAnalyticsTransmissionEnabled(true);
    initAnalytics();
    Analytics.appOpen();
    expect(AppMetrica.activate).not.toHaveBeenCalled();
    expect(AppMetrica.reportEvent).not.toHaveBeenCalled();
  });
});
