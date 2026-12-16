"use client";

import { useEffect, useState } from "react";
import { FormProvider, useForm, Controller, useWatch } from "react-hook-form";
import { House, FileText, UsersRound, Wallet, Clock3, MapPin, ListChecks, Waves } from "lucide-react";
import FormSection from "@/components/emlak/form/formSection";
import EmlakOzellikSecimi from "@/components/emlak/form/emlakOzellikSecimi";
import HavuzBilgileri from "@/components/emlak/form/havuzBilgileri";
import EmlakSahibiSearch from "@/components/emlak/emlakSahibiSearch";
import BolgeSearch from "@/components/bolge/bolgeSearch";
import RichTextEditor from "@/components/ayarlar/richTextEditor";
import { EMLAK_TIPLERI } from "@/constants/emlak";
import { getBolgeler } from "@/app/services/bolge.service";
import { getEmlakOzellikler } from "@/app/services/emlakOzellik.service";
import { inputClass, primaryClass } from "./topluFiyatForm";

const groups = [
  { title: "Kapasite", icon: UsersRound, fields: [
    ["kapasite", "Kişi kapasitesi", 1], ["yatakOdasıSayısı", "Yatak odası", 0], ["banyoSayısı", "Banyo", 0], ["otoparkSayisi", "Otopark", 0, 100],
  ] },
  { title: "Finansal bilgiler", icon: Wallet, fields: [
    ["komisyonOrani", "Komisyon (%)", 0, 100, "0.01"], ["hasarDepozitosu", "Hasar depozitosu", 0, 999999999, "0.01"], ["temizlikUcreti", "Temizlik ücreti", 0, 999999999, "0.01"],
  ] },
  { title: "Konaklama", icon: Clock3, fields: [
    ["minimumKonaklamaSuresi", "Minimum konaklama", 1, 365], ["minimumKonaklamaTemizlik", "Minimum konaklama temizlik", 0, 365],
  ] },
  { title: "Konum", icon: MapPin, fields: [
    ["latitude", "Latitude", -90, 90, "any"], ["longitude", "Longitude", -180, 180, "any"],
  ] },
];

function extractList(data) {
  return Array.isArray(data) ? data : data?.items ?? data?.data ?? [];
}

function hasText(html) {
  const document = new DOMParser().parseFromString(html || "", "text/html");
  return Boolean(document.body.textContent.trim() || document.body.querySelector("img, video, iframe"));
}

export default function TopluDuzenlemeForm({ onPreview, busy }) {
  const methods = useForm({ defaultValues: {
    emlakSahibiId: "", bolgeId: "", emlakTipi: "", yayinda: "", açıklama: "", genelBilgiler: "",
    girisSaati: "", cikisSaati: "", ozellikIds: [], oneCikanOzellikIds: [], havuzBilgileri: [], ozellikModu: "ekle",
    ...Object.fromEntries(groups.flatMap((group) => group.fields.map(([key]) => [key, ""]))),
  } });
  const { register, control, setValue, handleSubmit } = methods;
  const selectedIds = useWatch({ control, name: "ozellikIds" }) || [];
  const featuredIds = useWatch({ control, name: "oneCikanOzellikIds" }) || [];
  const [bolgeler, setBolgeler] = useState([]);
  const [features, setFeatures] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    Promise.all([getBolgeler(), getEmlakOzellikler()])
      .then(([regions, options]) => {
        if (active) { setBolgeler(extractList(regions)); setFeatures(extractList(options)); }
      })
      .catch(() => { if (active) setError("Form seçenekleri yüklenemedi."); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  function submit(values) {
    setError("");
    const payload = {};
    const numbers = ["emlakSahibiId", "bolgeId", "emlakTipi", ...groups.flatMap((g) => g.fields.map(([key]) => key))];
    for (const key of numbers) {
      if (values[key] !== "" && values[key] != null) {
        const value = Number(values[key]);
        if (!Number.isFinite(value)) { setError("Geçersiz sayı: " + key); return; }
        payload[key] = value;
      }
    }
    for (const key of ["girisSaati", "cikisSaati"]) {
      if (values[key]) payload[key] = `${values[key]}:00`;
    }
    for (const key of ["açıklama", "genelBilgiler"]) {
      if (hasText(values[key])) payload[key] = values[key];
    }
    if (values.yayinda !== "") payload.yayinda = values.yayinda === "true";
    if (values.ozellikIds.length) payload.ozellikIds = values.ozellikIds.map(Number);
    if (values.oneCikanOzellikIds.length) payload.oneCikanOzellikIds = values.oneCikanOzellikIds.map(Number);
    if (payload.ozellikIds || payload.oneCikanOzellikIds) payload.ozellikModu = values.ozellikModu;
    if (values.havuzBilgileri.length) {
      const pools = values.havuzBilgileri.map((pool) => ({
        havuzTipi: pool.havuzTipi,
        en: Number(pool.genislik), boy: Number(pool.uzunluk), derinlik: Number(pool.derinlik), havuzKorunakTipi: Number(pool.mahremiyet),
      }));
      if (pools.some((p) => ![p.en,p.boy,p.derinlik].every((n) => Number.isFinite(n) && n > 0))) {
        setError("Havuz ölçüleri pozitif olmalıdır."); return;
      }
      payload.havuzBilgileri = pools;
    }
    if (!Object.keys(payload).length) { setError("En az bir alan doldurun."); return; }
    onPreview(payload);
  }

  if (loading) return <p className="p-6 text-slate-500">Form yükleniyor...</p>;

  return (
    <FormProvider {...methods}>
      <form onSubmit={handleSubmit(submit)} className="space-y-5">
        <p className="rounded-xl bg-blue-50 p-4 text-sm text-blue-700">Boş alanlar değişmez. Sıfır geçerli bir değerdir. Villa adı ve belge numarası toplu düzenlenmez.</p>
        <fieldset disabled={busy} className="space-y-5">
          <FormSection icon={House} title="Genel bilgiler">
            <div className="grid gap-4 md:grid-cols-2">
              <label className="space-y-2 text-sm">Emlak tipi
                <select {...register("emlakTipi")} className={inputClass}><option value="">Değiştirme</option>{Object.entries(EMLAK_TIPLERI).map(([id,label]) => <option key={id} value={id}>{label}</option>)}</select>
              </label>
              <label className="space-y-2 text-sm">Yayın durumu
                <select {...register("yayinda")} className={inputClass}><option value="">Değiştirme</option><option value="true">Yayına al</option><option value="false">Yayından kaldır</option></select>
              </label>
              <div><p className="mb-2 text-sm">Emlak sahibi</p><EmlakSahibiSearch control={control} disabled={busy}/></div>
              <div><p className="mb-2 text-sm">Bölge</p><BolgeSearch control={control} name="bolgeId" bolgeler={bolgeler} disabled={busy} placeholder="Değiştirme"/></div>
            </div>
          </FormSection>
          <FormSection icon={FileText} title="Açıklamalar">
            {[["açıklama", "Açıklama"], ["genelBilgiler", "Genel bilgiler"]].map(([key,label]) => (
              <div key={key} className="mb-4 space-y-2"><p className="text-sm font-medium">{label}</p><Controller name={key} control={control} render={({field}) => <RichTextEditor value={field.value} onChange={field.onChange} disabled={busy}/>}/></div>
            ))}
          </FormSection>
          {groups.map((group) => (
            <FormSection key={group.title} icon={group.icon} title={group.title}>
              <div className="grid gap-4 md:grid-cols-2">
                {group.fields.map(([key,label,min,max,step]) => <label key={key} className="space-y-2 text-sm">{label}<input type="number" min={min} max={max} step={step || 1} {...register(key)} placeholder="Değiştirme" className={inputClass}/></label>)}
                {group.title === "Konaklama" && [["girisSaati","Giriş saati"],["cikisSaati","Çıkış saati"]].map(([key,label]) => <label key={key} className="space-y-2 text-sm">{label}<input type="time" {...register(key)} className={inputClass}/></label>)}
              </div>
            </FormSection>
          ))}
          <FormSection icon={ListChecks} title="Emlak özellikleri">
            <select {...register("ozellikModu")} className={`${inputClass} mb-4`}><option value="ekle">Seçilen özellikleri ekle</option><option value="kaldir">Seçilen özellikleri kaldır</option><option value="degistir">Listeyi seçilenlerle değiştir</option></select>
            <EmlakOzellikSecimi features={features} selectedIds={selectedIds} featuredIds={featuredIds} onSelectedChange={(ids) => setValue("ozellikIds",ids)} onFeaturedChange={(ids) => setValue("oneCikanOzellikIds",ids)}/>
          </FormSection>
          <FormSection icon={Waves} title="Havuz bilgileri" description="Havuz eklerseniz mevcut havuz listeleri değiştirilir. Boş bırakırsanız korunur."><HavuzBilgileri/></FormSection>
        </fieldset>
        {error && <p role="alert" className="rounded-xl bg-red-50 p-4 text-sm text-red-700">{error}</p>}
        <button type="submit" disabled={busy} className={primaryClass}>Değişiklikleri Önizle</button>
      </form>
    </FormProvider>
  );
}
