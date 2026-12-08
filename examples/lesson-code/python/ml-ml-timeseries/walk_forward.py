# From lesson 'ml-timeseries' (ml). Code status: Python executed 2026-12-04 (examples/forecasting/forecast_baselines.py) and 2026-11-02 (gap_topics.py timeseries); statsmodels and scikit-learn snippets not run
import pandas as pd
from sklearn.ensemble import HistGradientBoostingRegressor
from sklearn.model_selection import TimeSeriesSplit

X = pd.DataFrame({"lag7": s.shift(7), "lag14": s.shift(14),
                  "mean7_lag7": s.shift(7).rolling(7).mean(),      # shift first, then roll
                  "weekday": s.index.dayofweek}).dropna()
y = s.loc[X.index]
for train_idx, test_idx in TimeSeriesSplit(n_splits=4, test_size=7).split(X):
    model = HistGradientBoostingRegressor().fit(X.iloc[train_idx], y.iloc[train_idx])
    print((model.predict(X.iloc[test_idx]) - y.iloc[test_idx]).abs().mean())   # MAE for this cut-off
