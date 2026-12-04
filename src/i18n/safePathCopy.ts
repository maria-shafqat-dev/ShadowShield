import type {
  EducationLevelId,
  QuickDeadlinePreset,
  SafePathFieldId,
  SafePathGoalId,
  SafePathLanguage,
  TrafficLightColor,
  TrustTier,
} from '../types/safePath';

export interface SafePathLocaleStrings {
  dir: 'ltr' | 'rtl';
  backHome: string;
  back: string;
  next: string;
  skip: string;
  listen: string;
  stopListening: string;
  stepOf: (step: number, total: number) => string;
  q1Title: string;
  q2Title: string;
  q3Title: string;
  q4Title: string;
  summaryTitle: string;
  findMyPath: string;
  cityLabel: string;
  cityPlaceholder: string;
  targetCountryLabel: string;
  targetCountryPlaceholder: string;
  skillsLabel: string;
  skillsPlaceholder: string;
  budgetLabel: string;
  budgetPlaceholder: string;
  educationLabel: string;
  goalLabel: string;
  fieldLabel: string;
  deadlineLabel: string;
  locationLabel: string;
  profileLabel: string;
  notSpecified: string;
  loadingTitle: string;
  loadingScout: string;
  loadingAuthenticity: string;
  loadingPlanner: string;
  roadmapTitle: string;
  roadmapTab: string;
  checkedStepsTab: string;
  startLabel: string;
  finishLabel: string;
  doneProgress: (done: number, total: number) => string;
  markAsDone: string;
  completedLabel: string;
  whatYouNeed: string;
  requiredDocumentsLabel: string;
  officialPortal: string;
  openOfficialSite: string;
  visitOfficialPortal: string;
  officialSourceBadge: string;
  scamAlertLabel: string;
  warningLabel: string;
  timelineStepBadge: (n: number) => string;
  platformsTitle: string;
  fallbackNotice: string;
  noPlatformsNotice: string;
  disclaimerLine: string;
  startOver: string;
  retry: string;
  editDetails: string;
  goals: Record<SafePathGoalId, string>;
  fields: Record<SafePathFieldId, string>;
  deadlines: Record<QuickDeadlinePreset, string>;
  education: Record<EducationLevelId, string>;
  tiers: Record<TrustTier, string>;
  verifyStep: {
    checkReceivedBtn: string;
    sheetTitle: string;
    pasteTextBtn: string;
    pasteLinkBtn: string;
    addScreenshotBtn: string;
    textPlaceholder: string;
    linkPlaceholder: string;
    pickScreenshotLabel: string;
    runCheckBtn: string;
    checkingTitle: string;
    checkingSubtext: string;
    stillConfirmLine: string;
    nothingToCompareYet: string;
    verdictWords: Record<TrafficLightColor, string>;
    tileLink: string;
    tileSender: string;
    tileClaims: string;
    noClaimsFound: string;
    seeOfficialPage: string;
    detailSheetTitle: string;
    showDetails: string;
    hideDetails: string;
    actionDoNotPay: string;
    actionOpenOfficial: string;
    actionAskTrusted: string;
    actionPauseCompare: string;
    actionKeepRecords: string;
    counterChecked: string;
    counterMatched: string;
    counterAttention: string;
    stampChecked: string;
    stampAttention: string;
    emptyTimelineTitle: string;
    emptyTimelineHint: string;
    viewResultBtn: string;
    checkAgainBtn: string;
  };
}

// Every UI phrase stays <= 8 words for low-literacy accessibility.
export const SAFE_PATH_COPY: Record<SafePathLanguage, SafePathLocaleStrings> = {
  en: {
    dir: 'ltr',
    backHome: 'Home',
    back: 'Back',
    next: 'Next',
    skip: 'Skip',
    listen: 'Listen',
    stopListening: 'Stop',
    stepOf: (step, total) => `Step ${step} of ${total}`,
    q1Title: 'What do you want?',
    q2Title: 'Which field?',
    q3Title: 'By when?',
    q4Title: 'Your target profile',
    summaryTitle: 'Check your choices',
    findMyPath: 'Generate my roadmap',
    cityLabel: 'Current city',
    cityPlaceholder: 'Peshawar',
    targetCountryLabel: 'Target country',
    targetCountryPlaceholder: 'e.g. Germany, UK, Canada, Pakistan',
    skillsLabel: 'Skills or target role',
    skillsPlaceholder: 'e.g. Software Engineer, Nursing, Data Analysis',
    budgetLabel: 'Estimated budget',
    budgetPlaceholder: 'e.g. Scholarship, Under $2,000, Self-funded',
    educationLabel: 'Education level',
    goalLabel: 'Opportunity type',
    fieldLabel: 'Field',
    deadlineLabel: 'Target date',
    locationLabel: 'Country & city',
    profileLabel: 'Education, skills & budget',
    notSpecified: 'Not specified',
    loadingTitle: 'Building your official roadmap',
    loadingScout: 'Searching verified official government & portal sources',
    loadingAuthenticity: 'Checking official domains & document rules',
    loadingPlanner: 'Structuring your step-by-step timeline',
    roadmapTitle: 'Your opportunity roadmap',
    roadmapTab: 'Roadmap',
    checkedStepsTab: 'Checked steps',
    startLabel: 'Start',
    finishLabel: 'Goal date',
    doneProgress: (done, total) => `${done} of ${total} done`,
    markAsDone: 'Mark step done',
    completedLabel: 'Completed',
    whatYouNeed: 'Required documents',
    requiredDocumentsLabel: 'Required Documents',
    officialPortal: 'Official portal',
    openOfficialSite: 'Visit Official Portal',
    visitOfficialPortal: 'Visit Official Portal',
    officialSourceBadge: 'Official Source',
    scamAlertLabel: 'Scam Alert',
    warningLabel: 'Scam Alert',
    timelineStepBadge: (n) => `Step ${n}`,
    platformsTitle: 'Verified official portals',
    fallbackNotice: 'Live search unavailable. Showing verified official directory.',
    noPlatformsNotice: 'No portals matched yet. Confirm directly on official domains.',
    disclaimerLine: 'Always confirm requirements and fees directly on the official portal.',
    startOver: 'New roadmap',
    retry: 'Try again',
    editDetails: 'Edit details',
    goals: {
      job: 'Job',
      internship: 'Internship',
      admission: 'Study / Admission',
      scholarship: 'Scholarship',
      visa: 'Visa / Migration',
      online_earning: 'Online earning',
      govt_service: 'Government service',
    },
    fields: {
      it: 'IT and computers',
      medical: 'Medical',
      engineering: 'Engineering',
      business: 'Business',
      teaching: 'Teaching',
      skilled_work: 'Skilled work',
      other: 'Other',
    },
    deadlines: {
      this_month: 'This month',
      three_months: '3 months',
      six_months: '6 months',
      this_year: 'This year',
    },
    education: {
      matric: 'Matric',
      intermediate: 'Intermediate',
      bachelors: 'Bachelors',
      masters: 'Masters',
    },
    tiers: {
      official_match: 'Official match',
      likely_genuine: 'Likely genuine',
      unconfirmed: 'Unconfirmed',
    },
    verifyStep: {
      checkReceivedBtn: 'Check what I received',
      sheetTitle: 'Check what you got',
      pasteTextBtn: 'Paste text',
      pasteLinkBtn: 'Paste a link',
      addScreenshotBtn: 'Add a screenshot',
      textPlaceholder: 'Paste the message here...',
      linkPlaceholder: 'https://...',
      pickScreenshotLabel: 'Tap to add screenshot',
      runCheckBtn: 'Check signals',
      checkingTitle: 'Checking signals now',
      checkingSubtext: 'Comparing links, sender, and official details',
      stillConfirmLine: 'Still confirm on the official site.',
      nothingToCompareYet: 'Nothing to compare yet',
      verdictWords: {
        red: 'Stop and check',
        amber: 'Check more',
        green: 'Matches what we found',
      },
      tileLink: 'Link',
      tileSender: 'Sender',
      tileClaims: 'Claims',
      noClaimsFound: 'No clear claims to compare',
      seeOfficialPage: 'See official page',
      detailSheetTitle: 'Checked details',
      showDetails: 'Show details',
      hideDetails: 'Hide details',
      actionDoNotPay: 'Do not pay',
      actionOpenOfficial: 'Open official site',
      actionAskTrusted: 'Ask someone you trust',
      actionPauseCompare: 'Pause and compare',
      actionKeepRecords: 'Keep your records',
      counterChecked: 'Checked',
      counterMatched: 'Matched',
      counterAttention: 'Needs attention',
      stampChecked: 'Checked',
      stampAttention: 'Needs attention',
      emptyTimelineTitle: 'No steps checked yet',
      emptyTimelineHint: 'Open a stop and check what you got',
      viewResultBtn: 'View result',
      checkAgainBtn: 'Check another item',
    },
  },
  ur: {
    dir: 'rtl',
    backHome: 'ہوم',
    back: 'واپس',
    next: 'آگے',
    skip: 'چھوڑیں',
    listen: 'سنیں',
    stopListening: 'روکیں',
    stepOf: (step, total) => `مرحلہ ${step} از ${total}`,
    q1Title: 'آپ کیا چاہتے ہیں؟',
    q2Title: 'کون سا شعبہ؟',
    q3Title: 'کب تک؟',
    q4Title: 'آپ کا پروفائل اور ہدف',
    summaryTitle: 'اپنا انتخاب دیکھیں',
    findMyPath: 'میرا روڈ میپ بنائیں',
    cityLabel: 'موجودہ شہر',
    cityPlaceholder: 'پشاور',
    targetCountryLabel: 'مطلوبہ ملک',
    targetCountryPlaceholder: 'مثلاً جرمنی، برطانیہ، کینیڈا، پاکستان',
    skillsLabel: 'مہارت یا مطلوبہ کام',
    skillsPlaceholder: 'مثلاً سافٹ ویئر انجینئر، نرسنگ، ڈیٹا',
    budgetLabel: 'اندازاً بجٹ',
    budgetPlaceholder: 'مثلاً اسکالرشپ، 2000 ڈالر سے کم',
    educationLabel: 'تعلیم',
    goalLabel: 'مقصد',
    fieldLabel: 'شعبہ',
    deadlineLabel: 'آخری تاریخ',
    locationLabel: 'ملک اور شہر',
    profileLabel: 'تعلیم، مہارت اور بجٹ',
    notSpecified: 'درج نہیں',
    loadingTitle: 'آفیشل روڈ میپ بن رہا ہے',
    loadingScout: 'مستند سرکاری اور آفیشل پورٹل تلاش ہو رہے ہیں',
    loadingAuthenticity: 'آفیشل ڈومینز اور قواعد کی جانچ جاری ہے',
    loadingPlanner: 'مرحلہ وار ٹائم لائن تیار ہو رہی ہے',
    roadmapTitle: 'آپ کا محفوظ روڈ میپ',
    roadmapTab: 'روڈ میپ',
    checkedStepsTab: 'جانچے گئے مراحل',
    startLabel: 'آغاز',
    finishLabel: 'آخری تاریخ',
    doneProgress: (done, total) => `${total} میں سے ${done} مکمل`,
    markAsDone: 'مکمل نشان لگائیں',
    completedLabel: 'مکمل',
    whatYouNeed: 'مطلوبہ دستاویزات',
    requiredDocumentsLabel: 'مطلوبہ دستاویزات',
    officialPortal: 'آفیشل پورٹل',
    openOfficialSite: 'آفیشل پورٹل کھولیں',
    visitOfficialPortal: 'آفیشل پورٹل کھولیں',
    officialSourceBadge: 'آفیشل ذریعہ',
    scamAlertLabel: 'دھوکہ دہی سے بچاؤ',
    warningLabel: 'دھوکہ دہی سے بچاؤ',
    timelineStepBadge: (n) => `مرحلہ ${n}`,
    platformsTitle: 'تلاش کیے گئے آفیشل پورٹلز',
    fallbackNotice: 'لائیو تلاش دستیاب نہیں۔ سرکاری فہرست دیکھیں۔',
    noPlatformsNotice: 'کوئی پورٹل نہیں ملا۔ براہ راست آفیشل سائٹ دیکھیں۔',
    disclaimerLine: 'ہمیشہ خود آفیشل ویب سائٹ پر تصدیق کریں۔',
    startOver: 'نیا روڈ میپ',
    retry: 'دوبارہ کوشش',
    editDetails: 'تفصیلات بدلیں',
    goals: {
      job: 'نوکری',
      internship: 'انٹرن شپ',
      admission: 'تعلیم / داخلہ',
      scholarship: 'وظیفہ',
      visa: 'ویزا / امیگریشن',
      online_earning: 'آن لائن کمائی',
      govt_service: 'سرکاری خدمت',
    },
    fields: {
      it: 'آئی ٹی اور کمپیوٹر',
      medical: 'میڈیکل',
      engineering: 'انجینئرنگ',
      business: 'کاروبار',
      teaching: 'تدریس',
      skilled_work: 'ہنر مند کام',
      other: 'دیگر',
    },
    deadlines: {
      this_month: 'اس مہینے',
      three_months: '3 ماہ',
      six_months: '6 ماہ',
      this_year: 'اس سال',
    },
    education: {
      matric: 'میٹرک',
      intermediate: 'انٹرمیڈیٹ',
      bachelors: 'بیچلرز',
      masters: 'ماسٹرز',
    },
    tiers: {
      official_match: 'آفیشل میچ',
      likely_genuine: 'غالب امکان اصلی',
      unconfirmed: 'غیر مصدقہ',
    },
    verifyStep: {
      checkReceivedBtn: 'جو موصول ہوا جانچیں',
      sheetTitle: 'موصول پیغام یا لنک جانچیں',
      pasteTextBtn: 'متن ڈالیں',
      pasteLinkBtn: 'لنک ڈالیں',
      addScreenshotBtn: 'اسکرین شاٹ',
      textPlaceholder: 'پیغام یہاں پیسٹ کریں...',
      linkPlaceholder: 'https://...',
      pickScreenshotLabel: 'اسکرین شاٹ منتخب کریں',
      runCheckBtn: 'اشارے جانچیں',
      checkingTitle: 'اشاروں کی جانچ جاری ہے',
      checkingSubtext: 'لنک، بھیجنے والا اور سرکاری تفصیلات دیکھ رہے ہیں',
      stillConfirmLine: 'پھر بھی آفیشل سائٹ پر تصدیق کریں۔',
      nothingToCompareYet: 'موازنہ کے لیے تفصیل نہیں',
      verdictWords: {
        red: 'رکیں اور جانچیں',
        amber: 'مزید جانچیں',
        green: 'ملی تفصیل سے مطابقت',
      },
      tileLink: 'لنک',
      tileSender: 'بھیجنے والا',
      tileClaims: 'دعوے',
      noClaimsFound: 'موازنہ کے لیے واضح دعوے نہیں',
      seeOfficialPage: 'آفیشل صفحہ دیکھیں',
      detailSheetTitle: 'جانچی گئی تفصیلات',
      showDetails: 'تفصیل دکھائیں',
      hideDetails: 'تفصیل چھپائیں',
      actionDoNotPay: 'رقم ادا نہ کریں',
      actionOpenOfficial: 'آفیشل سائٹ کھولیں',
      actionAskTrusted: 'قابل اعتماد فرد سے پوچھیں',
      actionPauseCompare: 'رکیں اور موازنہ کریں',
      actionKeepRecords: 'ریکارڈ محفوظ رکھیں',
      counterChecked: 'جانچے گئے',
      counterMatched: 'مطابقت پائی',
      counterAttention: 'توجہ درکار',
      stampChecked: 'جانچا گیا',
      stampAttention: 'توجہ درکار',
      emptyTimelineTitle: 'ابھی کوئی مرحلہ نہیں جانچا گیا',
      emptyTimelineHint: 'مرحلہ کھول کر موصول پیغام جانچیں',
      viewResultBtn: 'نتیجہ دیکھیں',
      checkAgainBtn: 'ایک اور چیز جانچیں',
    },
  },
  roman: {
    dir: 'ltr',
    backHome: 'Home',
    back: 'Wapis',
    next: 'Aagay',
    skip: 'Chhorain',
    listen: 'Sunain',
    stopListening: 'Rokain',
    stepOf: (step, total) => `Marhala ${step} / ${total}`,
    q1Title: 'Aap kya chahte hain?',
    q2Title: 'Kaun sa shoba?',
    q3Title: 'Kab tak?',
    q4Title: 'Aap ka profile aur mulk',
    summaryTitle: 'Apna intekhab dekhain',
    findMyPath: 'Mera roadmap banain',
    cityLabel: 'Maujooda shehar',
    cityPlaceholder: 'Peshawar',
    targetCountryLabel: 'Matlooba mulk (Target country)',
    targetCountryPlaceholder: 'Misal: Germany, UK, Canada, Pakistan',
    skillsLabel: 'Skills ya target role',
    skillsPlaceholder: 'Misal: Software Engineer, Nursing, Data',
    budgetLabel: 'Andazan budget',
    budgetPlaceholder: 'Misal: Scholarship, Under $2,000, Self-funded',
    educationLabel: 'Taleem',
    goalLabel: 'Maqsad',
    fieldLabel: 'Shoba',
    deadlineLabel: 'Aakhri tareekh',
    locationLabel: 'Mulk aur shehar',
    profileLabel: 'Taleem, skills aur budget',
    notSpecified: 'Darj nahi',
    loadingTitle: 'Official roadmap ban raha hai',
    loadingScout: 'Asli sarkari aur official portals dhoonde ja rahe hain',
    loadingAuthenticity: 'Official domains aur rules check ho rahe hain',
    loadingPlanner: 'Aap ki step-by-step timeline ban rahi hai',
    roadmapTitle: 'Aap ka mehfooz roadmap',
    roadmapTab: 'Roadmap',
    checkedStepsTab: 'Checked marahal',
    startLabel: 'Shuru',
    finishLabel: 'Aakhri tareekh',
    doneProgress: (done, total) => `${done} / ${total} mukammal`,
    markAsDone: 'Mukammal karain',
    completedLabel: 'Mukammal',
    whatYouNeed: 'Zaroori dastawizaat',
    requiredDocumentsLabel: 'Required Documents',
    officialPortal: 'Official portal',
    openOfficialSite: 'Official Portal Kholain',
    visitOfficialPortal: 'Official Portal Kholain',
    officialSourceBadge: 'Official Source',
    scamAlertLabel: 'Scam Alert',
    warningLabel: 'Scam Alert',
    timelineStepBadge: (n) => `Marhala ${n}`,
    platformsTitle: 'Verified official portals',
    fallbackNotice: 'Live search band hai. Official list dekhen.',
    noPlatformsNotice: 'Koi portal nahi mila. Official site khud check karain.',
    disclaimerLine: 'Hamesha khud official site par tasdeeq karain.',
    startOver: 'Naya roadmap',
    retry: 'Dobara koshish',
    editDetails: 'Tafseelat badlain',
    goals: {
      job: 'Naukri',
      internship: 'Internship',
      admission: 'Study / Dakhla',
      scholarship: 'Wazifa',
      visa: 'Visa / Migration',
      online_earning: 'Online kamai',
      govt_service: 'Sarkari khidmat',
    },
    fields: {
      it: 'IT aur computer',
      medical: 'Medical',
      engineering: 'Engineering',
      business: 'Karobar',
      teaching: 'Parhana',
      skilled_work: 'Hunar ka kaam',
      other: 'Doosra',
    },
    deadlines: {
      this_month: 'Is mahinay',
      three_months: '3 mahinay',
      six_months: '6 mahinay',
      this_year: 'Is saal',
    },
    education: {
      matric: 'Matric',
      intermediate: 'Intermediate',
      bachelors: 'Bachelors',
      masters: 'Masters',
    },
    tiers: {
      official_match: 'Official match',
      likely_genuine: 'Asli imkaan',
      unconfirmed: 'Ghair tasdeeq shuda',
    },
    verifyStep: {
      checkReceivedBtn: 'Jo mila usay check karain',
      sheetTitle: 'Mila hua paigham check karain',
      pasteTextBtn: 'Text dalain',
      pasteLinkBtn: 'Link dalain',
      addScreenshotBtn: 'Screenshot dalain',
      textPlaceholder: 'Paigham yahan paste karain...',
      linkPlaceholder: 'https://...',
      pickScreenshotLabel: 'Screenshot chunnain',
      runCheckBtn: 'Signals check karain',
      checkingTitle: 'Signals check ho rahe hain',
      checkingSubtext: 'Link, bhejne wala aur official maloomat check ho rahi hain',
      stillConfirmLine: 'Phir bhi official site par tasdeeq karain.',
      nothingToCompareYet: 'Compare karne ko kuch nahi',
      verdictWords: {
        red: 'Rukain aur check karain',
        amber: 'Mazeed check karain',
        green: 'Maloomat se match karta hai',
      },
      tileLink: 'Link',
      tileSender: 'Bhejne wala',
      tileClaims: 'Daaway',
      noClaimsFound: 'Compare karne ko wazeh daaway nahi',
      seeOfficialPage: 'Official safha dekhain',
      detailSheetTitle: 'Checked tafseelat',
      showDetails: 'Tafseel dekhain',
      hideDetails: 'Tafseel chhupain',
      actionDoNotPay: 'Paisa na bhejain',
      actionOpenOfficial: 'Official site kholain',
      actionAskTrusted: 'Bharosay walay se poochain',
      actionPauseCompare: 'Rukain aur compare karain',
      actionKeepRecords: 'Record mehfooz rakhain',
      counterChecked: 'Checked',
      counterMatched: 'Match hua',
      counterAttention: 'Tawajjo zaroori',
      stampChecked: 'Checked',
      stampAttention: 'Tawajjo zaroori',
      emptyTimelineTitle: 'Abhi koi marhala check nahi hua',
      emptyTimelineHint: 'Kisi step par jo mila check karain',
      viewResultBtn: 'Nateeja dekhain',
      checkAgainBtn: 'Aur kuch check karain',
    },
  },
};

export function stopSpeaking(): void {
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    window.speechSynthesis.cancel();
  }
}

/**
 * Speaks the screen text aloud using browser speechSynthesis, picking an Urdu voice
 * when available in Urdu mode.
 */
export function speakTextAloud(
  text: string,
  lang: SafePathLanguage,
  onDone?: () => void
): boolean {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    return false;
  }

  const synth = window.speechSynthesis;
  synth.cancel();

  const utterance = new SpeechSynthesisUtterance(text);
  const voices = synth.getVoices();

  if (lang === 'ur') {
    const urduVoice =
      voices.find((v) => v.lang.toLowerCase().startsWith('ur-pk')) ??
      voices.find((v) => v.lang.toLowerCase().startsWith('ur'));
    if (urduVoice) {
      utterance.voice = urduVoice;
      utterance.lang = urduVoice.lang;
    } else {
      utterance.lang = 'ur-PK';
    }
  } else {
    const enVoice =
      voices.find((v) => v.lang.toLowerCase().startsWith('en-pk')) ??
      voices.find((v) => v.lang.toLowerCase().startsWith('en'));
    if (enVoice) {
      utterance.voice = enVoice;
      utterance.lang = enVoice.lang;
    } else {
      utterance.lang = 'en-US';
    }
  }

  utterance.rate = 0.95;
  utterance.onend = () => onDone?.();
  utterance.onerror = () => onDone?.();

  synth.speak(utterance);
  return true;
}
