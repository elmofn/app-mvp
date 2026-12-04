import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { ArrowLeftIcon } from 'phosphor-react-native';
import React, { useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { WebView } from 'react-native-webview';

import { endpoints } from '@/src/config/env';
import { useAuth } from '@/src/contexts/AuthContext';
import { useT } from '@/src/i18n';
import { colors } from '@/src/theme/colors';
import { fonts } from '@/src/theme/typography';

// Pagar com QR Code: abre a pagina de resgate do lojista (manager) num WebView
// in-app, do mesmo jeito que o document-reader / marketplace.
//
// A pagina identifica a conta pela query string (contrato da pagina):
//   /lojista/testeResgate?handler=Consultar&accountId=<accountId>
// accountId vem do usuario logado (accountDetails.accountId - o mesmo id
// canonico que o app usa no GetAccount e no SSO). Sem accountId (ou sem a base
// configurada no ambiente) cai no estado de "indisponivel".
export default function QrPaymentScreen() {
  const router = useRouter();
  const { t } = useT();
  const { account } = useAuth();

  // Overlay so na 1a carga; navegacoes seguintes dentro da pagina ja mostram o
  // conteudo progressivamente.
  const [initialLoading, setInitialLoading] = useState(true);

  const accountId = account?.accountDetails.accountId ?? '';
  const base = endpoints.travelCashManager;

  const uri =
    accountId && base
      ? `${base}/lojista/testeResgate` +
        `?handler=Consultar` +
        `&accountId=${encodeURIComponent(accountId)}`
      : null;

  return (
    <SafeAreaView style={styles.container} edges={['top', 'left', 'right', 'bottom']}>
      <StatusBar style="dark" />

      <View style={styles.header}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => router.back()}
          activeOpacity={0.7}
          hitSlop={10}
        >
          <ArrowLeftIcon size={24} color={colors.text.dark} weight="bold" />
        </TouchableOpacity>
        <Text style={styles.headerTitle} numberOfLines={1}>
          {t('home.qrPayTitle')}
        </Text>
      </View>

      {uri ? (
        <View style={styles.webviewWrapper}>
          <WebView
            source={{ uri }}
            style={styles.webview}
            // Links target=_blank / window.open abrem na propria WebView em vez
            // de travar numa "nova aba" (mesmo comportamento do marketplace).
            setSupportMultipleWindows={false}
            javaScriptCanOpenWindowsAutomatically
            // Camera: a pagina chama getUserMedia para escanear o QR Code. iOS
            // concede o acesso a camera a WebView (o OS ainda pede a permissao
            // 1x via NSCameraUsageDescription); no Android a RNWebView ja
            // solicita a permissao de runtime. inline + sem gesto para o preview
            // da camera abrir direto.
            mediaCapturePermissionGrantType="grant"
            allowsInlineMediaPlayback
            mediaPlaybackRequiresUserAction={false}
            onLoadEnd={() => setInitialLoading(false)}
          />
          {initialLoading ? (
            <View style={styles.loadingOverlay} pointerEvents="none">
              <ActivityIndicator size="large" color={colors.brand.primary} />
            </View>
          ) : null}
        </View>
      ) : (
        <View style={styles.errorWrapper}>
          <Text style={styles.errorText}>{t('home.scanDocUnavailable')}</Text>
        </View>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#FFFFFF' },

  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    gap: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#EDEDF2',
  },
  backButton: {
    padding: 4,
  },
  headerTitle: {
    flex: 1,
    fontSize: 15,
    fontFamily: fonts.bold,
    color: colors.text.dark,
    letterSpacing: -0.3,
  },

  webviewWrapper: {
    flex: 1,
  },
  webview: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  loadingOverlay: {
    ...StyleSheet.absoluteFillObject,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFFFFF',
  },
  errorWrapper: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 32,
  },
  errorText: {
    fontSize: 14,
    fontFamily: fonts.regular,
    color: colors.text.muted,
    textAlign: 'center',
    lineHeight: 20,
  },
});
