"use client";

import {
  Phone,
  CalendarDays,
  Building2,
  UserRound,
  ShieldCheck,
} from "lucide-react";
import { FaInstagram, FaWhatsapp } from "react-icons/fa6";

import { CustomerAvatar } from "./conversationList";

function InfoRow({ icon: Icon, label, value }) {
  return (
    <div className="flex items-start gap-3 py-3">
      <div className="rounded-lg bg-slate-100 p-2 text-slate-500">
        <Icon size={17} />
      </div>

      <div className="min-w-0 flex-1">
        <p className="text-xs text-slate-400">{label}</p>
        <p className="mt-1 break-words text-sm font-medium text-slate-800">
          {value || "—"}
        </p>
      </div>
    </div>
  );
}

export default function CustomerDetails({ conversation }) {
  if (!conversation) {
    return (
      <div className="flex h-full flex-col items-center justify-center px-6 text-center text-slate-400">
        <UserRound size={30} />
        <p className="mt-3 text-sm">
          Müşteri bilgileri için bir konuşma seçin.
        </p>
      </div>
    );
  }

  const whatsapp = conversation.platform === "whatsapp";

  return (
    <aside className="h-full overflow-y-auto bg-white">
      <div className="border-b border-slate-100 p-5">
        <h2 className="text-sm font-semibold text-slate-800">
          Müşteri Bilgileri
        </h2>
      </div>

      <div className="flex flex-col items-center border-b border-slate-100 px-5 py-7 text-center">
        <CustomerAvatar
          name={conversation.customerName}
          platform={conversation.platform}
          avatarUrl={conversation.avatarUrl}
          size="lg"
        />

        <h3 className="mt-4 break-words text-base font-bold text-slate-900">
          {conversation.customerName}
        </h3>
        {conversation.platform === "instagram" &&
          conversation.customerUsername && (
            <p className="mt-1 text-sm text-slate-500">
              @{conversation.customerUsername}
            </p>
          )}

        <div
          className={`mt-2 flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium ${
            whatsapp
              ? "bg-emerald-50 text-emerald-700"
              : "bg-pink-50 text-pink-700"
          }`}
        >
          {whatsapp ? <FaWhatsapp size={13} /> : <FaInstagram size={13} />}
          {whatsapp ? "WhatsApp" : "Instagram"}
        </div>
      </div>

      <div className="px-5 py-3">
        <InfoRow
          icon={whatsapp ? Phone : FaInstagram}
          label={whatsapp ? "WhatsApp Numarası" : "Instagram ID"}
          value={
            whatsapp ? `+${conversation.customerId}` : conversation.customerId
          }
        />

        <InfoRow
          icon={CalendarDays}
          label="Son Mesaj"
          value={
            conversation.lastMessageAt
              ? new Date(conversation.lastMessageAt).toLocaleString("tr-TR")
              : "—"
          }
        />

        <InfoRow
          icon={ShieldCheck}
          label="Bağlı Hesap ID"
          value={String(conversation.accountId || "—")}
        />
      </div>

      <div className="mx-5 mt-3 rounded-xl border border-dashed border-slate-200 bg-slate-50 p-4">
        <div className="flex items-center gap-2 text-slate-600">
          <Building2 size={18} />
          <h4 className="text-sm font-semibold">Rezervasyon Bilgileri</h4>
        </div>

        <p className="mt-2 text-xs leading-relaxed text-slate-500">
          İleride bu müşterinin villa talepleri ve rezervasyonları burada
          görüntülenecek.
        </p>
      </div>
    </aside>
  );
}
