package org.truthcall.app

import android.app.NotificationChannel
import android.app.NotificationManager
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.os.Build
import android.provider.Telephony
import androidx.core.app.NotificationCompat

/**
 * 100% on-device incoming SMS phishing/spam detector.
 * Never uploads SMS body text to any server; posts a local alert when riskScore >= 60.
 */
class TruthCallSmsReceiver : BroadcastReceiver() {
  override fun onReceive(context: Context, intent: Intent) {
    if (Telephony.Sms.Intents.SMS_RECEIVED_ACTION != intent.action) return
    val messages = Telephony.Sms.Intents.getMessagesFromIntent(intent)
    if (messages.isEmpty()) return

    val sender = messages.first().originatingAddress ?: "Unknown"
    val body = messages.joinToString(separator = "") { it.messageBody ?: "" }
    val score = scoreSms(body)
    if (score < 60) return

    showAlert(context, sender, score)
  }

  private fun scoreSms(message: String): Int {
    val rules = listOf(
      30 to Regex("\\b(bit\\.ly|tinyurl\\.com|t\\.co|rb\\.gy|cutt\\.ly|goo\\.gl)\\b", RegexOption.IGNORE_CASE),
      15 to Regex("https?://\\S+", RegexOption.IGNORE_CASE),
      30 to Regex("\\b(suspended|blocked|verify immediately|kyc|account locked|unauthorized)\\b", RegexOption.IGNORE_CASE),
      30 to Regex("\\b(won|winner|lottery|claim your prize|free gift|congratulations)\\b", RegexOption.IGNORE_CASE),
      25 to Regex("\\b(share otp|pin|cvv|bank account|wire transfer|urgent payment)\\b", RegexOption.IGNORE_CASE),
      25 to Regex("\\b(guaranteed return|double your|airdrop|wallet connect|seed phrase)\\b", RegexOption.IGNORE_CASE)
    )
    var total = 0
    for ((weight, regex) in rules) {
      if (regex.containsMatchIn(message)) {
        total += weight
      }
    }
    return total.coerceAtMost(100)
  }

  private fun showAlert(context: Context, sender: String, score: Int) {
    val manager = context.getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
    val channelId = "truthcall_sms_alerts"
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
      val channel = NotificationChannel(
        channelId,
        "TruthCall SMS Alerts",
        NotificationManager.IMPORTANCE_HIGH
      )
      manager.createNotificationChannel(channel)
    }

    val notification = NotificationCompat.Builder(context, channelId)
      .setSmallIcon(android.R.drawable.ic_dialog_alert)
      .setContentTitle("Suspicious SMS from $sender")
      .setContentText("On-device spam risk score: $score/100. Avoid clicking links or sharing OTPs.")
      .setPriority(NotificationCompat.PRIORITY_HIGH)
      .setAutoCancel(true)
      .build()

    manager.notify((sender + System.currentTimeMillis()).hashCode(), notification)
  }
}
