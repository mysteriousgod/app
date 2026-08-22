package com.audiorepeater.app

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import androidx.core.content.ContextCompat

class BootReceiver : BroadcastReceiver() {
    override fun onReceive(context: Context, intent: Intent) {
        val action = intent.action
        if (action == Intent.ACTION_BOOT_COMPLETED ||
            action == Intent.ACTION_MY_PACKAGE_REPLACED ||
            action == "android.intent.action.QUICKBOOT_POWERON" ||
            action == "com.htc.intent.action.QUICKBOOT_POWERON"
        ) {
            val prefs = context.getSharedPreferences(AudioRepeaterService.PREFS_NAME, Context.MODE_PRIVATE)
            val status = prefs.getString("status", "idle")
            if (status == "running") {
                val serviceIntent = Intent(context, AudioRepeaterService::class.java).apply {
                    this.action = AudioRepeaterService.ACTION_RECOVER
                }
                ContextCompat.startForegroundService(context, serviceIntent)
            }
        }
    }
}
