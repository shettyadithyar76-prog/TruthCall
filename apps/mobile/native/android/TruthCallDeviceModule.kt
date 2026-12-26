package org.truthcall.app

import android.content.Context
import android.provider.CallLog
import android.provider.Telephony
import com.facebook.react.bridge.Arguments
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import com.facebook.react.bridge.ReadableArray

/**
 * Native bridge exposing on-device CallLog and SMS Inbox reads to TruthCall JS.
 * Runs 100% locally; only call numbers are optionally enriched via batch lookup.
 */
class TruthCallDeviceModule(private val reactContext: ReactApplicationContext) :
  ReactContextBaseJavaModule(reactContext) {

  override fun getName(): String = "TruthCallDevice"

  @ReactMethod
  fun getRecentCalls(limit: Int, promise: Promise) {
    val safeLimit = limit.coerceIn(1, 100)
    try {
      val projection = arrayOf(
        CallLog.Calls._ID,
        CallLog.Calls.NUMBER,
        CallLog.Calls.CACHED_NAME,
        CallLog.Calls.TYPE,
        CallLog.Calls.DATE,
        CallLog.Calls.DURATION
      )
      val cursor = reactContext.contentResolver.query(
        CallLog.Calls.CONTENT_URI,
        projection,
        null,
        null,
        "${CallLog.Calls.DATE} DESC"
      )
      val results = Arguments.createArray()
      cursor?.use { c ->
        val idIdx = c.getColumnIndex(CallLog.Calls._ID)
        val numIdx = c.getColumnIndex(CallLog.Calls.NUMBER)
        val nameIdx = c.getColumnIndex(CallLog.Calls.CACHED_NAME)
        val typeIdx = c.getColumnIndex(CallLog.Calls.TYPE)
        val dateIdx = c.getColumnIndex(CallLog.Calls.DATE)
        val durIdx = c.getColumnIndex(CallLog.Calls.DURATION)
        var count = 0
        while (c.moveToNext() && count < safeLimit) {
          val number = if (numIdx >= 0) c.getString(numIdx) ?: "" else ""
          if (number.isBlank()) continue
          val map = Arguments.createMap()
          map.putString("id", if (idIdx >= 0) c.getString(idIdx) ?: "$count" else "$count")
          map.putString("number", number)
          map.putString("cachedName", if (nameIdx >= 0) c.getString(nameIdx) else null)
          val callType = if (typeIdx >= 0) c.getInt(typeIdx) else CallLog.Calls.INCOMING_TYPE
          map.putString(
            "type",
            when (callType) {
              CallLog.Calls.OUTGOING_TYPE -> "outgoing"
              CallLog.Calls.MISSED_TYPE -> "missed"
              CallLog.Calls.REJECTED_TYPE -> "rejected"
              else -> "incoming"
            }
          )
          map.putDouble("date", if (dateIdx >= 0) c.getLong(dateIdx).toDouble() else 0.0)
          map.putInt("duration", if (durIdx >= 0) c.getInt(durIdx) else 0)
          results.pushMap(map)
          count++
        }
      }
      promise.resolve(results)
    } catch (e: SecurityException) {
      promise.reject("E_PERMISSION", "READ_CALL_LOG permission denied", e)
    } catch (e: Exception) {
      promise.reject("E_CALL_LOG", e.message ?: "Failed to read call log", e)
    }
  }

  @ReactMethod
  fun getRecentSms(limit: Int, promise: Promise) {
    val safeLimit = limit.coerceIn(1, 100)
    try {
      val projection = arrayOf(
        Telephony.Sms._ID,
        Telephony.Sms.ADDRESS,
        Telephony.Sms.BODY,
        Telephony.Sms.DATE
      )
      val cursor = reactContext.contentResolver.query(
        Telephony.Sms.Inbox.CONTENT_URI,
        projection,
        null,
        null,
        "${Telephony.Sms.DATE} DESC"
      )
      val results = Arguments.createArray()
      cursor?.use { c ->
        val idIdx = c.getColumnIndex(Telephony.Sms._ID)
        val addrIdx = c.getColumnIndex(Telephony.Sms.ADDRESS)
        val bodyIdx = c.getColumnIndex(Telephony.Sms.BODY)
        val dateIdx = c.getColumnIndex(Telephony.Sms.DATE)
        var count = 0
        while (c.moveToNext() && count < safeLimit) {
          val map = Arguments.createMap()
          map.putString("id", if (idIdx >= 0) c.getString(idIdx) ?: "$count" else "$count")
          map.putString("address", if (addrIdx >= 0) c.getString(addrIdx) ?: "Unknown" else "Unknown")
          map.putString("body", if (bodyIdx >= 0) c.getString(bodyIdx) ?: "" else "")
          map.putDouble("date", if (dateIdx >= 0) c.getLong(dateIdx).toDouble() else 0.0)
          results.pushMap(map)
          count++
        }
      }
      promise.resolve(results)
    } catch (e: SecurityException) {
      promise.reject("E_PERMISSION", "READ_SMS permission denied", e)
    } catch (e: Exception) {
      promise.reject("E_SMS_INBOX", e.message ?: "Failed to read SMS inbox", e)
    }
  }

  @ReactMethod
  fun syncBlocklist(numbers: ReadableArray, promise: Promise) {
    try {
      val prefs = reactContext.getSharedPreferences(
        TruthCallScreeningService.PREFS_NAME,
        Context.MODE_PRIVATE
      )
      val editor = prefs.edit()
      editor.clear()
      editor.putBoolean(TruthCallScreeningService.PREFS_SYNCED_KEY, true)
      for (i in 0 until numbers.size()) {
        val raw = numbers.getString(i) ?: continue
        val normalized = TruthCallScreeningService.normalizePhoneKey(raw) ?: continue
        editor.putBoolean(normalized, true)
      }
      if (editor.commit()) {
        promise.resolve(true)
      } else {
        promise.reject("E_SYNC_COMMIT", "Failed to commit blocklist to SharedPreferences")
      }
    } catch (e: Exception) {
      promise.reject("E_BLOCKLIST_SYNC", e.message ?: "Failed to sync blocklist", e)
    }
  }

  @ReactMethod
  fun setBlockedNumber(number: String, blocked: Boolean, promise: Promise) {
    try {
      val normalized = TruthCallScreeningService.normalizePhoneKey(number)
      if (normalized == null) {
        promise.reject("E_INVALID_NUMBER", "Invalid phone number")
        return
      }
      val prefs = reactContext.getSharedPreferences(
        TruthCallScreeningService.PREFS_NAME,
        Context.MODE_PRIVATE
      )
      val editor = prefs.edit()
      editor.putBoolean(TruthCallScreeningService.PREFS_SYNCED_KEY, true)
      if (blocked) {
        editor.putBoolean(normalized, true)
      } else {
        editor.remove(normalized)
      }
      if (editor.commit()) {
        promise.resolve(true)
      } else {
        promise.reject("E_SYNC_COMMIT", "Failed to update blocked number in SharedPreferences")
      }
    } catch (e: Exception) {
      promise.reject("E_BLOCKLIST_UPDATE", e.message ?: "Failed to update blocked number", e)
    }
  }
}
