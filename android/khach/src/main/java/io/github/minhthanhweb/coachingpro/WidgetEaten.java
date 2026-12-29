package io.github.minhthanhweb.coachingpro;

import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.Context;

/** Widget ô vuông: đã ăn hôm nay. Cách vẽ ở WidgetData. */
public class WidgetEaten extends AppWidgetProvider {
    @Override public void onUpdate(Context c, AppWidgetManager m, int[] ids) { WidgetData.refreshAll(c); }
}
