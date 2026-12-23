// Sınıf filminin kendisi: tek dosyalık, internetsiz açılan HTML. Sitede oynatılan ile indirilen aynı dosyadır.
// Görünüm bilerek uygulamadan ayrıdır: kırmızı sinema perdesi, krem ekran, sarı vurgu.
import { sayi, type Film, type FilmSahnesi, type FilmSorusu } from './sinifFilmi'

const kac = (v: string | number) => String(v).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`)
const ondalik = (n: number) => n.toLocaleString('tr-TR', { minimumFractionDigits: 1, maximumFractionDigits: 1 })
const HARF = 'ABCDEFGH'

/** Sahnenin ekranda kalma süresi (sn). 0: hoca ilerletir. */
const SURE = { acilis: 8, sayilar: 16, sikildim: 18, hizli: 14, yaris: 20, rovansGiris: 7, rovans: 0, eniyi: 14, jenerik: 0 }

const CSS = `
*{box-sizing:border-box;margin:0}
:root{--perde:#a3161f;--perde-koyu:#5c0a10;--ekran:#f8efd9;--murekkep:#2b1210;--soluk:#6d4a42;--sari:#f4b61c;--k:clamp(14px,min(2.1vw,3.5vh),46px)}
html,body{height:100%;overflow:hidden;background:#1c0406}
body{font:600 calc(var(--k)*1)/1.35 Bahnschrift,"DIN Alternate","Roboto Condensed","Arial Narrow",Arial,sans-serif;color:var(--murekkep)}
.salon{position:fixed;inset:0;display:grid;grid-template-rows:auto 1fr auto;padding:0 clamp(16px,5vw,110px)}
.kumas{background:repeating-linear-gradient(90deg,var(--perde-koyu) 0,var(--perde) calc(var(--k)*.7),#c0252f calc(var(--k)*1),var(--perde) calc(var(--k)*1.3),var(--perde-koyu) calc(var(--k)*2))}
.sacak{margin:0 calc(-1*clamp(16px,5vw,110px));height:calc(var(--k)*2);border-bottom:calc(var(--k)*.22) solid var(--sari);position:relative;z-index:3}
.yan{position:fixed;top:0;bottom:0;width:clamp(12px,4.2vw,92px);z-index:2}
.yan.sol{left:0}.yan.sag{right:0}
.kapanan{position:fixed;top:0;bottom:0;width:50.5vw;z-index:5;visibility:hidden}
.kapanan.sol{left:0}.kapanan.sag{right:0}
.ekran{background:var(--ekran);min-height:0;position:relative;overflow:hidden}
.sahne{position:absolute;inset:0;padding:calc(var(--k)*1.1) calc(var(--k)*1.5);display:none;flex-direction:column;justify-content:safe center;gap:calc(var(--k)*.8);font-size:calc(var(--k)*var(--o,1))}
.sahne.acik{display:flex}
h1,h2{font-weight:700;line-height:1.05;letter-spacing:-.01em;text-wrap:balance}
h1{font-size:3.4em}h2{font-size:2.1em}
.yorum{font-size:1.25em;max-width:46ch;text-wrap:pretty}
.not{font-size:.85em;color:var(--soluk)}
.isaret{background:var(--sari);padding:0 .22em;box-decoration-break:clone;-webkit-box-decoration-break:clone}
.sayilar{display:flex;flex-wrap:wrap;gap:.7em 2.4em}
.sayilar div{min-width:5em}
.sayilar b{display:block;font-size:4em;line-height:1;font-variant-numeric:tabular-nums}
.grafik{display:flex;align-items:flex-end;gap:clamp(1px,.35vw,8px);height:38vh;border-bottom:3px solid var(--murekkep)}
.grafik i{flex:1;background:var(--perde);min-width:0;position:relative;transform-origin:bottom}
.grafik i.tepe{background:var(--sari);outline:2px solid var(--murekkep)}
.grafik i.tepe::before{content:attr(data-n);position:absolute;bottom:100%;left:50%;transform:translateX(-50%);font-style:normal;font-size:1.3em}
.eksen{position:relative;height:1.5em;font-size:.85em;color:var(--soluk);font-variant-numeric:tabular-nums}
.eksen span{position:absolute;transform:translateX(-50%)}
.dev{font-size:6.5em;line-height:1;font-weight:700;font-variant-numeric:tabular-nums}
.dev small{font-size:.32em}
.yaris{display:grid;grid-template-columns:auto 1fr auto;gap:.55em .9em;align-items:center}
.yaris .ad{max-width:12em;overflow-wrap:anywhere;font-size:1.15em}
.yol{height:1.7em;background:#e6d8b8}
.yol i{display:block;height:100%;background:var(--perde);transform-origin:left}
.yaris .bir+.yol i{background:var(--sari);outline:2px solid var(--murekkep);outline-offset:-2px}
.yaris b{font-size:1.5em;font-variant-numeric:tabular-nums;text-align:right}
.soru{font-size:1.7em;line-height:1.2;text-wrap:balance}
.siklar{list-style:none;padding:0;display:grid;grid-template-columns:1fr 1fr;gap:.6em}
.siklar li{border:2px solid var(--murekkep);padding:.45em .7em;display:flex;gap:.6em;font-size:1.1em;line-height:1.25}
.siklar li span{color:var(--perde)}
.cevapli .siklar li:not(.d){opacity:.35}
.cevapli .siklar li.d{background:var(--sari)}
.karar{display:flex;flex-wrap:wrap;gap:.6em;align-items:center;min-height:2.9em}
.karar .sor{display:none;gap:.6em;flex-wrap:wrap}
.cevapli .karar .sor{display:flex}.cevapli .karar .ac{display:none}
button{font:inherit;color:inherit;cursor:pointer;border:2px solid var(--murekkep);background:transparent;padding:.4em .9em;min-height:44px}
button:hover{background:#ecdfbf}button:focus-visible{outline:3px solid var(--perde);outline-offset:2px}
button.secili{background:var(--murekkep);color:var(--ekran)}
.jenerik{padding:0;justify-content:flex-start;text-align:center}
.rulo{padding:calc(var(--k)*1.2) calc(var(--k)*1.5);display:grid;gap:.75em;justify-items:center}
.rulo p{max-width:40ch}.rulo small{display:block;color:var(--soluk);font-size:.8em}
.serit{margin:0 calc(-1*clamp(16px,5vw,110px));background:#1c0406;color:#f3dfbd;z-index:3;position:relative;display:flex;align-items:center;gap:.5em;padding:.35em clamp(16px,5vw,110px);font-size:clamp(12px,calc(var(--k)*.62),22px)}
.serit button{border-color:transparent;padding:.2em .6em;min-width:44px}
.serit button:hover{background:#48131a}
.serit .yer{margin-left:auto;font-variant-numeric:tabular-nums}
.sure{position:absolute;left:0;bottom:100%;height:4px;width:100%;background:var(--sari);transform:scaleX(0);transform-origin:left}
@media (max-width:640px){.siklar{grid-template-columns:1fr}h1{font-size:2.6em}.dev{font-size:4.6em}.sayilar b{font-size:3em}.sahne{padding:calc(var(--k)*1.1)}.tus{display:none}}
@media (prefers-reduced-motion:no-preference){
.kapanan{visibility:visible}
.acildi .kapanan.sol{transform:translateX(-100%);transition:transform 2.6s cubic-bezier(.6,0,.2,1) .5s,visibility 0s 3.2s;visibility:hidden}
.acildi .kapanan.sag{transform:translateX(100%);transition:transform 2.6s cubic-bezier(.6,0,.2,1) .5s,visibility 0s 3.2s;visibility:hidden}
.acik .grafik i{animation:buyu .7s cubic-bezier(.2,.8,.2,1) both;animation-delay:calc(var(--s)*60ms + .3s)}
.acik .yol i{animation:kos 2.4s cubic-bezier(.3,.1,.2,1) both .4s}
.acik.jenerik .rulo{animation:ak var(--ak,26s) linear both}
@keyframes buyu{from{transform:scaleY(0)}}
@keyframes kos{from{transform:scaleX(0)}}
@keyframes ak{from{transform:translateY(var(--ekran-boy,70vh))}to{transform:translateY(var(--son,0px))}}
}
@media (prefers-reduced-motion:reduce){.sure{display:none}}
`

// Tuşlar: ok ve PageUp/PageDown sahne değiştirir, boşluk duraklatır, F tam ekran, B ve Y rövanş kararı, Esc siteye döner
const BETIK = `
(function(){
var S=[].slice.call(document.querySelectorAll('.sahne')),sakin=matchMedia('(prefers-reduced-motion: reduce)').matches;
var i=-1,gecen=0,son=0,durdu=false,karar={},cubuk=document.querySelector('.sure'),yer=document.querySelector('.yer'),dur=document.querySelector('[data-is=dur]');
function tasti(s){var c=getComputedStyle(s),e=s.getBoundingClientRect(),l=s.lastElementChild.getBoundingClientRect();
 return s.scrollHeight>s.clientHeight+1||s.scrollWidth>s.clientWidth+1||l.bottom>e.bottom-parseFloat(c.paddingBottom)+1}
// Az metinli sahne arka sıradan okunsun diye büyür, uzun metinli sahne sığana kadar küçülür
function sigdir(s){var o=innerWidth>640?1.3:1;s.style.setProperty('--o',o);
 while(o>.45&&tasti(s)){o-=.05;s.style.setProperty('--o',o.toFixed(2))}}
function say(s){if(sakin)return;[].forEach.call(s.querySelectorAll('[data-say]'),function(b){var n=+b.dataset.say,t0=performance.now();
 (function adim(t){var p=Math.min(1,Math.max(0,(t-t0)/1400));p=1-Math.pow(1-p,3);b.textContent=Math.round(n*p).toLocaleString('tr-TR');if(p<1&&s.classList.contains('acik'))requestAnimationFrame(adim);else b.textContent=n.toLocaleString('tr-TR')})(t0)})}
function jenerik(s){var r=s.querySelector('.rulo');var e=document.getElementById('rovans-sonuc'),k=Object.keys(karar),b=k.filter(function(x){return karar[x]==='bildik'}).length;
 if(e){e.hidden=!k.length;e.querySelector('span').textContent=k.length+' sorunun '+b+' tanesini bu kez bildik'}
 if(sakin){sigdir(s);return}
 var boy=s.clientHeight;s.style.setProperty('--ekran-boy',boy+'px');s.style.setProperty('--son',Math.min((boy-r.offsetHeight)/2,boy-r.offsetHeight)+'px');s.style.setProperty('--ak',Math.max(14,Math.round((boy+r.offsetHeight)/55))+'s')}
function goster(n){if(n<0||n>=S.length||n===i)return;if(i>=0)S[i].classList.remove('acik');i=n;gecen=0;var s=S[i];s.classList.add('acik');
 if(s.classList.contains('jenerik'))jenerik(s);else sigdir(s);say(s);yer.textContent=(i+1)+' / '+S.length;cubuk.style.transform='scaleX(0)'}
function ileri(){var s=S[i];if(s.dataset.rovans&&!s.classList.contains('cevapli')){cevap();return}goster(i+1)}
function geri(){var s=S[i];if(s.dataset.rovans&&s.classList.contains('cevapli')){s.classList.remove('cevapli');return}goster(i-1)}
function cevap(){S[i].classList.add('cevapli');sigdir(S[i])}
function kararVer(k){var s=S[i];if(!s.dataset.rovans||!s.classList.contains('cevapli'))return;karar[s.dataset.rovans]=k;
 [].forEach.call(s.querySelectorAll('[data-karar]'),function(b){b.classList.toggle('secili',b.dataset.karar===k);b.setAttribute('aria-pressed',b.dataset.karar===k)})}
function duraklat(){durdu=!durdu;dur.textContent=durdu?'Sürdür':'Duraklat'}
function tam(){if(document.fullscreenElement)document.exitFullscreen();else if(document.documentElement.requestFullscreen)document.documentElement.requestFullscreen().catch(function(){})}
function tus(k){if(k==='ArrowRight'||k==='ArrowDown'||k==='PageDown')ileri();else if(k==='ArrowLeft'||k==='ArrowUp'||k==='PageUp')geri();else if(k===' ')duraklat();
 else if(k==='f'||k==='F')tam();else if(k==='b'||k==='B')kararVer('bildik');else if(k==='y'||k==='Y')kararVer('kacti');
 else if(k==='Escape'&&parent!==window&&!document.fullscreenElement)parent.postMessage({film:'kapat'},'*');else return false;return true}
addEventListener('keydown',function(e){if(e.ctrlKey||e.metaKey||e.altKey)return;if(tus(e.key))e.preventDefault()});
addEventListener('message',function(e){if(e.source===parent&&e.data&&e.data.film==='tus')tus(e.data.tus)});
document.addEventListener('click',function(e){var b=e.target.closest&&e.target.closest('button');if(!b)return;b.blur();var d=b.dataset;
 if(d.karar)kararVer(d.karar);else if(d.is==='ileri')ileri();else if(d.is==='geri')geri();else if(d.is==='dur')duraklat();else if(d.is==='tam')tam();else if(d.is==='kapat')parent.postMessage({film:'kapat'},'*');else if(d.is==='cevap')cevap()});
addEventListener('resize',function(){if(i<0)return;if(S[i].classList.contains('jenerik'))jenerik(S[i]);else sigdir(S[i])});
(function dongu(t){var fark=Math.min(200,t-son);son=t;var sure=+S[i<0?0:i].dataset.sure*1000;if(i>=0&&!durdu&&sure){gecen+=fark;cubuk.style.transform='scaleX('+Math.min(1,gecen/sure)+')';if(gecen>=sure)goster(i+1)}requestAnimationFrame(dongu)})(0);
// Kapat düğmesi yalnız sitede oynarken vardır; inen dosyada kapatılacak bir sayfa yok
if(parent!==window)document.querySelector('[data-is=kapat]').hidden=false;
goster(0);setTimeout(function(){document.body.classList.add('acildi')},60);
})();
`

const siklar = (s: FilmSorusu) => `<ul class="siklar">${s.secenekler.map((x, i) => `<li${x === s.dogru ? ' class="d"' : ''}><span>${HARF[i] ?? ''}</span>${kac(x)}</li>`).join('')}</ul>`
const bolum = (tur: string, sure: number, icerik: string, ek = '', sinif = '') => `<section class="sahne${sinif}" data-tur="${tur}" data-sure="${sure}"${ek}>${icerik}</section>`
const yorum = (s: FilmSahnesi) => (s.yorum.trim() ? `<p class="yorum">${kac(s.yorum.trim())}</p>` : '') + (s.not ? `<p class="not">${kac(s.not)}</p>` : '')

function sahneHtml(f: Film, s: FilmSahnesi): string {
  const v = f.veri
  const baslik = `<h2>${kac(s.baslik)}</h2>`
  switch (s.tur) {
    case 'acilis':
      return bolum(s.tur, SURE.acilis, `<p class="yorum">${kac(f.ders)}</p><h1><span class="isaret">${kac(f.donem)}</span> filmi</h1>${yorum(s)}`)
    case 'sayilar': {
      const l: [number, string][] = [[v.cevap, 'cevap'], [v.kisi, 'kişi'], [v.soru, 'soru']]
      if (v.sube > 1) l.push([v.sube, 'şube'])
      return bolum(s.tur, SURE.sayilar, `${baslik}<div class="sayilar">${l.map(([n, ad]) => `<div><b data-say="${n}">${sayi(n)}</b>${ad}</div>`).join('')}</div>${v.tamPuan ? `<p class="yorum"><span class="isaret">Tam puan yapan ${sayi(v.tamPuan)} kişi</span></p>` : ''}${yorum(s)}`)
    }
    case 'sikildim': {
      const tepe = Math.max(1, ...v.sikildim.map((d) => d.n))
      const cubuklar = v.sikildim.map((d, i) => `<i${d.n === tepe ? ' class="tepe"' : ''} data-n="${d.n}" style="height:${Math.round((88 * d.n) / tepe)}%;--s:${i}"></i>`).join('')
      const bitis = v.sikildim.at(-1)?.bitis ?? 5
      const aralik = bitis <= 30 ? 5 : bitis <= 100 ? 15 : 30
      const etiketler = Array.from({ length: Math.floor(bitis / aralik) + 1 }, (_, i) => i * aralik)
        .map((dk) => `<span style="left:${((100 * dk) / bitis).toFixed(1)}%">${dk}</span>`)
        .join('')
      return bolum(s.tur, SURE.sikildim, `${baslik}<div><div class="grafik" role="img" aria-label="Sıkıldım basışlarının 5 dakikalık dağılımı">${cubuklar}</div><div class="eksen">${etiketler}</div><p class="not">Ders açıldıktan sonra geçen dakika</p></div>${yorum(s)}`)
    }
    case 'hizli':
      return v.enHizli ? bolum(s.tur, SURE.hizli, `${baslik}<p class="dev">${ondalik(v.enHizli.saniye)} <small>saniye</small></p>${yorum(s)}${v.enHizli.metin ? `<p class="not">Soru: ${kac(v.enHizli.metin)}</p>` : ''}`) : ''
    case 'yaris': {
      const ilk = v.subeler[0]?.oran
      return bolum(s.tur, SURE.yaris, `${baslik}<div class="yaris">${v.subeler.map((x) => `<span class="ad${x.oran === ilk ? ' bir' : ''}">${kac(x.ad)}</span><span class="yol"><i style="width:${x.oran}%"></i></span><b>%${x.oran}</b>`).join('')}</div>${yorum(s)}<p class="not">Çubuklar doğru cevap oranını gösterir.</p>`)
    }
    case 'rovans':
      return (
        bolum(s.tur, SURE.rovansGiris, `<h1>${kac(s.baslik)}</h1>${yorum(s)}`) +
        v.zorlar
          .map((q, i) =>
            bolum(
              'rovans-soru',
              SURE.rovans,
              `<p class="not">Rövanş ${i + 1} / ${v.zorlar.length} · geçen sefer doğru oranı %${q.oran}, ${sayi(q.cevap)} cevap</p><p class="soru">${kac(q.metin)}</p>${siklar(q)}<div class="karar"><button class="ac" data-is="cevap">Cevabı göster</button><div class="sor"><button data-karar="bildik" aria-pressed="false">Bu kez bildik</button><button data-karar="kacti" aria-pressed="false">Yine kaçtı</button></div></div>`,
              ` data-rovans="${i + 1}"`,
            ),
          )
          .join('')
      )
    case 'eniyi':
      return v.enIyi ? bolum(s.tur, SURE.eniyi, `${baslik}<p class="soru">${kac(v.enIyi.metin)}</p><p class="yorum"><span class="isaret">${kac(v.enIyi.dogru)}</span></p>${yorum(s)}`) : ''
    case 'jenerik': {
      const satir = (ad: string, deger: string) => `<p><small>${ad}</small>${deger}</p>`
      return bolum(
        s.tur,
        SURE.jenerik,
        `<div class="rulo"><h2>${kac(f.ders)}</h2>${satir('Bölüm', kac(f.donem))}${satir('Oyuncular', `${sayi(v.kisi)} kişi`)}${v.subeler.length > 1 ? satir('Yarışan şubeler', v.subeler.map((x) => kac(x.ad)).join(', ')) : ''}${satir('Senaryo', `${sayi(v.soru)} soru, ${sayi(v.cevap)} cevap`)}${f.sahneler.some((x) => x.tur === 'rovans') ? '<p id="rovans-sonuc" hidden><small>Rövanş</small><span></span></p>' : ''}${satir('Çekim tarihi', kac(f.tarih))}${s.yorum.trim() ? `<p class="yorum">${kac(s.yorum.trim())}</p>` : ''}<h1><span class="isaret">SON</span></h1><p class="not">ZAPEDU</p></div>`,
        '',
        ' jenerik',
      )
    }
  }
}

export function filmHtml(f: Film): string {
  return `<!doctype html><html lang="tr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${kac(`${f.ders}, ${f.donem} filmi`)}</title><style>${CSS}</style></head><body><div class="yan sol kumas"></div><div class="yan sag kumas"></div><main class="salon"><div class="sacak kumas"></div><div class="ekran">${f.sahneler.map((s) => sahneHtml(f, s)).join('')}</div><nav class="serit"><div class="sure"></div><button data-is="geri" aria-label="Önceki sahne">◀</button><button data-is="dur">Duraklat</button><button data-is="ileri" aria-label="Sonraki sahne">▶</button><button data-is="tam">Tam ekran<span class="tus"> (F)</span></button><button data-is="kapat" hidden>Kapat<span class="tus"> (Esc)</span></button><span class="yer"></span></nav></main><div class="kapanan sol kumas"></div><div class="kapanan sag kumas"></div><script>${BETIK}</script></body></html>`
}

const HARFLER: Record<string, string> = { ç: 'c', ğ: 'g', ı: 'i', ö: 'o', ş: 's', ü: 'u' }
/** İndirilen dosyanın adı: "sinif-filmi-din-felsefesi-i-6-hafta.html" */
export function filmDosyaAdi(f: Film): string {
  const duz = `${f.ders} ${f.donem}`.toLocaleLowerCase('tr').replace(/[çğıöşü]/g, (c) => HARFLER[c]).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 80)
  return `sinif-filmi-${duz}.html`
}
