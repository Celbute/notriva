# Distribuir o APK

O APK para compartilhar fica em `apk/` (fora do git), para celulares de 64 e 32 bits, Android 7 ou mais novo.

## Assinatura

A chave definitiva fica **fora do projeto**, em `~/Documents/NOTRIVA-assinatura`. Nunca a copie para cá. Perder a chave ou a senha impede atualizar o app de quem já instalou. SHA-256 do certificado: `B9:FE:D5:29:A9:E5:74:AF:8D:E6:BD:F6:AB:6C:FE:F0:7C:C8:C6:7E:7E:F8:F3:BE:91:4F:44:35:36:DD:63:11`.

As builds de teste usam a chave de depuração. As duas não se atualizam entre si: trocar exige desinstalar, o que apaga os dados.

## Nova versão

1. Em `app.json`, mude `version` e aumente `android.versionCode`. O Android recusa um número menor que o instalado.
2. Em uma cópia do projeto, para não criar `android/` aqui: `npx expo prebuild --platform android` e, dentro de `android/`, `./gradlew :app:assembleRelease -PreactNativeArchitectures=arm64-v8a,armeabi-v7a`.
3. Assine:

```bash
K=~/Documents/NOTRIVA-assinatura
apksigner sign --ks $K/notriva.keystore --ks-key-alias notriva --ks-pass file:$K/senha.txt --out NOTRIVA.apk app-release.apk
```

4. Confira com `apksigner verify --print-certs NOTRIVA.apk` e instale por cima da versão anterior antes de enviar.

Para a Play Store, o formato é AAB (`bundleRelease`), com a mesma chave.
