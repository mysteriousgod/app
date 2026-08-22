package com.audiorepeater.app

import android.app.*
import android.content.Context
import android.content.Intent
import android.content.SharedPreferences
import android.content.pm.ServiceInfo
import android.media.AudioAttributes
import android.media.AudioFocusRequest
import android.media.AudioManager
import android.media.MediaPlayer
import android.net.Uri
import android.os.*
import androidx.core.app.NotificationCompat
import java.io.File
import java.util.Locale

class AudioRepeaterService : Service() {

    companion object {
        const val PREFS_NAME = "AudioRepeaterPrefs"
        const val CHANNEL_ID = "audio_repeater_service_channel"
        const val NOTIFICATION_ID = 9001

        const val ACTION_START = "com.audiorepeater.app.ACTION_START"
        const val ACTION_STOP = "com.audiorepeater.app.ACTION_STOP"
        const val ACTION_ALARM_TRIGGER = "com.audiorepeater.app.ACTION_ALARM_TRIGGER"
        const val ACTION_NOTIFY_EARLY = "com.audiorepeater.app.ACTION_NOTIFY_EARLY"
        const val ACTION_TEST_PLAY = "com.audiorepeater.app.ACTION_TEST_PLAY"
        const val ACTION_SET_VOLUME = "com.audiorepeater.app.ACTION_SET_VOLUME"
        const val ACTION_RECOVER = "com.audiorepeater.app.ACTION_RECOVER"

        const val EXTRA_INTERVAL_SECONDS = "intervalSeconds"
        const val EXTRA_REPEAT_LIMIT = "repeatLimit"
        const val EXTRA_AUDIO_URI = "audioUri"
        const val EXTRA_AUDIO_NAME = "audioName"
        const val EXTRA_VOLUME = "volume"

        var instance: AudioRepeaterService? = null
            private set

        var status: String = "idle" // "idle", "running", "finished"
            private set

        var intervalSeconds: Double = 10.0
            private set

        var repeatLimit: Int? = null
            private set

        var audioUri: String? = null
            private set

        var audioName: String? = null
            private set

        var volume: Float = 1.0f
            private set

        var playsCompleted: Int = 0
            private set

        var nextTriggerTimestamp: Long = 0L
            private set

        var pausedRemainingMs: Long = 0L
            private set

        fun isRunning(): Boolean = status == "running"
    }

    private var wakeLock: PowerManager.WakeLock? = null
    private var mediaPlayer: MediaPlayer? = null
    private var testMediaPlayer: MediaPlayer? = null
    private val mainHandler = Handler(Looper.getMainLooper())
    private var tickRunnable: Runnable? = null
    private var audioFocusRequest: AudioFocusRequest? = null

    override fun onCreate() {
        super.onCreate()
        instance = this
        createNotificationChannel()

        val powerManager = getSystemService(Context.POWER_SERVICE) as PowerManager
        wakeLock = powerManager.newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "AudioRepeater::ServiceWakeLock").apply {
            setReferenceCounted(false)
        }
    }

    override fun onBind(intent: Intent?): IBinder? = null

    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
        val action = intent?.action ?: ACTION_RECOVER

        // Always ensure foreground status immediately on any start command
        startForegroundWithNotification()

        when (action) {
            ACTION_START -> {
                val interval = intent?.getDoubleExtra(EXTRA_INTERVAL_SECONDS, 10.0) ?: 10.0
                val limit = if (intent?.hasExtra(EXTRA_REPEAT_LIMIT) == true) intent.getIntExtra(EXTRA_REPEAT_LIMIT, -1) else -1
                val uri = intent?.getStringExtra(EXTRA_AUDIO_URI)
                val name = intent?.getStringExtra(EXTRA_AUDIO_NAME)
                val vol = intent?.getFloatExtra(EXTRA_VOLUME, 1.0f) ?: 1.0f

                handleStart(interval, if (limit > 0) limit else null, uri, name, vol)
            }
            ACTION_NOTIFY_EARLY -> handleEarlyNotification()
            ACTION_STOP -> handleStop()
            ACTION_ALARM_TRIGGER -> handleAlarmTrigger()
            ACTION_SET_VOLUME -> {
                val vol = intent?.getFloatExtra(EXTRA_VOLUME, 1.0f) ?: 1.0f
                setVolume(vol)
            }
            ACTION_TEST_PLAY -> {
                val uri = intent?.getStringExtra(EXTRA_AUDIO_URI)
                val vol = intent?.getFloatExtra(EXTRA_VOLUME, 1.0f) ?: 1.0f
                if (uri != null) {
                    playTestAudio(uri, vol)
                }
            }
            ACTION_RECOVER -> handleRecover()
        }

        return START_STICKY
    }

    override fun onTaskRemoved(rootIntent: Intent?) {
        super.onTaskRemoved(rootIntent)
        // If repeater is running, persist state and ensure next alarm clock is armed so swiping app doesn't kill it
        if (status == "running") {
            saveSessionToPrefs()
            if (nextTriggerTimestamp > System.currentTimeMillis()) {
                scheduleNextAlarm(nextTriggerTimestamp)
            }
        }
    }

    fun setVolume(vol: Float) {
        volume = Math.max(0.0f, Math.min(1.0f, vol))
        try {
            mediaPlayer?.setVolume(volume, volume)
            testMediaPlayer?.setVolume(volume, volume)
        } catch (e: Exception) {
            e.printStackTrace()
        }
        saveSessionToPrefs()
        AudioRepeaterModule.sendStateChangeEvent(getStateMap())
    }

    private fun handleStart(
        interval: Double,
        limit: Int?,
        uri: String?,
        name: String?,
        vol: Float
    ) {
        intervalSeconds = interval
        repeatLimit = limit
        audioUri = uri
        audioName = name
        volume = Math.max(0.0f, Math.min(1.0f, vol))
        playsCompleted = 0
        status = "running"

        val intervalMs = (intervalSeconds * 1000).toLong()
        nextTriggerTimestamp = System.currentTimeMillis() + intervalMs

        // Keep CPU awake while repeater is actively running so background intervals and chimes never freeze
        try {
            if (wakeLock?.isHeld == false) {
                wakeLock?.acquire()
            }
        } catch (e: Exception) {
            e.printStackTrace()
        }

        saveSessionToPrefs()
        scheduleNextAlarm(nextTriggerTimestamp)
        startTickTimer()
        updateNotification()

        AudioRepeaterModule.sendStateChangeEvent(getStateMap())
    }

    private fun handleEarlyNotification() {
        if (status != "running") {
            restoreSessionFromPrefs()
            if (status != "running") return
        }
        // Update notification for 1-minute early warning
        updateNotification()
        AudioRepeaterModule.sendStateChangeEvent(getStateMap())
    }

    private fun handleStop() {
        cancelAlarm()
        stopTickTimer()
        stopAudioPlayback()

        // Release persistent wakelock on user stop
        try {
            if (wakeLock?.isHeld == true) {
                wakeLock?.release()
            }
        } catch (e: Exception) {
            e.printStackTrace()
        }

        status = "idle"
        playsCompleted = 0
        nextTriggerTimestamp = 0L
        pausedRemainingMs = 0L

        clearSessionPrefs()
        AudioRepeaterModule.sendStateChangeEvent(getStateMap())
        stopForeground(STOP_FOREGROUND_REMOVE)
        stopSelf()
    }

    private fun handleAlarmTrigger() {
        if (status != "running") {
            // Check if we need to recover state from disk
            restoreSessionFromPrefs()
            if (status != "running") return
        }

        // Ensure wakelock is held
        try {
            if (wakeLock?.isHeld == false) {
                wakeLock?.acquire()
            }
        } catch (e: Exception) {
            e.printStackTrace()
        }

        // Play the chime audio on media stream
        playAudio(audioUri, volume)

        playsCompleted++
        AudioRepeaterModule.sendPlayEvent(playsCompleted)

        val limit = repeatLimit
        if (limit != null && playsCompleted >= limit) {
            // Reached limit
            status = "finished"
            nextTriggerTimestamp = 0L
            cancelAlarm()
            stopTickTimer()
            try {
                if (wakeLock?.isHeld == true) {
                    wakeLock?.release()
                }
            } catch (e: Exception) {
                e.printStackTrace()
            }
            saveSessionToPrefs()
            updateNotification()
            AudioRepeaterModule.sendFinishEvent(playsCompleted)
            AudioRepeaterModule.sendStateChangeEvent(getStateMap())
        } else {
            // Schedule next repetition
            val intervalMs = (intervalSeconds * 1000).toLong()
            nextTriggerTimestamp = System.currentTimeMillis() + intervalMs
            saveSessionToPrefs()
            scheduleNextAlarm(nextTriggerTimestamp)
            updateNotification()

            AudioRepeaterModule.sendStateChangeEvent(getStateMap())
        }
    }

    private fun handleRecover() {
        restoreSessionFromPrefs()
        if (status == "running") {
            try {
                if (wakeLock?.isHeld == false) {
                    wakeLock?.acquire()
                }
            } catch (e: Exception) {
                e.printStackTrace()
            }
            startForegroundWithNotification()
            val now = System.currentTimeMillis()
            if (nextTriggerTimestamp <= now) {
                handleAlarmTrigger()
            } else {
                scheduleNextAlarm(nextTriggerTimestamp)
                startTickTimer()
                updateNotification()
            }
            AudioRepeaterModule.sendStateChangeEvent(getStateMap())
        }
    }

    private fun playAudio(uriString: String?, vol: Float) {
        if (uriString.isNullOrEmpty()) return

        try {
            // 1. Request Audio Focus on Media stream so it responds to media volume
            val audioManager = getSystemService(Context.AUDIO_SERVICE) as AudioManager
            val audioAttributes = AudioAttributes.Builder()
                .setUsage(AudioAttributes.USAGE_MEDIA)
                .setContentType(AudioAttributes.CONTENT_TYPE_MUSIC)
                .build()

            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                val focusReq = AudioFocusRequest.Builder(AudioManager.AUDIOFOCUS_GAIN_TRANSIENT_MAY_DUCK)
                    .setAudioAttributes(audioAttributes)
                    .build()
                audioFocusRequest = focusReq
                audioManager.requestAudioFocus(focusReq)
            } else {
                @Suppress("DEPRECATION")
                audioManager.requestAudioFocus(
                    null,
                    AudioManager.STREAM_MUSIC,
                    AudioManager.AUDIOFOCUS_GAIN_TRANSIENT_MAY_DUCK
                )
            }

            // 2. Trigger brief haptic pulse as feedback
            try {
                val vibrator = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
                    val vm = getSystemService(Context.VIBRATOR_MANAGER_SERVICE) as? VibratorManager
                    vm?.defaultVibrator
                } else {
                    @Suppress("DEPRECATION")
                    getSystemService(Context.VIBRATOR_SERVICE) as? Vibrator
                }
                vibrator?.let {
                    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                        it.vibrate(VibrationEffect.createOneShot(180, VibrationEffect.DEFAULT_AMPLITUDE))
                    } else {
                        @Suppress("DEPRECATION")
                        it.vibrate(180)
                    }
                }
            } catch (e: Exception) {
                // Vibration is optional
            }

            // 3. Play audio via MediaPlayer on Media stream
            val clampedVol = Math.max(0.0f, Math.min(1.0f, vol))
            mediaPlayer?.release()
            mediaPlayer = MediaPlayer().apply {
                setWakeMode(applicationContext, PowerManager.PARTIAL_WAKE_LOCK)
                setAudioAttributes(audioAttributes)

                if (uriString.startsWith("file://") || uriString.startsWith("/")) {
                    val cleanPath = if (uriString.startsWith("file://")) uriString.substring(7) else uriString
                    val file = File(cleanPath)
                    if (file.exists()) {
                        setDataSource(file.absolutePath)
                    } else {
                        setDataSource(applicationContext, Uri.parse(uriString))
                    }
                } else if (uriString.startsWith("content://") || uriString.startsWith("http")) {
                    setDataSource(applicationContext, Uri.parse(uriString))
                } else {
                    setDataSource(uriString)
                }

                setVolume(clampedVol, clampedVol)
                prepare()
                start()

                setOnCompletionListener { mp ->
                    mp.release()
                    if (mediaPlayer == mp) {
                        mediaPlayer = null
                    }
                    abandonAudioFocus()
                }

                setOnErrorListener { mp, _, _ ->
                    mp.release()
                    if (mediaPlayer == mp) {
                        mediaPlayer = null
                    }
                    abandonAudioFocus()
                    true
                }
            }
        } catch (e: Exception) {
            e.printStackTrace()
            abandonAudioFocus()
        }
    }

    private fun playTestAudio(uriString: String, vol: Float) {
        try {
            val clampedVol = Math.max(0.0f, Math.min(1.0f, vol))
            testMediaPlayer?.release()
            testMediaPlayer = MediaPlayer().apply {
                setAudioAttributes(
                    AudioAttributes.Builder()
                        .setUsage(AudioAttributes.USAGE_MEDIA)
                        .setContentType(AudioAttributes.CONTENT_TYPE_MUSIC)
                        .build()
                )

                if (uriString.startsWith("file://") || uriString.startsWith("/")) {
                    val cleanPath = if (uriString.startsWith("file://")) uriString.substring(7) else uriString
                    val file = File(cleanPath)
                    if (file.exists()) {
                        setDataSource(file.absolutePath)
                    } else {
                        setDataSource(applicationContext, Uri.parse(uriString))
                    }
                } else {
                    setDataSource(applicationContext, Uri.parse(uriString))
                }

                setVolume(clampedVol, clampedVol)
                prepare()
                start()

                setOnCompletionListener { mp ->
                    mp.release()
                    if (testMediaPlayer == mp) {
                        testMediaPlayer = null
                    }
                }
            }
        } catch (e: Exception) {
            e.printStackTrace()
        }
    }

    private fun abandonAudioFocus() {
        try {
            val audioManager = getSystemService(Context.AUDIO_SERVICE) as AudioManager
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O && audioFocusRequest != null) {
                audioManager.abandonAudioFocusRequest(audioFocusRequest!!)
                audioFocusRequest = null
            } else {
                @Suppress("DEPRECATION")
                audioManager.abandonAudioFocus(null)
            }
        } catch (e: Exception) {
            // Ignore
        }
    }

    private fun stopAudioPlayback() {
        try {
            mediaPlayer?.stop()
            mediaPlayer?.release()
            mediaPlayer = null

            testMediaPlayer?.stop()
            testMediaPlayer?.release()
            testMediaPlayer = null
            abandonAudioFocus()
        } catch (e: Exception) {
            e.printStackTrace()
        }
    }

    private fun scheduleNextAlarm(triggerAtMillis: Long) {
        val alarmManager = getSystemService(Context.ALARM_SERVICE) as AlarmManager

        // 1. Schedule main repeat playback trigger
        val triggerIntent = Intent(this, AlarmReceiver::class.java).apply {
            action = AlarmReceiver.ACTION_TRIGGER_REPEAT
        }
        val flags = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        } else {
            PendingIntent.FLAG_UPDATE_CURRENT
        }
        val triggerPendingIntent = PendingIntent.getBroadcast(this, 1001, triggerIntent, flags)

        setAlarmExact(alarmManager, triggerAtMillis, triggerPendingIntent)

        // 2. Schedule 1-minute early warning alarm if trigger is > 60 seconds away
        val now = System.currentTimeMillis()
        val earlyMillis = triggerAtMillis - 60_000L
        if (earlyMillis > now) {
            val earlyIntent = Intent(this, AlarmReceiver::class.java).apply {
                action = AlarmReceiver.ACTION_NOTIFY_EARLY
            }
            val earlyPendingIntent = PendingIntent.getBroadcast(this, 1002, earlyIntent, flags)
            setAlarmExact(alarmManager, earlyMillis, earlyPendingIntent)
        }
    }

    private fun setAlarmExact(alarmManager: AlarmManager, triggerAtMillis: Long, pendingIntent: PendingIntent) {
        val flags = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        } else {
            PendingIntent.FLAG_UPDATE_CURRENT
        }

        try {
            val canExact = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
                alarmManager.canScheduleExactAlarms()
            } else {
                true
            }

            if (canExact) {
                val showIntent = packageManager.getLaunchIntentForPackage(packageName) ?: Intent(this, MainActivity::class.java)
                val showPendingIntent = PendingIntent.getActivity(this, 1003, showIntent, flags)
                val alarmClockInfo = AlarmManager.AlarmClockInfo(triggerAtMillis, showPendingIntent)
                alarmManager.setAlarmClock(alarmClockInfo, pendingIntent)
            } else if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
                alarmManager.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, triggerAtMillis, pendingIntent)
            } else {
                alarmManager.setExact(AlarmManager.RTC_WAKEUP, triggerAtMillis, pendingIntent)
            }
        } catch (e: SecurityException) {
            try {
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
                    alarmManager.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, triggerAtMillis, pendingIntent)
                } else {
                    alarmManager.set(AlarmManager.RTC_WAKEUP, triggerAtMillis, pendingIntent)
                }
            } catch (e2: Exception) {
                e2.printStackTrace()
            }
        } catch (e: Exception) {
            e.printStackTrace()
        }
    }

    private fun cancelAlarm() {
        val alarmManager = getSystemService(Context.ALARM_SERVICE) as AlarmManager
        val flags = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        } else {
            PendingIntent.FLAG_UPDATE_CURRENT
        }

        // Cancel repeat trigger
        val triggerIntent = Intent(this, AlarmReceiver::class.java).apply {
            action = AlarmReceiver.ACTION_TRIGGER_REPEAT
        }
        val triggerPendingIntent = PendingIntent.getBroadcast(this, 1001, triggerIntent, flags)
        alarmManager.cancel(triggerPendingIntent)

        // Cancel early warning notification
        val earlyIntent = Intent(this, AlarmReceiver::class.java).apply {
            action = AlarmReceiver.ACTION_NOTIFY_EARLY
        }
        val earlyPendingIntent = PendingIntent.getBroadcast(this, 1002, earlyIntent, flags)
        alarmManager.cancel(earlyPendingIntent)
    }

    private fun startTickTimer() {
        stopTickTimer()
        tickRunnable = object : Runnable {
            override fun run() {
                if (status == "running") {
                    val remaining = nextTriggerTimestamp - System.currentTimeMillis()
                    val clampedRemaining = if (remaining > 0) remaining else 0
                    AudioRepeaterModule.sendTickEvent(clampedRemaining, playsCompleted)
                    mainHandler.postDelayed(this, 250)
                }
            }
        }
        mainHandler.post(tickRunnable!!)
    }

    private fun stopTickTimer() {
        tickRunnable?.let {
            mainHandler.removeCallbacks(it)
            tickRunnable = null
        }
    }

    private fun createNotificationChannel() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            val channel = NotificationChannel(
                CHANNEL_ID,
                "Audio Repeater Background Service",
                NotificationManager.IMPORTANCE_LOW
            ).apply {
                description = "Shows repeater status and quick stop controls"
                setShowBadge(false)
                setSound(null, null)
                enableVibration(false)
                lockscreenVisibility = Notification.VISIBILITY_PUBLIC
            }

            val manager = getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
            manager.createNotificationChannel(channel)
        }
    }

    private fun buildNotification(): Notification {
        val launchIntent = packageManager.getLaunchIntentForPackage(packageName) ?: Intent(this, MainActivity::class.java)
        launchIntent.flags = Intent.FLAG_ACTIVITY_SINGLE_TOP or Intent.FLAG_ACTIVITY_CLEAR_TOP
        val pFlags = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        } else {
            PendingIntent.FLAG_UPDATE_CURRENT
        }
        val contentPendingIntent = PendingIntent.getActivity(this, 0, launchIntent, pFlags)

        // Stop Action Intent
        val stopIntent = Intent(this, AudioRepeaterService::class.java).apply {
            action = ACTION_STOP
        }
        val stopPendingIntent = PendingIntent.getService(this, 2, stopIntent, pFlags)

        val builder = NotificationCompat.Builder(this, CHANNEL_ID)
            .setSmallIcon(R.mipmap.ic_launcher)
            .setContentIntent(contentPendingIntent)
            .setOngoing(status == "running")
            .setCategory(NotificationCompat.CATEGORY_SERVICE)
            .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
            .setPriority(NotificationCompat.PRIORITY_LOW)
            .setForegroundServiceBehavior(NotificationCompat.FOREGROUND_SERVICE_IMMEDIATE)
            .setSilent(true)
            .setOnlyAlertOnce(true)

        val soundName = audioName ?: "Sound"

        when (status) {
            "running" -> {
                val remainingMs = nextTriggerTimestamp - System.currentTimeMillis()
                val intervalFormatted = if (intervalSeconds >= 3600) {
                    val hrs = intervalSeconds / 3600.0
                    if (hrs % 1.0 == 0.0) "${hrs.toInt()}h" else String.format(Locale.US, "%.1fh", hrs)
                } else if (intervalSeconds >= 60) {
                    val mins = intervalSeconds / 60.0
                    if (mins % 1.0 == 0.0) "${mins.toInt()}m" else String.format(Locale.US, "%.1fm", mins)
                } else {
                    "${intervalSeconds.toInt()}s"
                }

                if (remainingMs in 1..60_000L) {
                    val remainingSecs = Math.ceil(remainingMs / 1000.0).toInt()
                    builder.setContentTitle("Upcoming Chime in 1 min")
                        .setContentText("Playing $soundName in ${remainingSecs}s")
                } else if (remainingMs > 60_000L) {
                    val remainingMins = Math.ceil(remainingMs / 60000.0).toInt()
                    val limitStr = if (repeatLimit != null) " • Play $playsCompleted/$repeatLimit" else ""
                    builder.setContentTitle("Audio Repeater: Next chime in ${remainingMins}m")
                        .setContentText("$soundName (every $intervalFormatted)$limitStr")
                } else {
                    val limitStr = if (repeatLimit != null) " • Play $playsCompleted/$repeatLimit" else ""
                    builder.setContentTitle("Audio Repeater: Active")
                        .setContentText("$soundName (every $intervalFormatted)$limitStr")
                }

                builder.addAction(android.R.drawable.ic_menu_close_clear_cancel, "Stop", stopPendingIntent)
            }
            "finished" -> {
                builder.setContentTitle("Audio Repeater: Completed")
                    .setContentText("Completed all $playsCompleted repetitions")
                    .setOngoing(false)
                builder.addAction(android.R.drawable.ic_menu_close_clear_cancel, "Dismiss", stopPendingIntent)
            }
            else -> {
                builder.setContentTitle("Audio Repeater")
                    .setContentText("Ready")
            }
        }

        return builder.build()
    }

    private fun startForegroundWithNotification() {
        val notification = buildNotification()
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
            startForeground(
                NOTIFICATION_ID,
                notification,
                ServiceInfo.FOREGROUND_SERVICE_TYPE_MEDIA_PLAYBACK
            )
        } else {
            startForeground(NOTIFICATION_ID, notification)
        }
    }

    private fun updateNotification() {
        val manager = getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
        manager.notify(NOTIFICATION_ID, buildNotification())
    }

    private fun saveSessionToPrefs() {
        val prefs = getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
        prefs.edit().apply {
            putString("status", status)
            putFloat("intervalSeconds", intervalSeconds.toFloat())
            putInt("repeatLimit", repeatLimit ?: -1)
            putString("audioUri", audioUri)
            putString("audioName", audioName)
            putFloat("volume", volume)
            putInt("playsCompleted", playsCompleted)
            putLong("nextTriggerTimestamp", nextTriggerTimestamp)
            putLong("pausedRemainingMs", pausedRemainingMs)
            apply()
        }
    }

    private fun restoreSessionFromPrefs() {
        val prefs = getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
        status = prefs.getString("status", "idle") ?: "idle"
        intervalSeconds = prefs.getFloat("intervalSeconds", 10.0f).toDouble()
        val limit = prefs.getInt("repeatLimit", -1)
        repeatLimit = if (limit > 0) limit else null
        audioUri = prefs.getString("audioUri", null)
        audioName = prefs.getString("audioName", null)
        volume = prefs.getFloat("volume", 1.0f)
        playsCompleted = prefs.getInt("playsCompleted", 0)
        nextTriggerTimestamp = prefs.getLong("nextTriggerTimestamp", 0L)
        pausedRemainingMs = prefs.getLong("pausedRemainingMs", 0L)
    }

    private fun clearSessionPrefs() {
        val prefs = getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
        prefs.edit().clear().apply()
    }

    fun getStateMap(): Map<String, Any?> {
        val remaining = if (status == "running") {
            val rem = nextTriggerTimestamp - System.currentTimeMillis()
            if (rem > 0) rem else 0L
        } else if (status == "paused") {
            pausedRemainingMs
        } else {
            (intervalSeconds * 1000).toLong()
        }

        return mapOf(
            "status" to status,
            "intervalSeconds" to intervalSeconds,
            "repeatLimit" to repeatLimit,
            "audioUri" to audioUri,
            "audioName" to audioName,
            "volume" to volume.toDouble(),
            "playsCompleted" to playsCompleted,
            "timeRemainingMs" to remaining.toDouble(),
            "nextTriggerTimestamp" to nextTriggerTimestamp.toDouble()
        )
    }

    override fun onDestroy() {
        instance = null
        stopTickTimer()
        if (status != "running") {
            cancelAlarm()
        }
        stopAudioPlayback()
        if (wakeLock?.isHeld == true) {
            wakeLock?.release()
        }
        super.onDestroy()
    }
}
