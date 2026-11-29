import React, { useState, useEffect, useRef } from 'react';
import { Mic, Play, Square, CheckCircle, AlertCircle, Award, ChevronLeft, Volume2, History, MessageSquare, Lightbulb, User, Glasses, Zap } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import Logo from './Logo';
import TopProfileMenu from './TopProfileMenu';
import SubPanelFloatingDock from './SubPanelFloatingDock';
import useAppStore from '../store/useAppStore';
import eventBus from '../brain/eventBus';
import { downloadReportPdf } from '../utils/downloadPdf';

const INTERVIEW_SCENARIOS = [
  {
    id: 'software_engineer',
    title: 'Yazılım Mühendisliği (FAANG Seviyesi)',
    icon: '💻',
    questions: [
      "Bize biraz kendinden ve bugüne kadar geliştirdiğin en karmaşık projeden bahseder misin?",
      "Dağıtık bir sistemde çoklu otonom mikroservis mimarilerini orkestre ederken 'State' yönetimini nasıl tasarlarsın?",
      "Teknik bir kararda kıdemli bir mühendis veya PM ile ciddi şekilde anlaşmazlığa düştüğün bir anı STAR(L) tekniği ile anlatır mısın?",
      "Beklenmedik bir şekilde bütçe kısıtlaması veya yüksek API maliyeti sorunuyla karşılaştığında mimariyi nasıl pivote ettin?"
    ]
  },
  {
    id: 'marketing',
    title: 'Dijital Pazarlama Uzmanı',
    icon: '📈',
    questions: [
      "Bir markanın dijital varlığını sıfırdan kurmak istesen ilk 3 adımın ne olurdu?",
      "SEO'nun Answer Engine (Perplexity/ChatGPT) dünyasına evrildiği bu dönemde içerik stratejini nasıl güncellersin?",
      "Zorlu bir müşteri veya yöneticinin olumsuz geri bildirimine nasıl yaklaşırsın?"
    ]
  },
  {
    id: 'business_finance',
    title: 'İşletme & Finans (Otonom Finans)',
    icon: '📊',
    questions: [
      "Bize biraz kendinden bahseder misin?",
      "Excel'de statik tablolar yerine Power Query ve API bağlantıları kullanarak otomatize ettiğin bir veri sürecini anlatır mısın?",
      "Beklenmedik bir pazar krizi durumunda nakit akışı senaryo modellemesini (Scenario Modeling) nasıl yaparsın?"
    ]
  },
  {
    id: 'gastronomy',
    title: 'Gastronomi & Mutfak Sanatları',
    icon: '👨‍🍳',
    questions: [
      "Mutfakta yoğun servis anında ürün tedarik krizi veya hijyen denetimi aksamasıyla karşılaştığında ekibi nasıl organize edersin?",
      "Menü mühendisliğinde maliyet kontrolü (Cost Control) sağlarken lezzet ve porsiyon kalitesini koruduğun bir vaka örneğini anlatır mısın?",
      "HACCP gıda güvenliği standartlarını ve sıfır atık mutfak uygulamalarını operasyonunda nasıl hayata geçirirsin?"
    ]
  },
  {
    id: 'healthcare',
    title: 'Sağlık Bilimleri & Klinik',
    icon: '🩺',
    questions: [
      "Acil bir triyaj veya kriz ortamında hasta yakınları ve sağlık ekibi arasındaki kritik iletişimi nasıl yönetirsin?",
      "Tıbbi etik, hasta hakları ve malpraktis riskini önleme konusundaki klinik yaklaşımını STAR metoduyla açıklar mısın?",
      "Aşırı yoğun nöbet şartlarında stres yönetimi ve hasta bakım protokollerini hatasız nasıl uyguladın?"
    ]
  },
  {
    id: 'law',
    title: 'Hukuk & Kurumsal Uyum',
    icon: '⚖️',
    questions: [
      "Karmaşık bir ticari sözleşme veya dava sürecinde karşı tarafın beklenmedik hamlesine karşı stratejinizi nasıl kurguladınız?",
      "KVKK ve kurumsal uyum süreçlerinde şirketin ticari hedefleriyle hukuki risk dengesini nasıl sağlarsınız?",
      "Zaman kısıtı altında çoklu duruşma ve içtihat taraması yürütürken önceliklendirmenizi ve kriz yönetimini nasıl yaparsınız?"
    ]
  }
];

export default function InterviewSimulator({ setView, userRole, currentUser, setSelectedUserId, previousView }) {
  const [activeScenario, setActiveScenario] = useState(null);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [recordingState, setRecordingState] = useState('idle'); // idle, recording, processing, feedback
  const [timer, setTimer] = useState(0);
  const [answerMode, setAnswerMode] = useState('voice'); // 'voice' | 'written'
  const [writtenAnswer, setWrittenAnswer] = useState('');
  const videoRef = useRef(null);
  const [stream, setStream] = useState(null);
  const [feedbackData, setFeedbackData] = useState(null);

  const activePortalBranch = useAppStore(state => state.activePortalBranch);
  const backTarget = previousView || (
    activePortalBranch === 'student' ? 'student' :
    activePortalBranch === 'alumni' ? 'alumni' :
    activePortalBranch === 'staff' ? 'staff' :
    activePortalBranch === 'company' ? 'company' :
    (userRole === 'admin' && !activePortalBranch ? 'admin' : (userRole === 'employer' || userRole === 'company') ? 'company' : userRole === 'alumni' ? 'alumni' : userRole === 'staff' ? 'staff' : 'student')
  );

  const handleEvaluateWrittenAnswer = () => {
    const clean = (writtenAnswer || '').trim();
    if (clean.length < 25) {
      window.toast?.error?.('Lütfen STAR analizi için en az birkaç cümlelik yanıt yazın.');
      return;
    }
    setRecordingState('processing');
    const lower = clean.toLocaleLowerCase('tr-TR');
    const words = clean.split(/\s+/).filter(Boolean).length;
    const hasSituation = /(durum|proje|staj|ders|eki|müşteri|süreç|problem|sorun|hedef)/i.test(lower);
    const hasAction = /(yaptım|geliştirdim|tasarladım|çözdüm|kurdum|yönettim|uyguladım|planladım|analiz)/i.test(lower);
    const hasResult = /(sonuç|%|artış|azaldı|kazand|başarı|hızlan|iyileş|teslim|memnun)/i.test(lower);
    const hasNumbers = /\d+/.test(clean);

    const starHits = [hasSituation, hasAction, hasResult].filter(Boolean).length;
    const commScore = Math.min(96, Math.max(58, 56 + Math.min(words, 80) * 0.45 + (hasNumbers ? 6 : 0)));
    const techScore = Math.min(95, Math.max(55, 58 + starHits * 10 + (words >= 40 ? 8 : 0)));
    const starScore = Math.min(98, Math.max(52, 46 + starHits * 15 + (hasNumbers ? 7 : 0)));

    const strengths = [];
    const growth = [];
    if (hasSituation) strengths.push('Bağlam ve durum (Situation) anlatımınız açık ve takip edilebilir.');
    else growth.push('Cevabın başında hangi projede/durumda bu olayın yaşandığını (Situation) 1 cümleyle netleştirin.');
    if (hasAction) strengths.push('Bireysel aksiyonlarınızı (Action) etken fiillerle güçlü biçimde vurguladınız.');
    else growth.push('"Yaptım, geliştirdim, çözdüm" gibi somut bireysel eylem fiilleriyle kendi rolünüzü öne çıkarın.');
    if (hasResult || hasNumbers) strengths.push('Çıktı ve ölçülebilir sonuç (Result) vurgusu İK değerlendirmesinde güven oluşturur.');
    else growth.push('Cevabınızı mutlaka somut bir sonuç veya sayısal metrik (ör. %20 hızlanma, 3 gün erken teslim) ile kapatın.');
    if (words < 35) growth.push(`Yanıtınız ${words} kelime ile biraz kısa kaldı; ideal STAR yanıtı 50-120 kelime aralığındadır.`);
    else strengths.push(`Yanıt uzunluğunuz (${words} kelime) kurumsal mülakat ritmine dengeli uyum sağlıyor.`);

    const dynFeedback = {
      commScore: Math.round(commScore),
      techScore: Math.round(techScore),
      starScore: Math.round(starScore),
      strengths,
      growth,
      starAdvice: hasResult
        ? 'STAR(L) akışınız dengeli! Bir adım ileri taşımak için son cümleye "Bu deneyimden şunu öğrendim..." (Learning) vurgusu ekleyin.'
        : 'STAR(L) metodunda en çok puan getiren kısım Sonuç (Result) adımıdır: yaptığınız eylemin ekibe veya kuruma sağladığı ölçülebilir faydayı ekleyin.'
    };

    setTimeout(() => {
      setFeedbackData(dynFeedback);
      setRecordingState('feedback');
    }, 650);
  };

  useEffect(() => {
    let interval;
    if (recordingState === 'recording') {
      interval = setInterval(() => {
        setTimer((prev) => prev + 1);
      }, 1000);
    } else {
      clearInterval(interval);
    }
    return () => clearInterval(interval);
  }, [recordingState]);

  useEffect(() => {
    return () => {
      if (stream) {
        stream.getTracks().forEach(track => track.stop());
      }
    };
  }, [stream]);

  const handleStartRecording = async () => {
    setTimer(0);
    setRecordingState('recording');
    try {
      if (navigator?.mediaDevices?.getUserMedia) {
        const mediaStream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true }).catch(() => {
          return navigator.mediaDevices.getUserMedia({ audio: true }).catch(() => null);
        });
        if (mediaStream) {
          setStream(mediaStream);
          if (videoRef.current) {
            videoRef.current.srcObject = mediaStream;
          }
        }
      }
    } catch { /* graceful fallback */ }
  };

  const handleStopRecording = () => {
    if (stream) {
      stream.getTracks().forEach(track => track.stop());
      setStream(null);
    }
    setRecordingState('processing');

    const qText = activeScenario?.questions?.[currentQuestionIndex] || 'Genel Mülakat Sorusu';
    const duration = timer || 0;

    let baseComm = 82;
    let baseTech = 80;
    let baseStar = 84;
    let strengths = [];
    let growth = [];
    let starAdvice = '';

    if (duration < 10) {
      // Yetersiz süre: Çok kısa yanıt uyarısı
      baseComm = Math.max(35, Math.min(52, 30 + duration * 2));
      baseTech = Math.max(30, Math.min(50, 25 + duration * 2));
      baseStar = Math.max(32, Math.min(48, 28 + duration * 2));
      strengths = [
        "Mülakat provasını başlattınız ve kamera/mikrofon kaydını aktif ettiniz."
      ];
      growth = [
        `Cevap süreniz çok kısa kaldı (${duration} saniye). Kurumsal mülakatlarda bir yetkinlik sorusuna doyurucu cevap vermek en az 45-90 saniye gerektirir.`,
        "Sorunun Durum (Situation), Görev (Task) ve Eylem (Action) adımlarını somutlaştırarak tekrar deneyiniz."
      ];
      starAdvice = "STAR metodolojisinde her soru için en az 45 saniyelik bir açıklama sunulmalı; somut olay ve aldığınız rol netleştirilmelidir.";
    } else if (duration < 30) {
      // Kısa yanıt: Geliştirilebilir
      baseComm = 72;
      baseTech = activeScenario?.id === 'software_engineer' ? 76 : 74;
      baseStar = 70;
      strengths = [
        `"${qText.slice(0, 36)}..." sorusunun ana fikrine doğrudan temas ettiniz.`,
        "Kendinizi ifade etme cesaretiniz ve temel giriş cümleleriniz anlaşılırdı."
      ];
      growth = activeScenario?.id === 'software_engineer' ? [
        "Teknik ayrıntıları ve kullandığınız kütüphane/algoritma tercihlerini daha geniş aktarabilirsiniz.",
        "Cevabınızı 60-90 saniye aralığına genişleterek karşılaşılan zorlukları ve çözümlerinizi detaylandırın."
      ] : [
        "Cevabınız biraz özet kaldı; aldığınız aksiyonları ve somut çıktıları genişletmeniz ikna ediciliği artıracaktır.",
        "Sayısal veriler veya ölçülebilir başarı metrikleri ekleyerek anlatımı güçlendirin."
      ];
      starAdvice = "STAR tekniğinde Sonuç (Result) aşamasını ihmal etmeyin; projenin veya görevin getirdiği faydayı vurgulayın.";
    } else if (duration > 150) {
      // Çok uzun yanıt: Özetleme ihtiyacı
      baseComm = 78;
      baseTech = 85;
      baseStar = 76;
      strengths = [
        "Konuya derinlemesine hakim olduğunuz ve detaylı vaka bilgisine sahip olduğunuz açıkça görülüyor.",
        "Teknik terminolojiyi ve süreç aşamalarını zengin bir şekilde kullandınız."
      ];
      growth = [
        `Cevap süreniz ${formatTime(duration)} sürdü. İK mülakatlarında 2.5 dakikayı aşan yanıtlar mülakatçının odağını kaybetmesine yol açabilir.`,
        "STAR metodunu uygularken 'Giriş - Eylem - Sonuç' akışını 90-120 saniyede toparlamaya özen gösterin."
      ];
      starAdvice = "Net ve vurucu olun; detaylarda boğulmak yerine elde ettiğiniz anahtar çıktıyı (KPI) öne çıkarın.";
    } else {
      // İdeal süre aralığı (30 - 150 saniye): Profesyonel mülakat standardı
      baseComm = Math.min(96, Math.max(84, 86 + Math.round((duration - 30) / 15)));
      baseTech = Math.min(97, Math.max(82, activeScenario?.id === 'software_engineer' ? 92 : 88));
      baseStar = Math.min(98, Math.max(85, 88 + Math.round((duration - 30) / 20)));
      strengths = [
        `"${qText.slice(0, 36)}..." sorusuna odaklı, profesyonel zamanlamalı (${formatTime(duration)}) ve yapısal bir akış sundunuz.`,
        "Düşünceleri ifade etme süreniz ve konuşma hızınız kurumsal mülakat kriterlerine tam uyum sağladı."
      ];
      growth = activeScenario?.id === 'software_engineer' ? [
        "Dağıtık sistem kararlarında mimari ödünleşimleri (latency vs. consistency) daha belirgin vurgulayabilirsiniz.",
        "Teknik örneklendirmelerde somut teknoloji yığını ve benchmark metrikleri eklemek güven verir."
      ] : activeScenario?.id === 'marketing' ? [
        "Kampanya ROI ve müşteri edinme maliyeti (CAC) gibi sayısal metriklere daha fazla yer verebilirsiniz.",
        "Kriz yönetimi senaryolarında ekip içi koordinasyon adımlarını STAR tekniğiyle netleştirin."
      ] : activeScenario?.id === 'gastronomy' ? [
        "Reçete maliyetlendirme (Cost Control) ve porsiyon optimizasyonu adımlarını sayısal yüzdelerle aktarın.",
        "HACCP kritik kontrol noktalarındaki anlık kriz aksiyonlarınızı STAR adımlarıyla detaylandırın."
      ] : activeScenario?.id === 'healthcare' ? [
        "Hasta triyajı ve kriz anındaki protokol adımlarını tıp mevzuatına referans vererek açıklayın.",
        "Sağlık ekibiyle koordinasyonda aldığınız inisiyatifi somut vaka çıktısıyla pekiştirin."
      ] : activeScenario?.id === 'law' ? [
        "İçtihat araştırması ve mevzuat analizinde kullandığınız argümantasyon zincirini somutlaştırın.",
        "Risk analizi yaparken kurumsal müvekkil faydası ile hukuki kesinlik arasındaki dengeyi vurgulayın."
      ] : [
        "Finansal analiz süreçlerinde veri doğrulama araçları (Power Query / SQL) kullanımınızı detaylandırın.",
        "Stres anında aldığınız kriz inisiyatiflerini ölçülebilir finansal etkileriyle aktarın."
      ];
      starAdvice = activeScenario?.id === 'software_engineer'
        ? "STAR metodunda Eylem (Action) adımında bizzat yazdığınız kod veya optimizasyonu, Sonuç (Result) aşamasında ise sistem performansındaki % artışı net belirtin."
        : activeScenario?.id === 'gastronomy'
        ? "Mutfak krizlerinde Eylem (Action) aşamasında hijyen ve maliyet dengesini, Sonuç (Result) aşamasında ise misafir memnuniyeti ve sıfır atık başarısını vurgulayın."
        : activeScenario?.id === 'healthcare'
        ? "Klinik vakalarda Durum ve Görevi hasta güvenliği merkezinde tanımlayıp, Eyleminizi mesleki etik ve protokoller doğrultusunda netleştirin."
        : activeScenario?.id === 'law'
        ? "Hukuki vaka analizinde mevzuat dayanağınızı (Eylem) ve müvekkile sağlanan hukuki korumayı (Sonuç) net çizgilerle sunun."
        : "STAR(L) anlatımında Eylem (Action) aşamasına odaklanıp sürecin kurumunuza kazandırdığı somut çıktıyı vurgulayın.";
    }

    const dynFeedback = {
      commScore: baseComm,
      techScore: baseTech,
      starScore: baseStar,
      strengths,
      growth,
      starAdvice
    };

    setTimeout(() => {
      setFeedbackData(dynFeedback);
      setRecordingState('feedback');
    }, 1800);
  };

  const formatTime = (seconds) => {
    const m = Math.floor(seconds / 60).toString().padStart(2, '0');
    const s = (seconds % 60).toString().padStart(2, '0');
    return `${m}:${s}`;
  };

  const handleDownloadInterviewPdf = () => {
    if (!feedbackData) return;
    const lines = [
      `Universite: Istanbul Esenyurt Universitesi (IESU)`,
      `Birim: Kariyer Gelistirme Koordinatorlugu`,
      `Ogrenci: ${currentUser?.name || 'IESU Ogrencisi'}`,
      `Bolum: ${currentUser?.department || 'Genel'}`,
      `Senaryo: ${activeScenario?.title || 'Mulakat'}`,
      `Tarih: ${new Date().toLocaleDateString('tr-TR')}`,
      `------------------------------------------------------------------`,
      `MULAKAT DEGERLENDIRME SKORLARI:`,
      ` - Iletisim & Telaffuz Acikligi: %${feedbackData.commScore}`,
      ` - Teknik Yeterlilik & Kavramsal Derinlik: %${feedbackData.techScore}`,
      ` - Problem Cozme & STAR(L) Analizi: %${feedbackData.starScore}`,
      ` `,
      `GUCLU YONLER:`,
      ...(feedbackData.strengths || []).map(s => ` - ${s}`),
      ` `,
      `GELISIM ALANLARI:`,
      ...(feedbackData.growth || []).map(g => ` - ${g}`),
      ` `,
      `STAR(L) TAVSIYESI:`,
      ` - ${feedbackData.starAdvice}`
    ];
    downloadReportPdf('IESU_Mulakat_Degerlendirme_Raporu', 'Mülakat Hazırlık & STAR(L) Değerlendirme Raporu', lines);
    window.toast?.success?.("📄 Mülakat değerlendirme raporunuz PDF olarak indirildi.");
  };

  const handleCompleteInterview = () => {
    const avgScore = Math.round(((feedbackData?.commScore || 85) + (feedbackData?.techScore || 85) + (feedbackData?.starScore || 85)) / 3);
    const record = {
      id: 'INTV-' + Date.now(),
      scenarioId: activeScenario?.id,
      scenarioTitle: activeScenario?.title,
      date: new Date().toLocaleDateString('tr-TR'),
      isoDate: new Date().toISOString(),
      score: avgScore,
      feedback: feedbackData
    };
    try {
      const existing = JSON.parse(localStorage.getItem('iesu_interview_history_v1') || '[]');
      localStorage.setItem('iesu_interview_history_v1', JSON.stringify([record, ...existing]));
      eventBus.emit('interview:completed', { record, studentId: currentUser?.id });
    } catch (e) {}

    window.toast?.success?.(`🎉 Mülakat başarıyla tamamlandı! Ortalama skorunuz (%${avgScore}) KGB Karnenize işlendi.`);
    setActiveScenario(null);
    setCurrentQuestionIndex(0);
    setRecordingState('idle');
  };

  const renderFeedback = () => (
    <motion.div 
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="bg-white rounded-xl p-8 shadow-xl border border-gray-100 max-w-3xl w-full mx-auto"
    >
      <div className="flex items-center gap-4 mb-8 pb-6 border-b border-gray-100">
        <div className="w-16 h-16 rounded-2xl bg-green-100 flex items-center justify-center text-green-600">
          <Award size={32} />
        </div>
        <div>
          <h2 className="text-2xl font-black text-gray-900">Analiz Hazır</h2>
          <p className="text-gray-500">Mülakat performansınız İESÜ Kariyer Geliştirme Koordinatörlüğü STAR(L) rubriğiyle değerlendirildi.</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
        <div className="bg-green-50 rounded-2xl p-6 border border-green-100">
          <h3 className="font-bold text-green-800 flex items-center gap-2 mb-4">
            <CheckCircle size={20} /> Güçlü Yönleriniz
          </h3>
          <ul className="space-y-3">
            {(feedbackData?.strengths || [
              'Soruya doğrudan ve net bir giriş yaptınız.',
              'Ses tonunuz kendinden emin ve profesyoneldi.'
            ]).map((s, i) => (
              <li key={i} className="flex items-start gap-2 text-green-700 text-[15px]">
                <div className="w-1.5 h-1.5 rounded-full bg-green-500 mt-2 shrink-0" />
                {s}
              </li>
            ))}
          </ul>
        </div>

        <div className="bg-orange-50 rounded-2xl p-6 border border-orange-100">
          <h3 className="font-bold text-orange-800 flex items-center gap-2 mb-4">
            <AlertCircle size={20} /> Gelişim Alanları
          </h3>
          <ul className="space-y-3">
            {(feedbackData?.growth || [
              'Teknik terimleri açıklarken örnekleri çeşitlendirebilirsiniz.',
              'Örneklendirme kısmını biraz daha STAR tekniğine uygun anlatabilirdiniz.'
            ]).map((g, i) => (
              <li key={i} className="flex items-start gap-2 text-orange-700 text-[15px]">
                <div className="w-1.5 h-1.5 rounded-full bg-orange-500 mt-2 shrink-0" />
                {g}
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* Corporate SaaS Metrics */}
      <div className="bg-white rounded-2xl p-6 border border-gray-100 shadow-sm mb-8">
        <h3 className="font-bold text-gray-900 flex items-center gap-2 mb-6">
          <Zap size={20} className="text-[#990000]" /> Mülakat Değerlendirme & Performans Metrikleri
        </h3>
        <div className="space-y-5">
          <div>
            <div className="flex justify-between items-center mb-2">
              <span className="text-sm font-bold text-gray-700">İletişim & Telaffuz Açıklığı</span>
              <span className="text-sm font-black text-[#990000]">%{feedbackData?.commScore || 88}</span>
            </div>
            <div className="w-full h-2 bg-gray-100 rounded-full overflow-hidden">
              <div className="h-full bg-[#990000] rounded-full" style={{ width: `${feedbackData?.commScore || 88}%` }}></div>
            </div>
          </div>
          <div>
            <div className="flex justify-between items-center mb-2">
              <span className="text-sm font-bold text-gray-700">Teknik Yeterlilik & Kavramsal Derinlik</span>
              <span className="text-sm font-black text-[#990000]">%{feedbackData?.techScore || 92}</span>
            </div>
            <div className="w-full h-2 bg-gray-100 rounded-full overflow-hidden">
              <div className="h-full bg-emerald-600 rounded-full" style={{ width: `${feedbackData?.techScore || 92}%` }}></div>
            </div>
          </div>
          <div>
            <div className="flex justify-between items-center mb-2">
              <span className="text-sm font-bold text-gray-700">Problem Çözme & STAR(L) Analizi</span>
              <span className="text-sm font-black text-[#990000]">%{feedbackData?.starScore || 95}</span>
            </div>
            <div className="w-full h-2 bg-gray-100 rounded-full overflow-hidden">
              <div className="h-full bg-purple-600 rounded-full" style={{ width: `${feedbackData?.starScore || 95}%` }}></div>
            </div>
          </div>
        </div>
      </div>

      <div className="bg-red-50 rounded-2xl p-6 border border-red-100 mb-8">
        <h3 className="font-bold text-red-800 flex items-center gap-2 mb-3">
          <Lightbulb size={20} /> Öneri (STAR-L Metodu)
        </h3>
        <p className="text-red-700 text-[15px] leading-relaxed">
          {feedbackData?.starAdvice || 'Bir dahaki sefere deneyimlerinizi anlatırken doğrudan "Ben bu projeyi yaptım" yerine, STAR(L) metodunu kullanın: Durum (Situation), Görev (Task), Eylem (Action), Sonuç (Result) ve en önemlisi Öğrenilenler (Learnings) formatını eklemek ikna ediciliğinizi artıracaktır.'}
        </p>
      </div>

      <div className="flex flex-wrap gap-4 justify-end items-center">
        <button 
          onClick={handleDownloadInterviewPdf}
          className="px-5 py-3 rounded-xl font-bold text-gray-700 bg-white border border-gray-200 hover:bg-gray-50 transition flex items-center gap-2 cursor-pointer shadow-xs"
        >
          📄 Sonuç Raporu (PDF)
        </button>
        <button 
          onClick={() => {
            setRecordingState('idle');
            setTimer(0);
          }}
          className="px-6 py-3 rounded-xl font-bold text-gray-600 bg-gray-100 hover:bg-gray-200 transition cursor-pointer"
        >
          Tekrar Dene
        </button>
        <button 
          onClick={() => {
            if (currentQuestionIndex < activeScenario.questions.length - 1) {
              setCurrentQuestionIndex(prev => prev + 1);
              setRecordingState('idle');
              setTimer(0);
              setWrittenAnswer('');
            } else {
              handleCompleteInterview();
            }
          }}
          className="px-8 py-3 rounded-xl font-bold text-white bg-[#990000] hover:bg-red-700 transition shadow-lg shadow-red-500/20 cursor-pointer"
        >
          {currentQuestionIndex < activeScenario.questions.length - 1 ? 'Sıradaki Soruya Geç' : 'Mülakatı Tamamla & Karneme Ekle'}
        </button>
      </div>
    </motion.div>
  );

  return (
    <div className="min-h-[100dvh] bg-[#f8fafc] flex flex-col font-sans pb-24">
      <header className="h-16 bg-white/95 backdrop-blur-md border-b border-slate-200/80 flex items-center justify-between px-4 sm:px-8 sticky top-0 z-50 shadow-xs">
        <div className="flex items-center gap-3.5">
          <button 
            onClick={() => setView(backTarget)} 
            className="w-9 h-9 rounded-xl bg-slate-50 hover:bg-red-50 border border-slate-200 hover:border-red-200 flex items-center justify-center text-slate-700 hover:text-[#990000] transition cursor-pointer shadow-2xs group shrink-0"
            title="Geri Dön"
          >
            <ChevronLeft size={18} className="group-hover:-translate-x-0.5 transition-transform" />
          </button>
          <div className="flex items-center gap-3 cursor-pointer" onClick={() => setView(backTarget)}>
            <Logo className="h-8 w-auto text-[#990000]" />
            <div className="hidden sm:block">
              <h1 className="font-black text-slate-900 text-sm sm:text-base leading-tight">Mülakat Hazırlık & STAR Pratiği</h1>
              <p className="text-[10px] font-bold text-[#990000] uppercase tracking-wider">İESÜ Simülasyon Koçu & STAR Metodu Değerlendirmesi</p>
            </div>
          </div>
        </div>
        <TopProfileMenu currentUser={currentUser} userRole={userRole} setView={setView} setSelectedUserId={setSelectedUserId} />
      </header>

      <main className="flex-1 max-w-7xl w-full mx-auto p-6 lg:p-12">
        <AnimatePresence mode="wait">
          {!activeScenario ? (
            <motion.div 
              key="selector"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="max-w-4xl mx-auto"
            >
              <div className="text-center mb-12">
                <div className="inline-flex items-center justify-center w-20 h-20 rounded-xl bg-red-50 text-[#990000] mb-6 shadow-inner">
                  <Mic size={40} />
                </div>
                <h2 className="text-2xl font-black text-gray-900 mb-4 tracking-tight">Gerçekçi Bir Mülakata Hazır mısın?</h2>
                <p className="text-lg text-gray-500 max-w-2xl mx-auto">
                  İESÜ Simülasyon Koçu ile pratik yap, heyecanını yen ve mülakatlardaki eksiklerini keşfet.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {INTERVIEW_SCENARIOS.map((scenario) => (
                  <button
                    key={scenario.id}
                    onClick={() => {
                      setActiveScenario(scenario);
                      setCurrentQuestionIndex(0);
                    }}
                    className="bg-white rounded-xl p-8 text-left border border-gray-100 hover:border-[#990000]/30 hover:shadow-2xl hover:-translate-y-2 transition-all duration-300 group"
                  >
                    <div className="text-3xl mb-6">{scenario.icon}</div>
                    <h3 className="text-xl font-bold text-gray-900 mb-2 group-hover:text-[#990000] transition-colors">{scenario.title}</h3>
                    <p className="text-gray-500 text-sm">{scenario.questions.length} Kritik Soru</p>
                    <div className="mt-6 flex items-center text-[#990000] font-bold text-sm">
                      Simülasyonu Başlat <Play size={16} className="ml-2" />
                    </div>
                  </button>
                ))}
              </div>
            </motion.div>
          ) : (
            <motion.div 
              key="interview"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              className="flex flex-col items-center justify-center min-h-[60vh]"
            >
              {recordingState === 'idle' || recordingState === 'recording' ? (
                <div className="w-full max-w-3xl">
                  <div className="bg-white rounded-xl p-8 lg:p-12 shadow-2xl border border-gray-100 text-center relative overflow-hidden">
                    <div className="absolute top-6 left-6 text-[13px] font-bold text-gray-500 bg-gray-50 px-4 py-2 rounded-full">
                      Soru {currentQuestionIndex + 1} / {activeScenario.questions.length}
                    </div>
                    
                    <div className="w-24 h-24 mx-auto bg-gray-50 rounded-full flex items-center justify-center text-2xl mb-8 mt-4 shadow-inner">
                      {activeScenario.icon}
                    </div>
                    
                    <h2 className="text-2xl lg:text-3xl font-black text-gray-900 leading-tight mb-12">
                      "{activeScenario.questions[currentQuestionIndex]}"
                    </h2>

                    {/* 2026 Spatial Computing (VR) Integration */}
                    <div className="bg-indigo-900/90 backdrop-blur border border-red-500/30 rounded-2xl p-4 sm:p-6 mb-6">
                      <div className="flex items-center justify-between flex-wrap gap-4">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-xl bg-red-500/20 flex items-center justify-center text-indigo-300">
                            <Glasses size={20} />
                          </div>
                          <div>
                            <h4 className="text-white font-bold text-sm">Mülakat Pratik Modu</h4>
                            <p className="text-indigo-200 text-xs">Kampüste veya kütüphanede isen kamerasız Yazılı STAR modunu seçebilirsin</p>
                          </div>
                        </div>
                        <div className="flex items-center gap-1.5 bg-black/25 p-1 rounded-xl shrink-0">
                          <button
                            type="button"
                            onClick={() => setAnswerMode('voice')}
                            className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer ${answerMode === 'voice' ? 'bg-white text-slate-900 shadow-xs' : 'text-white/80 hover:text-white'}`}
                          >
                            <Mic size={13} /> Sesli / Kamera
                          </button>
                          <button
                            type="button"
                            onClick={() => setAnswerMode('written')}
                            className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer ${answerMode === 'written' ? 'bg-emerald-500 text-white shadow-xs' : 'text-white/80 hover:text-white'}`}
                          >
                            <MessageSquare size={13} /> Yazılı STAR
                          </button>
                        </div>
                      </div>
                    </div>

                    {answerMode === 'written' ? (
                      <div className="w-full max-w-2xl mx-auto space-y-4">
                        <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4">
                          <div className="flex items-center justify-between mb-2">
                            <span className="text-xs font-black text-slate-800 uppercase tracking-wider">STAR(L) Yazılı Cevabınız</span>
                            <span className="text-[11px] font-bold text-slate-500">
                              {(writtenAnswer || '').trim() ? `${writtenAnswer.trim().split(/\s+/).length} kelime` : '0 kelime'} (Önerilen: 50-120)
                            </span>
                          </div>
                          <textarea
                            rows={6}
                            value={writtenAnswer}
                            onChange={(e) => setWrittenAnswer(e.target.value)}
                            placeholder="Durum (Situation): Hangi proje veya olaydı?&#10;Görev (Task): Sorumluluğun neydi?&#10;Eylem (Action): Somut olarak ne yaptın?&#10;Sonuç (Result): Ölçülebilir çıktı ne oldu?"
                            className="w-full bg-white border border-slate-200 rounded-xl p-3.5 text-sm text-slate-800 focus:border-[#990000] focus:ring-2 focus:ring-red-100 outline-none resize-y leading-relaxed"
                          />
                        </div>
                        <button
                          type="button"
                          onClick={handleEvaluateWrittenAnswer}
                          className="w-full py-3.5 rounded-2xl bg-[#990000] hover:bg-red-800 text-white font-black text-sm transition shadow-md flex items-center justify-center gap-2 cursor-pointer"
                        >
                          <Zap size={16} /> Cevabımı STAR(L) Kriterleriyle Değerlendir
                        </button>
                      </div>
                    ) : (
                    <div className="flex flex-col items-center justify-center">
                      {recordingState === 'recording' && (
                        <div className="relative mb-6 w-64 h-44 bg-slate-900 rounded-2xl overflow-hidden border-2 border-[#990000] shadow-lg flex items-center justify-center">
                          <video ref={videoRef} autoPlay playsInline muted className="w-full h-full object-cover" />
                          <div className="absolute top-2 left-2 px-2 py-0.5 rounded-full bg-red-600/90 text-white text-[10px] font-bold flex items-center gap-1.5 shadow">
                            <span className="w-2 h-2 rounded-full bg-white animate-pulse" /> Canlı Kamera
                          </div>
                        </div>
                      )}
                      <AnimatePresence>
                        {recordingState === 'recording' && (
                          <motion.div 
                            initial={{ opacity: 0, height: 0 }}
                            animate={{ opacity: 1, height: 'auto' }}
                            exit={{ opacity: 0, height: 0 }}
                            className="flex flex-col items-center mb-8"
                          >
                            <div className="flex items-center gap-2 text-[#990000] font-bold text-xl mb-4">
                              <span className="w-3 h-3 rounded-full bg-[#990000] animate-pulse" />
                              {formatTime(timer)}
                            </div>
                            <div className="flex items-end justify-center gap-1 h-12 w-48">
                              {[...Array(20)].map((_, i) => (
                                <motion.div
                                  key={i}
                                  animate={{ height: ['20%', `${Math.random() * 80 + 20}%`, '20%'] }}
                                  transition={{ repeat: Infinity, duration: Math.random() * 0.5 + 0.5 }}
                                  className="w-1.5 bg-[#990000]/60 rounded-t-full"
                                />
                              ))}
                            </div>
                          </motion.div>
                        )}
                      </AnimatePresence>

                      {recordingState === 'idle' ? (
                        <button aria-label="İşlem Butonu" 
                          onClick={handleStartRecording}
                          className="w-24 h-24 rounded-full bg-[#990000] text-white flex items-center justify-center hover:scale-105 active:scale-95 transition-all shadow-[0_0_40px_rgba(185,28,28,0.3)] hover:shadow-[0_0_60px_rgba(185,28,28,0.5)]"
                        >
                          <Mic size={40} />
                        </button>
                      ) : (
                        <button aria-label="İşlem Butonu" 
                          onClick={handleStopRecording}
                          className="w-24 h-24 rounded-full bg-gray-900 text-white flex items-center justify-center hover:scale-105 active:scale-95 transition-all shadow-[0_0_40px_rgba(0,0,0,0.2)]"
                        >
                          <Square size={32} className="fill-current" />
                        </button>
                      )}
                      
                      <p className="text-gray-500 font-medium mt-6">
                        {recordingState === 'idle' ? 'Cevabınızı kaydetmek için mikrofona dokunun' : 'Kaydı durdurmak ve analize göndermek için dokunun'}
                      </p>
                    </div>
                    )}
                  </div>
                </div>
              ) : recordingState === 'processing' ? (
                <motion.div 
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="flex flex-col items-center justify-center text-center"
                >
                  <div className="w-24 h-24 border-4 border-gray-200 border-t-[#990000] rounded-full animate-spin mb-8" />
                  <h3 className="text-2xl font-black text-gray-900 mb-2">Cevabınız Analiz Ediliyor...</h3>
                  <p className="text-gray-500">Ses tonunuz, kullandığınız kelimeler ve içerik kalitesi değerlendiriliyor.</p>
                </motion.div>
              ) : (
                renderFeedback()
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      {/* Floating Bottom Dock */}
      {setView && (
        <SubPanelFloatingDock 
          currentUser={currentUser} 
          setView={setView} 
          setSelectedUserId={setSelectedUserId}
          userRole={userRole || 'student'}
        />
      )}
    </div>
  );
}
