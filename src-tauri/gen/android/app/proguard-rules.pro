# Add project specific ProGuard rules here.
-keepattributes SourceFile,LineNumberTable,*Annotation*

# JavaScript Interface
-keepclassmembers class com.louiscalvin.warungku.MainActivity$GoogleAuthBridge {
   public *;
}
-keepclassmembers class * {
   @android.webkit.JavascriptInterface <methods>;
}

# Tauri Core & Runtime
-keep class app.tauri.** { *; }
-keepclassmembers class app.tauri.** { *; }

# Warungku Native Code
-keep class com.louiscalvin.warungku.** { *; }
-keepclassmembers class com.louiscalvin.warungku.** { *; }

# Tauri Barcode Scanner Plugin & Options
-keep class app.tauri.barcodescanner.** { *; }
-keepclassmembers class app.tauri.barcodescanner.** { *; }

# AndroidX CameraX (Crucial - prevents ServiceLoader and Camera2Factory stripping)
-keep class androidx.camera.** { *; }
-keepclassmembers class androidx.camera.** { *; }
-dontwarn androidx.camera.**

# Google ML Kit Barcode Scanning & Vision
-keep class com.google.mlkit.** { *; }
-keepclassmembers class com.google.mlkit.** { *; }
-keep class com.google.android.gms.vision.** { *; }
-keep class com.google.android.gms.internal.mlkit_vision_barcode.** { *; }
-dontwarn com.google.mlkit.**

# Google Identity & Credentials
-keep class androidx.credentials.** { *; }
-keepclassmembers class androidx.credentials.** { *; }
-keep class com.google.android.libraries.identity.googleid.** { *; }
-keepclassmembers class com.google.android.libraries.identity.googleid.** { *; }
-keep class com.google.android.gms.auth.** { *; }
-keepclassmembers class com.google.android.gms.auth.** { *; }
-keep class com.google.android.gms.common.** { *; }
-keepclassmembers class com.google.android.gms.common.** { *; }
-dontwarn com.google.android.gms.auth.**
