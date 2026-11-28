#!/bin/sh
# Fails if any advertising SDK, analytics tracker, or ad network domain appears in the project.
set -e
cd "$(dirname "$0")/.." || exit 1

PATTERN='GoogleMobileAds|AdMob|GADMobile|AppLovin|IronSource|Unity ?Ads|Facebook ?Audience|FBAudienceNetwork|Firebase|Crashlytics|AppsFlyer|Adjust|Mixpanel|Amplitude|doubleclick|googleadservices|adservice|googlesyndication|googletagmanager|google-analytics|gtag\(|fbq\(|taboola|outbrain|adnxs|criteo|segment\.io|hotjar|posthog|sentry\.io'

if grep -RIEn "$PATTERN" src public index.html package.json; then
  echo "FAIL: ad or tracking reference found"
  exit 1
fi

echo "OK: zero ad SDKs, trackers, or monetization scripts detected"
