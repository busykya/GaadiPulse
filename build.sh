#!/bin/sh
# Builds GaadiPulse.apk without Android Studio, using Ubuntu packages:
#   apt install aapt apksigner zipalign dalvik-exchange libandroid-23-java android-framework-res default-jdk
set -e
cd "$(dirname "$0")"
SRC=app/src/main; OUT=build; JAR=/usr/lib/android-sdk/platforms/android-23/android.jar
[ -f $JAR ] || JAR=/usr/share/maven-repo/com/android/android/23/android-23.jar
RES=/usr/share/android-framework-res/framework-res.apk
rm -rf $OUT; mkdir -p $OUT/gen $OUT/cls
VER="--min-sdk-version 26 --target-sdk-version 34 --version-code 7 --version-name 1.4.1"
aapt2 compile --dir $SRC/res -o $OUT/res.zip
aapt2 link -I $RES --manifest $SRC/AndroidManifest.xml $VER -A $SRC/assets --java $OUT/gen -o $OUT/raw.apk $OUT/res.zip
javac -nowarn -source 8 -target 8 -bootclasspath $JAR -d $OUT/cls $(find $SRC/java $OUT/gen -name '*.java')
dalvik-exchange --dex --min-sdk-version=26 --output=$OUT/classes.dex $OUT/cls
(cd $OUT && zip -q raw.apk classes.dex)
zipalign -f 4 $OUT/raw.apk $OUT/aligned.apk
KEY=${KEYSTORE:-signing/gaadipulse.jks}; PASS=${KEYSTORE_PASS:?Set KEYSTORE_PASS to your signing key password}
if [ ! -f "$KEY" ]; then mkdir -p "$(dirname "$KEY")"
  keytool -genkeypair -keystore "$KEY" -storepass "$PASS" -keypass "$PASS" -alias app -keyalg RSA -keysize 2048 -validity 10000 -dname "CN=GaadiPulse"; fi
apksigner sign --ks "$KEY" --ks-pass "pass:$PASS" --min-sdk-version 26 --out $OUT/GaadiPulse.apk $OUT/aligned.apk
# Play Protect in India blocks downloaded apps that declare any of these, so never ship them.
if aapt2 dump xmltree --file AndroidManifest.xml $OUT/GaadiPulse.apk | grep -E 'RECEIVE_SMS|READ_SMS|NOTIFICATION_LISTENER|BIND_ACCESSIBILITY'; then
  echo "error: blocked permission declared"; exit 1; fi
apksigner verify --min-sdk-version 26 $OUT/GaadiPulse.apk && ls -l $OUT/GaadiPulse.apk
