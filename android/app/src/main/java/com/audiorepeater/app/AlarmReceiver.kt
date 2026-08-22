package com.audiorepeater.app

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.os.Build
import android.os.PowerManager
import androidx.core.content.ContextCompat

class AlarmReceiver : BroadcastReceiver() {

    companion object {
        const val ACTION_TRIGGER_REPEAT = "com.audiorepeater.app.ACTION_TRIGGER_REPEAT"
        const val ACTION_NOTIFY_EARLY = "com.audiorepeater.app.ACTION_NOTIFY_EARLY"
    }

    override fun onReceive(context: Context, intent: Intent) {
        val action = intent.action ?: ACTION_TRIGGER_REPEAT

        // Acquire a timed wakelock (10s) to keep CPU awake while service transitions & starts playback
        try {
            val powerManager = context.getSystemService(Context.POWER_SERVICE) as PowerManager
            val wakeLock = powerManager.newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "AudioRepeater::AlarmReceiver")
            wakeLock.setReferenceCounted(false)
            wakeLock.acquire(10000L) // Holds for up to 10 seconds safely
        } catch (e: Exception) {
            e.printStackTrace()
        }

        val serviceIntent = Intent(context, AudioRepeaterService::class.java).apply {
            this.action = if (action == ACTION_NOTIFY_EARLY) {
                AudioRepeaterService.ACTION_NOTIFY_EARLY
            } else {
                AudioRepeaterService.ACTION_ALARM_TRIGGER
            }
        }

        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                ContextCompat.startForegroundService(context, serviceIntent)
            } else {
                context.startService(serviceIntent)
            }
        } catch (e: Exception) {
            e.printStackTrace()
        }
    }
}
