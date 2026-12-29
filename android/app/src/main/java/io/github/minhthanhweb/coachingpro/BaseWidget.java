package io.github.minhthanhweb.coachingpro;

import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.Context;

/** Ba cỡ widget dùng chung một cách vẽ, xem WidgetData. */
public abstract class BaseWidget extends AppWidgetProvider {
    @Override public void onUpdate(Context c, AppWidgetManager m, int[] ids) { WidgetData.refreshAll(c); }
}
