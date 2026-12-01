package com.louiscalvin.warungku

import android.app.Activity
import android.content.Intent
import android.content.pm.PackageManager
import android.os.Build
import android.os.Bundle
import android.webkit.JavascriptInterface
import android.webkit.WebView
import androidx.activity.enableEdgeToEdge
import androidx.activity.result.contract.ActivityResultContracts
import androidx.annotation.Keep
import com.google.android.gms.auth.api.signin.GoogleSignIn
import com.google.android.gms.auth.api.signin.GoogleSignInAccount
import com.google.android.gms.auth.api.signin.GoogleSignInOptions
import com.google.android.gms.auth.api.signin.GoogleSignInStatusCodes
import com.google.android.gms.common.api.ApiException
import org.json.JSONObject
import java.security.MessageDigest

class MainActivity : TauriActivity() {
  private var tauriWebView: WebView? = null

  private val googleSignInLauncher = registerForActivityResult(
    ActivityResultContracts.StartActivityForResult()
  ) { result ->
    handleGoogleSignInResult(result.resultCode, result.data)
  }

  override fun onCreate(savedInstanceState: Bundle?) {
    enableEdgeToEdge()
    Thread.setDefaultUncaughtExceptionHandler { thread, throwable ->
      android.util.Log.e("WarungkuCrash", "FATAL CRASH in thread ${thread.name}: ${throwable.message}", throwable)
      throwable.printStackTrace()
    }
    super.onCreate(savedInstanceState)
  }

  override fun onWebViewCreate(webView: WebView) {
    super.onWebViewCreate(webView)
    tauriWebView = webView
    webView.addJavascriptInterface(GoogleAuthBridge(), "WarungkuAndroidAuth")
  }

  private fun dispatchAuthResult(payload: JSONObject) {
    val quoted = JSONObject.quote(payload.toString())
    tauriWebView?.post {
      tauriWebView?.evaluateJavascript(
        "window.__onWarungkuGoogleAuthResult && window.__onWarungkuGoogleAuthResult($quoted)",
        null
      )
    }
  }

  private fun getAppSha1(): String {
    return try {
      val signatures = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) {
        val info = packageManager.getPackageInfo(packageName, PackageManager.GET_SIGNING_CERTIFICATES)
        info.signingInfo?.apkContentsSigners
      } else {
        @Suppress("DEPRECATION")
        val info = packageManager.getPackageInfo(packageName, PackageManager.GET_SIGNATURES)
        @Suppress("DEPRECATION")
        info.signatures
      }
      if (!signatures.isNullOrEmpty()) {
        val md = MessageDigest.getInstance("SHA-1")
        val digest = md.digest(signatures[0].toByteArray())
        digest.joinToString(":") { "%02X".format(it) }
      } else {
        "TIDAK_TERDETEKSI"
      }
    } catch (e: Exception) {
      "ERROR: ${e.message}"
    }
  }

  private fun handleGoogleSignInResult(resultCode: Int, data: Intent?) {
    if (resultCode == Activity.RESULT_CANCELED && (data == null || !hasSignInResult(data))) {
      android.util.Log.d("WarungkuAuth", "Google Sign-In prompt was cancelled by user")
      dispatchAuthResult(
        JSONObject().apply {
          put("success", false)
          put("cancelled", true)
          put("message", "Pemilihan akun Google dibatalkan.")
        }
      )
      return
    }

    try {
      val task = GoogleSignIn.getSignedInAccountFromIntent(data)
      val account: GoogleSignInAccount = task.getResult(ApiException::class.java)
      val idToken = account.idToken
      if (!idToken.isNullOrBlank()) {
        val payload = JSONObject().apply {
          put("success", true)
          put("idToken", idToken)
          put("email", account.email ?: "")
          put("displayName", account.displayName ?: "")
        }
        dispatchAuthResult(payload)
      } else {
        android.util.Log.w("WarungkuAuth", "GoogleSignInAccount succeeded but idToken was null")
        dispatchAuthResult(
          JSONObject().apply {
            put("success", false)
            put("cancelled", false)
            put("message", "ID Token Google tidak ditemukan. Pastikan Web Client ID benar.")
          }
        )
      }
    } catch (e: ApiException) {
      android.util.Log.w("WarungkuAuth", "GoogleSignIn ApiException: statusCode=${e.statusCode}, message=${e.message}")
      if (e.statusCode == GoogleSignInStatusCodes.SIGN_IN_CANCELLED || e.statusCode == 12501) {
        dispatchAuthResult(
          JSONObject().apply {
            put("success", false)
            put("cancelled", true)
            put("message", "Pemilihan akun Google dibatalkan.")
          }
        )
      } else {
        val friendlyMessage = when (e.statusCode) {
          GoogleSignInStatusCodes.DEVELOPER_ERROR -> {
            val sha1 = getAppSha1()
            "Developer Error (Status 10):\n" +
            "Aplikasi di HP ini bertanda tangan (SHA-1):\n$sha1\n\n" +
            "Pastikan SHA-1 di atas terdaftar di Google Cloud Console (Project ID: 592074623126, Package: $packageName)."
          }
          GoogleSignInStatusCodes.NETWORK_ERROR -> "Koneksi jaringan bermasalah saat login Google. Periksa koneksi internet Anda."
          else -> e.localizedMessage ?: "Gagal login dengan Google (Status ${e.statusCode})."
        }
        dispatchAuthResult(
          JSONObject().apply {
            put("success", false)
            put("cancelled", false)
            put("statusCode", e.statusCode)
            put("message", friendlyMessage)
          }
        )
      }
    } catch (e: Exception) {
      android.util.Log.e("WarungkuAuth", "Unexpected error in handleGoogleSignInResult", e)
      dispatchAuthResult(
        JSONObject().apply {
          put("success", false)
          put("cancelled", false)
          put("message", e.localizedMessage ?: "Terjadi kesalahan saat masuk dengan Google.")
        }
      )
    }
  }

  private fun hasSignInResult(data: Intent): Boolean {
    return data.hasExtra("googleSignInStatus") || data.hasExtra("googleSignInAccount")
  }

  @Keep
  inner class GoogleAuthBridge {
    @Keep
    @JavascriptInterface
    fun isAvailable(): Boolean = true

    @Keep
    @JavascriptInterface
    fun getAppSigningSha1(): String = getAppSha1()

    @Keep
    @JavascriptInterface
    fun signInWithGoogle(serverClientId: String) {
      runOnUiThread {
        try {
          val cleanClientId = serverClientId.trim()
          val gso = GoogleSignInOptions.Builder(GoogleSignInOptions.DEFAULT_SIGN_IN)
            .requestIdToken(cleanClientId)
            .requestEmail()
            .requestProfile()
            .build()

          val googleSignInClient = GoogleSignIn.getClient(this@MainActivity, gso)
          // Selalu signOut terlebih dahulu agar Bottom Sheet "Choose an account" selalu muncul
          googleSignInClient.signOut().addOnCompleteListener {
            val signInIntent = googleSignInClient.signInIntent
            googleSignInLauncher.launch(signInIntent)
          }
        } catch (e: Exception) {
          android.util.Log.e("WarungkuAuth", "Failed to launch GoogleSignIn intent", e)
          dispatchAuthResult(
            JSONObject().apply {
              put("success", false)
              put("cancelled", false)
              put("message", "Gagal membuka pilihan akun Google: ${e.message}")
            }
          )
        }
      }
    }
  }
}
