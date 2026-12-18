// Branding / Loading screen / Login portal er default setting.
// Admin Panel → Branding theke ei gula bodlano jay (Firestore: settings/branding, public read).

export const DEFAULT_BRANDING = {
  logo: '',
  favicon: '',
  brandName: 'KODA Task',
  tagline: 'স্মার্ট অনলাইন ইনকাম প্ল্যাটফর্ম',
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
    loading: { ...DEFAULT_BRANDING.loading, ...(d.loading || {}) },
    portal: {
      ...DEFAULT_BRANDING.portal,
      ...(d.portal || {}),
      features:
        Array.isArray(f) && f.length ? f : DEFAULT_BRANDING.portal.features
    }
  };
};

const KEY = 'koda_branding_v2';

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

// Image chhoto (compress) kore data URL banay, jate Firestore e (1MB limit er moddhe) save hoy
export const compressImageFile = (file, maxSize = 320, opts = {}) =>
  new Promise((resolve, reject) => {
    const { mime = 'image/png', quality = 0.8 } = opts;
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
      const ctx = canvas.getContext('2d');
      if (mime === 'image/jpeg') {
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, w, h);
      }
      ctx.drawImage(img, 0, 0, w, h);
      URL.revokeObjectURL(url);
      resolve(canvas.toDataURL(mime, quality));
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('Image load hoyni'));
    };
    img.src = url;
  });
