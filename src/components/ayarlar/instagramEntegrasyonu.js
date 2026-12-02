"use client";

import { useCallback, useEffect, useState } from "react";
import {
  Plug,
  Link2,
  Unlink,
  RefreshCw,
  Loader2,
  AlertCircle,
  CheckCircle2,
  ShieldCheck,
  ExternalLink,
  Info,
} from "lucide-react";
import { FaInstagram } from "react-icons/fa";

import {
  getInstagramAccounts,
  startInstagramOAuth,
  disconnectInstagramAccount,
  getInstagramApiError,
} from "@/app/services/instagramIntegration.service";

const oauthMessages = {
  connected: {
    type: "success",
    text: "Instagram hesabınız başarıyla bağlandı.",
  },
  failed: {
    type: "error",
    text: "Instagram bağlantısı tamamlanamadı. Lütfen tekrar deneyin.",
  },
  cancelled: {
    type: "error",
    text: "Instagram bağlantı işlemi iptal edildi.",
  },
  "assets-not-found": {
    type: "error",
    text: "Meta yetkilendirmesi tamamlandı ancak Instagram hesabı bulunamadı.",
  },
};

export default function InstagramEntegrasyonu() {
  const [accounts, setAccounts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [connecting, setConnecting] = useState(false);
  const [disconnectingId, setDisconnectingId] = useState(null);

  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const loadAccounts = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const data = await getInstagramAccounts();

      setAccounts(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(getInstagramApiError(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAccounts();

    // OAuth callback sonucu
    const params = new URLSearchParams(window.location.search);

    const status = params.get("instagram");

    if (status && oauthMessages[status]) {
      const message = oauthMessages[status];

      if (message.type === "success") {
        setNotice(message.text);
      } else {
        setError(message.text);
      }

      // URL'den OAuth sonucunu temizle
      params.delete("instagram");

      const query = params.toString();

      const cleanUrl =
        window.location.pathname +
        (query ? `?${query}` : "") +
        window.location.hash;

      window.history.replaceState(window.history.state, "", cleanUrl);
    }
  }, [loadAccounts]);

  async function connectInstagram() {
    if (connecting) return;

    setConnecting(true);
    setError("");
    setNotice("");

    try {
      const data = await startInstagramOAuth();

      if (!data?.authorizationUrl) {
        throw new Error("Instagram yetkilendirme adresi alınamadı.");
      }

      const url = new URL(data.authorizationUrl);

      if (
        url.protocol !== "https:" ||
        !["www.facebook.com", "facebook.com"].includes(url.hostname) ||
        url.pathname !== "/dialog/oauth"
      ) {
        throw new Error("Geçersiz Instagram yetkilendirme adresi.");
      }

      window.location.assign(url.toString());
    } catch (err) {
      setError(getInstagramApiError(err));
      setConnecting(false);
    }
  }

  async function disconnectAccount(account) {
    if (disconnectingId !== null) return;

    const confirmed = window.confirm(
      `@${account.username || account.instagramUserId} hesabının bağlantısını kesmek istediğinize emin misiniz?\n\n` +
        "Yeni Instagram mesajları bu panelden yönetilemeyecek. Önceki konuşmalarınız korunacak.",
    );

    if (!confirmed) return;

    setDisconnectingId(account.id);
    setError("");
    setNotice("");

    try {
      await disconnectInstagramAccount(account.id);

      setNotice("Instagram bağlantısı kesildi. Mesaj geçmişiniz korunuyor.");

      await loadAccounts();
    } catch (err) {
      setError(getInstagramApiError(err));
    } finally {
      setDisconnectingId(null);
    }
  }

  const connectedAccounts = accounts.filter((account) => account.isConnected);

  const hasConnectedAccount = connectedAccounts.length > 0;

  return (
    <div className="space-y-6">
      {/* Bilgilendirme */}
      <div className="flex items-start gap-3 rounded-2xl border border-blue-100 bg-blue-50/70 p-4">
        <Plug size={19} className="mt-0.5 shrink-0 text-blue-600" />

        <div>
          <p className="text-sm font-semibold text-blue-900">
            Sosyal Medya Entegrasyonları
          </p>

          <p className="mt-1 text-xs leading-5 text-blue-700">
            Instagram hesaplarınızı bağlayarak gelen mesajları yönetim
            panelinizden takip edebilir ve müşterilerinize doğrudan yanıt
            verebilirsiniz.
          </p>
        </div>
      </div>

      {/* Hata */}
      {error && (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700"
        >
          <AlertCircle size={18} className="mt-0.5 shrink-0" />

          <p className="flex-1">{error}</p>
        </div>
      )}

      {/* Bildirim */}
      {notice && (
        <div
          role="status"
          className="flex items-start gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-700"
        >
          <CheckCircle2 size={18} className="mt-0.5 shrink-0" />

          <p className="flex-1">{notice}</p>
        </div>
      )}

      {/* Instagram kartı */}
      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 p-5 sm:p-6">
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-pink-50 p-3 text-pink-600">
              <FaInstagram size={22} />
            </div>

            <div>
              <h2 className="font-bold text-slate-900">Instagram</h2>

              <p className="mt-1 text-xs text-slate-500">
                Instagram Business hesap bağlantısı
              </p>
            </div>
          </div>

          {!loading && (
            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold ${
                hasConnectedAccount
                  ? "bg-emerald-50 text-emerald-700"
                  : "bg-slate-100 text-slate-600"
              }`}
            >
              <span
                className={`h-2 w-2 rounded-full ${
                  hasConnectedAccount ? "bg-emerald-500" : "bg-slate-400"
                }`}
              />

              {hasConnectedAccount
                ? `${connectedAccounts.length} Hesap Bağlı`
                : "Bağlı Değil"}
            </span>
          )}
        </div>

        <div className="space-y-5 p-5 sm:p-6">
          {/* Yükleniyor */}
          {loading ? (
            <div className="flex min-h-[180px] flex-col items-center justify-center gap-3">
              <Loader2 size={30} className="animate-spin text-blue-600" />

              <p className="text-sm text-slate-500">
                Instagram hesapları yükleniyor...
              </p>
            </div>
          ) : (
            <>
              {/* Bağlı hesaplar */}
              {connectedAccounts.length > 0 ? (
                <div className="space-y-3">
                  {connectedAccounts.map((account) => (
                    <div
                      key={account.id}
                      className="rounded-xl border border-slate-200 bg-slate-50/60 p-4"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-4">
                        <div className="flex min-w-0 items-center gap-3">
                          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full border border-slate-200 bg-white text-pink-600">
                            <FaInstagram size={23} />
                          </div>

                          <div className="min-w-0">
                            <p className="truncate text-sm font-bold text-slate-900">
                              @{account.username || account.instagramUserId}
                            </p>

                            <p className="mt-1 text-xs text-slate-500">
                              Instagram Business
                            </p>

                            <p className="mt-1 text-xs text-emerald-600">
                              <CheckCircle2 size={13} className="mr-1 inline" />
                              Hesap bağlı
                            </p>
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => disconnectAccount(account)}
                          disabled={disconnectingId !== null || connecting}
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
                            Instagram Hesap ID
                          </p>

                          <p className="mt-1 break-all text-xs font-medium text-slate-700">
                            {account.instagramUserId}
                          </p>
                        </div>

                        <div>
                          <p className="text-xs text-slate-500">Son bağlantı</p>

                          <p className="mt-1 text-xs font-medium text-slate-700">
                            {account.tokenUpdatedAt
                              ? new Date(
                                  account.tokenUpdatedAt.endsWith("Z")
                                    ? account.tokenUpdatedAt
                                    : account.tokenUpdatedAt + "Z",
                                ).toLocaleString("tr-TR")
                              : "Bilinmiyor"}
                          </p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                /* Bağlı hesap yok */
                <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-200 bg-slate-50/50 px-5 py-10 text-center">
                  <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-white text-slate-400 shadow-sm">
                    <FaInstagram size={30} />
                  </div>

                  <h3 className="mt-4 text-sm font-bold text-slate-900">
                    Instagram hesabı bağlı değil
                  </h3>

                  <p className="mt-2 max-w-sm text-xs leading-5 text-slate-500">
                    Instagram işletme hesabınızı bağlayarak mesajlarınızı
                    doğrudan panel üzerinden yönetmeye başlayın.
                  </p>
                </div>
              )}

              {/* Bağlantı butonu */}
              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-5">
                <p className="max-w-md text-xs leading-5 text-slate-500">
                  {hasConnectedAccount
                    ? "Mevcut hesabınızı yeniden yetkilendirebilir veya başka bir Instagram hesabı bağlayabilirsiniz."
                    : "Bağlantı kurmak için Meta hesabınız üzerinden izin vermeniz gerekir."}
                </p>

                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={loadAccounts}
                    disabled={loading || connecting}
                    title="Listeyi yenile"
                    className="inline-flex h-11 items-center justify-center rounded-xl border border-slate-200 bg-white px-3 text-slate-600 hover:bg-slate-50 disabled:opacity-50"
                  >
                    <RefreshCw size={17} />
                  </button>

                  <button
                    type="button"
                    onClick={connectInstagram}
                    disabled={connecting || disconnectingId !== null}
                    className="inline-flex h-11 items-center gap-2 rounded-xl bg-blue-600 px-5 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:opacity-50"
                  >
                    {connecting ? (
                      <Loader2 size={17} className="animate-spin" />
                    ) : hasConnectedAccount ? (
                      <RefreshCw size={17} />
                    ) : (
                      <Link2 size={17} />
                    )}

                    {connecting
                      ? "Bağlanıyor..."
                      : hasConnectedAccount
                        ? "Hesap Bağla / Yenile"
                        : "Instagram Hesabını Bağla"}
                  </button>
                </div>
              </div>
            </>
          )}
        </div>
      </section>

      {/* Güvenlik bilgilendirmesi */}
      <div className="flex items-start gap-3 rounded-xl border border-slate-200 bg-white p-4">
        <ShieldCheck size={19} className="mt-0.5 shrink-0 text-slate-500" />

        <div>
          <p className="text-xs font-semibold text-slate-700">
            Güvenli bağlantı
          </p>

          <p className="mt-1 text-xs leading-5 text-slate-500">
            Instagram bağlantısı Meta üzerinden gerçekleştirilir. Şifreniz
            panelimizde saklanmaz. Erişim belirteci sunucuda şifrelenerek
            korunur.
          </p>

          <p className="mt-2 text-xs leading-5 text-slate-500">
            Panelden bağlantıyı kesmek, Meta tarafındaki uygulama yetkisini
            otomatik iptal etmez. Tamamen kaldırmak için Meta Business
            entegrasyonlarından erişimi de kaldırmalısınız.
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
