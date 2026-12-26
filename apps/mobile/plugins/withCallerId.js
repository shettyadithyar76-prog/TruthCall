const fs = require("node:fs");
const path = require("node:path");
const {
  withAndroidManifest,
  withDangerousMod,
  withGradleProperties,
  withMainApplication
} = require("@expo/config-plugins");

/**
 * Expo Config Plugin that registers Android's CallScreeningService,
 * TruthCallSmsReceiver, and TruthCallDevice native modules, and copies the
 * native Kotlin caller ID handlers during `expo prebuild`.
 *
 * Note: iOS Call Directory (`native/ios/TruthCallDirectoryHandler.swift`) is
 * currently a scaffold and is not wired into an Xcode extension target here.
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

      app.receiver = app.receiver || [];
      const receiverExists = app.receiver.some(
        (r) => r.$?.["android:name"] === ".TruthCallSmsReceiver"
      );
      if (!receiverExists) {
        app.receiver.push({
          $: {
            "android:name": ".TruthCallSmsReceiver",
            "android:permission": "android.permission.BROADCAST_SMS",
            "android:exported": "true"
          },
          "intent-filter": [
            {
              $: { "android:priority": "999" },
              action: [{ $: { "android:name": "android.provider.Telephony.SMS_RECEIVED" } }]
            }
          ]
        });
      }
    }
    return mod;
  });

  config = withMainApplication(config, (mod) => {
    const contents = mod.modResults.contents;
    if (!contents.includes("TruthCallDevicePackage()")) {
      if (mod.modResults.language === "kt") {
        mod.modResults.contents = contents.replace(
          "PackageList(this).packages.apply {",
          "PackageList(this).packages.apply {\n              add(TruthCallDevicePackage())"
        );
      } else {
        mod.modResults.contents = contents.replace(
          "return packages;",
          "packages.add(new TruthCallDevicePackage());\n      return packages;"
        );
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
      const files = [
        "TruthCallScreeningService.kt",
        "TruthCallDeviceModule.kt",
        "TruthCallDevicePackage.kt",
        "TruthCallSmsReceiver.kt"
      ];
      for (const file of files) {
        const src = path.join(mod.modRequest.projectRoot, "native/android", file);
        if (fs.existsSync(src)) {
          fs.copyFileSync(src, path.join(pkgPath, file));
        }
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
