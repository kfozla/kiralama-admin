"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  MessageCircle,
  Link2,
  Unlink,
  RefreshCw,
  Loader2,
  AlertCircle,
  CheckCircle2,
  ShieldCheck,
  ExternalLink,
} from "lucide-react";

import {
  startWhatsAppOAuth,
  completeWhatsAppOAuth,
  getWhatsAppAccounts,
  disconnectWhatsAppAccount,
  getWhatsAppApiError,
} from "@/app/lib/whatsappIntegration.service";

const SDK_VERSION = "v27.0";

let sdkPromise = null;

function loadFacebookSDK() {
  if (typeof window === "undefined") {
    return Promise.reject(new Error("Browser gerekli."));
  }

  if (window.FB) {
    return Promise.resolve(window.FB);
  }

  if (sdkPromise) return sdkPromise;

  sdkPromise = new Promise((resolve, reject) => {
    const script = document.createElement("script");

    script.src = "https://connect.facebook.net/en_US/sdk.js";
    script.async = true;
    script.crossOrigin = "anonymous";

    script.onload = () => {
      if (window.FB) resolve(window.FB);
      else reject(new Error("Meta SDK yüklenemedi."));
    };

    script.onerror = () => {
      reject(new Error("Meta SDK indirilemedi."));
    };

    document.body.appendChild(script);
  }).catch((error) => {
    sdkPromise = null;
    throw error;
  });

  return sdkPromise;
}

function normalizeUtc(value) {
  if (!value) return null;

  const normalized = /Z$|[+-]\d{2}:\d{2}$/.test(value) ? value : `${value}Z`;

  const date = new Date(normalized);

  return Number.isNaN(date.getTime()) ? null : date;
}

function formatDate(value) {
  const date = normalizeUtc(value);

  return date ? date.toLocaleString("tr-TR") : "Bilinmiyor";
}

function validMetaOrigin(origin) {
  try {
    const url = new URL(origin);

    return (
      url.protocol === "https:" &&
      (url.hostname === "facebook.com" ||
        url.hostname.endsWith(".facebook.com"))
    );
  } catch {
    return false;
  }
}

export default function WhatsAppEntegrasyonu() {
  const [accounts, setAccounts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [sdkReady, setSdkReady] = useState(false);
  const [signupConfig, setSignupConfig] = useState(null);
  const [connecting, setConnecting] = useState(false);
  const [disconnectingId, setDisconnectingId] = useState(null);

  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const attemptRef = useRef(null);
  const mountedRef = useRef(true);

  const loadAccounts = useCallback(async () => {
    setLoading(true);

    try {
      const data = await getWhatsAppAccounts();

      if (mountedRef.current) {
        setAccounts(Array.isArray(data) ? data : []);
      }
    } catch (err) {
      if (mountedRef.current) {
        setError(getWhatsAppApiError(err));
      }
    } finally {
      if (mountedRef.current) {
        setLoading(false);
      }
    }
  }, []);

  const prepareSignup = useCallback(async () => {
    const [FB, config] = await Promise.all([
      loadFacebookSDK(),
      startWhatsAppOAuth(),
    ]);

    if (!config?.state || !config?.appId || !config?.configId) {
      throw new Error("WhatsApp OAuth ayarları eksik.");
    }

    FB.init({
      appId: config.appId,
      cookie: true,
      xfbml: false,
      version: SDK_VERSION,
    });

    const prepared = {
      ...config,
      preparedAt: Date.now(),
    };

    if (mountedRef.current) {
      setSignupConfig(prepared);
      setSdkReady(true);
    }

    return prepared;
  }, []);

  useEffect(() => {
    mountedRef.current = true;

    loadAccounts();

    prepareSignup().catch((err) => {
      if (mountedRef.current) {
        setError(getWhatsAppApiError(err));
        setSdkReady(false);
      }
    });

    return () => {
      mountedRef.current = false;
    };
  }, [loadAccounts, prepareSignup]);

  const finishAttempt = useCallback(
    async (attempt) => {
      if (!attempt || attempt.completing) return;

      if (!attempt.code || !attempt.wabaId || !attempt.phoneNumberId) {
        return;
      }

      attempt.completing = true;

      try {
        await completeWhatsAppOAuth({
          state: attempt.state,
          code: attempt.code,
          wabaId: attempt.wabaId,
          phoneNumberId: attempt.phoneNumberId,
        });

        if (!mountedRef.current) return;

        setNotice(
          "WhatsApp hesabı kaydedildi. Telefon numarasının Cloud API kayıt durumunu ayrıca doğrulayın.",
        );

        setError("");
        await loadAccounts();
      } catch (err) {
        if (mountedRef.current) {
          setError(getWhatsAppApiError(err));
        }
      } finally {
        if (attemptRef.current === attempt) {
          attemptRef.current = null;
        }

        if (mountedRef.current) {
          setConnecting(false);
        }

        // Sonraki baglama islemi icin yeni state.
        prepareSignup().catch(() => {
          if (mountedRef.current) {
            setSignupConfig(null);
            setSdkReady(false);
          }
        });
      }
    },
    [loadAccounts, prepareSignup],
  );

  useEffect(() => {
    function handleMetaMessage(event) {
      if (!validMetaOrigin(event.origin)) return;

      let payload;

      try {
        payload =
          typeof event.data === "string" ? JSON.parse(event.data) : event.data;
      } catch {
        return;
      }

      if (payload?.type !== "WA_EMBEDDED_SIGNUP") {
        return;
      }

      const attempt = attemptRef.current;

      if (!attempt) return;

      if (payload.event === "FINISH") {
        const wabaId = payload.data?.waba_id;
        const phoneNumberId = payload.data?.phone_number_id;

        if (!wabaId || !phoneNumberId) {
          setError("Meta, WhatsApp hesap bilgilerini eksik gönderdi.");
          setConnecting(false);
          attemptRef.current = null;
          return;
        }

        attempt.wabaId = String(wabaId);
        attempt.phoneNumberId = String(phoneNumberId);

        finishAttempt(attempt);
      } else if (payload.event === "CANCEL" || payload.event === "ERROR") {
        setError(
          payload.event === "CANCEL"
            ? "WhatsApp bağlantı işlemi iptal edildi."
            : "Meta hesap bağlama işlemi hata verdi.",
        );

        setConnecting(false);
        attemptRef.current = null;
      }
    }

    window.addEventListener("message", handleMetaMessage);

    return () => {
      window.removeEventListener("message", handleMetaMessage);
    };
  }, [finishAttempt]);

  function connectWhatsApp() {
    if (connecting || !sdkReady || !signupConfig) {
      return;
    }

    // State 10 dakika gecerli.
    // Guvenli tarafta kalmak icin 8 dakika kullaniyoruz.
    if (Date.now() - signupConfig.preparedAt > 8 * 60 * 1000) {
      setError("Bağlantı oturumu eskidi. Önce bağlantı ayarlarını yenileyin.");
      return;
    }

    setError("");
    setNotice("");
    setConnecting(true);

    const attempt = {
      state: signupConfig.state,
      code: null,
      wabaId: null,
      phoneNumberId: null,
      completing: false,
    };

    attemptRef.current = attempt;
    setSignupConfig(null);
    setSdkReady(false);

    // Bu cagrinin dogrudan click handler icinde
    // olmasi popup engelleyicileri icin onemli.
    window.FB.login(
      (response) => {
        if (attemptRef.current !== attempt) {
          return;
        }

        const code = response?.authResponse?.code;

        if (!code) {
          setError(
            "Meta yetkilendirme kodu alınamadı veya işlem iptal edildi.",
          );
          setConnecting(false);
          attemptRef.current = null;

          prepareSignup().catch(() => {});
          return;
        }

        attempt.code = code;
        finishAttempt(attempt);
      },
      {
        config_id: signupConfig.configId,
        response_type: "code",
        override_default_response_type: true,
        extras: {
          setup: {},
          sessionInfoVersion: "3",
        },
      },
    );
  }

  async function refresh() {
    setError("");
    setNotice("");

    await loadAccounts();

    try {
      await prepareSignup();
    } catch (err) {
      setError(getWhatsAppApiError(err));
    }
  }

  async function disconnect(account) {
    if (disconnectingId !== null || connecting) return;

    const confirmed = window.confirm(
      `${account.displayPhoneNumber || account.phoneNumberId} numarasının bağlantısını kesmek istiyor musunuz?\n\nMesaj geçmişi korunacak ancak bu panelden WhatsApp mesajlaşması duracak.`,
    );

    if (!confirmed) return;

    setDisconnectingId(account.id);
    setError("");
    setNotice("");

    try {
      await disconnectWhatsAppAccount(account.id);

      setNotice("WhatsApp bağlantısı kesildi. Mesaj geçmişiniz korundu.");

      await loadAccounts();
    } catch (err) {
      setError(getWhatsAppApiError(err));
    } finally {
      setDisconnectingId(null);
    }
  }

  const connectedAccounts = accounts.filter((account) => account.isConnected);

  const isBusy = connecting || disconnectingId !== null;

  return (
    <div className="space-y-6">
      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 p-5 sm:p-6">
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-green-50 p-3 text-green-600">
              <MessageCircle size={22} />
            </div>

            <div>
              <h2 className="font-bold text-slate-900">WhatsApp Business</h2>

              <p className="mt-1 text-xs text-slate-500">
                WhatsApp Cloud API hesap bağlantısı
              </p>
            </div>
          </div>

          {!loading && (
            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold ${
                connectedAccounts.length > 0
                  ? "bg-emerald-50 text-emerald-700"
                  : "bg-slate-100 text-slate-600"
              }`}
            >
              <span
                className={`h-2 w-2 rounded-full ${
                  connectedAccounts.length > 0
                    ? "bg-emerald-500"
                    : "bg-slate-400"
                }`}
              />

              {connectedAccounts.length > 0
                ? `${connectedAccounts.length} Hesap Bağlı`
                : "Bağlı Değil"}
            </span>
          )}
        </div>

        <div className="space-y-5 p-5 sm:p-6">
          {error && (
            <div
              role="alert"
              className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700"
            >
              <AlertCircle size={18} className="mt-0.5 shrink-0" />
              <p>{error}</p>
            </div>
          )}

          {notice && (
            <div
              role="status"
              className="flex items-start gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-700"
            >
              <CheckCircle2 size={18} className="mt-0.5 shrink-0" />
              <p>{notice}</p>
            </div>
          )}

          {loading ? (
            <div className="flex min-h-[180px] flex-col items-center justify-center gap-3">
              <Loader2 size={30} className="animate-spin text-blue-600" />
              <p className="text-sm text-slate-500">
                WhatsApp hesapları yükleniyor...
              </p>
            </div>
          ) : connectedAccounts.length > 0 ? (
            <div className="space-y-3">
              {connectedAccounts.map((account) => (
                <div
                  key={account.id}
                  className="rounded-xl border border-slate-200 bg-slate-50/60 p-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-4">
                    <div className="flex min-w-0 items-center gap-3">
                      <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full border border-slate-200 bg-white text-green-600">
                        <MessageCircle size={23} />
                      </div>

                      <div className="min-w-0">
                        <p className="text-sm font-bold text-slate-900">
                          {account.displayPhoneNumber || account.phoneNumberId}
                        </p>

                        <p className="mt-1 text-xs text-slate-500">
                          WhatsApp Business
                        </p>

                        <p className="mt-1 flex items-center gap-1 text-xs text-emerald-600">
                          <CheckCircle2 size={13} />
                          Hesap bağlı
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => disconnect(account)}
                      disabled={isBusy}
                      className="inline-flex items-center gap-2 rounded-xl border border-red-200 bg-white px-4 py-2.5 text-sm font-semibold text-red-600 transition hover:bg-red-50 disabled:opacity-50"
                    >
                      {disconnectingId === account.id ? (
                        <Loader2 size={16} className="animate-spin" />
                      ) : (
                        <Unlink size={16} />
                      )}
                      Bağlantıyı Kes
                    </button>
                  </div>

                  <div className="mt-4 grid grid-cols-1 gap-3 border-t border-slate-200 pt-4 sm:grid-cols-2">
                    <div>
                      <p className="text-xs text-slate-500">
                        Telefon Numarası ID
                      </p>
                      <p className="mt-1 break-all text-xs font-medium text-slate-700">
                        {account.phoneNumberId}
                      </p>
                    </div>

                    <div>
                      <p className="text-xs text-slate-500">WABA ID</p>
                      <p className="mt-1 break-all text-xs font-medium text-slate-700">
                        {account.wabaId || "—"}
                      </p>
                    </div>

                    <div>
                      <p className="text-xs text-slate-500">Son bağlantı</p>
                      <p className="mt-1 text-xs font-medium text-slate-700">
                        {formatDate(account.tokenUpdatedAt)}
                      </p>
                    </div>

                    <div>
                      <p className="text-xs text-slate-500">Bağlantı türü</p>
                      <p className="mt-1 text-xs font-medium text-slate-700">
                        Meta Embedded Signup
                      </p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-200 bg-slate-50/50 px-5 py-10 text-center">
              <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-white text-slate-400 shadow-sm">
                <MessageCircle size={30} />
              </div>

              <h3 className="mt-4 text-sm font-bold text-slate-900">
                WhatsApp hesabı bağlı değil
              </h3>

              <p className="mt-2 max-w-sm text-xs leading-5 text-slate-500">
                WhatsApp Business hesabınızı bağlayarak müşteri mesajlarını
                yönetim panelinizden takip etmeye başlayın.
              </p>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-5">
            <p className="max-w-md text-xs leading-5 text-slate-500">
              Meta hesabınız üzerinden işletmenizi ve WhatsApp Business
              numaranızı yetkilendirin.
            </p>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={refresh}
                disabled={isBusy || loading}
                title="Bağlantı ayarlarını ve hesapları yenile"
                className="inline-flex h-11 items-center justify-center rounded-xl border border-slate-200 bg-white px-3 text-slate-600 hover:bg-slate-50 disabled:opacity-50"
              >
                <RefreshCw size={17} />
              </button>

              <button
                type="button"
                onClick={connectWhatsApp}
                disabled={isBusy || !sdkReady || !signupConfig}
                className="inline-flex h-11 items-center gap-2 rounded-xl bg-blue-600 px-5 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:opacity-50"
              >
                {connecting || !sdkReady ? (
                  <Loader2 size={17} className="animate-spin" />
                ) : connectedAccounts.length > 0 ? (
                  <RefreshCw size={17} />
                ) : (
                  <Link2 size={17} />
                )}

                {connecting
                  ? "Bağlantı kuruluyor..."
                  : !sdkReady
                    ? "Hazırlanıyor..."
                    : connectedAccounts.length > 0
                      ? "Hesap Bağla / Yenile"
                      : "WhatsApp Hesabını Bağla"}
              </button>
            </div>
          </div>
        </div>
      </section>

      <div className="flex items-start gap-3 rounded-xl border border-slate-200 bg-white p-4">
        <ShieldCheck size={19} className="mt-0.5 shrink-0 text-slate-500" />

        <div>
          <p className="text-xs font-semibold text-slate-700">
            Güvenli bağlantı
          </p>

          <p className="mt-1 text-xs leading-5 text-slate-500">
            WhatsApp hesabınız Meta üzerinden bağlanır. Şifreniz panelimizde
            saklanmaz. Access token sunucuda şifrelenerek tutulur.
          </p>

          <p className="mt-2 text-xs leading-5 text-slate-500">
            Panelden bağlantıyı kesmek Meta tarafındaki uygulama yetkisini
            otomatik iptal etmez.
          </p>

          <a
            href="https://business.facebook.com/settings"
            target="_blank"
            rel="noopener noreferrer"
            className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-blue-600 hover:text-blue-700"
          >
            Meta Business Ayarları
            <ExternalLink size={13} />
          </a>
        </div>
      </div>
    </div>
  );
}
