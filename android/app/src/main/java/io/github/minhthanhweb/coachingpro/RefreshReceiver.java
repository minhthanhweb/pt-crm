package io.github.minhthanhweb.coachingpro;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;

public class RefreshReceiver extends BroadcastReceiver {
    @Override public void onReceive(Context c, Intent i) { WidgetData.refreshAll(c); }
}
