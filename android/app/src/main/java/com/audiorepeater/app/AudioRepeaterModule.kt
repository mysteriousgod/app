package com.audiorepeater.app

import android.Manifest
import android.app.AlarmManager
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.net.Uri
import android.os.Build
import android.os.PowerManager
import android.provider.Settings
import androidx.core.content.ContextCompat
import com.facebook.react.bridge.*
import com.facebook.react.modules.core.DeviceEventManagerModule
import com.facebook.react.modules.core.PermissionListener

class AudioRepeaterModule(private val reactContext: ReactApplicationContext) :
    ReactContextBaseJavaModule(reactContext) {

    companion object {
        const val MODULE_NAME = "AudioRepeaterModule"
        private var reactContextRef: ReactApplicationContext? = null

        fun sendEvent(eventName: String, params: WritableMap?) {
            reactContextRef?.let { ctx ->
                if (ctx.hasActiveReactInstance()) {
                    ctx.getJSModule(DeviceEventManagerModule.RCTDeviceEventEmitter::class.java)
                        ?.emit(eventName, params)
                }
            }
        }

        fun sendTickEvent(timeRemainingMs: Long, playsCompleted: Int) {
            val map = Arguments.createMap().apply {
                putDouble("timeRemainingMs", timeRemainingMs.toDouble())
                putInt("playsCompleted", playsCompleted)
            }
            sendEvent("onRepeaterTick", map)
        }

        fun sendPlayEvent(playsCompleted: Int) {
            val map = Arguments.createMap().apply {
                putInt("playsCompleted", playsCompleted)
            }
            sendEvent("onRepeaterPlay", map)
        }

        fun sendFinishEvent(playsCompleted: Int) {
            val map = Arguments.createMap().apply {
                putInt("playsCompleted", playsCompleted)
            }
            sendEvent("onRepeaterFinish", map)
        }

        fun sendStateChangeEvent(stateMap: Map<String, Any?>) {
            val map = Arguments.createMap()
            for ((key, value) in stateMap) {
                when (value) {
                    is String -> map.putString(key, value)
                    is Int -> map.putInt(key, value)
                    is Long -> map.putDouble(key, value.toDouble())
                    is Double -> map.putDouble(key, value)
                    is Float -> map.putDouble(key, value.toDouble())
                    is Boolean -> map.putBoolean(key, value)
                    null -> map.putNull(key)
                }
            }
            sendEvent("onRepeaterStateChange", map)
        }
    }

    init {
        reactContextRef = reactContext
    }

    override fun getName(): String = MODULE_NAME

    @ReactMethod
    fun startRepeater(
        intervalSeconds: Double,
        repeatLimit: Double,
        audioUri: String?,
        volume: Double,
        audioName: String?,
        promise: Promise
    ) {
        try {
            val intent = Intent(reactContext, AudioRepeaterService::class.java).apply {
                action = AudioRepeaterService.ACTION_START
                putExtra(AudioRepeaterService.EXTRA_INTERVAL_SECONDS, intervalSeconds)
                if (repeatLimit > 0) {
                    putExtra(AudioRepeaterService.EXTRA_REPEAT_LIMIT, repeatLimit.toInt())
                }
                putExtra(AudioRepeaterService.EXTRA_AUDIO_URI, audioUri)
                putExtra(AudioRepeaterService.EXTRA_AUDIO_NAME, audioName)
                putExtra(AudioRepeaterService.EXTRA_VOLUME, volume.toFloat())
            }

            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                ContextCompat.startForegroundService(reactContext, intent)
            } else {
                reactContext.startService(intent)
            }

            promise.resolve(true)
        } catch (e: Exception) {
            promise.reject("START_ERROR", e.message, e)
        }
    }

    @ReactMethod
    fun setVolume(volume: Double, promise: Promise) {
        try {
            val volFloat = volume.toFloat()
            val s = AudioRepeaterService.instance
            if (s != null) {
                s.setVolume(volFloat)
            } else {
                val intent = Intent(reactContext, AudioRepeaterService::class.java).apply {
                    action = AudioRepeaterService.ACTION_SET_VOLUME
                    putExtra(AudioRepeaterService.EXTRA_VOLUME, volFloat)
                }
                reactContext.startService(intent)
            }
            promise.resolve(true)
        } catch (e: Exception) {
            promise.reject("SET_VOLUME_ERROR", e.message, e)
        }
    }

    @ReactMethod
    fun pauseRepeater(promise: Promise) {
        // Kept for backward compatibility; delegates to stop if called
        stopRepeater(promise)
    }

    @ReactMethod
    fun resumeRepeater(promise: Promise) {
        promise.resolve(true)
    }

    @ReactMethod
    fun stopRepeater(promise: Promise) {
        try {
            val intent = Intent(reactContext, AudioRepeaterService::class.java).apply {
                action = AudioRepeaterService.ACTION_STOP
            }
            reactContext.startService(intent)
            promise.resolve(true)
        } catch (e: Exception) {
            promise.reject("STOP_ERROR", e.message, e)
        }
    }

    @ReactMethod
    fun testPlay(audioUri: String, volume: Double, promise: Promise) {
        try {
            val intent = Intent(reactContext, AudioRepeaterService::class.java).apply {
                action = AudioRepeaterService.ACTION_TEST_PLAY
                putExtra(AudioRepeaterService.EXTRA_AUDIO_URI, audioUri)
                putExtra(AudioRepeaterService.EXTRA_VOLUME, volume.toFloat())
            }
            reactContext.startService(intent)
            promise.resolve(true)
        } catch (e: Exception) {
            promise.reject("TEST_PLAY_ERROR", e.message, e)
        }
    }

    @ReactMethod
    fun getRepeaterState(promise: Promise) {
        try {
            val s = AudioRepeaterService.instance
            val map = Arguments.createMap()
            if (s != null) {
                val stateMap = s.getStateMap()
                for ((key, value) in stateMap) {
                    when (value) {
                        is String -> map.putString(key, value)
                        is Int -> map.putInt(key, value)
                        is Long -> map.putDouble(key, value.toDouble())
                        is Double -> map.putDouble(key, value)
                        is Float -> map.putDouble(key, value.toDouble())
                        is Boolean -> map.putBoolean(key, value)
                        null -> map.putNull(key)
                    }
                }
            } else {
                val prefs = reactContext.getSharedPreferences(AudioRepeaterService.PREFS_NAME, Context.MODE_PRIVATE)
                val storedStatus = prefs.getString("status", "idle") ?: "idle"
                val intervalSeconds = prefs.getFloat("intervalSeconds", 10.0f).toDouble()
                val limit = prefs.getInt("repeatLimit", -1)
                val audioUri = prefs.getString("audioUri", null)
                val audioName = prefs.getString("audioName", null)
                val volume = prefs.getFloat("volume", 1.0f).toDouble()
                val playsCompleted = prefs.getInt("playsCompleted", 0)
                val nextTriggerTimestamp = prefs.getLong("nextTriggerTimestamp", 0L)
                val now = System.currentTimeMillis()

                if (storedStatus == "running" && nextTriggerTimestamp > 0L) {
                    val remaining = Math.max(0L, nextTriggerTimestamp - now).toDouble()
                    map.putString("status", "running")
                    map.putDouble("intervalSeconds", intervalSeconds)
                    if (limit > 0) map.putInt("repeatLimit", limit) else map.putNull("repeatLimit")
                    if (audioUri != null) map.putString("audioUri", audioUri) else map.putNull("audioUri")
                    if (audioName != null) map.putString("audioName", audioName) else map.putNull("audioName")
                    map.putDouble("volume", volume)
                    map.putInt("playsCompleted", playsCompleted)
                    map.putDouble("timeRemainingMs", remaining)
                    map.putDouble("nextTriggerTimestamp", nextTriggerTimestamp.toDouble())

                    // Resurrect service in background
                    try {
                        val recoverIntent = Intent(reactContext, AudioRepeaterService::class.java).apply {
                            action = AudioRepeaterService.ACTION_RECOVER
                        }
                        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                            ContextCompat.startForegroundService(reactContext, recoverIntent)
                        } else {
                            reactContext.startService(recoverIntent)
                        }
                    } catch (e: Exception) {
                        e.printStackTrace()
                    }
                } else {
                    map.putString("status", "idle")
                    map.putDouble("intervalSeconds", intervalSeconds)
                    if (limit > 0) map.putInt("repeatLimit", limit) else map.putNull("repeatLimit")
                    if (audioUri != null) map.putString("audioUri", audioUri) else map.putNull("audioUri")
                    if (audioName != null) map.putString("audioName", audioName) else map.putNull("audioName")
                    map.putDouble("volume", volume)
                    map.putInt("playsCompleted", 0)
                    map.putDouble("timeRemainingMs", intervalSeconds * 1000.0)
                    map.putDouble("nextTriggerTimestamp", 0.0)
                }
            }
            promise.resolve(map)
        } catch (e: Exception) {
            promise.reject("GET_STATE_ERROR", e.message, e)
        }
    }

    @ReactMethod
    fun checkPermissions(promise: Promise) {
        try {
            val map = Arguments.createMap()

            // Notification permission (Android 13+)
            val hasNotification = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
                ContextCompat.checkSelfPermission(
                    reactContext,
                    Manifest.permission.POST_NOTIFICATIONS
                ) == PackageManager.PERMISSION_GRANTED
            } else {
                true
            }
            map.putBoolean("hasNotificationPermission", hasNotification)

            // Exact Alarm permission (Android 12+)
            val canExactAlarm = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
                val alarmManager = reactContext.getSystemService(Context.ALARM_SERVICE) as AlarmManager
                alarmManager.canScheduleExactAlarms()
            } else {
                true
            }
            map.putBoolean("canScheduleExactAlarms", canExactAlarm)

            // Battery Optimization
            val powerManager = reactContext.getSystemService(Context.POWER_SERVICE) as PowerManager
            val isIgnoringBattery = powerManager.isIgnoringBatteryOptimizations(reactContext.packageName)
            map.putBoolean("isIgnoringBatteryOptimizations", isIgnoringBattery)

            promise.resolve(map)
        } catch (e: Exception) {
            promise.reject("PERMISSION_CHECK_ERROR", e.message, e)
        }
    }

    @ReactMethod
    fun requestExactAlarmPermission(promise: Promise) {
        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
                val intent = Intent(Settings.ACTION_REQUEST_SCHEDULE_EXACT_ALARM).apply {
                    data = Uri.parse("package:${reactContext.packageName}")
                    flags = Intent.FLAG_ACTIVITY_NEW_TASK
                }
                reactContext.startActivity(intent)
            }
            promise.resolve(true)
        } catch (e: Exception) {
            promise.reject("EXACT_ALARM_REQ_ERROR", e.message, e)
        }
    }

    @ReactMethod
    fun requestIgnoreBatteryOptimizations(promise: Promise) {
        try {
            val intent = Intent(Settings.ACTION_REQUEST_IGNORE_BATTERY_OPTIMIZATIONS).apply {
                data = Uri.parse("package:${reactContext.packageName}")
                flags = Intent.FLAG_ACTIVITY_NEW_TASK
            }
            reactContext.startActivity(intent)
            promise.resolve(true)
        } catch (e: Exception) {
            promise.reject("BATTERY_OPT_REQ_ERROR", e.message, e)
        }
    }

    @ReactMethod
    fun openAppSettings(promise: Promise) {
        try {
            val intent = Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS).apply {
                data = Uri.parse("package:${reactContext.packageName}")
                flags = Intent.FLAG_ACTIVITY_NEW_TASK
            }
            reactContext.startActivity(intent)
            promise.resolve(true)
        } catch (e: Exception) {
            promise.reject("APP_SETTINGS_ERROR", e.message, e)
        }
    }

    @ReactMethod
    fun openNotificationSettings(promise: Promise) {
        try {
            val intent = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                Intent(Settings.ACTION_APP_NOTIFICATION_SETTINGS).apply {
                    putExtra(Settings.EXTRA_APP_PACKAGE, reactContext.packageName)
                    flags = Intent.FLAG_ACTIVITY_NEW_TASK
                }
            } else {
                Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS).apply {
                    data = Uri.parse("package:${reactContext.packageName}")
                    flags = Intent.FLAG_ACTIVITY_NEW_TASK
                }
            }
            reactContext.startActivity(intent)
            promise.resolve(true)
        } catch (e: Exception) {
            promise.reject("NOTIF_SETTINGS_ERROR", e.message, e)
        }
    }

    @ReactMethod
    fun addListener(eventName: String) {
        // Required for RN NativeEventEmitter
    }

    @ReactMethod
    fun removeListeners(count: Double) {
        // Required for RN NativeEventEmitter
    }
}
