// Branding / Footer / Payment Gateways & Logos / Ads / Loading Screen defaults
// Firestore: artifacts/{appId}/public/data/settings/branding (public read)

export const DEFAULT_BRANDING = {
  logo: '',
  favicon: '',
  brandName: 'KODA Task',
  tagline: 'Membership-Based Task Platform',
  primaryColor: '#f59e0b',
  secondaryColor: '#10b981',
  updatedAtMs: 0,
  footer: {
    text: 'Membership-Based Task Platform',
    badge: 'Personal Deposit Verification',
    copyright: '© 2026 KODA Task',
    telegramUrl: 'https://t.me/Yours_support_admin',
    facebookUrl: '',
    youtubeUrl: ''
  },
  gateways: {
    bkash: '01711223344',
    nagad: '01822334455',
    rocket: '01933445566',
    binance: '294810375',
    minWithdraw: 200,
    specialReferral: 'KODA777',
    bkashIcon: '',
    nagadIcon: '',
    rocketIcon: ''
  },
  ads: {
    enabled: false,
    badge: 'Notice',
    title: 'VIP Task & Referral Boost',
    subtitle: 'Upgrade your membership to unlock higher daily task limits.',
    ctaText: 'View Plans',
    ctaTab: 'membership',
    link: ''
  },
  loading: {
    enabled: true,
    title: 'KODA Task',
    subtitle: 'অনুগ্রহ করে অপেক্ষা করুন...',
    bg: '#060b16',
    accent: '#3b82f6',
    accent2: '#10b981',
    textColor: '#e2e8f0',
    style: 'ring', // ring | dots | bar
    minSeconds: 1.5
  },
  portal: {
    bg: '#060b16',
    accent: '#2563eb',
    accent2: '#10b981',
    brandDesc:
      'অ্যাকাউন্ট খুলুন, মেম্বারশিপ নিন, প্রতিদিনের টাস্ক সম্পন্ন করুন এবং সহজেই ইনকাম উইথড্র করুন।',
    features: [
      { icon: '⚡', title: 'প্রতিদিন টাস্ক, প্রতিদিন ইনকাম', sub: 'প্রতিদিন সহজ টাস্ক সম্পন্ন করে আয় করুন' },
      { icon: '💸', title: 'দ্রুত উইথড্র', sub: 'বিকাশ, নগদ ও রকেটে সহজে ক্যাশআউট' },
      { icon: '🤝', title: 'রেফারেল বোনাস', sub: 'বন্ধুদের ইনভাইট করে বাড়তি ইনকাম করুন' }
    ],
    tabLogin: 'লগইন',
    tabSignup: 'নতুন অ্যাকাউন্ট',
    loginTitle: 'আবার স্বাগতম 👋',
    loginSubtitle: 'আপনার জিমেইল ও পাসওয়ার্ড দিয়ে লগইন করুন।',
    signupTitle: 'নতুন অ্যাকাউন্ট খুলুন',
    signupSubtitle: 'মাত্র ১ মিনিটে আপনার অ্যাকাউন্ট তৈরি করুন।',
    loginButton: 'লগইন করুন',
    signupButton: 'অ্যাকাউন্ট তৈরি করুন',
    showReferral: true,
    terms: 'অ্যাকাউন্ট খুললে আপনি আমাদের নিয়ম-কানুন মেনে নিচ্ছেন।',
    footer: 'সর্বস্বত্ব সংরক্ষিত।'
  }
};

export const mergeBranding = (data) => {
  const d = data || {};
  const f = d.portal?.features;
  return {
    ...DEFAULT_BRANDING,
    ...d,
    footer: { ...DEFAULT_BRANDING.footer, ...(d.footer || {}) },
    gateways: { ...DEFAULT_BRANDING.gateways, ...(d.gateways || {}) },
    ads: { ...DEFAULT_BRANDING.ads, ...(d.ads || {}) },
    loading: { ...DEFAULT_BRANDING.loading, ...(d.loading || {}) },
    portal: {
      ...DEFAULT_BRANDING.portal,
      ...(d.portal || {}),
      features: Array.isArray(f) && f.length ? f : DEFAULT_BRANDING.portal.features
    }
  };
};

const KEY = 'koda_branding_v3';

export const loadCachedBranding = () => {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return mergeBranding(JSON.parse(raw));
  } catch (e) {
    /* ignore */
  }
  return mergeBranding(null);
};

export const cacheBranding = (b) => {
  try {
    localStorage.setItem(KEY, JSON.stringify(b));
  } catch (e) {
    /* ignore */
  }
};

export const compressImageFile = (file, maxSize = 512) =>
  new Promise((resolve, reject) => {
    if (file.type === 'image/svg+xml') {
      const r = new FileReader();
      r.onload = () => resolve(r.result);
      r.onerror = reject;
      r.readAsDataURL(file);
      return;
    }
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const scale = Math.min(1, maxSize / Math.max(img.width, img.height));
      const w = Math.max(1, Math.round(img.width * scale));
      const h = Math.max(1, Math.round(img.height * scale));
      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      canvas.getContext('2d').drawImage(img, 0, 0, w, h);
      URL.revokeObjectURL(url);
      resolve(canvas.toDataURL('image/png'));
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('Image load hoyni'));
    };
    img.src = url;
  });
