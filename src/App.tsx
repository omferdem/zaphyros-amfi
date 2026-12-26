import { lazy, Suspense, useEffect, useState } from 'react'
import { Navigate, Route, Routes, useLocation, useParams } from 'react-router-dom'
import HataSiniri from './bilesenler/HataSiniri'
import Marka from './bilesenler/Marka'
import PencereKatmani from './bilesenler/PencereKatmani'
import { supabase } from './lib/supabase'
import Katil from './sayfalar/Katil'

// Öğrenci telefonu yalnızca Katil sayfasını indirir; hoca sayfaları ayrı paketlerde gelir.
const HocaAlani = lazy(() => import('./bilesenler/HocaAlani'))
const Panel = lazy(() => import('./sayfalar/Panel'))
const DersDetay = lazy(() => import('./sayfalar/DersDetay'))
const OturumDetay = lazy(() => import('./sayfalar/OturumDetay'))
const AkisDuzenle = lazy(() => import('./sayfalar/AkisDuzenle'))
const SoruArsivi = lazy(() => import('./sayfalar/SoruArsivi'))
const Etkinlikler = lazy(() => import('./sayfalar/Etkinlikler'))
const HaftaPlani = lazy(() => import('./sayfalar/HaftaPlani'))
const DersDuzenle = lazy(() => import('./sayfalar/DersDuzenle'))
const Hocalar = lazy(() => import('./sayfalar/Hocalar'))
const BeceriOzeti = lazy(() => import('./sayfalar/BeceriOzeti'))
const Sahne = lazy(() => import('./sayfalar/Sahne'))
const Prova = lazy(() => import('./sayfalar/Prova'))
const Kumanda = lazy(() => import('./sayfalar/Kumanda'))
const Quiz = lazy(() => import('./sayfalar/Quiz'))
const Calis = lazy(() => import('./sayfalar/Calis'))
const Film = lazy(() => import('./sayfalar/Film'))
const SesLab = lazy(() => import('./sayfalar/SesLab'))

const bekle = <main className="min-h-screen flex items-center justify-center text-sm text-slate-400">Yükleniyor…</main>

/**
 * Sitenin kök adresi: perdede yazan adres budur. Öğrenci ders kodunu girer;
 * giriş yapmış hoca doğrudan paneline gider.
 */
function KokSayfa() {
  const [hoca, setHoca] = useState<boolean | undefined>(undefined)
  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setHoca(!!data.session))
  }, [])
  if (hoca === undefined) return bekle
  // E-postadaki giriş bağlantısı da köke döner (?code=... ya da hata). Bunlar hoca girişidir.
  const girisDonusu = /[?&](code|error|error_code)=/.test(window.location.search)
  return hoca || girisDonusu ? <Navigate to="/panel" replace /> : <Katil />
}

/** Kumandadan başka derse geçilince perde baştan kurulur: önceki dersin lobisi, podyumu ya da penceresi yeni derse taşınmaz */
function DersSahnesi() {
  return <Sahne key={useParams().oturumId} />
}

export default function App() {
  const konum = useLocation()
  return (
    <>
    <PencereKatmani />
    <HataSiniri sifirla={konum.pathname}>
    <Suspense fallback={bekle}>
      <Routes>
        <Route path="/" element={<KokSayfa />} />
        <Route element={<HocaAlani />}>
          <Route path="/panel" element={<Panel />} />
          <Route path="/panel/ders/:dersId" element={<DersDetay />} />
          <Route path="/panel/ders/:dersId/duzenle" element={<DersDuzenle />} />
          <Route path="/panel/plan/:donemId/:icerikId" element={<HaftaPlani />} />
          <Route path="/panel/akis/:akisId" element={<AkisDuzenle />} />
          <Route path="/panel/soru-arsivi" element={<SoruArsivi />} />
          <Route path="/panel/etkinlik/:bolum" element={<Etkinlikler />} />
          <Route path="/panel/oturum/:oturumId" element={<OturumDetay />} />
          <Route path="/panel/hocalar" element={<Hocalar />} />
          <Route path="/panel/beceri-ozeti" element={<BeceriOzeti />} />
        </Route>
        <Route element={<HocaAlani cercevesiz />}>
          <Route path="/sahne/:oturumId" element={<DersSahnesi />} />
          <Route path="/prova" element={<Prova />} />
          <Route path="/panel/akis/:akisId/onizle" element={<Prova />} />
          <Route path="/film/:icerikId" element={<Film />} />
        </Route>
        <Route path="/katil" element={<Katil />} />
        <Route path="/kumanda" element={<Kumanda />} />
        <Route path="/quiz" element={<Quiz />} />
        <Route path="/calis" element={<Calis />} />
        {/* Gizli sayfa: yeni sesleri dinleyip seçmek için; veri okumaz */}
        <Route path="/ses-lab" element={<SesLab />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Suspense>
    </HataSiniri>
    <Marka />
    </>
  )
}
