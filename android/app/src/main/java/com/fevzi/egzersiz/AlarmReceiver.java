package com.fevzi.egzersiz;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;

/** Uygulama içi zamanlayıcıdan gelir (dışarıya kapalı). */
public class AlarmReceiver extends BroadcastReceiver {
    @Override public void onReceive(Context c, Intent i) {
        if (Reminders.ACTION.equals(i.getAction())) Reminders.onAlarm(c);
    }
}
