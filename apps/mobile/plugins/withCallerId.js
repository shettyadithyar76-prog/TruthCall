const fs = require("node:fs");
const path = require("node:path");
const { withAndroidManifest, withDangerousMod, withGradleProperties } = require("@expo/config-plugins");

/**
 * Expo Config Plugin that registers Android's CallScreeningService and copies
 * the native Kotlin/Swift caller ID handlers during `expo prebuild`.
 */
module.exports = function withCallerId(config) {
  config = withAndroidManifest(config, (mod) => {
    const app = mod.modResults.manifest.application?.[0];
    if (app) {
      app.service = app.service || [];
      const exists = app.service.some(
        (s) => s.$?.["android:name"] === ".TruthCallScreeningService"
      );
      if (!exists) {
        app.service.push({
          $: {
            "android:name": ".TruthCallScreeningService",
            "android:permission": "android.permission.BIND_SCREENING_SERVICE",
            "android:exported": "true"
          },
          "intent-filter": [
            {
              action: [{ $: { "android:name": "android.telecom.CallScreeningService" } }]
            }
          ]
        });
      }
    }
    return mod;
  });

  config = withDangerousMod(config, [
    "android",
    async (mod) => {
      const pkgPath = path.join(
        mod.modRequest.platformProjectRoot,
        "app/src/main/java/org/truthcall/app"
      );
      fs.mkdirSync(pkgPath, { recursive: true });
      const src = path.join(mod.modRequest.projectRoot, "native/android/TruthCallScreeningService.kt");
      if (fs.existsSync(src)) {
        fs.copyFileSync(src, path.join(pkgPath, "TruthCallScreeningService.kt"));
      }
      return mod;
    }
  ]);

  config = withGradleProperties(config, (mod) => {
    const overrides = {
      reactNativeArchitectures: "arm64-v8a,x86_64",
      "android.enableProguardInReleaseBuilds": "true",
      "android.enableShrinkResourcesInReleaseBuilds": "true"
    };
    for (const [key, value] of Object.entries(overrides)) {
      const existing = mod.modResults.find((item) => item.type === "property" && item.key === key);
      if (existing) {
        existing.value = value;
      } else {
        mod.modResults.push({ type: "property", key, value });
      }
    }
    return mod;
  });

  return config;
};
