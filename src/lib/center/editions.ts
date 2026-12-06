// Tek paket: Etüt Merkezi. Bütün bölümler her kuruma açıktır; kurum kullanmadığı modülleri Ayarlar'dan kapatabilir.

export const CENTER_PACKAGE = {
  name: "Etüt Merkezi",
  tagline: "Etüt, birebir takip, deneme ve tahsilat tek panelde",
  features: [
    "Öğrenci ve veli kayıtları, Excel'den aktarım",
    "Birebir öğrenci takibi, koçluk görüşmeleri",
    "Etüt planlama, etüt yoklaması ve devamsızlık bildirimi",
    "Öğrenci grupları (ör. LGS grubu) ile toplu ödev, duyuru ve kaynak",
    "Ödev verme ve teslim kontrolü",
    "Deneme sınavları, optik okuma, karne ve konu bazında eksik analizi",
    "Çalışma salonu (odaklı çalışma) yoklaması",
    "Kaynak, kitap ve haftalık çalışma programı",
    "Fotoğrafla soru, veli ve öğrenci portalı",
    "Ödeme planı, tahsilat, makbuz, gider takibi",
    "Sınırsız personel hesabı",
  ],
};

// Dershane türündeki kurum: aynı fiyat kademeleri, sınıf bazlı bölümler (ders programı, sınıf yoklaması, defter, derslik) açık
export const DERSHANE_PACKAGE = {
  name: "Dershane",
  tagline: "Sınıf, ders programı, yoklama, deneme ve tahsilat tek panelde",
  features: [
    "Öğrenci ve veli kayıtları, Excel'den aktarım",
    "Sınıflar ve haftalık ders programı (yazdırılabilir)",
    "Ders ders sınıf yoklaması ve veliye devamsızlık bildirimi",
    "Sınıf defteri: hangi derste hangi konu işlendi",
    "Derslikler: doluluk, çakışma ve kapasite uyarısı",
    "Sınıf ve öğrenci bazında devam, ödev, deneme raporları",
    "Ödev verme ve teslim kontrolü",
    "Deneme sınavları, optik okuma, karne ve konu bazında eksik analizi",
    "Etüt planı ve çalışma salonu yoklaması",
    "Fotoğrafla soru, veli ve öğrenci portalı",
    "Ödeme planı, tahsilat, makbuz, gider takibi",
    "Sınırsız personel hesabı",
  ],
};

/** Kurum türüne göre paket (Dershane türü kendi adı ve özellikleriyle görünür). */
export function centerPackage(kind?: string | null) {
  return kind === "DERSHANE" ? DERSHANE_PACKAGE : CENTER_PACKAGE;
}
