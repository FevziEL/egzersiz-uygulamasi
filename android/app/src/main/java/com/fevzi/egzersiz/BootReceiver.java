package com.fevzi.egzersiz;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;

/** Telefon yeniden başlayınca veya uygulama güncellenince hatırlatmayı yeniden zamanlar. */
public class BootReceiver extends BroadcastReceiver {
    @Override public void onReceive(Context c, Intent i) { Reminders.schedule(c); }
}
