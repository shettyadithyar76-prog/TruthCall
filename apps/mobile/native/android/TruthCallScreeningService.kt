package org.truthcall.app

import android.content.SharedPreferences
import android.database.sqlite.SQLiteDatabase
import android.net.Uri
import android.telecom.Call
import android.telecom.CallScreeningService
import android.telephony.PhoneNumberUtils
import android.telephony.TelephonyManager
import java.io.File
import java.util.Locale

class TruthCallScreeningService : CallScreeningService() {
    override fun onScreenCall(callDetails: Call.Details) {
        val handle: Uri? = callDetails.handle
        val incomingNumber = handle?.schemeSpecificPart ?: ""

        val prefs = getSharedPreferences(PREFS_NAME, MODE_PRIVATE)
        val countryIso = resolveCountryIso()
        val isBlocked = isNumberBlocked(incomingNumber, countryIso, prefs)

        val response = CallResponse.Builder()
            .setDisallowCall(isBlocked)
            .setRejectCall(isBlocked)
            .setSkipCallLog(false)
            .setSkipNotification(isBlocked)
            .build()

        respondToCall(callDetails, response)
    }

    private fun resolveCountryIso(): String {
        val telephony = getSystemService(TELEPHONY_SERVICE) as? TelephonyManager
        val raw = telephony?.networkCountryIso?.takeIf { it.isNotBlank() }
            ?: telephony?.simCountryIso?.takeIf { it.isNotBlank() }
            ?: Locale.getDefault().country
        return raw.trim().uppercase(Locale.ROOT)
    }

    private fun isNumberBlocked(
        incomingNumber: String,
        countryIso: String,
        prefs: SharedPreferences
    ): Boolean {
        if (incomingNumber.isBlank()) return false

        if (prefs.all.isEmpty()) {
            val dbNumbers = readOfflineDbNumbers()
            if (dbNumbers.isNotEmpty()) {
                return matchBlockedNumber(
                    incomingNumber = incomingNumber,
                    countryIso = countryIso,
                    isExactBlocked = { candidate -> dbNumbers.contains(candidate) },
                    blockedE164Provider = { dbNumbers },
                    formatToE164 = ::safeFormatToE164
                )
            }
        }

        return matchBlockedNumber(
            incomingNumber = incomingNumber,
            countryIso = countryIso,
            isExactBlocked = { candidate ->
                candidate != PREFS_SYNCED_KEY && prefs.getBoolean(candidate, false)
            },
            blockedE164Provider = {
                prefs.all.entries.mapNotNull { (key, value) ->
                    if (value == true && key != PREFS_SYNCED_KEY && key.startsWith("+")) key else null
                }
            },
            formatToE164 = ::safeFormatToE164
        )
    }

    private fun readOfflineDbNumbers(): Set<String> {
        val candidates = listOf(
            File(applicationContext.filesDir, "SQLite/truthcall_offline.db"),
            applicationContext.getDatabasePath("truthcall_offline.db")
        )
        val dbFile = candidates.firstOrNull { it.exists() && it.isFile } ?: return emptySet()
        return try {
            val results = HashSet<String>()
            SQLiteDatabase.openDatabase(dbFile.absolutePath, null, SQLiteDatabase.OPEN_READONLY).use { db ->
                db.rawQuery("SELECT phone_e164 FROM offline_spam WHERE spam_score > 0", null).use { cursor ->
                    while (cursor.moveToNext()) {
                        val raw = cursor.getString(0) ?: continue
                        val normalized = normalizePhoneKey(raw) ?: continue
                        results.add(normalized)
                    }
                }
            }
            results
        } catch (_: Exception) {
            emptySet()
        }
    }

    private fun safeFormatToE164(number: String, countryIso: String): String? {
        if (countryIso.isEmpty()) return null
        return try {
            PhoneNumberUtils.formatNumberToE164(number, countryIso)
        } catch (_: Exception) {
            null
        }
    }

    companion object {
        const val PREFS_NAME = "truthcall_blocklist"
        const val PREFS_SYNCED_KEY = "__truthcall_synced__"

        fun stripPhoneFormatting(raw: String): String {
            var s = raw.trim()
            if (s.startsWith("sip:", ignoreCase = true)) {
                s = s.substring(4)
            } else if (s.startsWith("tel:", ignoreCase = true)) {
                s = s.substring(4)
            }
            s = s.substringBefore(";")
                .substringBefore(",")
                .substringBefore("@")
                .trim()
            val sb = StringBuilder(s.length)
            for (ch in s) {
                if (ch.isWhitespace() || ch == '-' || ch == '(' || ch == ')' || ch == '.') {
                    continue
                }
                sb.append(ch)
            }
            return sb.toString()
        }

        fun normalizePhoneKey(raw: String): String? {
            val stripped = stripPhoneFormatting(raw)
            if (stripped.isEmpty()) return null
            val hasPlus = stripped.startsWith("+")
            val digits = stripped.filter { it.isDigit() }
            if (digits.length < 4) return null
            return if (hasPlus) "+$digits" else digits
        }

        fun matchBlockedNumber(
            incomingNumber: String,
            countryIso: String,
            isExactBlocked: (String) -> Boolean,
            blockedE164Provider: () -> Iterable<String>,
            formatToE164: (String, String) -> String? = { _, _ -> null }
        ): Boolean {
            if (incomingNumber.isBlank()) return false
            if (isExactBlocked(incomingNumber)) return true

            val stripped = stripPhoneFormatting(incomingNumber)
            val canonical = normalizePhoneKey(incomingNumber) ?: return false
            if (isExactBlocked(canonical)) return true

            if (!canonical.startsWith("+")) {
                val digits = canonical
                if (digits.startsWith("00") && digits.length >= 9) {
                    val iddE164 = "+${digits.drop(2)}"
                    if (isExactBlocked(iddE164)) return true
                }

                val normalizedCountry = countryIso.trim().uppercase(Locale.ROOT)
                if (normalizedCountry.isNotEmpty()) {
                    val e164 = formatToE164(stripped, normalizedCountry)
                    if (!e164.isNullOrBlank() && isExactBlocked(e164)) return true
                }

                val nationalDigits = digits.trimStart('0')
                if (digits.length >= 7 || nationalDigits.length >= 7) {
                    for (blockedKey in blockedE164Provider()) {
                        if (!blockedKey.startsWith("+")) continue
                        val keyDigits = blockedKey.drop(1)
                        if (digits.length >= 7 && keyDigits == digits) return true
                        if (
                            nationalDigits.length >= 7 &&
                            keyDigits.endsWith(nationalDigits) &&
                            (keyDigits.length - nationalDigits.length) in 0..3
                        ) {
                            return true
                        }
                    }
                }
            }

            return false
        }
    }
}
