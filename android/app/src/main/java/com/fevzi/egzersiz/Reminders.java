package com.fevzi.egzersiz;

import android.Manifest;
import android.app.AlarmManager;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import android.os.Build;

import java.text.SimpleDateFormat;
import java.util.Calendar;
import java.util.Date;
import java.util.Locale;

/** Günlük hatırlatma: AlarmManager ile her gün seçilen saatte; o gün antrenman yapıldıysa bildirim gösterilmez. */
public final class Reminders {
    private Reminders() {}
    static final String ACTION = "com.fevzi.egzersiz.REMIND";
    private static final String CHANNEL = "reminder";

    static SharedPreferences prefs(Context c) { return c.getSharedPreferences("reminder", Context.MODE_PRIVATE); }

    /** Web tarafından gelen ayarlar. Saat/açık-kapalı değiştiyse yeniden zamanlar. */
    public static void sync(Context c, boolean on, String time, String lastDay) {
        SharedPreferences p = prefs(c);
        boolean changed = p.getBoolean("on", false) != on || !time.equals(p.getString("time", ""));
        p.edit().putBoolean("on", on).putString("time", time).putString("lastDay", lastDay).apply();
        if (changed) schedule(c);
    }

    public static void schedule(Context c) {
        SharedPreferences p = prefs(c);
        AlarmManager am = (AlarmManager) c.getSystemService(Context.ALARM_SERVICE);
        Intent i = new Intent(c, AlarmReceiver.class).setAction(ACTION);
        PendingIntent pi = PendingIntent.getBroadcast(c, 1, i, PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
        am.cancel(pi);
        if (!p.getBoolean("on", false)) return;
        am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, nextTrigger(p.getString("time", "19:00"), System.currentTimeMillis()), pi);
    }

    static long nextTrigger(String hhmm, long now) {
        int h = 19, m = 0;
        try { String[] s = hhmm.split(":"); h = Integer.parseInt(s[0]); m = Integer.parseInt(s[1]); } catch (Exception ignored) {}
        Calendar cal = Calendar.getInstance();
        cal.setTimeInMillis(now);
        cal.set(Calendar.HOUR_OF_DAY, h); cal.set(Calendar.MINUTE, m); cal.set(Calendar.SECOND, 0); cal.set(Calendar.MILLISECOND, 0);
        if (cal.getTimeInMillis() <= now + 30_000) cal.add(Calendar.DAY_OF_YEAR, 1);
        return cal.getTimeInMillis();
    }

    static String today() { return new SimpleDateFormat("yyyy-MM-dd", Locale.US).format(new Date()); }

    static void onAlarm(Context c) {
        SharedPreferences p = prefs(c);
        if (p.getBoolean("on", false) && !today().equals(p.getString("lastDay", ""))) show(c);
        schedule(c);   // yarın için
    }

    static void show(Context c) {
        if (Build.VERSION.SDK_INT >= 33 && c.checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED) return;
        NotificationManager nm = (NotificationManager) c.getSystemService(Context.NOTIFICATION_SERVICE);
        nm.createNotificationChannel(new NotificationChannel(CHANNEL, "Antrenman hatırlatması", NotificationManager.IMPORTANCE_DEFAULT));
        PendingIntent open = PendingIntent.getActivity(c, 0, new Intent(c, MainActivity.class).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP),
                PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
        Notification n = new Notification.Builder(c, CHANNEL)
                .setSmallIcon(R.drawable.ic_stat)
                .setContentTitle("Egzersiz zamanı 💪")
                .setContentText("Bugün henüz antrenman yapmadın. Küçük bir set bile iyi gelir!")
                .setAutoCancel(true)
                .setContentIntent(open)
                .build();
        nm.notify(1, n);
    }
}
