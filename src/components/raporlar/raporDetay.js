"use client";

import { useState } from "react";
import {
  BarChart3,
  Building2,
  CalendarDays,
  CircleDollarSign,
  ClipboardList,
  Download,
  House,
  Layers,
  Receipt,
  TrendingDown,
  TrendingUp,
  Wallet,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ComposedChart,
  Legend,
  Line,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  DataTable,
  Section,
  Stat,
  primaryButton,
  secondaryButton,
} from "./reportUI";
import {
  dateTR,
  dateTimeTR,
  money,
  number,
  percent,
  parseMonth,
  shortMoney,
} from "./reportUtils";

const PALETTE = [
  "#2563eb",
  "#10b981",
  "#f59e0b",
  "#8b5cf6",
  "#f43f5e",
  "#06b6d4",
  "#84cc16",
];
const TABS = [
  ["genel", "Genel Bakış"],
  ["finans", "Finans"],
  ["villa", "Villa Analizi"],
  ["bolge", "Bölge Analizi"],
  ["gider", "Giderler"],
  ["rezervasyon", "Rezervasyonlar"],
  ["konaklama", "Konaklama"],
  ["gelecek", "Gelecek & Eşik"],
];
const tooltipMoney = (v) => money(v);
const axis = { fontSize: 11, fill: "#64748b" };
const monthsChart = (data = []) =>
  data.map((m) => ({
    ...m,
    label: parseMonth(m.ay),
    toplamGider: Number(m.degiskenGider ?? 0) + Number(m.sabitGider ?? 0),
  }));

function MonthChart({ items, mode = "all" }) {
  return (
    <div className="h-80 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <ComposedChart
          data={monthsChart(items)}
          margin={{ left: 0, right: 12, top: 5, bottom: 8 }}
        >
          <CartesianGrid
            vertical={false}
            strokeDasharray="3 3"
            stroke="#e2e8f0"
          />
          <XAxis dataKey="label" tick={axis} minTickGap={20} />
          <YAxis tick={axis} tickFormatter={shortMoney} width={60} />
          <Tooltip formatter={tooltipMoney} />
          <Legend wrapperStyle={{ fontSize: 12 }} />
          {mode === "all" && (
            <Bar
              dataKey="kiralamaHacmi"
              name="Kiralama Hacmi"
              fill="#94a3b8"
              maxBarSize={26}
              radius={[4, 4, 0, 0]}
            />
          )}
          <Bar
            dataKey="komisyon"
            name="Komisyon"
            fill="#2563eb"
            maxBarSize={25}
            radius={[4, 4, 0, 0]}
          />
          <Bar
            dataKey="toplamGider"
            name="Gider"
            fill="#f59e0b"
            maxBarSize={25}
            radius={[4, 4, 0, 0]}
          />
          <Line
            dataKey="faaliyetKari"
            name="Faaliyet Kârı"
            stroke="#10b981"
            strokeWidth={2.5}
            dot={{ r: 2 }}
          />
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  );
}

function ExpensePie({ items }) {
  if (!items?.length)
    return (
      <p className="py-10 text-center text-sm text-slate-500">
        Bu dönemde gider kaydı yok.
      </p>
    );
  return (
    <div className="h-72 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Pie
            data={items}
            dataKey="tutar"
            nameKey="kategori"
            cx="50%"
            cy="45%"
            innerRadius={55}
            outerRadius={90}
            paddingAngle={2}
          >
            {items.map((_, i) => (
              <Cell key={i} fill={PALETTE[i % PALETTE.length]} />
            ))}
          </Pie>
          <Legend wrapperStyle={{ fontSize: 11 }} />
          <Tooltip formatter={tooltipMoney} />
        </PieChart>
      </ResponsiveContainer>
    </div>
  );
}

function TopVillaChart({ items = [] }) {
  const chartItems = [...items]
    .filter((x) => x.komisyon > 0)
    .sort((a, b) => b.komisyon - a.komisyon)
    .slice(0, 10)
    .reverse();
  if (!chartItems.length)
    return (
      <p className="py-10 text-center text-sm text-slate-500">
        Komisyon oluşturan villa bulunamadı.
      </p>
    );
  return (
    <div style={{ height: Math.max(260, chartItems.length * 35) }}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart
          data={chartItems}
          layout="vertical"
          margin={{ left: 0, right: 15, top: 5, bottom: 5 }}
        >
          <CartesianGrid horizontal={false} strokeDasharray="3 3" />
          <XAxis type="number" tickFormatter={shortMoney} tick={axis} />
          <YAxis type="category" dataKey="emlakAdi" width={140} tick={axis} />
          <Tooltip formatter={tooltipMoney} />
          <Bar
            dataKey="komisyon"
            name="Komisyon"
            fill="#2563eb"
            radius={[0, 4, 4, 0]}
          />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

const colsVilla = [
  { key: "emlakAdi", label: "Villa" },
  { key: "bolgeAdi", label: "Bölge" },
  { key: "rezervasyonSayisi", label: "Rez.", type: "number", align: "right" },
  { key: "satilanGece", label: "Gece", type: "number", align: "right" },
  {
    key: "kiralamaHacmi",
    label: "Kiralama Hacmi",
    type: "money",
    align: "right",
  },
  { key: "komisyon", label: "Komisyon", type: "money", align: "right" },
  {
    key: "dogrudanGider",
    label: "Doğrudan Gider",
    type: "money",
    align: "right",
  },
  {
    key: "dogrudanKatki",
    label: "Doğrudan Katkı",
    type: "money",
    align: "right",
  },
  { key: "adr", label: "ADR", type: "money", align: "right" },
];
const colsGider = [
  { key: "tarih", label: "Tarih", type: "date" },
  { key: "tur", label: "Tür" },
  { key: "kategori", label: "Kategori" },
  { key: "ad", label: "Açıklama" },
  { key: "emlakId", label: "Villa ID" },
  { key: "tutar", label: "Tutar", type: "money", align: "right" },
];
const colsRez = [
  { key: "rezervasyonId", label: "Rez. ID" },
  { key: "emlakAdi", label: "Villa" },
  { key: "durum", label: "Durum" },
  { key: "girisTarihi", label: "Giriş", type: "date" },
  { key: "cikisTarihi", label: "Çıkış", type: "date" },
  { key: "olusturulmaTarihiUtc", label: "Oluşturma", type: "date" },
  { key: "donemIciGece", label: "Gece", type: "number", align: "right" },
  {
    key: "donemIciKonaklama",
    label: "Kiralama",
    type: "money",
    align: "right",
  },
  { key: "donemIciKomisyon", label: "Komisyon", type: "money", align: "right" },
  { key: "donemIciIndirim", label: "İndirim", type: "money", align: "right" },
];

export default function RaporDetay({ rapor, id, onExcel, excelLoading }) {
  const [tab, setTab] = useState("genel");
  if (!rapor) return null;
  const o = rapor.ozet || {};
  const a = rapor.rezervasyonAnalizi || {};
  const k = rapor.kapasite || {};
  const threshold = rapor.karlilikEsigi || {};
  const aylik = rapor.aylikPerformans || [];
  const villalar = rapor.villalar || [];
  const bolgeler = rapor.bolgeler || [];
  const giderler = rapor.giderler || [];
  const gelecek = rapor.gelecek || [];
  const peak = [...aylik].sort(
    (x, y) => (y.komisyon || 0) - (x.komisyon || 0),
  )[0];
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3 rounded-2xl border border-blue-100 bg-blue-50/50 p-4 sm:p-5">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-blue-700">
            Kayıtlı rapor #{id}
          </p>
          <h2 className="mt-1 text-xl font-bold text-slate-900">
            {rapor.raporAdi}
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            {dateTR(rapor.baslangicTarihi)} –{" "}
            {dateTRExclusive(rapor.bitisTarihi)} · Oluşturma:{" "}
            {dateTimeTR(rapor.olusturulmaTarihiUtc)}
          </p>
          {(rapor.emlakId || rapor.bolgeId) && (
            <p className="mt-1 text-xs text-amber-700">
              Filtreler: {rapor.emlakId ? `Villa #${rapor.emlakId}` : ""}{" "}
              {rapor.bolgeId ? `Bölge #${rapor.bolgeId}` : ""}
            </p>
          )}
        </div>
        <button
          className={primaryButton}
          disabled={excelLoading}
          onClick={onExcel}
        >
          <Download size={16} />
          {excelLoading ? "İndiriliyor..." : "Excel İndir"}
        </button>
      </div>
      <div className="flex gap-2 overflow-x-auto border-b border-slate-200 pb-2">
        {TABS.map(([key, label]) => (
          <button
            key={key}
            onClick={() => setTab(key)}
            className={`shrink-0 rounded-xl px-3 py-2 text-xs font-semibold sm:text-sm ${tab === key ? "bg-blue-600 text-white" : "bg-white text-slate-600 hover:bg-slate-100"}`}
          >
            {label}
          </button>
        ))}
      </div>
      {tab === "genel" && (
        <div className="space-y-5">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <Stat
              title="Kiralama Hacmi"
              value={money(o.kiralamaHacmi)}
              icon={House}
              hint="Onay tarihine göre satış toplamı"
            />
            <Stat
              title="Komisyon Geliri"
              value={money(o.komisyonGeliri)}
              icon={Wallet}
              hint={`Efektif oran: ${percent(o.efektifKomisyonOrani)}`}
            />
            <Stat
              title="Toplam Gider"
              value={money(o.toplamGider)}
              icon={Receipt}
              hint="Değişken + sabit gider"
            />
            <Stat
              title="Faaliyet Kârı / Zararı"
              value={money(o.faaliyetKari)}
              icon={Number(o.faaliyetKari) < 0 ? TrendingDown : TrendingUp}
              danger={Number(o.faaliyetKari) < 0}
              hint={`Marj: ${percent(o.faaliyetKarMarji)}`}
            />
          </div>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <Stat
              title="Onaylı Rezervasyon"
              value={number(o.onayliRezervasyonSayisi)}
              icon={ClipboardList}
            />
            <Stat
              title="Satılan Gece"
              value={number(o.satilanGece)}
              icon={CalendarDays}
            />
            <Stat
              title="ADR (Gecelik)"
              value={money(o.adr)}
              icon={CircleDollarSign}
            />
            <Stat
              title="Ortalama Konaklama"
              value={`${number(o.ortalamaKonaklamaSuresi, 2)} gece`}
              icon={House}
            />
          </div>
          <Section
            title="Aylık Finansal Performans"
            description="Satış ve komisyon onaylandığı ayda, giderler ait oldukları ayda hesaplanır."
          >
            <MonthChart items={aylik} />
          </Section>
          <div className="grid gap-4 lg:grid-cols-2">
            <Section title="En Çok Komisyon Kazandıran Villalar">
              <TopVillaChart items={villalar} />
            </Section>
            <Section title="Gider Kategorileri">
              <ExpensePie items={rapor.giderKategorileri} />
            </Section>
          </div>
          <div className="grid gap-3 sm:grid-cols-3">
            <Stat
              title="En Yüksek Komisyon Ayı"
              value={peak ? parseMonth(peak.ay) : "—"}
              hint={peak ? money(peak.komisyon) : ""}
              icon={BarChart3}
            />
            <Stat
              title="Portföyde Villa"
              value={number(k.portfoyVillaSayisi)}
              icon={Building2}
            />
            <Stat
              title="Acente Satılan Gece Oranı"
              value={percent(k.acenteSatilanGeceOrani)}
              hint="Gerçek doluluk oranı değildir"
              icon={Layers}
            />
          </div>
        </div>
      )}
      {tab === "finans" && (
        <div className="space-y-5">
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <Stat
              title="Kiralama Hacmi"
              value={money(o.kiralamaHacmi)}
              icon={House}
            />
            <Stat
              title="Komisyon"
              value={money(o.komisyonGeliri)}
              icon={Wallet}
            />
            <Stat
              title="Toplam İndirim"
              value={money(o.toplamIndirim)}
              icon={Receipt}
            />
            <Stat
              title="Temizlik Bedeli"
              value={money(o.temizlikUcretiToplami)}
              icon={Receipt}
            />
            <Stat
              title="Değişken Gider"
              value={money(o.degiskenGider)}
              icon={Receipt}
            />
            <Stat
              title="Sabit Gider"
              value={money(o.sabitGider)}
              icon={Receipt}
            />
            <Stat
              title="Faaliyet Kârı"
              value={money(o.faaliyetKari)}
              danger={Number(o.faaliyetKari) < 0}
              icon={TrendingUp}
            />
            <Stat
              title="Kâr Marjı"
              value={percent(o.faaliyetKarMarji)}
              icon={CircleDollarSign}
            />
          </div>
          <Section title="Aylık Kâr / Zarar">
            <MonthChart items={aylik} mode="profit" />
          </Section>
          <Section title="Aylık Döküm">
            <DataTable
              rows={aylik}
              columns={[
                { key: "ay", label: "Ay" },
                { key: "kiralamaHacmi", label: "Hacim", type: "money" },
                { key: "komisyon", label: "Komisyon", type: "money" },
                { key: "degiskenGider", label: "Değişken", type: "money" },
                { key: "sabitGider", label: "Sabit", type: "money" },
                { key: "faaliyetKari", label: "Kâr/Zarar", type: "money" },
                { key: "satilanGece", label: "Gece", type: "number" },
              ]}
            />
          </Section>
        </div>
      )}
      {tab === "villa" && (
        <div className="space-y-5">
          <Section
            title="En Çok Komisyon Kazandıran 10 Villa"
            description="Ortak giderler düşülmemiş komisyon değerleri."
          >
            <TopVillaChart items={villalar} />
          </Section>
          <Section
            title="Tüm Villa Performansları"
            description="Sütun başlığına basarak farklı metriklere göre sıralayabilirsin."
          >
            <DataTable rows={villalar} columns={colsVilla} />
          </Section>
        </div>
      )}
      {tab === "bolge" && (
        <div className="space-y-5">
          <Section
            title="Bölgelere Göre Performans"
            description="Bölge filtresi backend'de doğrudan bağlı bölge ID'sine uygulanır."
          >
            <DataTable
              rows={bolgeler}
              columns={[
                { key: "bolgeAdi", label: "Bölge" },
                { key: "villaSayisi", label: "Villa", type: "number" },
                {
                  key: "rezervasyonSayisi",
                  label: "Rezervasyon",
                  type: "number",
                },
                { key: "satilanGece", label: "Gece", type: "number" },
                { key: "kiralamaHacmi", label: "Hacim", type: "money" },
                { key: "komisyon", label: "Komisyon", type: "money" },
              ]}
            />
          </Section>
        </div>
      )}
      {tab === "gider" && (
        <div className="space-y-5">
          <div className="grid gap-3 sm:grid-cols-3">
            <Stat
              title="Toplam Gider"
              value={money(o.toplamGider)}
              icon={Receipt}
            />
            <Stat
              title="Değişken Gider"
              value={money(o.degiskenGider)}
              icon={Receipt}
            />
            <Stat
              title="Sabit Gider"
              value={money(o.sabitGider)}
              icon={Receipt}
            />
          </div>
          <div className="grid gap-4 lg:grid-cols-2">
            <Section title="Kategori Dağılımı">
              <ExpensePie items={rapor.giderKategorileri} />
            </Section>
            <Section title="Kategori Tutarları">
              <DataTable
                rows={rapor.giderKategorileri || []}
                columns={[
                  { key: "kategori", label: "Kategori" },
                  {
                    key: "tutar",
                    label: "Toplam",
                    type: "money",
                    align: "right",
                  },
                ]}
                pageSize={10}
              />
            </Section>
          </div>
          <Section title="Tüm Gider Kayıtları">
            <DataTable rows={giderler} columns={colsGider} />
          </Section>
        </div>
      )}
      {tab === "rezervasyon" && (
        <div className="space-y-5">
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <Stat
              title="Dönemde Oluşturulan"
              value={number(a.donemdeOlusturulan)}
              icon={ClipboardList}
            />
            <Stat
              title="Onaylı / Tamamlanmış"
              value={number(a.donemdeOlusturulupOnayliVeyaTamamlanmis)}
              icon={ClipboardList}
            />
            <Stat
              title="İptal Edilen"
              value={number(a.donemdeOlusturulupIptalEdilmis)}
              icon={Receipt}
            />
            <Stat
              title="İptal Oranı"
              value={percent(a.iptalOrani)}
              icon={TrendingDown}
            />
            <Stat
              title="İptal Potansiyel Hacmi"
              value={money(a.iptalEdilenPotansiyelHacim)}
              icon={Wallet}
            />
            <Stat
              title="Ortalama Ön Süre"
              value={`${number(a.ortalamaRezervasyonOnSuresiGun, 2)} gün`}
              icon={CalendarDays}
            />
          </div>
          <Section title="Rezervasyon Oluşturma Ayları">
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={Object.entries(a.olusturulmaAyinaGore || {})
                    .sort(([x], [y]) => x.localeCompare(y))
                    .map(([ay, adet]) => ({ label: parseMonth(ay), adet }))}
                >
                  <CartesianGrid vertical={false} strokeDasharray="3 3" />
                  <XAxis dataKey="label" tick={axis} />
                  <YAxis allowDecimals={false} tick={axis} />
                  <Tooltip />
                  <Bar
                    dataKey="adet"
                    name="Rezervasyon"
                    fill="#2563eb"
                    radius={[4, 4, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </Section>
          <Section
            title="Gerçekleşen Rezervasyonlar"
            description="Bu tablo rapor döneminde onaylanmış ve hâlen geçerli rezervasyonların satışlarını gösterir; iptal edilenler dahil değildir."
          >
            <DataTable rows={rapor.rezervasyonlar || []} columns={colsRez} />
          </Section>
        </div>
      )}
      {tab === "konaklama" && (
        <div className="space-y-5">
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <Stat
              title="Onay Ayında Satılan Gece"
              value={number(o.satilanGece)}
              icon={CalendarDays}
            />
            <Stat
              title="Ortalama Konaklama"
              value={`${number(o.ortalamaKonaklamaSuresi, 2)} gece`}
              icon={House}
            />
            <Stat title="ADR" value={money(o.adr)} icon={CircleDollarSign} />
            <Stat
              title="Acente Satış Oranı"
              value={percent(k.acenteSatilanGeceOrani)}
              icon={Layers}
            />
            <Stat
              title="Teorik Kapasite"
              value={`${number(k.teorikKiralanabilirGece)} gece`}
              icon={Building2}
            />
            <Stat
              title="Kapasite Başına Hacim"
              value={money(k.kiralanabilirGeceBasinaHacim)}
              icon={Wallet}
            />
          </div>
          <Section
            title="Aylık Konaklama Geceleri"
            description="Gerçek konaklama tarihlerine göre hesaplanır; onay ayındaki satış gecelerinden farklıdır."
          >
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={monthsChart(aylik)}>
                  <CartesianGrid vertical={false} strokeDasharray="3 3" />
                  <XAxis dataKey="label" tick={axis} />
                  <YAxis tick={axis} allowDecimals={false} />
                  <Tooltip />
                  <Bar
                    dataKey="konaklamaDonemiGece"
                    name="Konaklanan Gece"
                    fill="#2563eb"
                    radius={[4, 4, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </Section>
          <Section
            title="Aylık Ortalama Konaklama Süresi"
            description="Her ay içinde konaklanan gece / o ay konaklaması olan rezervasyon adedi."
          >
            <DataTable
              rows={aylik}
              columns={[
                { key: "ay", label: "Ay" },
                {
                  key: "konaklamaDonemiGece",
                  label: "Konaklama Gecesi",
                  type: "number",
                },
                {
                  key: "konaklamaDonemiRezervasyonSayisi",
                  label: "Konaklayan Rezervasyon",
                  type: "number",
                },
                {
                  key: "ortalamaKonaklamaSuresi",
                  label: "Ort. Gece",
                  type: "number",
                },
              ]}
            />
          </Section>
          <p className="rounded-xl bg-amber-50 p-4 text-sm text-amber-800">
            {k.not ||
              "Acente satış oranı gerçek doluluk oranı değildir; iCal ve diğer acentelerden gelen doluluklar hesaba katılmayabilir."}
          </p>
        </div>
      )}
      {tab === "gelecek" && (
        <div className="space-y-5">
          <div className="grid gap-3 sm:grid-cols-3">
            {gelecek.map((g) => (
              <div
                className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
                key={g.gun}
              >
                <p className="text-sm font-bold text-slate-900">
                  Önümüzdeki {g.gun} Gün
                </p>
                <p className="mt-3 text-xs text-slate-500">Beklenen Kiralama</p>
                <p className="text-lg font-bold">{money(g.beklenenKiralama)}</p>
                <p className="mt-2 text-xs text-slate-500">Beklenen Komisyon</p>
                <p className="text-lg font-semibold text-blue-700">
                  {money(g.beklenenKomisyon)}
                </p>
                <p className="mt-2 text-xs text-slate-600">
                  {number(g.rezervasyonSayisi)} rezervasyon · {number(g.gece)}{" "}
                  gece
                </p>
              </div>
            ))}
          </div>
          <Section title="Sabit Gideri Karşılama Eşiği">
            <div className="grid gap-3 sm:grid-cols-3">
              <Stat
                title="Aylık Ortalama Sabit Gider"
                value={money(threshold.aylikOrtalamaSabitGider)}
                icon={Receipt}
              />
              <Stat
                title="Efektif Komisyon Oranı"
                value={percent(threshold.efektifKomisyonOrani)}
                icon={CircleDollarSign}
              />
              <Stat
                title="Gerekli Aylık Kiralama Hacmi"
                value={money(
                  threshold.sabitGideriKarsilamakIcinAylikKiralamaHacmi,
                )}
                icon={TrendingUp}
              />
            </div>
            <p className="mt-4 text-xs text-slate-500">{threshold.not}</p>
          </Section>
          <p className="text-xs text-slate-500">
            Gelecek 30/60/90 gün değerleri rapor tarih aralığından bağımsızdır;
            rapor oluşturulduğu anın görünümüdür.
          </p>
        </div>
      )}
      {!!rapor.hesaplamaNotlari?.length && (
        <details className="rounded-2xl border border-slate-200 bg-white p-4">
          <summary className="cursor-pointer text-sm font-semibold text-slate-700">
            Hesaplama kuralları ve önemli açıklamalar
          </summary>
          <ul className="mt-3 list-disc space-y-2 pl-5 text-xs leading-5 text-slate-600">
            {rapor.hesaplamaNotlari.map((note, i) => (
              <li key={i}>{note}</li>
            ))}
          </ul>
        </details>
      )}
    </div>
  );
}

function dateTRExclusive(date) {
  if (!date) return "—";
  const [y, m, d] = date.split("-").map(Number);
  return dateTR(new Date(Date.UTC(y, m - 1, d - 1)).toISOString().slice(0, 10));
}
