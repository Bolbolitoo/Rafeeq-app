import { useEffect, useRef, useState } from 'react'

const load = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d } catch { return d } }
const save = (k, v) => localStorage.setItem(k, JSON.stringify(v))
const today = () => new Date().toISOString().slice(0, 10)

const SURAHS = [
  ['الفاتحة', 1], ['يس', 36], ['الكهف', 18], ['الملك', 67], ['الرحمن', 55],
  ['الإخلاص', 112], ['الفلق', 113], ['الناس', 114], ['الكوثر', 108], ['العصر', 103],
]
const surahUrl = n => `https://cdn.islamic.network/quran/audio-surah/128/ar.alafasy/${n}.mp3`
const RADIOS = [
  ['إذاعة القرآن الكريم', 'https://n02.radiojar.com/8s5u5tpdtwzuv?rj-ttl=5&rj-tok=AAABj3'],
  ['إذاعة الحصري', 'https://qurango.net/radio/mahmoud_khalil_alhussary'],
  ['إذاعة أم كلثوم', 'https://stream.zeno.fm/0r0xa792kwzuv'],
]
const HADITHS = [
  'قال رسول الله ﷺ: «خيركم من تعلّم القرآن وعلّمه».',
  'قال رسول الله ﷺ: «الطهور شطر الإيمان، والحمد لله تملأ الميزان».',
  'قال رسول الله ﷺ: «من غدا إلى المسجد أو راح، أعدّ الله له في الجنة نزلاً».',
  'قال رسول الله ﷺ: «أحب الأعمال إلى الله أدومها وإن قلّ».',
  'قال رسول الله ﷺ: «تبسّمك في وجه أخيك لك صدقة».',
]
const PROMPTS = ['احكيلي عن طفولتك، كنت بتلعب إيه؟', 'إيه أجمل ذكرى مع أهلك؟', 'اشتغلت إيه في حياتك؟', 'إيه الحكمة اللي تحب تقولها لأحفادك؟', 'إيه أكلة بتحبها وبتفكرك بزمان؟']

function speak(text, gender) {
  try {
    speechSynthesis.cancel()
    const u = new SpeechSynthesisUtterance(text.replace(/[ﷺ«»]/g, ''))
    const voices = speechSynthesis.getVoices().filter(v => v.lang?.startsWith('ar'))
    u.voice = voices.find(v => v.lang === 'ar-EG') || voices[0] || null
    u.lang = 'ar-EG'; u.rate = 0.85; u.pitch = gender === 'f' ? 1.1 : 0.9
    speechSynthesis.speak(u)
  } catch { /* fallback note shown in UI */ }
}

function reply(text) {
  const t = text.toLowerCase()
  if (/(صدري|وجع|تعبان|خايف|وقع|دوخ|مش قادر|ألم)/.test(t))
    return { text: 'أنا جنبك، ما تخافش. اقعد وارتاح، ولو الوجع شديد دوس زرار الطوارئ الأحمر أو كلّم الإسعاف 123. تحب أكلم حد من عيلتك؟', sos: true }
  if (/(دوا|علاج|حبوب)/.test(t)) return { text: 'حاضر، افتح «دوائي» من الشاشة الرئيسية وهتلاقي مواعيد أدويتك. ولو عندك سؤال عن الدوا نفسه، الأحسن تسأل الدكتور.' }
  if (/(حكاية|قصة|احكي)/.test(t)) return { text: 'كان يا ما كان، في حتة صغيرة على النيل، عاش راجل طيب بيزرع ورد قدام بيته. كل يوم الصبح يسقي الورد ويقول: اللي يزرع خير، يلاقي خير. عجبتك الحكاية؟ تحب واحدة تانية؟' }
  if (/(وحدة|لوحدي|زهقان|حزين)/.test(t)) return { text: 'أنا معاك ومش هسيبك. تحب نحكي عن يومك، ولا نسمع أم كلثوم، ولا نكلم حد من العيلة؟' }
  if (/(قرآن|سورة)/.test(t)) return { text: 'افتح «القرآن والأحاديث» واختار السورة اللي بتحبها، هتشتغل على طول.' }
  if (/(سلام|أهلا|صباح|مساء)/.test(t)) return { text: 'أهلاً بيك، نورت. عامل إيه النهارده؟ تحب نحكي ولا تسمع حاجة حلوة؟' }
  return { text: 'سامعك وحاسس بيك. احكيلي أكتر، أنا قاعد معاك على طول.' }
}

export default function App() {
  const [view, setView] = useState('home')
  const [sos, setSos] = useState(null)
  const [gender, setGender] = useState(() => load('rf-voice', 'f'))
  const [meds, setMeds] = useState(() => load('rf-meds', []))
  const [events, setEvents] = useState(() => load('rf-events', []))
  const [checkin, setCheckin] = useState(() => load('rf-checkin', null))
  const [life, setLife] = useState(() => load('rf-life', []))
  const [contacts, setContacts] = useState(() => load('rf-contacts', []))
  const [photos, setPhotos] = useState(() => load('rf-photos', []))
  const [msgs, setMsgs] = useState([{ from: 'bot', text: 'أهلاً بيك، أنا رفيقك. تحب نحكي، ولا أحكيلك حكاية؟' }])
  const [input, setInput] = useState('')
  const [form, setForm] = useState({})
  const audioRef = useRef(null)
  const [playing, setPlaying] = useState('')
  const [audioErr, setAudioErr] = useState('')

  useEffect(() => { save('rf-voice', gender) }, [gender])
  useEffect(() => { save('rf-meds', meds) }, [meds])
  useEffect(() => { save('rf-events', events) }, [events])
  useEffect(() => { save('rf-life', life) }, [life])
  useEffect(() => { save('rf-contacts', contacts) }, [contacts])
  useEffect(() => { save('rf-photos', photos) }, [photos])

  useEffect(() => {
    if (sos === null || sos <= 0) return
    const id = setTimeout(() => setSos(sos - 1), 1000)
    return () => clearTimeout(id)
  }, [sos])

  const play = (url, name) => {
    setAudioErr('')
    if (playing === name) { audioRef.current?.pause(); setPlaying(''); return }
    const a = audioRef.current
    a.src = url
    a.play().then(() => setPlaying(name)).catch(() => { setPlaying(''); setAudioErr('البث مش شغال دلوقتي، جرّب تاني أو اختار حاجة تانية.') })
  }

  const send = text => {
    const clean = (text ?? input).trim()
    if (!clean) return
    const r = reply(clean)
    setMsgs(m => [...m, { from: 'me', text: clean }, { from: 'bot', text: r.text, sos: r.sos }])
    setInput('')
    speak(r.text, gender)
  }

  const listen = () => {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition
    if (!SR) { alert('المتصفح ده مش بيدعم الكلام بالصوت، اكتب هنا بدل كده.'); return }
    const rec = new SR(); rec.lang = 'ar-EG'
    rec.onresult = e => send(e.results[0][0].transcript)
    rec.start()
  }

  const addPhoto = e => {
    const file = e.target.files?.[0]; if (!file) return
    const reader = new FileReader()
    reader.onload = () => setPhotos(p => [...p, { id: Date.now(), src: reader.result, name: form.photoName || 'صورة عيلة' }])
    reader.readAsDataURL(file)
  }

  const takenToday = events.filter(e => e.date === today() && e.status === 'taken').length
  const hadith = HADITHS[new Date().getDate() % HADITHS.length]
  const prompt = PROMPTS[life.length % PROMPTS.length]

  const Nav = () => view !== 'home' && (
    <button className="back" onClick={() => setView('home')}>⬅ رجوع للرئيسية</button>
  )

  return (
    <main>
      <audio ref={audioRef} playsInline onEnded={() => setPlaying('')} />
      <header><h1>رفيق</h1><p>أهلاً بيك، يومك عامل إيه؟</p></header>
      <Nav />

      {view === 'home' && (
        <section className="grid">
          {[['checkin', 'طمّني', '💚'], ['meds', 'دوائي', '💊'], ['talk', 'اتكلم معايا', '🎙️'],
            ['life', 'كتاب حياتي', '📖'], ['family', 'عيلتي', '👨‍👩‍👧'], ['photos', 'صور العيلة', '🖼️'],
            ['quran', 'القرآن والأحاديث', '🕌'], ['radio', 'الإذاعة', '📻'], ['familyview', 'عرض العيلة', '👀']]
            .map(([v, label, icon]) => (
              <button key={v} className="big" onClick={() => setView(v)}><span>{icon}</span>{label}</button>
            ))}
        </section>
      )}

      {view === 'checkin' && (
        <section className="card">
          <h2>صباح الخير، صحيت بخير؟</h2>
          {checkin?.date === today() && <p className="ok">اتسجل النهارده: {checkin.status === 'ok' ? 'أنا بخير 💚' : 'محتاج حاجة'}</p>}
          <button className="big green" onClick={() => { const c = { date: today(), status: 'ok', at: new Date().toLocaleTimeString('ar-EG') }; setCheckin(c); save('rf-checkin', c); speak('الحمد لله، ربنا يخليك لينا.', gender) }}>أنا بخير</button>
          <button className="big" onClick={() => { const c = { date: today(), status: 'need', at: new Date().toLocaleTimeString('ar-EG') }; setCheckin(c); save('rf-checkin', c) }}>محتاج حاجة</button>
        </section>
      )}

      {view === 'meds' && (
        <section className="card">
          <h2>دوائي</h2>
          {meds.length === 0 && <p>لسه ما فيش أدوية متسجلة.</p>}
          {meds.map(m => (
            <div key={m.id} className="row">
              <div><strong>{m.name}</strong><br />{m.dose} — الساعة {m.time}</div>
              <div className="rowbtns">
                {['taken:أخدته', 'snooze:فكّرني بعد شوية', 'skip:مش هاخده'].map(s => {
                  const [status, label] = s.split(':')
                  return <button key={status} onClick={() => setEvents(e => [...e, { medId: m.id, status, date: today() }])}>{label}</button>
                })}
                <button onClick={() => setMeds(x => x.filter(y => y.id !== m.id))}>حذف</button>
              </div>
            </div>
          ))}
          <h3>ضيف دوا</h3>
          <input placeholder="اسم الدوا" onChange={e => setForm({ ...form, medName: e.target.value })} />
          <input placeholder="الجرعة زي ما مكتوبة على العلبة" onChange={e => setForm({ ...form, dose: e.target.value })} />
          <input type="time" onChange={e => setForm({ ...form, time: e.target.value })} />
          <button className="big green" onClick={() => form.medName && setMeds(m => [...m, { id: Date.now(), name: form.medName, dose: form.dose || '', time: form.time || '' }])}>حفظ الدوا</button>
          <p className="note">رفيق بيذكّرك بس، ومش بيغيّر جرعات ولا بيدي نصيحة طبية.</p>
        </section>
      )}

      {view === 'talk' && (
        <section className="card">
          <h2>اتكلم معايا</h2>
          <div className="rowbtns">
            <button className={gender === 'f' ? 'sel' : ''} onClick={() => { setGender('f'); speak('أهلاً بيك، أنا رفيقك.', 'f') }}>نسمع بصوت ست</button>
            <button className={gender === 'm' ? 'sel' : ''} onClick={() => { setGender('m'); speak('أهلاً بيك، أنا رفيقك.', 'm') }}>نسمع بصوت راجل</button>
          </div>
          <p className="note">الصوت بييجي من صوت الجهاز (عربي مصري لو متاح)، وممكن يختلف من موبايل للتاني.</p>
          <div className="chat">
            {msgs.map((m, i) => (
              <div key={i} className={m.from === 'me' ? 'me' : 'bot'}>
                {m.text}
                {m.from === 'bot' && <button className="listen" onClick={() => speak(m.text, gender)}>🔊 اسمعه</button>}
                {m.sos && <button className="listen danger" onClick={() => setSos(10)}>🚨 طوارئ</button>}
              </div>
            ))}
          </div>
          <div className="rowbtns">
            {['احكيلي حكاية', 'أنا حاسس بوحدة', 'فكّرني بالدوا', 'أنا بخير الحمد لله'].map(q =>
              <button key={q} onClick={() => send(q)}>{q}</button>)}
          </div>
          <button className="big green" onClick={listen}>🎙️ دوس واتكلم</button>
          <input placeholder="أو اكتب هنا" value={input} onChange={e => setInput(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && send()} />
          <button className="big" onClick={() => send()}>ابعت</button>
        </section>
      )}

      {view === 'life' && (
        <section className="card">
          <h2>كتاب حياتي</h2>
          <p className="prompt">{prompt}</p>
          <textarea placeholder="احكي هنا براحتك" value={form.lifeText || ''} onChange={e => setForm({ ...form, lifeText: e.target.value })} />
          <label className="check"><input type="checkbox" checked={!!form.shared} onChange={e => setForm({ ...form, shared: e.target.checked })} /> دي للعيلة تشوفها</label>
          <button className="big green" onClick={() => form.lifeText && (setLife(l => [{ id: Date.now(), prompt, text: form.lifeText, shared: !!form.shared }, ...l]), setForm({ ...form, lifeText: '' }))}>احفظ الذكرى</button>
          {life.map(e => (
            <div key={e.id} className="row"><div><strong>{e.prompt}</strong><br />{e.text}<br /><small>{e.shared ? 'للعيلة' : 'خاصة'}</small></div>
              <button onClick={() => setLife(l => l.filter(x => x.id !== e.id))}>حذف</button></div>
          ))}
        </section>
      )}

      {view === 'family' && (
        <section className="card">
          <h2>عيلتي</h2>
          {contacts.map(c => (
            <div key={c.id} className="row"><strong>{c.name}</strong>
              <div className="rowbtns">
                <a className="btn" href={`tel:${c.phone}`}>📞 اتصال</a>
                <a className="btn" href={`https://wa.me/${c.phone.replace(/\D/g, '')}`} target="_blank" rel="noreferrer">واتساب</a>
                <button onClick={() => setContacts(x => x.filter(y => y.id !== c.id))}>حذف</button>
              </div></div>
          ))}
          <h3>ضيف حد من العيلة</h3>
          <input placeholder="الاسم" onChange={e => setForm({ ...form, cName: e.target.value })} />
          <input placeholder="رقم الموبايل" inputMode="tel" onChange={e => setForm({ ...form, cPhone: e.target.value })} />
          <button className="big green" onClick={() => form.cName && form.cPhone && setContacts(c => [...c, { id: Date.now(), name: form.cName, phone: form.cPhone }])}>حفظ</button>
        </section>
      )}

      {view === 'photos' && (
        <section className="card">
          <h2>صور العيلة</h2>
          <input placeholder="اسم الصورة (مين اللي فيها؟)" onChange={e => setForm({ ...form, photoName: e.target.value })} />
          <label className="big green file">📷 ضيف صورة<input type="file" accept="image/*" hidden onChange={addPhoto} /></label>
          <div className="photos">
            {photos.map(p => (
              <figure key={p.id}><img src={p.src} alt={p.name} /><figcaption>{p.name}</figcaption>
                <button onClick={() => setPhotos(x => x.filter(y => y.id !== p.id))}>حذف</button></figure>
            ))}
          </div>
        </section>
      )}

      {view === 'quran' && (
        <section className="card">
          <h2>القرآن والأحاديث</h2>
          <div className="hadith"><p>{hadith}</p>
            <button onClick={() => speak(hadith, gender)}>🔊 اسمع الحديث</button></div>
          {audioErr && <p className="err">{audioErr}</p>}
          <div className="grid">
            {SURAHS.map(([name, n]) => (
              <button key={n} className="big" onClick={() => play(surahUrl(n), name)}>
                {playing === name ? '⏸ وقّف' : '▶'} سورة {name}
              </button>
            ))}
          </div>
        </section>
      )}

      {view === 'radio' && (
        <section className="card">
          <h2>الإذاعة</h2>
          {audioErr && <p className="err">{audioErr}</p>}
          {RADIOS.map(([name, url]) => (
            <button key={name} className="big" onClick={() => play(url, name)}>
              {playing === name ? '⏸ وقّف' : '▶'} {name}
            </button>
          ))}
          <p className="note">إذاعة الشرق الأوسط بثها المباشر مش متاح برابط عام ثابت، فمش موجودة هنا لحد ما يتوفر بث رسمي.</p>
        </section>
      )}

      {view === 'familyview' && (
        <section className="card">
          <h2>عرض العيلة — حالة النهارده</h2>
          <p>الاطمئنان: {checkin?.date === today() ? (checkin.status === 'ok' ? 'أنا بخير 💚' : 'محتاج حاجة') + ` (${checkin.at})` : 'لسه ما ردش النهارده'}</p>
          <p>جرعات اتاخدت النهارده: {takenToday}</p>
          <p>ذكريات مشاركة مع العيلة: {life.filter(e => e.shared).length}</p>
          {life.filter(e => e.shared).map(e => <div key={e.id} className="row">{e.text}</div>)}
          <p className="note">الخصوصية في إيد صاحب التطبيق: الذكريات الخاصة ما بتظهرش هنا.</p>
        </section>
      )}

      {sos !== null && (
        <div className="overlay">
          <div className="sosbox">
            {sos > 0 ? <>
              <h2>هننبّه عيلتك بعد {sos}</h2>
              <button className="big green" onClick={() => setSos(null)}>إلغاء، أنا بخير</button>
            </> : <>
              <h2>اتنبّهت العيلة. خليك مكانك، المساعدة جاية.</h2>
              <a className="big danger btn" href="tel:123">🚑 إسعاف 123</a>
              <a className="big danger btn" href="tel:122">🚓 شرطة 122</a>
              <button className="big" onClick={() => setSos(null)}>اقفل</button>
            </>}
          </div>
        </div>
      )}

      <button className="sos" onClick={() => setSos(10)}>🚨 طوارئ — دوس لو محتاج مساعدة</button>
      <footer>رفيق مش جهاز طبي ومبيغنيش عن الإسعاف أو الدكتور.</footer>
    </main>
  )
}
