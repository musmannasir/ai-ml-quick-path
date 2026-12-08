# From lesson 'ml-timeseries' (ml). Code status: Python executed 2026-12-04 (examples/forecasting/forecast_baselines.py) and 2026-11-02 (gap_topics.py timeseries); statsmodels and scikit-learn snippets not run
from statsmodels.tsa.holtwinters import ExponentialSmoothing
from statsmodels.tsa.statespace.sarimax import SARIMAX

hw = ExponentialSmoothing(train, trend="add", seasonal="add", seasonal_periods=7).fit()
sarima = SARIMAX(train, order=(1, 1, 1), seasonal_order=(1, 1, 1, 7)).fit(disp=False)
print(hw.forecast(14))        # the next two weeks
print(sarima.forecast(14))
