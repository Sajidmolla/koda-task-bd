import React, { useState, useEffect, useMemo } from 'react';
import { initializeApp, getApps } from "firebase/app";
import {
  getAuth,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut,
  onAuthStateChanged
} from "firebase/auth";
import {
  getFirestore,
  doc,
  setDoc,
  getDoc,
  collection,
  addDoc,
  updateDoc,
  deleteDoc,
  serverTimestamp,
  query,
  where,
  onSnapshot
} from "firebase/firestore";

// Live Firebase Configuration
const firebaseConfig = {
  apiKey: "AIzaSyCbzkhBZkwfyQunRgkiiIHLmoMzzno3lRU",
  authDomain: "koda-task-bd-43172.firebaseapp.com",
  projectId: "koda-task-bd-43172",
  storageBucket: "koda-task-bd-43172.firebasestorage.app",
  messagingSenderId: "17624227098",
  appId: "1:17624227098:web:3cab9bd3789f286bd520a3",
  measurementId: "G-TKD5PVVQ8G"
};

// Admin account email with full panel access
const ADMIN_EMAIL = '1roxi1@gmail.com';

// Initialize Firebase only once
const app = getApps().length ? getApps()[0] : initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

// Default Membership Plans (Basic 5 / Standard 10 / Premium 18 / VIP 30 daily tasks)
const DEFAULT_PACKAGES = [
  {
    id: 'p1',
    name: 'Basic Starter',
    price: 500,
    validity: '30 Days',
    dailyTasks: 5,
    dailyPotential: 100,
    desc: 'Perfect for beginners looking to earn daily pocket money with easy micro-tasks.',
    features: [
      '5 Daily AI & Ad Tasks',
      '৳100 Daily Guaranteed Potential',
      '30 Days Validity',
      'Instant bKash/Nagad Payout',
      'Standard Support'
    ]
  },
  {
    id: 'p2',
    name: 'Standard Pro',
    price: 1200,
    validity: '30 Days',
    dailyTasks: 10,
    dailyPotential: 450,
    desc: 'Most popular membership plan with enhanced daily income and high-tier tasks.',
    features: [
      '10 Daily AI & Ad Tasks',
      '৳450 Daily Potential (৳13,500/mo)',
      '30 Days Validity',
      'Priority Withdrawal Queue',
      'Dedicated Telegram Support'
    ]
  },
  {
    id: 'p3',
    name: 'Premium Booster',
    price: 2500,
    validity: '45 Days',
    dailyTasks: 18,
    dailyPotential: 950,
    desc: 'Advanced package for serious earners offering high payout AI tasks and extended validity.',
    features: [
      '18 Daily Premium Tasks',
      '৳950 Daily Potential (৳42,750 total)',
      'Extended 45 Days Validity',
      'VIP Fast Cashouts',
      'Exclusive High-Reward AI tasks'
    ]
  },
  {
    id: 'p4',
    name: 'VIP Master Elite',
    price: 5000,
    validity: '60 Days',
    dailyTasks: 30,
    dailyPotential: 1700,
    desc: 'Ultimate membership with maximum daily task limits, highest rewards and instant payouts.',
    features: [
      '30 Daily High-Reward Tasks',
      '৳1700 Daily Potential (৳102,000 total)',
      '60 Days Long Validity',
      'Instant Automated Cashouts',
      'Personal Account Manager'
    ]
  }
];

// Fallback tasks shown if Firestore "tasks" collection is empty
const DEFAULT_TASKS = [
  {
    id: 't1',
    title: 'YouTube Video Watch & Subscribe',
    titleBn: 'ইউটিউব ভিডিও দেখুন ও সাবস্ক্রাইব করুন',
    platform: 'YouTube',
    instructions: 'Open the link, watch for at least 25 seconds, like and subscribe to the channel.',
    reward: 10,
    link: 'https://youtube.com',
    timerSec: 25,
    minTier: 'Any',
    verificationMode: 'timer',
    proofLabel: '',
    active: true,
    order: 1
  },
  {
    id: 't2',
    title: 'Facebook Page Follow & Like',
    titleBn: 'ফেসবুক পেজ ফলো ও লাইক করুন',
    platform: 'Facebook',
    instructions: 'Visit the Facebook page, hit Follow, and like the pinned post.',
    reward: 8,
    link: 'https://facebook.com',
    timerSec: 20,
    minTier: 'Any',
    verificationMode: 'timer',
    proofLabel: '',
    active: true,
    order: 2
  },
  {
    id: 't3',
    title: 'Telegram Channel Join',
    titleBn: 'টেলিগ্রাম চ্যানেলে জয়েন করুন',
    platform: 'Telegram',
    instructions: 'Join our Telegram community channel and stay active for announcements.',
    reward: 5,
    link: 'https://telegram.org',
    timerSec: 15,
    minTier: 'Any',
    verificationMode: 'timer',
    proofLabel: '',
    active: true,
    order: 3
  },
  {
    id: 't4',
    title: 'App Download & Review',
    titleBn: 'অ্যাপ ডাউনলোড ও রিভিউ দিন',
    platform: 'App Store',
    instructions: 'Visit the store page, review the app features, and wait until the timer completes.',
    reward: 14,
    link: 'https://play.google.com',
    timerSec: 30,
    minTier: 'Any',
    verificationMode: 'timer',
    proofLabel: '',
    active: true,
    order: 4
  },
  {
    id: 't5',
    title: 'Website Visit & Read Article',
    titleBn: 'ওয়েবসাইট ভিজিট ও আর্টিকেল পড়ুন',
    platform: 'Website',
    instructions: 'Read through the sponsored article page until the countdown finishes.',
    reward: 12,
    link: 'https://google.com',
    timerSec: 25,
    minTier: 'Any',
    verificationMode: 'timer',
    proofLabel: '',
    active: true,
    order: 5
  }
];

// Supported platform labels for tasks
const PLATFORM_OPTIONS = [
  'YouTube',
  'Facebook',
  'Telegram',
  'App Store',
  'Website',
  'Instagram',
  'TikTok',
  'Custom'
];

// Rank mapping used to enforce minimum tier access on tasks
const TIER_RANK = {
  Any: 0,
  'Basic Starter': 1,
  'Standard Pro': 2,
  'Premium Booster': 3,
  'VIP Master Elite': 4
};

// Lightweight image compressor for Payment Screenshots (SS), PNG Gateways & Website Icon
function compressImageFile(file, maxWidth = 720, quality = 0.78, preserveTransparency = false) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Failed to read file"));
    reader.onload = (event) => {
      const img = new Image();
      img.onerror = () => reject(new Error("Invalid image file"));
      img.onload = () => {
        const scale = Math.min(1, maxWidth / img.width);
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement("canvas");
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext("2d");
        ctx.drawImage(img, 0, 0, w, h);
        const mime = preserveTransparency ? "image/png" : "image/jpeg";
        resolve(canvas.toDataURL(mime, quality));
      };
      img.src = event.target.result;
    };
    reader.readAsDataURL(file);
  });
}

export default function App() {
  // Auth & User State
  const [user, setUser] = useState(null);
  const [userData, setUserData] = useState(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [loading, setLoading] = useState(true);

  // Navigation & UI State
  const [lang, setLang] = useState('en');
  const [activeTab, setActiveTab] = useState('dashboard');
  const [adminSubTab, setAdminSubTab] = useState('overview');
  const [authMode, setAuthMode] = useState('login');
  const [showAuthModal, setShowAuthModal] = useState(false);

  // Toast Notification (Replaces browser alert/confirm)
  const [toast, setToast] = useState(null);
  const showToast = (message, type = 'info') => {
    setToast({ message, type, id: Date.now() });
  };
  useEffect(() => {
    if (!toast) return;
    const tId = setTimeout(() => setToast(null), 4000);
    return () => clearTimeout(tId);
  }, [toast]);

  // Auth Form Fields
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [signupReferralCode, setSignupReferralCode] = useState('');
  const [authError, setAuthError] = useState('');

  // Profile Editable Name
  const [profileName, setProfileName] = useState('');

  // Deposit Gateway + Mandatory Payment Screenshot (SS)
  const [depositMethod, setDepositMethod] = useState('bKash');
  const [depositAmount, setDepositAmount] = useState('');
  const [depositTrxId, setDepositTrxId] = useState('');
  const [senderPhone, setSenderPhone] = useState('');
  const [targetTier, setTargetTier] = useState('Direct Balance');
  const [depositScreenshot, setDepositScreenshot] = useState('');
  const [depositScreenshotName, setDepositScreenshotName] = useState('');
  const [previewScreenshotModal, setPreviewScreenshotModal] = useState(null);
  const [submittingDeposit, setSubmittingDeposit] = useState(false);

  // Withdrawal Gateway
  const [withdrawMethod, setWithdrawMethod] = useState('bKash');
  const [withdrawAmount, setWithdrawAmount] = useState('');
  const [withdrawAccount, setWithdrawAccount] = useState('');
  const [submittingWithdraw, setSubmittingWithdraw] = useState(false);

  // Payment Gateways & Custom PNG Logos (Synced with Firestore settings/gateways)
  const [gateways, setGateways] = useState({
    bkash: "01737966207",
    nagad: "01737966207",
    rocket: "01737966207",
    binance: "KODA-PAY-USDT-ID",
    bkashLogo: "",
    nagadLogo: "",
    rocketLogo: "",
    minWithdraw: 100,
    minDeposit: 200,
    maxDeposit: 50000,
    specialReferral: "KODA777"
  });

  // Website Branding: Name, Subtitles, Icon/Favicon (Synced with Firestore settings/branding)
  const [branding, setBranding] = useState({
    siteName: "KODA Task",
    siteSubtitleEn: "Membership-Based Task Platform",
    siteSubtitleBn: "মেম্বারশিপ ভিত্তিক টাস্ক প্ল্যাটফর্ম",
    siteIcon: "",
    footerText: "Task-Based Earning Platform"
  });

  // Membership Packages (Synced with Firestore settings/packages)
  const [packages, setPackages] = useState(DEFAULT_PACKAGES);
  const [newPkgName, setNewPkgName] = useState('');
  const [newPkgPrice, setNewPkgPrice] = useState('');
  const [newPkgValidity, setNewPkgValidity] = useState('30 Days');
  const [newPkgTasks, setNewPkgTasks] = useState('10');
  const [newPkgPotential, setNewPkgPotential] = useState('300');

  // Tasks & Full Admin Task Customizer (Synced with Firestore tasks collection)
  const [tasks, setTasks] = useState(DEFAULT_TASKS);
  const [editingTaskId, setEditingTaskId] = useState(null);
  const [taskForm, setTaskForm] = useState({
    title: '',
    titleBn: '',
    platform: 'YouTube',
    instructions: '',
    reward: '10',
    link: '',
    timerSec: '25',
    minTier: 'Any',
    verificationMode: 'timer',
    proofLabel: 'Enter your username / proof',
    active: true
  });

  // Firestore Collections
  const [allDeposits, setAllDeposits] = useState([]);
  const [allWithdrawals, setAllWithdrawals] = useState([]);
  const [allUsers, setAllUsers] = useState([]);
  const [myDeposits, setMyDeposits] = useState([]);
  const [myWithdrawals, setMyWithdrawals] = useState([]);
  const [completedTasks, setCompletedTasks] = useState({});
  const [userSearchQuery, setUserSearchQuery] = useState('');
  const [adminUserFolder, setAdminUserFolder] = useState('new');
  const [financeFilterStatus, setFinanceFilterStatus] = useState('All');

  // Task Countdown Modal
  const [selectedTask, setSelectedTask] = useState(null);
  const [timer, setTimer] = useState(25);
  const [timerActive, setTimerActive] = useState(false);
  const [taskCompletedMsg, setTaskCompletedMsg] = useState('');
  const [taskProofInput, setTaskProofInput] = useState('');

  // Translations (English / Bengali)
  const t = {
    en: {
      brand: "KODA Task",
      subBrand: "Membership-Based Task Platform",
      dashboard: "Dashboard",
      tasks: "Tasks",
      membership: "Memberships",
      deposit: "Deposit",
      withdraw: "Withdraw",
      referral: "Referral",
      history: "History",
      profile: "Profile",
      support: "Support",
      adminPanel: "Admin Panel",
      logout: "Logout",
      login: "Sign In",
      signup: "Sign Up",
      depositWallet: "Deposit Wallet",
      earningsWallet: "Earnings Wallet",
      activePackage: "Active Package",
      noPackage: "No Active Package"
    },
    bn: {
      brand: "KODA Task",
      subBrand: "মেম্বারশিপ ভিত্তিক টাস্ক প্ল্যাটফর্ম",
      dashboard: "ড্যাশবোর্ড",
      tasks: "টাস্কসমূহ",
      membership: "মেম্বারশিপ",
      deposit: "ডিপোজিট",
      withdraw: "উইথড্র",
      referral: "রেফারেল",
      history: "হিস্ট্রি",
      profile: "প্রোফাইল",
      support: "সাপোর্ট",
      adminPanel: "অ্যাডমিন প্যানেল",
      logout: "লগআউট",
      login: "সাইন ইন",
      signup: "রেজিস্ট্রেশন",
      depositWallet: "ডিপোজিট ওয়ালেট",
      earningsWallet: "আর্নিংস ওয়ালেট",
      activePackage: "সক্রিয় প্যাকেজ",
      noPackage: "কোনো প্যাকেজ নেই"
    }
  };

  // Auto-detect ?ref=CODE from URL on initial load
  useEffect(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      const refParam = params.get('ref');
      if (refParam) {
        setSignupReferralCode(refParam.trim());
        setAuthMode('signup');
      }
    } catch {
      // Ignore URL parsing issues
    }
  }, []);

  // Live update Browser Tab Title & Favicon whenever Website Name or Icon changes
  useEffect(() => {
    const titleName = branding.siteName?.trim() || "KODA Task";
    const sub = branding.siteSubtitleEn?.trim() || "Membership-Based Task Platform";
    document.title = `${titleName} - ${sub}`;

    if (branding.siteIcon) {
      let link = document.querySelector("link[rel~='icon']");
      if (!link) {
        link = document.createElement("link");
        link.rel = "icon";
        document.head.appendChild(link);
      }
      link.href = branding.siteIcon;
    }
  }, [branding.siteName, branding.siteSubtitleEn, branding.siteIcon]);

  // Live Firebase Subscriptions (Public Settings, Tasks & Authenticated User Data)
  useEffect(() => {
    const unsubGateways = onSnapshot(
      doc(db, "settings", "gateways"),
      (docSnap) => {
        if (docSnap.exists()) {
          setGateways(prev => ({ ...prev, ...docSnap.data() }));
        }
      },
      (err) => console.error("Gateways listener error:", err)
    );

    const unsubBranding = onSnapshot(
      doc(db, "settings", "branding"),
      (docSnap) => {
        if (docSnap.exists()) {
          setBranding(prev => ({ ...prev, ...docSnap.data() }));
        }
      },
      (err) => console.error("Branding listener error:", err)
    );

    const unsubPackages = onSnapshot(
      doc(db, "settings", "packages"),
      (docSnap) => {
        if (docSnap.exists() && Array.isArray(docSnap.data().list) && docSnap.data().list.length > 0) {
          setPackages(docSnap.data().list);
        }
      },
      (err) => console.error("Packages listener error:", err)
    );

    const unsubTasks = onSnapshot(
      collection(db, "tasks"),
      (snap) => {
        if (!snap.empty) {
          const list = snap.docs
            .map(d => ({ id: d.id, ...d.data() }))
            .sort((a, b) => (a.order || 0) - (b.order || 0));
          setTasks(list);
        }
      },
      (err) => console.error("Tasks listener error:", err)
    );

    let unsubUserDoc = null;
    let unsubMyDep = null;
    let unsubMyWit = null;
    let unsubAllDep = null;
    let unsubAllWit = null;
    let unsubAllUsr = null;

    const cleanupDynamicListeners = () => {
      if (unsubUserDoc) { unsubUserDoc(); unsubUserDoc = null; }
      if (unsubMyDep) { unsubMyDep(); unsubMyDep = null; }
      if (unsubMyWit) { unsubMyWit(); unsubMyWit = null; }
      if (unsubAllDep) { unsubAllDep(); unsubAllDep = null; }
      if (unsubAllWit) { unsubAllWit(); unsubAllWit = null; }
      if (unsubAllUsr) { unsubAllUsr(); unsubAllUsr = null; }
    };

    const unsubscribeAuth = onAuthStateChanged(auth, async (currentUser) => {
      cleanupDynamicListeners();

      try {
        if (currentUser) {
          const adminCheck = currentUser.email?.toLowerCase() === ADMIN_EMAIL.toLowerCase();
          setUser(currentUser);
          setIsAdmin(adminCheck);

          // Listen to all users for referral counting & admin user control
          unsubAllUsr = onSnapshot(
            collection(db, "users"),
            (snap) => setAllUsers(snap.docs.map(d => ({ id: d.id, uid: d.id, ...d.data() }))),
            (err) => console.error("Users listener error:", err)
          );

          // Admin gets live finance feeds across all users
          if (adminCheck) {
            unsubAllDep = onSnapshot(
              collection(db, "deposits"),
              (snap) => setAllDeposits(snap.docs.map(d => ({ id: d.id, ...d.data() }))),
              (err) => console.error("All deposits error:", err)
            );
            unsubAllWit = onSnapshot(
              collection(db, "withdrawals"),
              (snap) => setAllWithdrawals(snap.docs.map(d => ({ id: d.id, ...d.data() }))),
              (err) => console.error("All withdrawals error:", err)
            );
          }

          // Load or initialize the user's Firestore profile
          const userDocRef = doc(db, "users", currentUser.uid);
          const userDocSnap = await getDoc(userDocRef);

          if (userDocSnap.exists()) {
            const data = userDocSnap.data();
            if (data.status === 'Banned' && !adminCheck) {
              showToast("Your account has been suspended by admin.", "error");
              await signOut(auth);
              setLoading(false);
              return;
            }
            if (!data.referralCode || data.referralCode.startsWith("KODA")) {
              const cleanName = (data.name || currentUser.displayName || "User").replace(/\s+/g, '');
              const generatedCode = cleanName + "-" + Math.floor(1000 + Math.random() * 9000);
              await updateDoc(userDocRef, { referralCode: generatedCode });
              data.referralCode = generatedCode;
            }
            setUserData({ uid: currentUser.uid, ...data });
            setProfileName(data.name || '');
            setCompletedTasks(data.completedTasks || {});
          } else {
            const cleanName = (currentUser.displayName || "User").replace(/\s+/g, '');
            const uniqueRefCode = cleanName + "-" + Math.floor(1000 + Math.random() * 9000);
            const initialData = {
              name: currentUser.displayName || (adminCheck ? "Admin" : "User"),
              email: currentUser.email,
              phone: "",
              referralCode: uniqueRefCode,
              referredBy: "",
              depositWallet: 0,
              earningsWallet: 0,
              referralEarnings: 0,
              package: null,
              status: "Active",
              completedTasks: {}
            };
            await setDoc(userDocRef, initialData);
            setUserData({ uid: currentUser.uid, ...initialData });
            setProfileName(initialData.name);
            setCompletedTasks({});
          }

          // Subscribe to personal user profile changes
          unsubUserDoc = onSnapshot(userDocRef, (docSnap) => {
            if (docSnap.exists()) {
              const uData = docSnap.data();
              setUserData({ uid: currentUser.uid, ...uData });
              setCompletedTasks(uData.completedTasks || {});
            }
          });

          // Subscribe to personal deposit history
          const qDep = query(collection(db, "deposits"), where("uid", "==", currentUser.uid));
          unsubMyDep = onSnapshot(qDep, (snap) => {
            setMyDeposits(snap.docs.map(d => ({ id: d.id, ...d.data() })));
          });

          // Subscribe to personal withdrawal history
          const qWit = query(collection(db, "withdrawals"), where("uid", "==", currentUser.uid));
          unsubMyWit = onSnapshot(qWit, (snap) => {
            setMyWithdrawals(snap.docs.map(d => ({ id: d.id, ...d.data() })));
          });

          setLoading(false);
        } else {
          setUser(null);
          setUserData(null);
          setIsAdmin(false);
          setMyDeposits([]);
          setMyWithdrawals([]);
          setAllDeposits([]);
          setAllWithdrawals([]);
          setAllUsers([]);
          setCompletedTasks({});
          setLoading(false);
        }
      } catch (err) {
        console.error("Auth sync error:", err);
        setLoading(false);
      }
    });

    return () => {
      unsubGateways();
      unsubBranding();
      unsubPackages();
      unsubTasks();
      cleanupDynamicListeners();
      unsubscribeAuth();
    };
  }, []);

  // Countdown Timer Effect for active task modal
  useEffect(() => {
    let interval = null;
    if (timerActive && timer > 0) {
      interval = setInterval(() => setTimer(prev => prev - 1), 1000);
    } else if (timer === 0 && timerActive) {
      setTimerActive(false);
      setTaskCompletedMsg('Countdown complete! Click Collect Reward below.');
    }
    return () => clearInterval(interval);
  }, [timerActive, timer]);

  // Provider PNG Logo Renderer (with clean fallback badge)
  const renderProviderLogo = (method, sizeClass = "w-7 h-7", plain = false) => {
    const key = `${method.toLowerCase()}Logo`;
    const customUrl = gateways[key];
    if (customUrl) {
      return (
        <img
          src={customUrl}
          alt={`${method} logo`}
          className={`${sizeClass} object-contain shrink-0 ${plain ? '' : 'rounded-md bg-white/95 p-0.5 shadow-sm'}`}
        />
      );
    }
    const styleMap = {
      bKash: { bg: "#E2136E", label: "bK" },
      Nagad: { bg: "#F6921E", label: "Ng" },
      Rocket: { bg: "#8C3494", label: "Rk" }
    };
    const st = styleMap[method] || { bg: "#2563EB", label: method.slice(0, 2) };
    return (
      <span
        style={{ backgroundColor: st.bg }}
        className={`${sizeClass} inline-flex items-center justify-center rounded-md text-white font-extrabold text-[10px] tracking-tight shadow-sm shrink-0`}
      >
        {st.label}
      </span>
    );
  };

  // Admin PNG Logo Upload Handler
  const handleLogoFileUpload = async (providerKey, file) => {
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      showToast("Please select a valid PNG or image file.", "warning");
      return;
    }
    try {
      const dataUrl = await compressImageFile(file, 220, 0.9, true);
      setGateways(prev => ({ ...prev, [`${providerKey}Logo`]: dataUrl }));
      showToast(`${providerKey.toUpperCase()} PNG logo loaded! Click Save All Settings to publish.`, "success");
    } catch (err) {
      showToast("Could not process logo image: " + err.message, "error");
    }
  };

  // Admin Website Icon Upload Handler
  const handleSiteIconUpload = async (file) => {
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      showToast("Please select a valid PNG, JPG, or SVG icon image.", "warning");
      return;
    }
    try {
      const dataUrl = await compressImageFile(file, 180, 0.92, true);
      setBranding(prev => ({ ...prev, siteIcon: dataUrl }));
      showToast("Website icon loaded! Click Save Website Name & Icon to publish.", "success");
    } catch (err) {
      showToast("Could not process website icon: " + err.message, "error");
    }
  };

  // Save Website Branding to Firestore
  const handleSaveBranding = async () => {
    if (!branding.siteName.trim()) {
      showToast("Website name cannot be empty.", "warning");
      return;
    }
    try {
      await setDoc(doc(db, "settings", "branding"), branding, { merge: true });
      showToast(`Website branding updated to "${branding.siteName}"!`, "success");
    } catch (err) {
      showToast("Error saving branding: " + err.message, "error");
    }
  };

  // Save Gateways & PNG Logos to Firestore
  const handleSaveGateways = async () => {
    try {
      await setDoc(doc(db, "settings", "gateways"), gateways, { merge: true });
      showToast("Payment numbers, PNG logos & limits saved successfully!", "success");
    } catch (err) {
      showToast("Error saving gateways: " + err.message, "error");
    }
  };

  // Save Packages (including daily task limits 5/10/18/30) to Firestore
  const persistPackages = async (nextPackages, msg) => {
    setPackages(nextPackages);
    try {
      await setDoc(doc(db, "settings", "packages"), { list: nextPackages });
      if (msg) showToast(msg, "success");
    } catch (err) {
      showToast("Error syncing packages: " + err.message, "error");
    }
  };

  // Deposit Payment Screenshot (SS) Upload Handler
  const handleDepositScreenshotChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      showToast("Please upload a valid image screenshot (PNG/JPG).", "warning");
      return;
    }
    try {
      const compressed = await compressImageFile(file, 760, 0.78, false);
      setDepositScreenshot(compressed);
      setDepositScreenshotName(file.name);
      showToast("Payment screenshot attached successfully!", "success");
    } catch (err) {
      showToast("Failed to load screenshot: " + err.message, "error");
    }
  };

  // Friendly Firebase Auth Error Translator
  const getFriendlyErrorMessage = (code) => {
    switch (code) {
      case 'auth/invalid-credential':
      case 'auth/wrong-password':
      case 'auth/user-not-found':
        return 'Incorrect email or password. Please try again.';
      case 'auth/email-already-in-use':
        return 'This email address is already registered. Please sign in instead.';
      case 'auth/weak-password':
        return 'Password should be at least 6 characters long.';
      case 'auth/invalid-email':
        return 'Please enter a valid email address.';
      case 'auth/too-many-requests':
        return 'Access temporarily blocked due to many failed attempts. Try again later.';
      default:
        return 'Authentication failed. Please check your details and try again.';
    }
  };

  // Login Handler
  const handleLogin = async (e) => {
    e.preventDefault();
    setAuthError('');
    try {
      await signInWithEmailAndPassword(auth, email.trim(), password);
      setShowAuthModal(false);
      setPassword('');
      showToast("Signed in successfully!", "success");
    } catch (err) {
      setAuthError(getFriendlyErrorMessage(err.code));
    }
  };

  // Signup Handler
  const handleSignup = async (e) => {
    e.preventDefault();
    setAuthError('');
    try {
      const res = await createUserWithEmailAndPassword(auth, email.trim(), password);
      const cleanName = (fullName.trim() || "User").replace(/\s+/g, '');
      const uniqueRefCode = cleanName + "-" + Math.floor(1000 + Math.random() * 9000);
      const newUserDoc = {
        name: fullName.trim() || "User",
        email: email.trim(),
        phone: phone.trim(),
        referralCode: uniqueRefCode,
        referredBy: signupReferralCode.trim() || "",
        depositWallet: 0,
        earningsWallet: 0,
        referralEarnings: 0,
        package: null,
        status: "Active",
        completedTasks: {},
        createdAtMs: Date.now()
      };
      await setDoc(doc(db, "users", res.user.uid), newUserDoc);
      setUserData({ uid: res.user.uid, ...newUserDoc });
      setProfileName(newUserDoc.name);
      setShowAuthModal(false);
      setPassword('');
      showToast("Account created successfully!", "success");
    } catch (err) {
      setAuthError(getFriendlyErrorMessage(err.code));
    }
  };

  // Logout Handler
  const handleLogout = async () => {
    try {
      await signOut(auth);
      setActiveTab('dashboard');
      showToast("Logged out successfully.", "info");
    } catch (err) {
      showToast("Error logging out: " + err.message, "error");
    }
  };

  // Daily Package Task Limit & 24h Cooldown Helpers
  const activeUserPackage = useMemo(
    () => packages.find(p => p.name === userData?.package) || null,
    [packages, userData?.package]
  );

  const dailyTaskLimit = activeUserPackage ? Number(activeUserPackage.dailyTasks || 0) : 0;

  const isTaskLocked = (taskId) => {
    const lastCompleted = completedTasks?.[taskId];
    if (!lastCompleted) return false;
    return Date.now() - lastCompleted < 24 * 60 * 60 * 1000;
  };

  const getRemainingTime = (taskId) => {
    const lastCompleted = completedTasks?.[taskId];
    if (!lastCompleted) return "";
    const diff = 24 * 60 * 60 * 1000 - (Date.now() - lastCompleted);
    if (diff <= 0) return "";
    const hours = Math.floor(diff / (1000 * 60 * 60));
    const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
    return `Available in ${hours}h ${minutes}m`;
  };

  const tasksCompletedLast24h = useMemo(() => {
    const now = Date.now();
    const dayMs = 24 * 60 * 60 * 1000;
    return Object.values(completedTasks || {}).filter(ts => typeof ts === 'number' && now - ts < dayMs).length;
  }, [completedTasks]);

  const remainingDailyQuota = Math.max(0, dailyTaskLimit - tasksCompletedLast24h);

  const meetsTierRequirement = (minTier) => {
    if (!minTier || minTier === 'Any') return true;
    const userRank = TIER_RANK[userData?.package] || 0;
    const requiredRank = TIER_RANK[minTier] || 0;
    return userRank >= requiredRank;
  };

  // Start Task
  const handleStartTask = (task) => {
    if (!user || !userData) {
      setShowAuthModal(true);
      return;
    }
    if (!userData.package) {
      showToast("Please activate a membership package first!", "warning");
      setActiveTab('membership');
      return;
    }
    if (!meetsTierRequirement(task.minTier)) {
      showToast(`This task requires ${task.minTier} or higher membership.`, "warning");
      setActiveTab('membership');
      return;
    }
    if (dailyTaskLimit > 0 && tasksCompletedLast24h >= dailyTaskLimit) {
      showToast(`Daily limit reached (${dailyTaskLimit}/${dailyTaskLimit} tasks for ${userData.package}). Upgrade or wait 24h.`, "warning");
      return;
    }
    setSelectedTask(task);
    setTimer(Number(task.timerSec) || 25);
    setTimerActive(true);
    setTaskCompletedMsg('');
    setTaskProofInput('');
  };

  // Collect Task Reward
  const handleCollectTaskReward = async () => {
    if (!selectedTask || !user || !userData) return;
    if (!userData.package) {
      showToast("Active membership required to collect reward!", "warning");
      setSelectedTask(null);
      return;
    }
    if (selectedTask.verificationMode === 'proof' && !taskProofInput.trim()) {
      showToast("Please enter the required verification proof before collecting.", "warning");
      return;
    }
    if (dailyTaskLimit > 0 && tasksCompletedLast24h >= dailyTaskLimit) {
      showToast(`Daily task limit (${dailyTaskLimit}) reached for your plan.`, "warning");
      setSelectedTask(null);
      return;
    }

    const rewardNum = Number(selectedTask.reward) || 0;
    const newEarnings = (userData.earningsWallet || 0) + rewardNum;
    const updatedCompleted = { ...(completedTasks || {}), [selectedTask.id]: Date.now() };

    try {
      await updateDoc(doc(db, "users", user.uid), {
        earningsWallet: newEarnings,
        completedTasks: updatedCompleted
      });
      setUserData(prev => ({ ...prev, earningsWallet: newEarnings, completedTasks: updatedCompleted }));
      setCompletedTasks(updatedCompleted);
      showToast(`Successfully collected ৳${rewardNum}!`, "success");
      setSelectedTask(null);
    } catch (err) {
      showToast("Error collecting reward: " + err.message, "error");
    }
  };

  // Admin Task Studio CRUD (Synced to Firestore "tasks" collection)
  const resetTaskForm = () => {
    setEditingTaskId(null);
    setTaskForm({
      title: '',
      titleBn: '',
      platform: 'YouTube',
      instructions: '',
      reward: '10',
      link: '',
      timerSec: '25',
      minTier: 'Any',
      verificationMode: 'timer',
      proofLabel: 'Enter your username / proof',
      active: true
    });
  };

  const handleSaveAdminTask = async (e) => {
    e.preventDefault();
    if (!taskForm.title.trim() || !taskForm.reward) {
      showToast("Task title and reward are required.", "warning");
      return;
    }

    const payload = {
      title: taskForm.title.trim(),
      titleBn: taskForm.titleBn.trim() || taskForm.title.trim(),
      platform: taskForm.platform,
      instructions: taskForm.instructions.trim() || 'Visit the target link and wait until the timer completes.',
      reward: Number(taskForm.reward) || 10,
      link: taskForm.link.trim() || 'https://example.com',
      timerSec: Math.max(3, Number(taskForm.timerSec) || 25),
      minTier: taskForm.minTier,
      verificationMode: taskForm.verificationMode,
      proofLabel: taskForm.verificationMode === 'proof' ? (taskForm.proofLabel.trim() || 'Enter proof') : '',
      active: Boolean(taskForm.active)
    };

    try {
      if (editingTaskId) {
        await setDoc(doc(db, "tasks", editingTaskId), payload, { merge: true });
        showToast("Task updated successfully!", "success");
        resetTaskForm();
      } else {
        const newOrder = tasks.length + 1;
        await addDoc(collection(db, "tasks"), { order: newOrder, ...payload });
        showToast("New task created!", "success");
        resetTaskForm();
      }
    } catch (err) {
      showToast("Error saving task: " + err.message, "error");
    }
  };

  const handleDeleteAdminTask = async (taskId) => {
    try {
      await deleteDoc(doc(db, "tasks", taskId));
      setTasks(prev => prev.filter(tk => tk.id !== taskId));
      if (editingTaskId === taskId) resetTaskForm();
      showToast("Task deleted.", "info");
    } catch (err) {
      showToast("Error deleting task: " + err.message, "error");
    }
  };

  const handleToggleTaskActive = async (task) => {
    const nextActive = task.active === false ? true : false;
    try {
      await setDoc(doc(db, "tasks", task.id), { active: nextActive }, { merge: true });
      showToast(nextActive ? "Task resumed." : "Task paused.", "info");
    } catch (err) {
      showToast("Error toggling task: " + err.message, "error");
    }
  };

  const handleDuplicateTask = async (task) => {
    try {
      const { id, ...rest } = task;
      await addDoc(collection(db, "tasks"), {
        ...rest,
        title: `${task.title} (Copy)`,
        order: tasks.length + 1
      });
      showToast("Task duplicated!", "success");
    } catch (err) {
      showToast("Error duplicating task: " + err.message, "error");
    }
  };

  const handleMoveTask = async (index, direction) => {
    const targetIdx = index + direction;
    if (targetIdx < 0 || targetIdx >= tasks.length) return;
    const next = [...tasks];
    const [moved] = next.splice(index, 1);
    next.splice(targetIdx, 0, moved);
    const reordered = next.map((tk, i) => ({ ...tk, order: i + 1 }));
    setTasks(reordered);
    try {
      await Promise.all(
        reordered.map(tk => setDoc(doc(db, "tasks", tk.id), { order: tk.order }, { merge: true }))
      );
    } catch (err) {
      console.error("Task reorder sync error:", err);
    }
  };

  // Deposit Submit (Mandatory Payment SS)
  const handleDepositSubmit = async (e) => {
    e.preventDefault();
    if (!user || !userData) {
      setShowAuthModal(true);
      return;
    }
    if (!depositAmount || !depositTrxId || !senderPhone) return;
    const depMin = Number(gateways.minDeposit) || 200;
    const depMax = Number(gateways.maxDeposit) || 50000;
    if (Number(depositAmount) < depMin || Number(depositAmount) > depMax) {
      showToast(`Deposit amount must be between ৳${depMin.toLocaleString()} and ৳${depMax.toLocaleString()}.`, "warning");
      return;
    }
    if (!depositScreenshot) {
      showToast("Please upload your Payment Screenshot (SS) before submitting.", "warning");
      return;
    }

    setSubmittingDeposit(true);
    try {
      await addDoc(collection(db, "deposits"), {
        uid: user.uid,
        email: user.email,
        method: depositMethod,
        amount: Number(depositAmount),
        trxId: depositTrxId.trim().toUpperCase(),
        senderPhone: senderPhone.trim(),
        screenshot: depositScreenshot,
        targetTier: targetTier,
        status: "Processing",
        adminNote: "Awaiting verification",
        createdAtMs: Date.now(),
        timestamp: serverTimestamp()
      });
      setDepositAmount('');
      setDepositTrxId('');
      setSenderPhone('');
      setDepositScreenshot('');
      setDepositScreenshotName('');
      showToast("Deposit & Payment SS submitted! Admin will verify soon.", "success");
    } catch (err) {
      showToast("Error submitting deposit: " + err.message, "error");
    } finally {
      setSubmittingDeposit(false);
    }
  };

  // Withdrawal Submit
  const handleWithdrawSubmit = async (e) => {
    e.preventDefault();
    if (!user || !userData) {
      setShowAuthModal(true);
      return;
    }
    if (!userData.package) {
      showToast("You must activate a membership package to withdraw funds!", "warning");
      setActiveTab('membership');
      return;
    }

    const amount = Number(withdrawAmount);
    const minW = Number(gateways.minWithdraw) || 100;
    if (!amount || !withdrawAccount) return;

    if (amount < minW) {
      showToast(`Minimum withdrawal is ৳${minW}.`, "warning");
      return;
    }
    if (amount > (userData.earningsWallet || 0)) {
      showToast("Insufficient Earnings Wallet balance!", "error");
      return;
    }

    setSubmittingWithdraw(true);
    try {
      await addDoc(collection(db, "withdrawals"), {
        uid: user.uid,
        email: user.email,
        method: withdrawMethod,
        amount: amount,
        account: withdrawAccount.trim(),
        status: "Processing",
        payoutTrxId: "—",
        adminNote: "Processing review",
        createdAtMs: Date.now(),
        timestamp: serverTimestamp()
      });
      const updatedEarnings = (userData.earningsWallet || 0) - amount;
      await updateDoc(doc(db, "users", user.uid), { earningsWallet: updatedEarnings });
      setUserData(prev => ({ ...prev, earningsWallet: updatedEarnings }));
      setWithdrawAmount('');
      setWithdrawAccount('');
      showToast("Withdrawal request submitted successfully!", "success");
    } catch (err) {
      showToast("Error submitting withdrawal: " + err.message, "error");
    } finally {
      setSubmittingWithdraw(false);
    }
  };

  // Buy Membership Package (+ Referral Bonus Logic)
  const handleBuyPackage = async (pkg) => {
    if (!user || !userData) {
      setShowAuthModal(true);
      return;
    }

    let finalPrice = Number(pkg.price);
    const adminSpecRef = gateways.specialReferral || "KODA777";
    if (userData.referredBy && userData.referredBy.toLowerCase() === adminSpecRef.toLowerCase()) {
      finalPrice = Math.round(finalPrice * 0.9);
    }

    if ((userData.depositWallet || 0) < finalPrice) {
      showToast(`Insufficient Deposit Wallet (৳${userData.depositWallet || 0}). Required ৳${finalPrice}. Please deposit first!`, "warning");
      setActiveTab('deposit');
      return;
    }

    try {
      const newDeposit = (userData.depositWallet || 0) - finalPrice;
      await updateDoc(doc(db, "users", user.uid), {
        depositWallet: newDeposit,
        package: pkg.name
      });

      // Credit referrer ৳50 if referred by an active member (not the admin promo code)
      if (userData.referredBy && userData.referredBy.toLowerCase() !== adminSpecRef.toLowerCase()) {
        const refUserObj = allUsers.find(
          u => u.referralCode?.toLowerCase() === userData.referredBy.toLowerCase()
        );
        if (refUserObj && refUserObj.package && refUserObj.id !== user.uid) {
          await updateDoc(doc(db, "users", refUserObj.id), {
            earningsWallet: (refUserObj.earningsWallet || 0) + 50,
            referralEarnings: (refUserObj.referralEarnings || 0) + 50
          });
        }
      }

      setUserData(prev => ({ ...prev, depositWallet: newDeposit, package: pkg.name }));
      showToast(`Successfully activated ${pkg.name} (${pkg.dailyTasks} daily tasks) for ৳${finalPrice}!`, "success");
    } catch (err) {
      showToast("Error activating package: " + err.message, "error");
    }
  };

  // Copy Helper
  const copyToClipboard = (text) => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(text).catch(() => {});
    }
    showToast(`Copied: ${text}`, "success");
  };

  // Timestamp, Serial Number & Status Helpers
  const getRecordTimestampMs = (item) => {
    if (typeof item?.createdAtMs === 'number') return item.createdAtMs;
    if (item?.timestamp?.toMillis) return item.timestamp.toMillis();
    if (typeof item?.timestamp?.seconds === 'number') return item.timestamp.seconds * 1000;
    const idMatch = String(item?.id || '').match(/(\d{13})/);
    if (idMatch) return Number(idMatch[1]);
    return 0;
  };

  const formatRecordDateTime = (item) => {
    const ms = getRecordTimestampMs(item);
    if (!ms) return 'Just now';
    return new Date(ms).toLocaleString('en-GB', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hour12: true
    });
  };

  const isProcessingStatus = (status) =>
    status === 'Processing' || status === 'Pending Verification' || status === 'Pending';

  const orderedDeposits = useMemo(() => {
    return [...allDeposits]
      .sort((a, b) => getRecordTimestampMs(b) - getRecordTimestampMs(a))
      .map((item, idx, arr) => ({ ...item, serialNo: arr.length - idx }));
  }, [allDeposits]);

  const orderedWithdrawals = useMemo(() => {
    return [...allWithdrawals]
      .sort((a, b) => getRecordTimestampMs(b) - getRecordTimestampMs(a))
      .map((item, idx, arr) => ({ ...item, serialNo: arr.length - idx }));
  }, [allWithdrawals]);

  const orderedMyDeposits = useMemo(() => {
    return [...myDeposits]
      .sort((a, b) => getRecordTimestampMs(b) - getRecordTimestampMs(a))
      .map((item, idx, arr) => ({ ...item, serialNo: arr.length - idx }));
  }, [myDeposits]);

  const orderedMyWithdrawals = useMemo(() => {
    return [...myWithdrawals]
      .sort((a, b) => getRecordTimestampMs(b) - getRecordTimestampMs(a))
      .map((item, idx, arr) => ({ ...item, serialNo: arr.length - idx }));
  }, [myWithdrawals]);

  const filteredFinanceDeposits = orderedDeposits.filter(dep => {
    if (financeFilterStatus === 'All') return true;
    if (financeFilterStatus === 'Processing') return isProcessingStatus(dep.status);
    return dep.status === financeFilterStatus;
  });

  const filteredFinanceWithdrawals = orderedWithdrawals.filter(wit => {
    if (financeFilterStatus === 'All') return true;
    if (financeFilterStatus === 'Processing') return isProcessingStatus(wit.status);
    return wit.status === financeFilterStatus;
  });

  const pendingDepositsCount = allDeposits.filter(d => isProcessingStatus(d.status)).length;
  const pendingWithdrawalsCount = allWithdrawals.filter(w => isProcessingStatus(w.status)).length;
  const totalPendingFinance = pendingDepositsCount + pendingWithdrawalsCount;

  // Admin Deposit Status Action (Approve / Processing / Reject)
  const handleDepositStatusAction = async (dep, targetStatus) => {
    if (dep.status === targetStatus) return;

    const wasApproved = dep.status === 'Approved';
    const willBeApproved = targetStatus === 'Approved';
    const amountNum = Number(dep.amount) || 0;
    const walletDelta = !wasApproved && willBeApproved ? amountNum : wasApproved && !willBeApproved ? -amountNum : 0;

    const noteMap = {
      Approved: 'Verified SS & credited',
      Processing: 'Under admin processing',
      Rejected: 'Rejected — invalid TrxID or SS'
    };
    const nextNote = noteMap[targetStatus] || '—';

    try {
      await updateDoc(doc(db, "deposits", dep.id), { status: targetStatus, adminNote: nextNote });
      if (walletDelta !== 0 && dep.uid) {
        const usrRef = doc(db, "users", dep.uid);
        const usrSnap = await getDoc(usrRef);
        if (usrSnap.exists()) {
          const currentDep = usrSnap.data().depositWallet || 0;
          await updateDoc(usrRef, { depositWallet: Math.max(0, currentDep + walletDelta) });
        }
      }
      showToast(
        `Deposit #${dep.serialNo} → ${targetStatus}${
          walletDelta > 0 ? ` (+৳${amountNum} credited)` : walletDelta < 0 ? ` (-৳${amountNum} reversed)` : ''
        }`,
        targetStatus === 'Approved' ? 'success' : targetStatus === 'Rejected' ? 'error' : 'info'
      );
    } catch (err) {
      showToast("Error updating deposit: " + err.message, "error");
    }
  };

  // Admin Withdrawal Status Action (Approve / Processing / Reject)
  const handleWithdrawalStatusAction = async (wit, targetStatus, customTrxId = '', customNote = '') => {
    if (wit.status === targetStatus && targetStatus !== 'Approved') return;

    const wasRejected = wit.status === 'Rejected';
    const willBeRejected = targetStatus === 'Rejected';
    const amountNum = Number(wit.amount) || 0;
    const refundDelta = !wasRejected && willBeRejected ? amountNum : wasRejected && !willBeRejected ? -amountNum : 0;

    const resolvedTrxId =
      targetStatus === 'Approved'
        ? customTrxId.trim() || wit.payoutTrxId || `PAY-${Math.random().toString(36).substring(2, 8).toUpperCase()}`
        : '—';

    const resolvedNote =
      customNote.trim() ||
      (targetStatus === 'Approved'
        ? `Dispatched via ${wit.method}`
        : targetStatus === 'Processing'
        ? 'Processing payout'
        : 'Rejected & refunded to Earnings Wallet');

    try {
      await updateDoc(doc(db, "withdrawals", wit.id), {
        status: targetStatus,
        payoutTrxId: resolvedTrxId,
        adminNote: resolvedNote
      });
      if (refundDelta !== 0 && wit.uid) {
        const usrRef = doc(db, "users", wit.uid);
        const usrSnap = await getDoc(usrRef);
        if (usrSnap.exists()) {
          const currentEarn = usrSnap.data().earningsWallet || 0;
          await updateDoc(usrRef, { earningsWallet: Math.max(0, currentEarn + refundDelta) });
        }
      }
      showToast(
        `Withdrawal #${wit.serialNo} → ${targetStatus}${refundDelta > 0 ? ' (refunded)' : ''}`,
        targetStatus === 'Approved' ? 'success' : targetStatus === 'Rejected' ? 'error' : 'info'
      );
    } catch (err) {
      showToast("Error updating withdrawal: " + err.message, "error");
    }
  };

  const filteredUsers = allUsers.filter(u =>
    u.name?.toLowerCase().includes(userSearchQuery.toLowerCase()) ||
    u.email?.toLowerCase().includes(userSearchQuery.toLowerCase()) ||
    u.phone?.includes(userSearchQuery) ||
    u.referralCode?.toLowerCase().includes(userSearchQuery.toLowerCase())
  );

  // User folders: accounts without a signup timestamp (created before this update) live in "Old Users".
  // Every account created from now on gets createdAtMs and shows up in "New Users".
  // An admin can also move any user manually (stored in the userFolder field).
  const getUserFolder = (u) => {
    if (u?.userFolder === 'old' || u?.userFolder === 'new') return u.userFolder;
    return typeof u?.createdAtMs === 'number' ? 'new' : 'old';
  };
  const oldUsersCount = allUsers.filter(u => getUserFolder(u) === 'old').length;
  const newUsersCount = allUsers.filter(u => getUserFolder(u) === 'new').length;
  const folderUsers = filteredUsers
    .filter(u => getUserFolder(u) === adminUserFolder)
    .sort((a, b) => (b.createdAtMs || 0) - (a.createdAtMs || 0));

  const visibleTasks = tasks.filter(tk => tk.active !== false);
  const myReferralCodeDisplay = userData?.referralCode || "N/A";
  const myReferralCount = allUsers.filter(
    u => u.referredBy?.toLowerCase() === myReferralCodeDisplay.toLowerCase()
  ).length;
  const adminSpecRefPlaceholder = gateways.specialReferral || "KODA777";
  const siteOrigin = typeof window !== 'undefined' && window.location?.origin ? window.location.origin : 'https://kodatask.app';

  const tabs = [
    { id: 'dashboard', label: t[lang].dashboard },
    { id: 'tasks', label: t[lang].tasks },
    { id: 'membership', label: t[lang].membership },
    { id: 'deposit', label: t[lang].deposit },
    { id: 'withdraw', label: t[lang].withdraw },
    { id: 'referral', label: t[lang].referral },
    { id: 'history', label: t[lang].history }
  ];

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center text-white font-sans">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500 mx-auto mb-4"></div>
          <p className="text-sm text-slate-300">Loading {branding.siteName || t[lang].brand}...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 font-sans flex flex-col justify-between w-full overflow-x-hidden">
      {/* Toast Notification */}
      {toast && (
        <div className="fixed bottom-5 right-5 z-[100] max-w-sm">
          <div
            className={`px-4 py-3 rounded-xl shadow-2xl border text-xs font-semibold flex items-center gap-2 ${
              toast.type === 'success'
                ? 'bg-emerald-950/95 border-emerald-600 text-emerald-200'
                : toast.type === 'error'
                ? 'bg-red-950/95 border-red-600 text-red-200'
                : toast.type === 'warning'
                ? 'bg-amber-950/95 border-amber-600 text-amber-200'
                : 'bg-slate-900/95 border-blue-600 text-blue-200'
            }`}
          >
            <span>
              {toast.type === 'success' ? '✅' : toast.type === 'error' ? '❌' : toast.type === 'warning' ? '⚠️' : 'ℹ️'}
            </span>
            <span>{toast.message}</span>
          </div>
        </div>
      )}

      <div className="w-full">
        {/* Top Header */}
        <header className="bg-slate-900/95 backdrop-blur border-b border-slate-800 px-3 md:px-8 py-3 sticky top-0 z-50 w-full">
          <div className="max-w-7xl mx-auto flex flex-col md:flex-row justify-between items-center gap-3 w-full">
            <div className="flex items-center justify-between w-full md:w-auto">
              <div
                onClick={() => setActiveTab('dashboard')}
                className="flex items-center gap-2.5 cursor-pointer"
              >
                {branding.siteIcon ? (
                  <img
                    src={branding.siteIcon}
                    alt={branding.siteName}
                    className="w-9 h-9 rounded-xl object-contain bg-slate-800/80 border border-slate-700 p-1 shadow shrink-0"
                  />
                ) : (
                  <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-blue-600 to-indigo-600 flex items-center justify-center text-white font-extrabold text-sm shadow shrink-0">
                    {(branding.siteName || 'K').charAt(0).toUpperCase()}
                  </div>
                )}
                <div>
                  <h1 className="text-lg md:text-xl font-bold text-blue-400 tracking-wide leading-tight">
                    {branding.siteName || t[lang].brand}
                  </h1>
                  <p className="text-[10px] text-slate-400">
                    {lang === 'bn'
                      ? branding.siteSubtitleBn || t.bn.subBrand
                      : branding.siteSubtitleEn || t.en.subBrand}
                  </p>
                </div>
              </div>

              {/* Mobile Right Controls */}
              <div className="flex items-center space-x-2 md:hidden">
                <button
                  onClick={() => setLang(lang === 'en' ? 'bn' : 'en')}
                  className="px-2.5 py-1 bg-slate-800 hover:bg-slate-700 text-xs rounded font-semibold border border-slate-700"
                >
                  {lang === 'en' ? 'বাংলা' : 'EN'}
                </button>
                {user ? (
                  <button
                    onClick={() => setActiveTab('profile')}
                    className="p-1.5 bg-slate-800 hover:bg-slate-700 rounded-full border border-slate-700"
                  >
                    👤
                  </button>
                ) : (
                  <button
                    onClick={() => setShowAuthModal(true)}
                    className="px-3 py-1 bg-blue-600 text-xs font-semibold rounded-lg text-white"
                  >
                    {t[lang].login}
                  </button>
                )}
              </div>
            </div>

            {/* Navigation Tabs */}
            <nav className="flex items-center space-x-1 md:space-x-2 overflow-x-auto w-full md:w-auto pb-1 md:pb-0 flex-nowrap md:flex-wrap justify-start md:justify-center">
              {tabs.map(tab => {
                const isActive = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id)}
                    className={`px-2.5 md:px-3 py-2 text-xs md:text-sm font-medium transition whitespace-nowrap rounded-lg ${
                      isActive
                        ? 'bg-slate-800 text-emerald-400 font-semibold border border-emerald-500/30'
                        : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
              {isAdmin && (
                <button
                  onClick={() => setActiveTab('admin')}
                  className={`px-2.5 md:px-3 py-2 text-xs md:text-sm font-medium transition whitespace-nowrap rounded-lg ${
                    activeTab === 'admin'
                      ? 'bg-indigo-950 text-indigo-300 font-semibold border border-indigo-500/40'
                      : 'text-indigo-400/90 hover:text-indigo-300 hover:bg-slate-800/50'
                  }`}
                >
                  ⚙️ {t[lang].adminPanel}
                  {totalPendingFinance > 0 && (
                    <span className="ml-1.5 px-1.5 py-0.5 bg-amber-500 text-slate-950 text-[10px] rounded-full font-bold">
                      {totalPendingFinance}
                    </span>
                  )}
                </button>
              )}
            </nav>

            {/* Desktop Right Actions */}
            <div className="hidden md:flex items-center space-x-2.5">
              <button
                onClick={() => setLang(lang === 'en' ? 'bn' : 'en')}
                className="px-2.5 py-1 bg-slate-800 hover:bg-slate-700 text-xs rounded-lg font-semibold border border-slate-700"
              >
                {lang === 'en' ? 'বাংলা' : 'English'}
              </button>
              {user ? (
                <button
                  onClick={() => setActiveTab('profile')}
                  className="flex items-center space-x-2 bg-slate-800 hover:bg-slate-700 px-3 py-1.5 rounded-full border border-slate-700 transition"
                >
                  <span className="text-sm">👤</span>
                  <span className="text-xs text-slate-200 font-medium truncate max-w-[110px]">
                    {isAdmin ? 'Admin' : userData?.name || user.email}
                  </span>
                </button>
              ) : (
                <button
                  onClick={() => setShowAuthModal(true)}
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-xs font-semibold rounded-lg text-white shadow"
                >
                  {t[lang].login} / {t[lang].signup}
                </button>
              )}
            </div>
          </div>
        </header>

        {/* Main Content */}
        <main className="flex-1 p-3 md:p-8 bg-slate-950 max-w-7xl mx-auto w-full">
          {/* ==================== ADMIN PANEL ==================== */}
          {isAdmin && activeTab === 'admin' ? (
            <div className="space-y-6">
              <div>
                <h2 className="text-xl md:text-2xl font-bold text-indigo-400">Admin Control Panel</h2>
                <p className="text-xs text-slate-400">
                  Manage Finance Verification, Custom PNG Gateways, Package Task Limits (5/10/18/30), Full Task Studio &amp; Website Branding.
                </p>
              </div>

              {/* Admin Sub-Tabs */}
              <div className="flex flex-wrap items-center gap-2 bg-slate-900 border border-slate-800 p-2 rounded-xl">
                {[
                  { id: 'overview', label: '📊 Overview' },
                  { id: 'deposits', label: '💰 Deposits', badge: pendingDepositsCount },
                  { id: 'withdrawals', label: '🏧 Withdrawals', badge: pendingWithdrawalsCount },
                  { id: 'packages', label: '📦 Packages' },
                  { id: 'tasks', label: '✨ Tasks' },
                  { id: 'users', label: '👤 Users' },
                  { id: 'gateways', label: '⚙️ Gateways & PNG' },
                  { id: 'branding', label: '🎨 Website Name & Icon' }
                ].map(st => (
                  <button
                    key={st.id}
                    onClick={() => setAdminSubTab(st.id)}
                    className={`px-3 py-2 text-xs md:text-sm font-semibold rounded-lg transition ${
                      adminSubTab === st.id
                        ? 'bg-indigo-600 text-white shadow'
                        : 'text-slate-400 hover:text-white hover:bg-slate-800'
                    }`}
                  >
                    {st.label}
                    {st.badge > 0 && (
                      <span className="ml-1.5 px-1.5 py-0.5 bg-amber-500 text-slate-950 text-[10px] rounded-full font-bold">
                        {st.badge}
                      </span>
                    )}
                  </button>
                ))}
              </div>

              {/* Admin Overview */}
              {adminSubTab === 'overview' && (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  <div className="bg-slate-900 border border-slate-800 p-5 rounded-2xl shadow-xl">
                    <p className="text-xs text-slate-400">Total Registered Users</p>
                    <h3 className="text-3xl font-extrabold text-blue-400 mt-2">{allUsers.length}</h3>
                  </div>
                  <div className="bg-slate-900 border border-slate-800 p-5 rounded-2xl shadow-xl">
                    <p className="text-xs text-slate-400">Processing Deposits</p>
                    <h3 className="text-3xl font-extrabold text-amber-400 mt-2">{pendingDepositsCount}</h3>
                  </div>
                  <div className="bg-slate-900 border border-slate-800 p-5 rounded-2xl shadow-xl">
                    <p className="text-xs text-slate-400">Processing Withdrawals</p>
                    <h3 className="text-3xl font-extrabold text-emerald-400 mt-2">{pendingWithdrawalsCount}</h3>
                  </div>
                  <div className="bg-slate-900 border border-slate-800 p-5 rounded-2xl shadow-xl">
                    <p className="text-xs text-slate-400">Active Custom Tasks</p>
                    <h3 className="text-3xl font-extrabold text-indigo-400 mt-2">
                      {visibleTasks.length} / {tasks.length}
                    </h3>
                  </div>
                </div>
              )}

              {/* Admin Finance: Serial Ordered + Date/Time + Approve / Processing / Reject */}
              {adminSubTab === 'deposits' && (
                <div className="space-y-6">
                  <div className="bg-slate-900 border border-slate-800 p-4 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <h3 className="text-sm font-bold text-slate-200">
                        Deposit Ledger (Newest First)
                      </h3>
                      <p className="text-xs text-slate-400">
                        Inspect payment screenshots, date &amp; time, and set status to Approve, Processing, or Reject.
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      {['All', 'Processing', 'Approved', 'Rejected'].map(st => (
                        <button
                          key={st}
                          type="button"
                          onClick={() => setFinanceFilterStatus(st)}
                          className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition ${
                            financeFilterStatus === st
                              ? 'bg-indigo-600 border-indigo-500 text-white shadow'
                              : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-slate-200'
                          }`}
                        >
                          {st}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Deposit Verification & Payment Screenshots */}
                  <div className="bg-slate-900 border border-slate-800 p-4 md:p-6 rounded-2xl shadow-xl space-y-4">
                    <div className="flex items-center justify-between">
                      <h3 className="text-lg font-semibold text-slate-200">
                        Deposit Verification &amp; Payment Screenshots ({filteredFinanceDeposits.length})
                      </h3>
                      <span className="text-xs text-amber-400 font-semibold">
                        Processing: {pendingDepositsCount}
                      </span>
                    </div>

                    <div className="space-y-3">
                      {filteredFinanceDeposits.length === 0 ? (
                        <p className="text-xs text-slate-400 py-4 text-center">No deposit requests in this view.</p>
                      ) : (
                        filteredFinanceDeposits.map(dep => {
                          const depStatusLabel = isProcessingStatus(dep.status) ? 'Processing' : dep.status;
                          return (
                            <div
                              key={dep.id}
                              className="flex flex-col lg:flex-row justify-between items-start lg:items-center bg-slate-950 p-4 rounded-xl border border-slate-800 gap-4"
                            >
                              <div className="flex items-start gap-3 flex-1">
                                <div className="shrink-0 w-10 h-10 rounded-xl bg-indigo-950/90 border border-indigo-700/70 flex flex-col items-center justify-center">
                                  <span className="text-[9px] text-indigo-300 uppercase leading-none">SL</span>
                                  <span className="text-xs font-extrabold text-white font-mono mt-0.5">
                                    #{dep.serialNo}
                                  </span>
                                </div>

                                {dep.screenshot ? (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setPreviewScreenshotModal({
                                        src: dep.screenshot,
                                        title: `SL #${dep.serialNo} • ${dep.method} Deposit • ৳${dep.amount}`,
                                        subtitle: `TrxID: ${dep.trxId} | Phone: ${dep.senderPhone || 'N/A'} | ${formatRecordDateTime(dep)}`
                                      })
                                    }
                                    className="shrink-0 group relative rounded-lg overflow-hidden border border-slate-700 hover:border-blue-500 transition"
                                  >
                                    <img src={dep.screenshot} alt="Payment SS" className="w-14 h-14 object-cover" />
                                    <span className="absolute inset-0 bg-black/55 opacity-0 group-hover:opacity-100 flex items-center justify-center text-[10px] font-bold text-white transition">
                                      View SS
                                    </span>
                                  </button>
                                ) : (
                                  <div className="w-14 h-14 shrink-0 rounded-lg bg-slate-900 border border-slate-800 flex items-center justify-center text-[10px] text-slate-500">
                                    No SS
                                  </div>
                                )}

                                <div className="space-y-1">
                                  <div className="flex flex-wrap items-center gap-2">
                                    <span className="text-sm font-bold text-slate-100">
                                      {dep.email} — <span className="text-emerald-400">৳{dep.amount}</span> ({dep.method})
                                    </span>
                                    <span className="text-[11px] px-2 py-0.5 rounded bg-slate-900 border border-slate-800 text-slate-300">
                                      {dep.targetTier || 'Direct Balance'}
                                    </span>
                                    <span
                                      className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full border ${
                                        depStatusLabel === 'Approved'
                                          ? 'bg-emerald-950 text-emerald-300 border-emerald-700'
                                          : depStatusLabel === 'Rejected'
                                          ? 'bg-red-950 text-red-300 border-red-700'
                                          : 'bg-amber-950 text-amber-300 border-amber-700'
                                      }`}
                                    >
                                      {depStatusLabel === 'Processing'
                                        ? '⏳ Processing'
                                        : depStatusLabel === 'Approved'
                                        ? '✓ Approved'
                                        : '✕ Rejected'}
                                    </span>
                                  </div>

                                  <p className="text-xs text-slate-400">
                                    TrxID: <span className="text-blue-400 font-mono font-bold">{dep.trxId}</span> | Sender:{' '}
                                    <span className="text-emerald-400 font-mono">{dep.senderPhone || 'N/A'}</span> |{' '}
                                    <span className="text-cyan-300">🕒 {formatRecordDateTime(dep)}</span>
                                  </p>

                                  {dep.screenshot && (
                                    <button
                                      type="button"
                                      onClick={() =>
                                        setPreviewScreenshotModal({
                                          src: dep.screenshot,
                                          title: `SL #${dep.serialNo} • ${dep.method} Deposit • ৳${dep.amount}`,
                                          subtitle: `TrxID: ${dep.trxId} | Phone: ${dep.senderPhone || 'N/A'} | ${formatRecordDateTime(dep)}`
                                        })
                                      }
                                      className="inline-flex items-center gap-1 text-[11px] font-semibold text-cyan-400 hover:text-cyan-300 underline"
                                    >
                                      🖼️ View Full Payment Screenshot (SS)
                                    </button>
                                  )}
                                </div>
                              </div>

                              <div className="flex flex-wrap items-center gap-2 w-full lg:w-auto justify-start lg:justify-end">
                                <button
                                  type="button"
                                  onClick={() => handleDepositStatusAction(dep, 'Approved')}
                                  className={`px-3 py-2 text-xs font-bold rounded-lg transition ${
                                    depStatusLabel === 'Approved'
                                      ? 'bg-emerald-600 text-white ring-2 ring-emerald-400/60'
                                      : 'bg-emerald-950/90 hover:bg-emerald-600 text-emerald-300 hover:text-white border border-emerald-700/70'
                                  }`}
                                >
                                  ✓ Approve
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleDepositStatusAction(dep, 'Processing')}
                                  className={`px-3 py-2 text-xs font-bold rounded-lg transition ${
                                    depStatusLabel === 'Processing'
                                      ? 'bg-amber-600 text-white ring-2 ring-amber-400/60'
                                      : 'bg-amber-950/90 hover:bg-amber-600 text-amber-300 hover:text-white border border-amber-700/70'
                                  }`}
                                >
                                  ⏳ Processing
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleDepositStatusAction(dep, 'Rejected')}
                                  className={`px-3 py-2 text-xs font-bold rounded-lg transition ${
                                    depStatusLabel === 'Rejected'
                                      ? 'bg-red-600 text-white ring-2 ring-red-400/60'
                                      : 'bg-red-950/90 hover:bg-red-600 text-red-300 hover:text-white border border-red-700/70'
                                  }`}
                                >
                                  ✕ Reject
                                </button>
                              </div>
                            </div>
                          );
                        })
                      )}
                    </div>
                  </div>
                </div>
              )}

              {adminSubTab === 'withdrawals' && (
                <div className="space-y-6">
                  <div className="bg-slate-900 border border-slate-800 p-4 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <h3 className="text-sm font-bold text-slate-200">
                        Withdrawal Ledger (Newest First)
                      </h3>
                      <p className="text-xs text-slate-400">
                        Review payout requests, send the money manually, then set status to Approve, Processing, or Reject.
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      {['All', 'Processing', 'Approved', 'Rejected'].map(st => (
                        <button
                          key={st}
                          type="button"
                          onClick={() => setFinanceFilterStatus(st)}
                          className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition ${
                            financeFilterStatus === st
                              ? 'bg-indigo-600 border-indigo-500 text-white shadow'
                              : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-slate-200'
                          }`}
                        >
                          {st}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Withdrawal Audit & Payouts */}
                  <div className="bg-slate-900 border border-slate-800 p-4 md:p-6 rounded-2xl shadow-xl space-y-4">
                    <div className="flex items-center justify-between">
                      <h3 className="text-lg font-semibold text-slate-200">
                        Withdrawal Audit &amp; Payouts ({filteredFinanceWithdrawals.length})
                      </h3>
                      <span className="text-xs text-amber-400 font-semibold">
                        Processing: {pendingWithdrawalsCount}
                      </span>
                    </div>

                    <div className="space-y-3">
                      {filteredFinanceWithdrawals.length === 0 ? (
                        <p className="text-xs text-slate-400 py-4 text-center">No withdrawal requests in this view.</p>
                      ) : (
                        filteredFinanceWithdrawals.map(wit => {
                          const witStatusLabel = isProcessingStatus(wit.status) ? 'Processing' : wit.status;
                          return (
                            <div
                              key={wit.id}
                              className="flex flex-col xl:flex-row justify-between items-start xl:items-center bg-slate-950 p-4 rounded-xl border border-slate-800 gap-4"
                            >
                              <div className="flex items-start gap-3 flex-1">
                                <div className="shrink-0 w-10 h-10 rounded-xl bg-teal-950/90 border border-teal-700/70 flex flex-col items-center justify-center">
                                  <span className="text-[9px] text-teal-300 uppercase leading-none">SL</span>
                                  <span className="text-xs font-extrabold text-white font-mono mt-0.5">
                                    #{wit.serialNo}
                                  </span>
                                </div>

                                <div className="space-y-1">
                                  <div className="flex flex-wrap items-center gap-2">
                                    <span className="text-sm font-bold text-slate-100">
                                      {wit.email} — <span className="text-cyan-400">৳{wit.amount}</span> ({wit.method})
                                    </span>
                                    <span
                                      className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full border ${
                                        witStatusLabel === 'Approved'
                                          ? 'bg-emerald-950 text-emerald-300 border-emerald-700'
                                          : witStatusLabel === 'Rejected'
                                          ? 'bg-red-950 text-red-300 border-red-700'
                                          : 'bg-amber-950 text-amber-300 border-amber-700'
                                      }`}
                                    >
                                      {witStatusLabel === 'Processing'
                                        ? '⏳ Processing'
                                        : witStatusLabel === 'Approved'
                                        ? '✓ Approved'
                                        : '✕ Rejected'}
                                    </span>
                                  </div>

                                  <p className="text-xs text-slate-400">
                                    Account: <span className="text-emerald-400 font-mono font-bold">{wit.account}</span> |{' '}
                                    <span className="text-cyan-300">🕒 {formatRecordDateTime(wit)}</span>
                                    {wit.payoutTrxId && wit.payoutTrxId !== '—' && (
                                      <>
                                        {' '}
                                        | Payout TrxID: <span className="text-blue-400 font-mono">{wit.payoutTrxId}</span>
                                      </>
                                    )}
                                  </p>
                                </div>
                              </div>

                              <div className="flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center gap-2 w-full xl:w-auto">
                                <input
                                  type="text"
                                  id={`wit-trx-${wit.id}`}
                                  placeholder="Payout TrxID"
                                  defaultValue={
                                    wit.payoutTrxId && wit.payoutTrxId !== '—'
                                      ? wit.payoutTrxId
                                      : `PAY-${wit.id.slice(-5).toUpperCase()}`
                                  }
                                  className="bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-2 text-xs text-white font-mono sm:w-36"
                                />
                                <input
                                  type="text"
                                  id={`wit-note-${wit.id}`}
                                  placeholder="Admin note"
                                  defaultValue={wit.adminNote || `Dispatched via ${wit.method}`}
                                  className="bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-2 text-xs text-white sm:w-44"
                                />
                                <div className="flex items-center gap-1.5">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      const trxVal = document.getElementById(`wit-trx-${wit.id}`)?.value || '';
                                      const noteVal = document.getElementById(`wit-note-${wit.id}`)?.value || '';
                                      handleWithdrawalStatusAction(wit, 'Approved', trxVal, noteVal);
                                    }}
                                    className={`px-3 py-2 text-xs font-bold rounded-lg transition whitespace-nowrap ${
                                      witStatusLabel === 'Approved'
                                        ? 'bg-emerald-600 text-white ring-2 ring-emerald-400/60'
                                        : 'bg-emerald-950/90 hover:bg-emerald-600 text-emerald-300 hover:text-white border border-emerald-700/70'
                                    }`}
                                  >
                                    ✓ Approve
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      const noteVal = document.getElementById(`wit-note-${wit.id}`)?.value || '';
                                      handleWithdrawalStatusAction(wit, 'Processing', '', noteVal);
                                    }}
                                    className={`px-3 py-2 text-xs font-bold rounded-lg transition whitespace-nowrap ${
                                      witStatusLabel === 'Processing'
                                        ? 'bg-amber-600 text-white ring-2 ring-amber-400/60'
                                        : 'bg-amber-950/90 hover:bg-amber-600 text-amber-300 hover:text-white border border-amber-700/70'
                                    }`}
                                  >
                                    ⏳ Processing
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      const noteVal = document.getElementById(`wit-note-${wit.id}`)?.value || '';
                                      handleWithdrawalStatusAction(wit, 'Rejected', '', noteVal);
                                    }}
                                    className={`px-3 py-2 text-xs font-bold rounded-lg transition whitespace-nowrap ${
                                      witStatusLabel === 'Rejected'
                                        ? 'bg-red-600 text-white ring-2 ring-red-400/60'
                                        : 'bg-red-950/90 hover:bg-red-600 text-red-300 hover:text-white border border-red-700/70'
                                    }`}
                                  >
                                    ✕ Reject
                                  </button>
                                </div>
                              </div>
                            </div>
                          );
                        })
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* Admin Packages: Control Daily Task Limits (5 / 10 / 18 / 30) */}
              {adminSubTab === 'packages' && (
                <div className="bg-slate-900 border border-slate-800 p-4 md:p-6 rounded-2xl shadow-xl space-y-6">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <h3 className="text-lg font-semibold text-slate-200">
                        Membership Plans &amp; Daily Task Limit Control
                      </h3>
                      <p className="text-xs text-slate-400">
                        Adjust daily task limits (Basic Starter: 5, Standard Pro: 10, Premium Booster: 18, VIP Master Elite: 30) directly below.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => persistPackages(DEFAULT_PACKAGES, "Reset default limits (5 / 10 / 18 / 30)!")}
                      className="px-3.5 py-2 bg-slate-800 hover:bg-slate-700 text-xs font-semibold rounded-xl text-amber-400 border border-slate-700 whitespace-nowrap"
                    >
                      ↺ Reset Default Limits (5 / 10 / 18 / 30)
                    </button>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {packages.map(pkg => (
                      <PackageAdminCard
                        key={pkg.id}
                        pkg={pkg}
                        onSave={(updatedPkg) => {
                          const next = packages.map(p => (p.id === updatedPkg.id ? updatedPkg : p));
                          persistPackages(next, `Updated ${updatedPkg.name} (Daily Limit: ${updatedPkg.dailyTasks} tasks)`);
                        }}
                        onDelete={(id) => {
                          persistPackages(packages.filter(p => p.id !== id), "Package deleted.");
                        }}
                      />
                    ))}
                  </div>

                  <div className="pt-4 border-t border-slate-800 space-y-3">
                    <h4 className="text-sm font-bold text-amber-400">Add New Membership Plan</h4>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                      <input
                        type="text"
                        placeholder="Package Name"
                        value={newPkgName}
                        onChange={(e) => setNewPkgName(e.target.value)}
                        className="bg-slate-950 border border-slate-800 rounded-xl p-3 text-xs text-white"
                      />
                      <input
                        type="number"
                        placeholder="Price (৳)"
                        value={newPkgPrice}
                        onChange={(e) => setNewPkgPrice(e.target.value)}
                        className="bg-slate-950 border border-slate-800 rounded-xl p-3 text-xs text-white"
                      />
                      <input
                        type="text"
                        placeholder="Validity (e.g. 30 Days)"
                        value={newPkgValidity}
                        onChange={(e) => setNewPkgValidity(e.target.value)}
                        className="bg-slate-950 border border-slate-800 rounded-xl p-3 text-xs text-white"
                      />
                      <input
                        type="number"
                        placeholder="Daily Task Limit"
                        value={newPkgTasks}
                        onChange={(e) => setNewPkgTasks(e.target.value)}
                        className="bg-slate-950 border border-slate-800 rounded-xl p-3 text-xs text-white"
                      />
                      <input
                        type="number"
                        placeholder="Daily Potential (৳)"
                        value={newPkgPotential}
                        onChange={(e) => setNewPkgPotential(e.target.value)}
                        className="bg-slate-950 border border-slate-800 rounded-xl p-3 text-xs text-white"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          if (!newPkgName.trim() || !newPkgPrice) {
                            showToast("Enter package name and price.", "warning");
                            return;
                          }
                          const limitNum = Math.max(1, Number(newPkgTasks) || 5);
                          const potNum = Number(newPkgPotential) || 100;
                          const created = {
                            id: `pkg-${Date.now()}`,
                            name: newPkgName.trim(),
                            price: Number(newPkgPrice),
                            validity: newPkgValidity.trim() || '30 Days',
                            dailyTasks: limitNum,
                            dailyPotential: potNum,
                            desc: 'Custom membership plan created from Admin Panel.',
                            features: [
                              `${limitNum} Daily Tasks`,
                              `৳${potNum} Daily Potential`,
                              `${newPkgValidity.trim() || '30 Days'} Validity`,
                              'Instant Payouts'
                            ]
                          };
                          persistPackages([...packages, created], `Added ${created.name}!`);
                          setNewPkgName('');
                          setNewPkgPrice('');
                        }}
                        className="py-3 bg-amber-600 hover:bg-amber-700 text-xs font-bold rounded-xl text-white shadow"
                      >
                        + Add Membership Plan
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* Admin Full Task Customizer Studio */}
              {adminSubTab === 'tasks' && (
                <div className="space-y-6">
                  <form
                    onSubmit={handleSaveAdminTask}
                    className="bg-slate-900 border border-slate-800 p-4 md:p-6 rounded-2xl shadow-xl space-y-4"
                  >
                    <div className="flex items-center justify-between">
                      <h3 className="text-lg font-semibold text-slate-200">
                        {editingTaskId ? '✏️ Edit Custom Task' : '✨ Full Task Customizer Studio'}
                      </h3>
                      {editingTaskId && (
                        <button
                          type="button"
                          onClick={resetTaskForm}
                          className="text-xs text-slate-400 hover:text-white underline"
                        >
                          Cancel Edit
                        </button>
                      )}
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                      <div>
                        <label className="text-[11px] text-slate-400 block mb-1">Task Title (English) *</label>
                        <input
                          type="text"
                          required
                          placeholder="e.g. YouTube Video Watch & Subscribe"
                          value={taskForm.title}
                          onChange={(e) => setTaskForm({ ...taskForm, title: e.target.value })}
                          className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-xs text-white"
                        />
                      </div>
                      <div>
                        <label className="text-[11px] text-slate-400 block mb-1">Task Title (বাংলা - Optional)</label>
                        <input
                          type="text"
                          placeholder="যেমন: ইউটিউব ভিডিও দেখুন"
                          value={taskForm.titleBn}
                          onChange={(e) => setTaskForm({ ...taskForm, titleBn: e.target.value })}
                          className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-xs text-white"
                        />
                      </div>
                      <div>
                        <label className="text-[11px] text-slate-400 block mb-1">Platform / Category</label>
                        <select
                          value={taskForm.platform}
                          onChange={(e) => setTaskForm({ ...taskForm, platform: e.target.value })}
                          className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-xs text-white"
                        >
                          {PLATFORM_OPTIONS.map(p => (
                            <option key={p} value={p}>{p}</option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="text-[11px] text-slate-400 block mb-1">Reward Amount (৳) *</label>
                        <input
                          type="number"
                          required
                          min="1"
                          value={taskForm.reward}
                          onChange={(e) => setTaskForm({ ...taskForm, reward: e.target.value })}
                          className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-xs text-white"
                        />
                      </div>
                      <div>
                        <label className="text-[11px] text-slate-400 block mb-1">Countdown Timer (Seconds)</label>
                        <input
                          type="number"
                          min="3"
                          value={taskForm.timerSec}
                          onChange={(e) => setTaskForm({ ...taskForm, timerSec: e.target.value })}
                          className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-xs text-white"
                        />
                      </div>
                      <div>
                        <label className="text-[11px] text-slate-400 block mb-1">Target URL Link</label>
                        <input
                          type="url"
                          placeholder="https://..."
                          value={taskForm.link}
                          onChange={(e) => setTaskForm({ ...taskForm, link: e.target.value })}
                          className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-xs text-white"
                        />
                      </div>
                      <div>
                        <label className="text-[11px] text-slate-400 block mb-1">Minimum Membership Tier</label>
                        <select
                          value={taskForm.minTier}
                          onChange={(e) => setTaskForm({ ...taskForm, minTier: e.target.value })}
                          className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-xs text-white"
                        >
                          <option value="Any">Any Active Package</option>
                          {packages.map(p => (
                            <option key={p.id} value={p.name}>{p.name}</option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="text-[11px] text-slate-400 block mb-1">Verification Mode</label>
                        <select
                          value={taskForm.verificationMode}
                          onChange={(e) => setTaskForm({ ...taskForm, verificationMode: e.target.value })}
                          className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-xs text-white"
                        >
                          <option value="timer">Countdown Timer Only</option>
                          <option value="proof">Timer + User Proof / Username</option>
                        </select>
                      </div>
                      {taskForm.verificationMode === 'proof' && (
                        <div>
                          <label className="text-[11px] text-slate-400 block mb-1">Proof Input Prompt</label>
                          <input
                            type="text"
                            value={taskForm.proofLabel}
                            onChange={(e) => setTaskForm({ ...taskForm, proofLabel: e.target.value })}
                            className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-xs text-white"
                          />
                        </div>
                      )}
                    </div>

                    <div>
                      <label className="text-[11px] text-slate-400 block mb-1">Step-by-Step Instructions</label>
                      <textarea
                        rows={2}
                        placeholder="Write clear instructions for users..."
                        value={taskForm.instructions}
                        onChange={(e) => setTaskForm({ ...taskForm, instructions: e.target.value })}
                        className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-xs text-white"
                      />
                    </div>

                    <div className="flex items-center justify-between pt-1">
                      <label className="flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={taskForm.active}
                          onChange={(e) => setTaskForm({ ...taskForm, active: e.target.checked })}
                          className="rounded"
                        />
                        <span>Task Active (Visible to Users)</span>
                      </label>
                      <button
                        type="submit"
                        className="px-6 py-2.5 bg-blue-600 hover:bg-blue-700 text-xs font-bold rounded-xl text-white shadow"
                      >
                        {editingTaskId ? 'Save Task Changes' : '+ Create Custom Task'}
                      </button>
                    </div>
                  </form>

                  <div className="bg-slate-900 border border-slate-800 p-4 md:p-6 rounded-2xl shadow-xl space-y-3">
                    <h4 className="text-sm font-bold text-slate-200">All Configured Tasks ({tasks.length})</h4>
                    {tasks.map((task, idx) => (
                      <div
                        key={task.id}
                        className={`flex flex-col lg:flex-row justify-between items-start lg:items-center p-4 rounded-xl border gap-3 ${
                          task.active === false
                            ? 'bg-slate-950/50 border-slate-800/60 opacity-65'
                            : 'bg-slate-950 border-slate-800'
                        }`}
                      >
                        <div className="space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-xs font-mono text-slate-500">#{idx + 1}</span>
                            <span className="text-[10px] px-2 py-0.5 rounded bg-indigo-950 text-indigo-300 border border-indigo-800 font-semibold">
                              {task.platform || 'Custom'}
                            </span>
                            <span className="text-sm font-bold text-slate-100">{task.title}</span>
                            {task.active === false && (
                              <span className="text-[10px] px-2 py-0.5 rounded bg-amber-950 text-amber-400 border border-amber-800">
                                Paused
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-slate-400">{task.instructions}</p>
                          <p className="text-[11px] text-blue-400">
                            Reward: ৳{task.reward} | Timer: {task.timerSec}s | Tier: {task.minTier || 'Any'} | Mode:{' '}
                            {task.verificationMode === 'proof' ? 'Timer + Proof' : 'Timer Only'}
                          </p>
                        </div>

                        <div className="flex flex-wrap items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleMoveTask(idx, -1)}
                            disabled={idx === 0}
                            className="px-2 py-1.5 bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-xs rounded-lg"
                            title="Move Up"
                          >
                            ↑
                          </button>
                          <button
                            type="button"
                            onClick={() => handleMoveTask(idx, 1)}
                            disabled={idx === tasks.length - 1}
                            className="px-2 py-1.5 bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-xs rounded-lg"
                            title="Move Down"
                          >
                            ↓
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setEditingTaskId(task.id);
                              setTaskForm({
                                title: task.title || '',
                                titleBn: task.titleBn || '',
                                platform: task.platform || 'Custom',
                                instructions: task.instructions || '',
                                reward: String(task.reward || 10),
                                link: task.link || '',
                                timerSec: String(task.timerSec || 25),
                                minTier: task.minTier || 'Any',
                                verificationMode: task.verificationMode || 'timer',
                                proofLabel: task.proofLabel || 'Enter proof',
                                active: task.active !== false
                              });
                            }}
                            className="px-2.5 py-1.5 bg-blue-950 hover:bg-blue-600 text-blue-300 hover:text-white border border-blue-800 text-xs font-semibold rounded-lg"
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDuplicateTask(task)}
                            className="px-2.5 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold rounded-lg"
                          >
                            Copy
                          </button>
                          <button
                            type="button"
                            onClick={() => handleToggleTaskActive(task)}
                            className="px-2.5 py-1.5 bg-amber-950 hover:bg-amber-600 text-amber-300 hover:text-white border border-amber-800 text-xs font-semibold rounded-lg"
                          >
                            {task.active === false ? 'Resume' : 'Pause'}
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteAdminTask(task.id)}
                            className="px-2.5 py-1.5 bg-red-950 hover:bg-red-600 text-red-300 hover:text-white border border-red-800 text-xs font-semibold rounded-lg"
                          >
                            Delete
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Admin Users */}
              {adminSubTab === 'users' && (
                <div className="bg-slate-900 border border-slate-800 p-4 md:p-6 rounded-2xl shadow-xl space-y-5">
                  <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                    <div>
                      <h3 className="text-lg font-semibold text-slate-200">
                        Registered Users ({allUsers.length})
                      </h3>
                      <p className="text-xs text-slate-400">
                        Adjust wallet balances, inspect packages, or toggle account suspension.
                      </p>
                    </div>
                    <input
                      type="text"
                      placeholder="🔍 Search name, phone, email..."
                      value={userSearchQuery}
                      onChange={(e) => setUserSearchQuery(e.target.value)}
                      className="w-full sm:w-72 bg-slate-950 border border-slate-800 rounded-xl p-3 text-xs text-white focus:outline-none focus:border-indigo-500"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {[
                      { id: 'new', icon: '🆕', label: 'New Users', desc: 'Accounts created from now on', count: newUsersCount, active: 'border-emerald-500 bg-emerald-500/10' },
                      { id: 'old', icon: '📁', label: 'Old Users', desc: 'Accounts that existed before', count: oldUsersCount, active: 'border-amber-500 bg-amber-500/10' }
                    ].map(f => (
                      <button
                        key={f.id}
                        type="button"
                        onClick={() => setAdminUserFolder(f.id)}
                        className={`text-left p-4 rounded-xl border transition flex items-center justify-between gap-3 ${
                          adminUserFolder === f.id
                            ? f.active
                            : 'border-slate-800 bg-slate-950 hover:bg-slate-800/60'
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          <span className="text-2xl">{f.icon}</span>
                          <div>
                            <p className="text-sm font-bold text-white">{f.label}</p>
                            <p className="text-[11px] text-slate-400">{f.desc}</p>
                          </div>
                        </div>
                        <span className="text-lg font-extrabold text-white">{f.count}</span>
                      </button>
                    ))}
                  </div>

                  <div className="space-y-4">
                    {folderUsers.length === 0 ? (
                      <p className="text-xs text-slate-500 text-center py-6">
                        {adminUserFolder === 'new' ? 'No new users yet. Newly registered accounts will appear here.' : 'No users found in this folder.'}
                      </p>
                    ) : (
                      folderUsers.map(usr => (
                        <UserAdminRow
                          key={usr.id || usr.uid}
                          usr={usr}
                          folder={adminUserFolder}
                          onMoveFolder={async () => {
                            const target = adminUserFolder === 'old' ? 'new' : 'old';
                            try {
                              await updateDoc(doc(db, "users", usr.id), { userFolder: target });
                              showToast(`${usr.email} moved to ${target === 'old' ? 'Old' : 'New'} Users`, "info");
                            } catch (err) {
                              showToast("Error: " + err.message, "error");
                            }
                          }}
                          onUpdate={async (depVal, earnVal) => {
                            try {
                              await updateDoc(doc(db, "users", usr.id), {
                                depositWallet: depVal,
                                earningsWallet: earnVal
                              });
                              showToast(`Balances updated for ${usr.email}`, "success");
                            } catch (err) {
                              showToast("Error: " + err.message, "error");
                            }
                          }}
                          onToggleBan={async () => {
                            const nextStatus = usr.status === 'Banned' ? 'Active' : 'Banned';
                            try {
                              await updateDoc(doc(db, "users", usr.id), { status: nextStatus });
                              showToast(`${usr.email} status → ${nextStatus}`, "info");
                            } catch (err) {
                              showToast("Error: " + err.message, "error");
                            }
                          }}
                        />
                      ))
                    )}
                  </div>
                </div>
              )}

              {/* Admin Gateways & Custom PNG Logos */}
              {adminSubTab === 'gateways' && (
                <div className="bg-slate-900 border border-slate-800 p-4 md:p-6 rounded-2xl shadow-xl space-y-6">
                  <div>
                    <h3 className="text-lg font-semibold text-slate-200">
                      Payment Numbers, Custom PNG Logos &amp; Limits
                    </h3>
                    <p className="text-xs text-slate-400 mt-0.5">
                      Upload custom PNG logos or paste direct PNG image URLs for bKash, Nagad, and Rocket. They appear automatically in Deposit &amp; Withdraw pages.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    {[
                      { key: 'bkash', name: 'bKash', accent: 'border-pink-700/50' },
                      { key: 'nagad', name: 'Nagad', accent: 'border-orange-700/50' },
                      { key: 'rocket', name: 'Rocket', accent: 'border-purple-700/50' }
                    ].map(prov => {
                      const logoField = `${prov.key}Logo`;
                      return (
                        <div
                          key={prov.key}
                          className={`bg-slate-950 p-4 rounded-xl border ${prov.accent} space-y-3`}
                        >
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2.5">
                              {renderProviderLogo(prov.name, "w-9 h-9")}
                              <div>
                                <p className="text-sm font-bold text-white">{prov.name} PNG Logo</p>
                                <p className="text-[10px] text-slate-400">Shown on Deposit &amp; Withdraw</p>
                              </div>
                            </div>
                            {gateways[logoField] && (
                              <button
                                type="button"
                                onClick={() => setGateways(prev => ({ ...prev, [logoField]: "" }))}
                                className="text-[10px] px-2 py-1 bg-red-950 text-red-300 border border-red-800 rounded-lg hover:bg-red-700 hover:text-white"
                              >
                                Remove
                              </button>
                            )}
                          </div>

                          <div>
                            <label className="block text-[11px] text-slate-400 mb-1">Upload PNG File</label>
                            <input
                              type="file"
                              accept="image/png,image/*"
                              onChange={(e) => handleLogoFileUpload(prov.key, e.target.files?.[0])}
                              className="w-full text-[11px] text-slate-300 file:mr-2 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-slate-800 file:text-blue-300 hover:file:bg-slate-700"
                            />
                          </div>

                          <div>
                            <label className="block text-[11px] text-slate-400 mb-1">Or Paste PNG URL</label>
                            <input
                              type="url"
                              placeholder={`https://.../logo-${prov.key}.png`}
                              value={gateways[logoField]?.startsWith('data:') ? '' : gateways[logoField] || ''}
                              onChange={(e) =>
                                setGateways(prev => ({ ...prev, [logoField]: e.target.value.trim() }))
                              }
                              className="w-full bg-slate-900 border border-slate-800 rounded-lg p-2 text-xs text-white"
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 pt-2 border-t border-slate-800">
                    <div>
                      <label className="text-xs text-slate-400">bKash Personal Number</label>
                      <input
                        type="text"
                        value={gateways.bkash}
                        onChange={(e) => setGateways({ ...gateways, bkash: e.target.value })}
                        className="w-full mt-1 bg-slate-950 border border-slate-800 rounded-xl p-3 text-sm text-white font-mono"
                      />
                    </div>
                    <div>
                      <label className="text-xs text-slate-400">Nagad Personal Number</label>
                      <input
                        type="text"
                        value={gateways.nagad}
                        onChange={(e) => setGateways({ ...gateways, nagad: e.target.value })}
                        className="w-full mt-1 bg-slate-950 border border-slate-800 rounded-xl p-3 text-sm text-white font-mono"
                      />
                    </div>
                    <div>
                      <label className="text-xs text-slate-400">Rocket Personal Number</label>
                      <input
                        type="text"
                        value={gateways.rocket}
                        onChange={(e) => setGateways({ ...gateways, rocket: e.target.value })}
                        className="w-full mt-1 bg-slate-950 border border-slate-800 rounded-xl p-3 text-sm text-white font-mono"
                      />
                    </div>
                    <div>
                      <label className="text-xs text-slate-400">Binance Pay ID</label>
                      <input
                        type="text"
                        value={gateways.binance}
                        onChange={(e) => setGateways({ ...gateways, binance: e.target.value })}
                        className="w-full mt-1 bg-slate-950 border border-slate-800 rounded-xl p-3 text-sm text-white font-mono"
                      />
                    </div>
                    <div>
                      <label className="text-xs text-slate-400">Minimum Withdrawal (৳)</label>
                      <input
                        type="number"
                        value={gateways.minWithdraw}
                        onChange={(e) => setGateways({ ...gateways, minWithdraw: Number(e.target.value) })}
                        className="w-full mt-1 bg-slate-950 border border-slate-800 rounded-xl p-3 text-sm text-white"
                      />
                    </div>
                    <div>
                      <label className="text-xs text-slate-400">Minimum Deposit (৳)</label>
                      <input
                        type="number"
                        value={gateways.minDeposit}
                        onChange={(e) => setGateways({ ...gateways, minDeposit: Number(e.target.value) })}
                        className="w-full mt-1 bg-slate-950 border border-slate-800 rounded-xl p-3 text-sm text-white"
                      />
                    </div>
                    <div>
                      <label className="text-xs text-slate-400">Maximum Deposit (৳)</label>
                      <input
                        type="number"
                        value={gateways.maxDeposit}
                        onChange={(e) => setGateways({ ...gateways, maxDeposit: Number(e.target.value) })}
                        className="w-full mt-1 bg-slate-950 border border-slate-800 rounded-xl p-3 text-sm text-white"
                      />
                    </div>
                    <div>
                      <label className="text-xs text-slate-400">Special Referral Code (10% Off)</label>
                      <input
                        type="text"
                        value={gateways.specialReferral}
                        onChange={(e) => setGateways({ ...gateways, specialReferral: e.target.value })}
                        className="w-full mt-1 bg-slate-950 border border-slate-800 rounded-xl p-3 text-sm text-white font-mono"
                      />
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={handleSaveGateways}
                    className="px-6 py-3 bg-emerald-600 hover:bg-emerald-700 text-sm font-bold rounded-xl text-white shadow-lg"
                  >
                    💾 Save All Settings &amp; PNG Logos
                  </button>
                </div>
              )}

              {/* Admin Website Branding: Name, Subtitle & Custom Icon */}
              {adminSubTab === 'branding' && (
                <div className="bg-slate-900 border border-slate-800 p-4 md:p-6 rounded-2xl shadow-xl space-y-6">
                  <div>
                    <h3 className="text-lg font-semibold text-slate-200">
                      Website Name, Subtitle &amp; Custom Icon
                    </h3>
                    <p className="text-xs text-slate-400 mt-0.5">
                      Customize your platform&apos;s brand name and upload an icon/logo. Updates Header, Footer, Browser Tab Title, and Favicon automatically.
                    </p>
                  </div>

                  <div className="bg-slate-950 border border-slate-800 p-4 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="flex items-center gap-3">
                      {branding.siteIcon ? (
                        <img
                          src={branding.siteIcon}
                          alt="Website Icon Preview"
                          className="w-12 h-12 rounded-xl object-contain bg-slate-900 border border-slate-700 p-1 shadow"
                        />
                      ) : (
                        <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-blue-600 to-indigo-600 flex items-center justify-center text-white font-extrabold text-lg shadow">
                          {(branding.siteName || 'K').charAt(0).toUpperCase()}
                        </div>
                      )}
                      <div>
                        <p className="text-lg font-bold text-blue-400 leading-tight">
                          {branding.siteName || 'Website Name'}
                        </p>
                        <p className="text-xs text-slate-400">
                          {branding.siteSubtitleEn || 'Platform Subtitle'}
                        </p>
                      </div>
                    </div>
                    <span className="text-[11px] px-3 py-1 rounded-full bg-emerald-950 text-emerald-300 border border-emerald-800 font-semibold self-start sm:self-center">
                      Live Header Preview
                    </span>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="text-xs text-slate-400 block mb-1">Website Name *</label>
                      <input
                        type="text"
                        placeholder="e.g. KODA Task"
                        value={branding.siteName}
                        onChange={(e) => setBranding(prev => ({ ...prev, siteName: e.target.value }))}
                        className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3 text-sm text-white font-semibold focus:border-blue-500 focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="text-xs text-slate-400 block mb-1">Footer Tagline</label>
                      <input
                        type="text"
                        placeholder="e.g. Task-Based Earning Platform"
                        value={branding.footerText}
                        onChange={(e) => setBranding(prev => ({ ...prev, footerText: e.target.value }))}
                        className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3 text-sm text-white focus:border-blue-500 focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="text-xs text-slate-400 block mb-1">Header Subtitle (English)</label>
                      <input
                        type="text"
                        placeholder="Membership-Based Task Platform"
                        value={branding.siteSubtitleEn}
                        onChange={(e) => setBranding(prev => ({ ...prev, siteSubtitleEn: e.target.value }))}
                        className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3 text-sm text-white focus:border-blue-500 focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="text-xs text-slate-400 block mb-1">Header Subtitle (বাংলা)</label>
                      <input
                        type="text"
                        placeholder="মেম্বারশিপ ভিত্তিক টাস্ক প্ল্যাটফর্ম"
                        value={branding.siteSubtitleBn}
                        onChange={(e) => setBranding(prev => ({ ...prev, siteSubtitleBn: e.target.value }))}
                        className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3 text-sm text-white focus:border-blue-500 focus:outline-none"
                      />
                    </div>
                  </div>

                  <div className="bg-slate-950 border border-slate-800 p-4 rounded-xl space-y-3">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm font-bold text-white">Website Icon / Logo (PNG, JPG, SVG)</p>
                        <p className="text-[11px] text-slate-400">
                          Displayed in the top navigation bar, footer, and browser tab favicon.
                        </p>
                      </div>
                      {branding.siteIcon && (
                        <button
                          type="button"
                          onClick={() => setBranding(prev => ({ ...prev, siteIcon: "" }))}
                          className="px-3 py-1 bg-red-950 hover:bg-red-700 text-red-300 hover:text-white border border-red-800 rounded-lg text-xs font-semibold"
                        >
                          Remove Icon
                        </button>
                      )}
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-[11px] text-slate-400 mb-1">Upload Icon File</label>
                        <input
                          type="file"
                          accept="image/png,image/jpeg,image/svg+xml,image/*"
                          onChange={(e) => handleSiteIconUpload(e.target.files?.[0])}
                          className="w-full text-xs text-slate-300 file:mr-3 file:py-2 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-slate-800 file:text-blue-300 hover:file:bg-slate-700"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] text-slate-400 mb-1">Or Paste Direct Icon URL</label>
                        <input
                          type="url"
                          placeholder="https://example.com/icon.png"
                          value={branding.siteIcon?.startsWith('data:') ? '' : branding.siteIcon || ''}
                          onChange={(e) => setBranding(prev => ({ ...prev, siteIcon: e.target.value.trim() }))}
                          className="w-full bg-slate-900 border border-slate-800 rounded-xl p-2.5 text-xs text-white"
                        />
                      </div>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={handleSaveBranding}
                    className="px-6 py-3 bg-blue-600 hover:bg-blue-700 text-sm font-bold rounded-xl text-white shadow-lg"
                  >
                    💾 Save Website Name &amp; Icon
                  </button>
                </div>
              )}
            </div>

          /* ==================== DASHBOARD ==================== */
          ) : activeTab === 'dashboard' ? (
            <div className="space-y-6">
              {!user && (
                <div className="bg-gradient-to-r from-blue-950/90 via-slate-900 to-indigo-950/90 border border-blue-800/50 p-5 md:p-6 rounded-2xl flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 shadow-xl">
                  <div>
                    <h2 className="text-lg md:text-xl font-bold text-white">
                      Welcome to {branding.siteName || t[lang].brand}
                    </h2>
                    <p className="text-xs text-slate-300 mt-1">
                      Sign in or create an account to activate a membership plan, complete daily tasks, and withdraw via bKash, Nagad, or Rocket.
                    </p>
                  </div>
                  <button
                    onClick={() => setShowAuthModal(true)}
                    className="px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-xs font-bold rounded-xl text-white shadow-lg whitespace-nowrap"
                  >
                    {t[lang].login} / {t[lang].signup}
                  </button>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="bg-slate-900 border border-slate-800 p-5 rounded-2xl shadow-xl flex items-center space-x-4">
                  <span className="text-3xl bg-blue-950 p-3 rounded-xl border border-blue-800">💳</span>
                  <div>
                    <p className="text-xs text-slate-400">{t[lang].depositWallet}</p>
                    <h3 className="text-2xl font-bold text-blue-400 mt-1">৳ {userData?.depositWallet || 0}</h3>
                  </div>
                </div>
                <div className="bg-slate-900 border border-slate-800 p-5 rounded-2xl shadow-xl flex items-center space-x-4">
                  <span className="text-3xl bg-emerald-950 p-3 rounded-xl border border-emerald-800">💰</span>
                  <div>
                    <p className="text-xs text-slate-400">{t[lang].earningsWallet}</p>
                    <h3 className="text-2xl font-bold text-emerald-400 mt-1">৳ {userData?.earningsWallet || 0}</h3>
                  </div>
                </div>
                <div className="bg-slate-900 border border-slate-800 p-5 rounded-2xl shadow-xl flex items-center space-x-4">
                  <span className="text-3xl bg-amber-950 p-3 rounded-xl border border-amber-800">⭐</span>
                  <div className="min-w-0">
                    <p className="text-xs text-slate-400">{t[lang].activePackage}</p>
                    <h3 className="text-base md:text-lg font-bold text-amber-400 mt-1 truncate">
                      {userData?.package || t[lang].noPackage}
                    </h3>
                    {activeUserPackage && (
                      <p className="text-[11px] text-slate-400">
                        Daily Quota: <span className="text-emerald-400 font-bold">{tasksCompletedLast24h}/{dailyTaskLimit}</span>
                      </p>
                    )}
                  </div>
                </div>
              </div>

              <div className="bg-slate-900 border border-slate-800 p-5 md:p-6 rounded-2xl shadow-xl space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <h3 className="text-lg font-semibold text-slate-200">Available Tasks</h3>
                    <p className="text-xs text-slate-400">
                      {activeUserPackage
                        ? `${activeUserPackage.name} Plan: ${remainingDailyQuota} of ${dailyTaskLimit} tasks remaining today.`
                        : 'Activate a membership plan to unlock daily tasks.'}
                    </p>
                  </div>
                  <button
                    onClick={() => setActiveTab('tasks')}
                    className="text-xs text-blue-400 hover:text-blue-300 font-semibold self-start sm:self-auto"
                  >
                    View All Tasks →
                  </button>
                </div>

                <div className="space-y-3">
                  {visibleTasks.slice(0, 5).map(task => {
                    const locked = isTaskLocked(task.id);
                    const remaining = getRemainingTime(task.id);
                    const tierOk = meetsTierRequirement(task.minTier);
                    return (
                      <div
                        key={task.id}
                        className="flex flex-col sm:flex-row justify-between items-start sm:items-center bg-slate-950 p-4 rounded-xl border border-slate-800 gap-3"
                      >
                        <div className="space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-[10px] px-2 py-0.5 rounded bg-indigo-950 text-indigo-300 border border-indigo-800 font-semibold">
                              {task.platform || 'Task'}
                            </span>
                            <h4 className="font-medium text-slate-200 text-sm md:text-base">
                              {lang === 'bn' && task.titleBn ? task.titleBn : task.title}
                            </h4>
                          </div>
                          <div className="flex flex-wrap items-center gap-3">
                            <span className="text-xs text-emerald-400 font-bold">Reward: ৳{task.reward}</span>
                            <span className="text-xs text-amber-400 bg-amber-950/50 px-2 py-0.5 rounded border border-amber-800/50">
                              ⏱️ {task.timerSec}s
                            </span>
                            {task.minTier && task.minTier !== 'Any' && (
                              <span className="text-[11px] text-purple-300">Min: {task.minTier}</span>
                            )}
                          </div>
                        </div>
                        {locked ? (
                          <div className="text-right">
                            <span className="px-4 py-2 bg-slate-800 text-slate-400 text-xs font-semibold rounded-xl border border-slate-700 block">
                              Completed ✓
                            </span>
                            <span className="text-[10px] text-amber-400 mt-1 block">{remaining}</span>
                          </div>
                        ) : (
                          <button
                            onClick={() => handleStartTask(task)}
                            disabled={!tierOk && Boolean(userData?.package)}
                            className={`w-full sm:w-auto px-5 py-2.5 text-xs font-semibold rounded-xl shadow whitespace-nowrap transition ${
                              tierOk || !userData?.package
                                ? 'bg-blue-600 hover:bg-blue-700 text-white'
                                : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                            }`}
                          >
                            {tierOk || !userData?.package ? 'Start Task' : `Requires ${task.minTier}`}
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

          /* ==================== TASKS ==================== */
          ) : activeTab === 'tasks' ? (
            <div className="space-y-6">
              <div className="bg-slate-900 border border-slate-800 p-5 rounded-2xl flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
                <div>
                  <h2 className="text-xl font-bold text-white">Daily Task Center</h2>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Complete tasks within your active membership daily quota. Cooldown resets every 24 hours.
                  </p>
                </div>
                <div className="bg-slate-950 border border-slate-800 px-4 py-2.5 rounded-xl text-right">
                  <p className="text-[10px] text-slate-400 uppercase tracking-wider">Daily Task Quota</p>
                  <p className="text-lg font-extrabold text-emerald-400">
                    {tasksCompletedLast24h} / {dailyTaskLimit || 0}{' '}
                    <span className="text-xs font-normal text-slate-400">
                      ({activeUserPackage ? activeUserPackage.name : 'No Plan'})
                    </span>
                  </p>
                </div>
              </div>

              <div className="bg-slate-900 border border-slate-800 p-5 md:p-6 rounded-2xl shadow-xl space-y-3">
                {visibleTasks.length === 0 ? (
                  <p className="text-xs text-slate-400 text-center py-8">No active tasks available right now.</p>
                ) : (
                  visibleTasks.map(task => {
                    const locked = isTaskLocked(task.id);
                    const remaining = getRemainingTime(task.id);
                    const tierOk = meetsTierRequirement(task.minTier);
                    return (
                      <div
                        key={task.id}
                        className="flex flex-col sm:flex-row justify-between items-start sm:items-center bg-slate-950 p-4 rounded-xl border border-slate-800 gap-3"
                      >
                        <div className="space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-[10px] px-2 py-0.5 rounded bg-indigo-950 text-indigo-300 border border-indigo-800 font-semibold">
                              {task.platform || 'Task'}
                            </span>
                            <h4 className="font-semibold text-slate-100 text-sm md:text-base">
                              {lang === 'bn' && task.titleBn ? task.titleBn : task.title}
                            </h4>
                            {task.verificationMode === 'proof' && (
                              <span className="text-[10px] px-2 py-0.5 rounded bg-cyan-950 text-cyan-300 border border-cyan-800">
                                Proof Required
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-slate-400">{task.instructions}</p>
                          <div className="flex flex-wrap items-center gap-3 pt-0.5">
                            <span className="text-xs text-emerald-400 font-bold">Reward: ৳{task.reward}</span>
                            <span className="text-xs text-amber-400 bg-amber-950/50 px-2 py-0.5 rounded border border-amber-800/50">
                              ⏱️ {task.timerSec} Seconds
                            </span>
                            <a
                              href={task.link}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-xs text-indigo-400 underline hover:text-indigo-300"
                            >
                              Visit Link ↗
                            </a>
                          </div>
                        </div>

                        {locked ? (
                          <div className="text-right">
                            <span className="px-4 py-2 bg-slate-800 text-slate-400 text-xs font-semibold rounded-xl border border-slate-700 block">
                              Completed ✓
                            </span>
                            <span className="text-[10px] text-amber-400 mt-1 block">{remaining}</span>
                          </div>
                        ) : (
                          <button
                            onClick={() => handleStartTask(task)}
                            disabled={!tierOk && Boolean(userData?.package)}
                            className={`w-full sm:w-auto px-5 py-2.5 text-xs font-semibold rounded-xl shadow whitespace-nowrap transition ${
                              tierOk || !userData?.package
                                ? 'bg-blue-600 hover:bg-blue-700 text-white'
                                : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                            }`}
                          >
                            {tierOk || !userData?.package ? 'Start Task' : `Requires ${task.minTier}`}
                          </button>
                        )}
                      </div>
                    );
                  })
                )}
              </div>
            </div>

          /* ==================== MEMBERSHIP ==================== */
          ) : activeTab === 'membership' ? (
            <div className="space-y-6">
              <div className="text-center max-w-2xl mx-auto mb-6">
                <h2 className="text-2xl md:text-3xl font-bold text-amber-400 mb-2">Select Membership Plan</h2>
                <p className="text-xs md:text-sm text-slate-400">
                  Choose a tier that fits your daily availability. Upgrades take effect immediately and daily task quota resets every 24 hours.
                </p>
                {userData?.referredBy &&
                  userData.referredBy.toLowerCase() === (gateways.specialReferral || "KODA777").toLowerCase() && (
                    <div className="mt-3 inline-block bg-emerald-950 text-emerald-400 px-4 py-1.5 rounded-full text-xs font-bold border border-emerald-800">
                      🎉 Special Referral Applied: 10% Discount on All Memberships!
                    </div>
                  )}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                {packages.map((pkg, idx) => {
                  const hasDiscount =
                    userData?.referredBy &&
                    userData.referredBy.toLowerCase() === (gateways.specialReferral || "KODA777").toLowerCase();
                  const effectivePrice = hasDiscount ? Math.round(pkg.price * 0.9) : pkg.price;
                  const isCurrent = userData?.package === pkg.name;

                  return (
                    <div
                      key={pkg.id || idx}
                      className={`bg-slate-900 border rounded-2xl p-6 flex flex-col justify-between space-y-6 transition shadow-xl ${
                        isCurrent ? 'border-emerald-500 ring-1 ring-emerald-500/40' : 'border-slate-800 hover:border-amber-500/50'
                      }`}
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <h3 className="text-xl font-bold text-slate-100">{pkg.name}</h3>
                          {isCurrent && (
                            <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-950 text-emerald-300 border border-emerald-700 font-bold">
                              Active
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-slate-400 mt-1 min-h-[32px]">{pkg.desc}</p>

                        <div className="my-5">
                          {hasDiscount ? (
                            <div>
                              <span className="text-lg text-slate-500 line-through mr-2">৳{pkg.price}</span>
                              <span className="text-3xl font-extrabold text-emerald-400">৳{effectivePrice}</span>
                            </div>
                          ) : (
                            <span className="text-3xl font-extrabold text-amber-400">৳{pkg.price}</span>
                          )}
                          <span className="text-xs text-slate-400"> / {pkg.validity}</span>
                        </div>

                        <div className="grid grid-cols-2 gap-2 bg-slate-950 p-3 rounded-xl border border-slate-800/80 mb-5 text-center">
                          <div>
                            <p className="text-[10px] text-slate-400 uppercase tracking-wider">Daily Limit</p>
                            <p className="text-sm font-bold text-slate-200 mt-0.5">{pkg.dailyTasks} Tasks</p>
                          </div>
                          <div>
                            <p className="text-[10px] text-slate-400 uppercase tracking-wider">Daily Potential</p>
                            <p className="text-sm font-bold text-emerald-400 mt-0.5">৳{pkg.dailyPotential}</p>
                          </div>
                        </div>

                        <div className="space-y-2">
                          {pkg.features?.map((feat, fIdx) => (
                            <div key={fIdx} className="flex items-start space-x-2 text-xs text-slate-300">
                              <span className="text-emerald-400 font-bold">✓</span>
                              <span>{feat}</span>
                            </div>
                          ))}
                        </div>
                      </div>

                      <button
                        onClick={() => handleBuyPackage(pkg)}
                        className="w-full py-3 bg-gradient-to-r from-amber-600 to-amber-700 hover:from-amber-500 hover:to-amber-600 rounded-xl font-bold text-white text-sm shadow-lg transition"
                      >
                        {isCurrent ? 'Active Plan ✓' : `Activate for ৳${effectivePrice} >`}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>

          /* ==================== DEPOSIT ==================== */
          ) : activeTab === 'deposit' ? (
            <div className="space-y-6 max-w-5xl mx-auto">
              <div>
                <p className="text-xs text-blue-400 font-medium">
                  Manual Gateway • Personal Account Verification • Payment Screenshot Required
                </p>
                <h2 className="text-2xl md:text-3xl font-bold text-white tracking-wide mt-1">
                  Deposit Verification Gateway
                </h2>
                <p className="text-xs text-slate-400 mt-0.5">
                  Send funds to our verified personal mobile banking line, attach your payment screenshot (SS), and submit your TrxID.
                </p>
              </div>

              <div className="bg-slate-900 border border-slate-800 p-6 rounded-2xl shadow-xl">
                  <div>
                    <label className="text-xs text-slate-400 block mb-2 font-medium">1. Select Financial Provider</label>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                      {[
                        { name: 'bKash', badge: 'Instant', color: '#E2136E', bar: 'border-t-[#E2136E]', badgeCls: 'bg-pink-600/20 text-pink-400 border-pink-600/50' },
                        { name: 'Nagad', badge: 'Fast', color: '#F6921E', bar: 'border-t-[#F6921E]', badgeCls: 'bg-orange-500/20 text-orange-400 border-orange-500/50' },
                        { name: 'Rocket', badge: 'Verified', color: '#8C3494', bar: 'border-t-[#8C3494]', badgeCls: 'bg-purple-600/20 text-purple-400 border-purple-600/50' }
                      ].map(g => {
                        const selected = depositMethod === g.name;
                        const num = gateways[g.name.toLowerCase()] || gateways.bkash;
                        return (
                          <button
                            type="button"
                            key={g.name}
                            onClick={() => setDepositMethod(g.name)}
                            style={selected ? { borderColor: g.color, boxShadow: `0 0 18px ${g.color}55` } : undefined}
                            className={`text-left rounded-2xl border border-t-4 bg-slate-900 p-4 transition space-y-3 ${
                              selected ? '' : `border-slate-800 ${g.bar} hover:bg-slate-800/60`
                            }`}
                          >
                            <div className="flex items-center gap-3">
                              <div className="w-16 h-16 shrink-0 rounded-xl bg-slate-800/80 border border-slate-700 flex items-center justify-center p-2">
                                {renderProviderLogo(g.name, "w-full h-full", true)}
                              </div>
                              <div className="min-w-0 flex-1">
                                <p className="text-sm font-bold text-white truncate">{g.name}</p>
                                <p className="text-[11px] text-slate-400 truncate">Personal / Send Money</p>
                              </div>
                              <div className="flex flex-col items-end gap-1.5 shrink-0">
                                <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${g.badgeCls}`}>
                                  {g.badge}
                                </span>
                                {selected && (
                                  <span
                                    style={{ backgroundColor: g.color }}
                                    className="w-5 h-5 rounded-full text-white text-[11px] font-bold flex items-center justify-center"
                                  >
                                    ✓
                                  </span>
                                )}
                              </div>
                            </div>
                            <div className="bg-slate-950 border border-slate-800 rounded-xl px-3 py-2.5">
                              <span className="text-sm font-extrabold font-mono tracking-wider text-yellow-400">{num}</span>
                            </div>
                            <p className="text-[11px] text-slate-500">
                              Min ৳{(Number(gateways.minDeposit) || 200).toLocaleString()} • Max ৳{(Number(gateways.maxDeposit) || 50000).toLocaleString()}
                            </p>
                          </button>
                        );
                      })}
                    </div>
                  </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="bg-slate-900 border border-slate-800 p-6 rounded-2xl shadow-xl space-y-6">
                  <div className="bg-slate-950 p-4 rounded-xl border border-slate-800 space-y-3">
                    <div className="flex justify-between items-center">
                      <span className="text-xs text-slate-400">Official {depositMethod} Personal Line:</span>
                      <span className="text-xs text-emerald-400 font-semibold flex items-center space-x-1">
                        <span>●</span>
                        <span>Verified Active</span>
                      </span>
                    </div>
                    <div className="flex justify-between items-center bg-slate-900 p-3 rounded-xl border border-slate-800">
                      <span className="text-lg md:text-xl font-extrabold font-mono text-white tracking-wider">
                        {gateways[depositMethod.toLowerCase()] || gateways.bkash}
                      </span>
                      <button
                        type="button"
                        onClick={() => copyToClipboard(gateways[depositMethod.toLowerCase()] || gateways.bkash)}
                        className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-xs rounded-lg text-white font-medium flex items-center space-x-1 border border-slate-700"
                      >
                        <span>📋</span>
                        <span>Copy</span>
                      </button>
                    </div>
                  </div>

                  <div className="space-y-2 text-xs text-slate-400">
                    <p className="text-slate-300 font-semibold mb-1">Instructions:</p>
                    <p>01. Open your {depositMethod} App and choose <strong className="text-slate-200">Send Money</strong>.</p>
                    <p>
                      02. Send exact amount to{' '}
                      <strong className="text-blue-400 font-mono">
                        {gateways[depositMethod.toLowerCase()] || gateways.bkash}
                      </strong>.
                    </p>
                    <p>
                      03. Take a <strong className="text-slate-200">Payment Screenshot (SS)</strong>, copy your{' '}
                      <strong className="text-slate-200">Transaction ID (TrxID)</strong>, and submit on the right.
                    </p>
                  </div>
                </div>

                <div className="bg-slate-900 border border-slate-800 p-6 rounded-2xl shadow-xl">
                  <form onSubmit={handleDepositSubmit} className="space-y-4">
                    <div>
                      <label className="text-xs text-slate-300 block mb-2 font-semibold">
                        2. Submit Transaction Reference &amp; Payment SS
                      </label>
                      <label className="text-[11px] text-slate-400 block mb-1">Target Membership Tier (Optional)</label>
                      <select
                        value={targetTier}
                        onChange={(e) => setTargetTier(e.target.value)}
                        className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-xs text-white focus:border-blue-500 focus:outline-none"
                      >
                        <option value="Direct Balance">Direct Balance</option>
                        {packages.map(p => (
                          <option key={p.id} value={`${p.name} — ৳${p.price}`}>
                            {p.name} — ৳{p.price} ({p.dailyTasks} Daily Tasks)
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="text-xs text-slate-400 block mb-1">Sender Mobile Number *</label>
                        <input
                          type="text"
                          required
                          placeholder="01700000000"
                          value={senderPhone}
                          onChange={(e) => setSenderPhone(e.target.value)}
                          className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-sm text-white focus:border-blue-500 focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="text-xs text-slate-400 block mb-1">Deposit Amount (BDT) *</label>
                        <input
                          type="number"
                          required
                          min={Number(gateways.minDeposit) || 200}
                          max={Number(gateways.maxDeposit) || 50000}
                          placeholder={String(Number(gateways.minDeposit) || 200)}
                          value={depositAmount}
                          onChange={(e) => setDepositAmount(e.target.value)}
                          className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-sm text-white focus:border-blue-500 focus:outline-none"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="text-xs text-slate-400 block mb-1">Transaction ID (TrxID) *</label>
                      <input
                        type="text"
                        required
                        placeholder="e.g. BKX98421M"
                        value={depositTrxId}
                        onChange={(e) => setDepositTrxId(e.target.value)}
                        className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-sm text-white font-mono uppercase focus:border-blue-500 focus:outline-none"
                      />
                    </div>

                    <div>
                      <label className="text-xs text-slate-400 block mb-1">
                        Payment Screenshot (SS) <span className="text-red-400">* Required</span>
                      </label>
                      <div className="bg-slate-950 border border-dashed border-slate-700 hover:border-blue-500 rounded-xl p-3 transition">
                        {depositScreenshot ? (
                          <div className="flex items-center justify-between gap-3">
                            <div className="flex items-center gap-3 min-w-0">
                              <img
                                src={depositScreenshot}
                                alt="Preview SS"
                                className="w-12 h-12 rounded-lg object-cover border border-slate-700 shrink-0"
                              />
                              <div className="min-w-0">
                                <p className="text-xs font-semibold text-emerald-400 truncate">
                                  ✓ {depositScreenshotName || 'Screenshot attached'}
                                </p>
                                <button
                                  type="button"
                                  onClick={() =>
                                    setPreviewScreenshotModal({
                                      src: depositScreenshot,
                                      title: 'Attached Payment Screenshot',
                                      subtitle: depositScreenshotName
                                    })
                                  }
                                  className="text-[11px] text-cyan-400 underline"
                                >
                                  Preview full image
                                </button>
                              </div>
                            </div>
                            <button
                              type="button"
                              onClick={() => {
                                setDepositScreenshot('');
                                setDepositScreenshotName('');
                              }}
                              className="px-2.5 py-1 bg-red-950 text-red-300 border border-red-800 rounded-lg text-[11px] font-semibold"
                            >
                              Remove
                            </button>
                          </div>
                        ) : (
                          <label className="flex flex-col items-center justify-center py-2 cursor-pointer text-center">
                            <span className="text-lg">📸</span>
                            <span className="text-xs font-semibold text-blue-400 mt-1">
                              Click to Upload Payment Screenshot (PNG / JPG)
                            </span>
                            <span className="text-[10px] text-slate-500 mt-0.5">
                              Required for Admin TrxID verification
                            </span>
                            <input
                              type="file"
                              accept="image/*"
                              onChange={handleDepositScreenshotChange}
                              className="hidden"
                            />
                          </label>
                        )}
                      </div>
                    </div>

                    <button
                      type="submit"
                      disabled={submittingDeposit}
                      className="w-full py-3.5 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 disabled:opacity-60 rounded-xl font-bold text-white text-sm shadow-lg transition"
                    >
                      {submittingDeposit ? 'Submitting...' : '🛡️ Submit Deposit & Payment SS'}
                    </button>
                  </form>
                </div>
              </div>

              <div className="bg-slate-900 border border-slate-800 p-6 rounded-2xl shadow-xl space-y-4">
                <h3 className="text-lg font-semibold text-slate-200">Deposit Audit Log</h3>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs text-slate-300">
                    <thead>
                      <tr className="border-b border-slate-800 text-slate-400 uppercase tracking-wider text-[10px]">
                        <th className="py-3 px-4">SL</th>
                        <th className="py-3 px-4">Date &amp; Time</th>
                        <th className="py-3 px-4">TrxID</th>
                        <th className="py-3 px-4">Method</th>
                        <th className="py-3 px-4">Sender Phone</th>
                        <th className="py-3 px-4">Amount</th>
                        <th className="py-3 px-4">Payment SS</th>
                        <th className="py-3 px-4">Status</th>
                        <th className="py-3 px-4">Admin Note</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/60 font-mono">
                      {orderedMyDeposits.length === 0 ? (
                        <tr>
                          <td colSpan="9" className="text-center py-8 text-slate-500 font-sans">
                            No deposits recorded yet.
                          </td>
                        </tr>
                      ) : (
                        orderedMyDeposits.map(d => {
                          const label = isProcessingStatus(d.status) ? 'Processing' : d.status;
                          return (
                            <tr key={d.id} className="hover:bg-slate-950/50 transition">
                              <td className="py-3.5 px-4 text-indigo-400 font-bold">#{d.serialNo}</td>
                              <td className="py-3.5 px-4 text-slate-400 font-sans whitespace-nowrap">
                                {formatRecordDateTime(d)}
                              </td>
                              <td className="py-3.5 px-4 text-white font-bold">{d.trxId}</td>
                              <td className="py-3.5 px-4 font-sans">
                                <span className="inline-flex items-center gap-1.5">
                                  {renderProviderLogo(d.method, "w-4 h-4")}
                                  <span>{d.method}</span>
                                </span>
                              </td>
                              <td className="py-3.5 px-4 text-slate-300">{d.senderPhone || '—'}</td>
                              <td className="py-3.5 px-4 text-emerald-400 font-bold font-sans">৳{d.amount}</td>
                              <td className="py-3.5 px-4 font-sans">
                                {d.screenshot ? (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setPreviewScreenshotModal({
                                        src: d.screenshot,
                                        title: `SL #${d.serialNo} • ${d.method} Payment Proof • ৳${d.amount}`,
                                        subtitle: `TrxID: ${d.trxId} | Status: ${label} | ${formatRecordDateTime(d)}`
                                      })
                                    }
                                    className="px-2.5 py-1 bg-slate-800 hover:bg-slate-700 text-cyan-400 rounded-lg border border-slate-700 text-[11px] font-semibold"
                                  >
                                    🖼️ View SS
                                  </button>
                                ) : (
                                  <span className="text-slate-500">—</span>
                                )}
                              </td>
                              <td className="py-3.5 px-4 font-sans font-semibold">
                                <span
                                  className={
                                    label === 'Approved'
                                      ? 'text-emerald-400'
                                      : label === 'Rejected'
                                      ? 'text-red-400'
                                      : 'text-amber-400'
                                  }
                                >
                                  {label}
                                </span>
                              </td>
                              <td className="py-3.5 px-4 text-slate-400 font-sans">{d.adminNote || '—'}</td>
                            </tr>
                          );
                        })
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>

          /* ==================== WITHDRAW ==================== */
          ) : activeTab === 'withdraw' ? (
            <div className="space-y-6 max-w-4xl mx-auto">
              <div>
                <p className="text-xs text-blue-400 font-medium">
                  Mobile Banking Disbursement • bKash / Nagad / Rocket • Zero Unjustified Holds
                </p>
                <h2 className="text-2xl md:text-3xl font-bold text-white tracking-wide mt-1">
                  Wallet Cashout Gateway
                </h2>
                <p className="text-xs text-slate-400 mt-0.5">
                  Transfer earnings directly to your personal mobile banking account.
                </p>
              </div>

              {!userData?.package && (
                <div className="bg-amber-950/80 border border-amber-800 text-amber-200 p-4 rounded-xl text-xs flex items-center justify-between gap-2">
                  <span>
                    ⚠️ <strong>Notice:</strong> You must have an active membership package to withdraw earnings.
                  </span>
                  <button
                    onClick={() => setActiveTab('membership')}
                    className="px-3 py-1.5 bg-amber-600 hover:bg-amber-700 text-white font-bold rounded-lg whitespace-nowrap"
                  >
                    Buy Package
                  </button>
                </div>
              )}

              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <div className="lg:col-span-2 bg-slate-900 border border-slate-800 p-6 rounded-2xl shadow-xl space-y-6">
                  <div className="flex justify-between items-center bg-slate-950 p-4 rounded-xl border border-slate-800">
                    <span className="text-xs text-slate-400">Available Earnings Balance</span>
                    <span className="text-2xl font-extrabold text-white">
                      ৳{(userData?.earningsWallet || 0).toFixed(2)}
                    </span>
                  </div>

                  <form onSubmit={handleWithdrawSubmit} className="space-y-5">
                    <div>
                      <label className="text-xs text-slate-400 block mb-2">Payout Provider</label>
                      <div className="grid grid-cols-3 gap-3">
                        {['bKash', 'Nagad', 'Rocket'].map(m => (
                          <button
                            type="button"
                            key={m}
                            onClick={() => setWithdrawMethod(m)}
                            className={`py-2.5 px-2 text-xs font-semibold rounded-xl border transition flex items-center justify-center gap-2 ${
                              withdrawMethod === m
                                ? 'bg-blue-600 border-blue-400 text-white shadow-lg'
                                : 'bg-slate-800 border-slate-700 text-slate-300 hover:bg-slate-700'
                            }`}
                          >
                            {renderProviderLogo(m, "w-5 h-5")}
                            <span>{m}</span>
                          </button>
                        ))}
                      </div>
                    </div>

                    <div>
                      <label className="text-xs text-slate-400 block mb-1">Personal Recipient Mobile Number *</label>
                      <input
                        type="text"
                        required
                        placeholder="01700000000"
                        value={withdrawAccount}
                        onChange={(e) => setWithdrawAccount(e.target.value)}
                        className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3 text-sm text-white focus:border-blue-500 focus:outline-none"
                      />
                    </div>

                    <div>
                      <label className="text-xs text-slate-400 block mb-1">Cashout Amount (BDT) *</label>
                      <input
                        type="number"
                        required
                        placeholder={`Min ৳${gateways.minWithdraw || 100}, Max ৳25000`}
                        value={withdrawAmount}
                        onChange={(e) => setWithdrawAmount(e.target.value)}
                        className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3 text-sm text-white focus:border-blue-500 focus:outline-none"
                      />
                    </div>

                    <div className="bg-slate-950 p-4 rounded-xl border border-slate-800 space-y-2 text-xs">
                      <div className="flex justify-between text-slate-400">
                        <span>Requested Gross:</span>
                        <span className="text-white font-mono">৳{Number(withdrawAmount || 0).toFixed(2)}</span>
                      </div>
                      <div className="flex justify-between text-slate-400">
                        <span>Processing Fee (0%):</span>
                        <span className="text-red-400 font-mono">-৳0.00</span>
                      </div>
                      <div className="flex justify-between text-slate-200 font-bold pt-2 border-t border-slate-800">
                        <span>Net Receivable:</span>
                        <span className="text-emerald-400 font-mono text-sm">
                          ৳{Number(withdrawAmount || 0).toFixed(2)}
                        </span>
                      </div>
                    </div>

                    <button
                      type="submit"
                      disabled={submittingWithdraw}
                      className="w-full py-3.5 bg-gradient-to-r from-teal-600 to-blue-600 hover:from-teal-500 hover:to-blue-500 disabled:opacity-60 rounded-xl font-bold text-white text-sm shadow-lg transition"
                    >
                      {submittingWithdraw ? 'Submitting...' : '↗ Submit Cashout Request'}
                    </button>
                  </form>
                </div>

                <div className="bg-slate-900 border border-slate-800 p-6 rounded-2xl shadow-xl space-y-5 h-fit">
                  <div className="flex items-center space-x-2 text-blue-400 text-sm font-semibold border-b border-slate-800 pb-3">
                    <span>🛡️</span>
                    <span>WITHDRAWAL TERMS</span>
                  </div>
                  <div className="space-y-4 text-xs text-slate-400">
                    <div>
                      <p className="font-bold text-slate-200 mb-0.5">Threshold Policy</p>
                      <p>Minimum withdrawal is ৳{gateways.minWithdraw || 100}.</p>
                    </div>
                    <div>
                      <p className="font-bold text-slate-200 mb-0.5">Escrow &amp; Refund Safety</p>
                      <p>If a request is rejected by admin, funds are refunded immediately to your Earnings Wallet.</p>
                    </div>
                    <div>
                      <p className="font-bold text-slate-200 mb-0.5">Reference ID Tracking</p>
                      <p>Every approved payout includes a verifiable TrxID in your audit log.</p>
                    </div>
                  </div>
                </div>
              </div>

              <div className="bg-slate-900 border border-slate-800 p-6 rounded-2xl shadow-xl space-y-4">
                <h3 className="text-lg font-semibold text-slate-200">Withdrawal Audit Log</h3>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs text-slate-300">
                    <thead>
                      <tr className="border-b border-slate-800 text-slate-400 uppercase tracking-wider text-[10px]">
                        <th className="py-3 px-4">SL</th>
                        <th className="py-3 px-4">Date &amp; Time</th>
                        <th className="py-3 px-4">Method</th>
                        <th className="py-3 px-4">Gross</th>
                        <th className="py-3 px-4">Net Disbursed</th>
                        <th className="py-3 px-4">Status</th>
                        <th className="py-3 px-4">Payout TrxID</th>
                        <th className="py-3 px-4">Admin Note</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/60 font-mono">
                      {orderedMyWithdrawals.length === 0 ? (
                        <tr>
                          <td colSpan="8" className="text-center py-8 text-slate-500 font-sans">
                            No withdrawal requests logged yet.
                          </td>
                        </tr>
                      ) : (
                        orderedMyWithdrawals.map(w => {
                          const label = isProcessingStatus(w.status) ? 'Processing' : w.status;
                          return (
                            <tr key={w.id} className="hover:bg-slate-950/50 transition">
                              <td className="py-3.5 px-4 text-teal-400 font-bold">#{w.serialNo}</td>
                              <td className="py-3.5 px-4 text-slate-400 font-sans whitespace-nowrap">
                                {formatRecordDateTime(w)}
                              </td>
                              <td className="py-3.5 px-4 font-sans">
                                <span className="inline-flex items-center gap-1.5">
                                  {renderProviderLogo(w.method, "w-4 h-4")}
                                  <span>{w.method}</span>
                                </span>
                              </td>
                              <td className="py-3.5 px-4 text-white font-bold">৳{Number(w.amount).toFixed(2)}</td>
                              <td className="py-3.5 px-4 text-cyan-400 font-bold">৳{Number(w.amount).toFixed(2)}</td>
                              <td className="py-3.5 px-4 font-sans font-semibold">
                                <span
                                  className={
                                    label === 'Approved'
                                      ? 'text-emerald-400'
                                      : label === 'Rejected'
                                      ? 'text-red-400'
                                      : 'text-amber-400'
                                  }
                                >
                                  {label}
                                </span>
                              </td>
                              <td className="py-3.5 px-4 text-slate-300">{w.payoutTrxId || '—'}</td>
                              <td className="py-3.5 px-4 text-slate-400 font-sans">{w.adminNote || 'Pending review'}</td>
                            </tr>
                          );
                        })
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>

          /* ==================== REFERRAL ==================== */
          ) : activeTab === 'referral' ? (
            <div className="space-y-6 max-w-4xl mx-auto">
              <div>
                <h2 className="text-2xl md:text-3xl font-bold text-amber-400 tracking-wide">
                  Referral Program &amp; Rewards
                </h2>
                <p className="text-xs text-slate-400 mt-1">
                  Invite friends and earn ৳50 bonus plus milestone rewards when they activate their memberships.
                </p>
              </div>

              {!userData?.package ? (
                <div className="bg-slate-900 border border-amber-500/30 p-8 rounded-2xl shadow-2xl text-center space-y-4">
                  <div className="text-5xl">🔒</div>
                  <h3 className="text-xl font-bold text-slate-100">Referral Program Locked</h3>
                  <p className="text-xs text-slate-400 max-w-md mx-auto">
                    Activate any membership plan to unlock your personal referral link and milestone cash bonuses.
                  </p>
                  <button
                    onClick={() => setActiveTab('membership')}
                    className="px-6 py-3 bg-amber-600 hover:bg-amber-700 text-white text-sm font-bold rounded-xl shadow-lg"
                  >
                    Unlock Referral Now &gt;
                  </button>
                </div>
              ) : (
                <div className="bg-slate-900 border border-slate-800 p-6 rounded-2xl shadow-xl space-y-6">
                  <div>
                    <label className="text-xs text-slate-400 block mb-1 font-medium">
                      Your Unique Referral Link
                    </label>
                    <div className="flex space-x-2">
                      <input
                        type="text"
                        readOnly
                        value={`${siteOrigin}/?ref=${myReferralCodeDisplay}`}
                        className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3 text-sm text-cyan-400 font-mono"
                      />
                      <button
                        onClick={() => copyToClipboard(`${siteOrigin}/?ref=${myReferralCodeDisplay}`)}
                        className="px-5 bg-blue-600 hover:bg-blue-700 text-xs font-bold rounded-xl text-white whitespace-nowrap shadow"
                      >
                        Copy Link
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-center">
                    <div className="bg-slate-950 p-4 rounded-xl border border-slate-800">
                      <p className="text-[10px] text-slate-400 uppercase">Total Referrals</p>
                      <p className="text-2xl font-bold text-blue-400 mt-1">{myReferralCount} Users</p>
                    </div>
                    <div className="bg-slate-950 p-4 rounded-xl border border-slate-800">
                      <p className="text-[10px] text-slate-400 uppercase">Referral Earnings</p>
                      <p className="text-2xl font-bold text-emerald-400 mt-1">৳{userData?.referralEarnings || 0}</p>
                    </div>
                    <div className="bg-slate-950 p-4 rounded-xl border border-slate-800">
                      <p className="text-[10px] text-slate-400 uppercase">Your Referral Code</p>
                      <p className="text-sm font-bold text-amber-400 mt-2 font-mono">{myReferralCodeDisplay}</p>
                    </div>
                  </div>
                </div>
              )}

              <div className="bg-slate-900 border border-slate-800 p-6 rounded-2xl shadow-xl space-y-4">
                <h3 className="text-lg font-semibold text-slate-200">Milestone Rewards Structure</h3>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
                  <div className="bg-slate-950 p-4 rounded-xl border border-slate-800 space-y-1">
                    <p className="font-bold text-amber-400">10 Invites</p>
                    <p className="text-slate-300">
                      Reward: <strong className="text-emerald-400">৳500</strong> Cash Bonus
                    </p>
                  </div>
                  <div className="bg-slate-950 p-4 rounded-xl border border-slate-800 space-y-1">
                    <p className="font-bold text-amber-400">20 Invites</p>
                    <p className="text-slate-300">
                      Reward: <strong className="text-emerald-400">৳1,500</strong> Cash Bonus
                    </p>
                  </div>
                  <div className="bg-slate-950 p-4 rounded-xl border border-slate-800 space-y-1">
                    <p className="font-bold text-amber-400">50 Invites</p>
                    <p className="text-slate-300">
                      Reward: <strong className="text-emerald-400">৳3,000</strong> Cash Bonus
                    </p>
                  </div>
                </div>
              </div>
            </div>

          /* ==================== HISTORY ==================== */
          ) : activeTab === 'history' ? (
            <div className="space-y-6">
              <h2 className="text-2xl font-bold text-blue-400">Transaction History Log</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="bg-slate-900 border border-slate-800 p-6 rounded-2xl space-y-4 shadow-xl">
                  <h3 className="text-lg font-semibold text-slate-200">Deposit History</h3>
                  <div className="space-y-2 max-h-96 overflow-y-auto pr-1">
                    {orderedMyDeposits.length === 0 ? (
                      <p className="text-xs text-slate-400">No deposit history.</p>
                    ) : (
                      orderedMyDeposits.map(d => {
                        const label = isProcessingStatus(d.status) ? 'Processing' : d.status;
                        return (
                          <div
                            key={d.id}
                            className="bg-slate-950 p-3 rounded-xl border border-slate-800 flex justify-between items-center text-xs"
                          >
                            <div>
                              <p className="font-bold text-blue-400">
                                #{d.serialNo} • ৳{d.amount} ({d.method})
                              </p>
                              <p className="text-slate-400 text-[10px]">
                                TrxID: {d.trxId} • {formatRecordDateTime(d)}
                              </p>
                            </div>
                            <span
                              className={`font-semibold px-2.5 py-0.5 rounded-full text-[10px] border ${
                                label === 'Approved'
                                  ? 'bg-emerald-950 text-emerald-400 border-emerald-800'
                                  : label === 'Rejected'
                                  ? 'bg-red-950 text-red-400 border-red-800'
                                  : 'bg-amber-950 text-amber-400 border-amber-800'
                              }`}
                            >
                              {label}
                            </span>
                          </div>
                        );
                      })
                    )}
                  </div>
                </div>

                <div className="bg-slate-900 border border-slate-800 p-6 rounded-2xl space-y-4 shadow-xl">
                  <h3 className="text-lg font-semibold text-slate-200">Withdrawal History</h3>
                  <div className="space-y-2 max-h-96 overflow-y-auto pr-1">
                    {orderedMyWithdrawals.length === 0 ? (
                      <p className="text-xs text-slate-400">No withdrawal history.</p>
                    ) : (
                      orderedMyWithdrawals.map(w => {
                        const label = isProcessingStatus(w.status) ? 'Processing' : w.status;
                        return (
                          <div
                            key={w.id}
                            className="bg-slate-950 p-3 rounded-xl border border-slate-800 flex justify-between items-center text-xs"
                          >
                            <div>
                              <p className="font-bold text-emerald-400">
                                #{w.serialNo} • ৳{w.amount} ({w.method})
                              </p>
                              <p className="text-slate-400 text-[10px]">
                                Acc: {w.account} • {formatRecordDateTime(w)}
                              </p>
                            </div>
                            <span
                              className={`font-semibold px-2.5 py-0.5 rounded-full text-[10px] border ${
                                label === 'Approved'
                                  ? 'bg-emerald-950 text-emerald-400 border-emerald-800'
                                  : label === 'Rejected'
                                  ? 'bg-red-950 text-red-400 border-red-800'
                                  : 'bg-amber-950 text-amber-400 border-amber-800'
                              }`}
                            >
                              {label}
                            </span>
                          </div>
                        );
                      })
                    )}
                  </div>
                </div>
              </div>
            </div>

          /* ==================== PROFILE ==================== */
          ) : activeTab === 'profile' ? (
            <div className="space-y-6 max-w-xl mx-auto">
              <h2 className="text-2xl font-bold text-blue-400 flex items-center space-x-2">
                <span>👤</span>
                <span>User Profile Settings</span>
              </h2>
              <div className="bg-slate-900 border border-slate-800 p-6 rounded-2xl space-y-5 shadow-xl">
                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    if (!user) return;
                    try {
                      await updateDoc(doc(db, "users", user.uid), { name: profileName.trim() });
                      setUserData(prev => ({ ...prev, name: profileName.trim() }));
                      showToast("Profile name updated successfully!", "success");
                    } catch (err) {
                      showToast("Error: " + err.message, "error");
                    }
                  }}
                  className="space-y-4"
                >
                  <div>
                    <label className="text-xs text-slate-400">Full Name (Editable)</label>
                    <input
                      type="text"
                      required
                      value={profileName}
                      onChange={(e) => setProfileName(e.target.value)}
                      className="w-full mt-1 bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-sm text-white"
                    />
                  </div>
                  <div>
                    <label className="text-xs text-slate-400">Email Address (Locked)</label>
                    <input
                      type="email"
                      disabled
                      value={user?.email || ''}
                      className="w-full mt-1 bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-sm text-slate-500 cursor-not-allowed"
                    />
                  </div>
                  <div>
                    <label className="text-xs text-slate-400">Mobile Number (Locked)</label>
                    <input
                      type="text"
                      disabled
                      value={userData?.phone || 'N/A'}
                      className="w-full mt-1 bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-sm text-slate-500 cursor-not-allowed"
                    />
                  </div>
                  <div>
                    <label className="text-xs text-slate-400">Unique Referral Code</label>
                    <input
                      type="text"
                      disabled
                      value={myReferralCodeDisplay}
                      className="w-full mt-1 bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-sm text-cyan-400 font-mono cursor-not-allowed"
                    />
                  </div>
                  <div>
                    <label className="text-xs text-slate-400">Active Membership Package</label>
                    <input
                      type="text"
                      disabled
                      value={userData?.package || 'No Active Package'}
                      className="w-full mt-1 bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-sm text-amber-400 font-bold cursor-not-allowed"
                    />
                  </div>
                  <button
                    type="submit"
                    className="w-full py-3 bg-blue-600 hover:bg-blue-700 rounded-xl font-bold text-white text-sm shadow-lg"
                  >
                    Save Profile Name
                  </button>
                </form>

                <div className="pt-4 border-t border-slate-800">
                  <button
                    onClick={handleLogout}
                    className="w-full py-3 bg-red-600 hover:bg-red-700 rounded-xl font-bold text-white text-sm shadow-lg"
                  >
                    🚪 Logout Account
                  </button>
                </div>
              </div>
            </div>

          /* ==================== SUPPORT ==================== */
          ) : activeTab === 'support' ? (
            <div className="space-y-6 max-w-xl mx-auto">
              <h2 className="text-2xl font-bold text-blue-400 flex items-center space-x-2">
                <span>🎧</span>
                <span>Customer Support</span>
              </h2>
              <div className="bg-slate-900 border border-slate-800 p-6 rounded-2xl shadow-xl space-y-4 text-center">
                <div className="text-4xl">💬</div>
                <h3 className="text-lg font-bold text-slate-100">Need Help with Deposit or Task?</h3>
                <p className="text-xs text-slate-400">
                  Our support team is available 24/7 to help you out with any payment or account issues.
                </p>
                <a
                  href="https://t.me/Yours_support_admin"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex w-full py-3 bg-sky-600 hover:bg-sky-700 rounded-xl font-bold text-white text-sm shadow-lg items-center justify-center space-x-2"
                >
                  <span>✈️</span>
                  <span>Join Telegram Support (t.me/Yours_support_admin)</span>
                </a>
              </div>
            </div>
          ) : null}
        </main>
      </div>

      {/* Footer */}
      <footer className="bg-slate-900 border-t border-slate-800 py-4 px-4 md:px-8 mt-12 text-xs text-slate-400 w-full">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row justify-between items-center gap-4 w-full">
          <div className="flex flex-wrap items-center gap-2 md:gap-4 text-center md:text-left justify-center md:justify-start">
            <span className="inline-flex items-center gap-1.5 font-bold text-blue-400 text-sm">
              {branding.siteIcon && (
                <img src={branding.siteIcon} alt={branding.siteName} className="w-5 h-5 rounded object-contain" />
              )}
              <span>{branding.siteName || t[lang].brand}</span>
            </span>
            <span className="hidden sm:inline">•</span>
            <span>{branding.footerText || 'Task-Based Earning Platform'}</span>
            <span className="hidden sm:inline">•</span>
            <span className="flex items-center space-x-1 text-emerald-400">
              <span>🛡️</span>
              <span>Personal Deposit Verification</span>
            </span>
          </div>

          <div className="flex items-center space-x-4">
            <a
              href="https://t.me/Yours_support_admin"
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center space-x-1.5 bg-sky-600 hover:bg-sky-700 text-white px-3 py-1.5 rounded-lg font-semibold text-xs shadow transition"
            >
              <span>✈️</span>
              <span>Telegram Support</span>
            </a>
            <span className="text-slate-500">© {new Date().getFullYear()} {branding.siteName || t[lang].brand}</span>
          </div>
        </div>
      </footer>

      {/* Payment Screenshot Lightbox Modal */}
      {previewScreenshotModal && (
        <div
          className="fixed inset-0 bg-black/85 backdrop-blur-sm flex items-center justify-center z-[80] p-4"
          onClick={() => setPreviewScreenshotModal(null)}
        >
          <div
            className="bg-slate-900 border border-slate-700 rounded-2xl max-w-xl w-full p-5 space-y-4 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="text-sm md:text-base font-bold text-white">{previewScreenshotModal.title}</h3>
                {previewScreenshotModal.subtitle && (
                  <p className="text-xs text-slate-400 mt-0.5">{previewScreenshotModal.subtitle}</p>
                )}
              </div>
              <button
                type="button"
                onClick={() => setPreviewScreenshotModal(null)}
                className="px-2.5 py-1 bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-300 rounded-lg"
              >
                ✕ Close
              </button>
            </div>
            <div className="bg-slate-950 border border-slate-800 rounded-xl p-2 flex items-center justify-center max-h-[70vh] overflow-auto">
              <img
                src={previewScreenshotModal.src}
                alt="Payment Screenshot"
                className="max-w-full max-h-[62vh] object-contain rounded-lg"
              />
            </div>
          </div>
        </div>
      )}

      {/* Task Countdown Modal */}
      {selectedTask && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-slate-900 border border-slate-800 p-6 rounded-2xl max-w-md w-full text-center space-y-4 shadow-2xl">
            <span className="inline-block text-[10px] px-2.5 py-0.5 rounded-full bg-indigo-950 text-indigo-300 border border-indigo-800 font-bold">
              {selectedTask.platform || 'Task'}
            </span>
            <h3 className="text-lg font-bold text-slate-100">
              {lang === 'bn' && selectedTask.titleBn ? selectedTask.titleBn : selectedTask.title}
            </h3>
            <p className="text-xs text-slate-400">{selectedTask.instructions}</p>
            <a
              href={selectedTask.link}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-block text-xs text-blue-400 underline hover:text-blue-300"
            >
              Open Task Link ↗
            </a>
            <div className="text-4xl font-mono text-blue-400 font-bold py-4 bg-slate-950 rounded-xl border border-slate-800">
              00:{timer < 10 ? `0${timer}` : timer}
            </div>

            {selectedTask.verificationMode === 'proof' && (
              <div className="text-left">
                <label className="text-[11px] text-slate-400 block mb-1">
                  {selectedTask.proofLabel || 'Enter verification proof'} *
                </label>
                <input
                  type="text"
                  value={taskProofInput}
                  onChange={(e) => setTaskProofInput(e.target.value)}
                  placeholder="Type your username or proof..."
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl p-2.5 text-xs text-white"
                />
              </div>
            )}

            {taskCompletedMsg ? (
              <button
                onClick={handleCollectTaskReward}
                className="w-full py-3 bg-emerald-600 hover:bg-emerald-700 rounded-xl font-bold text-white shadow-lg"
              >
                Collect Reward (৳{selectedTask.reward})
              </button>
            ) : (
              <p className="text-xs text-slate-400 animate-pulse">
                Please wait while the countdown timer finishes...
              </p>
            )}

            <button
              onClick={() => {
                setTimerActive(false);
                setSelectedTask(null);
              }}
              className="text-xs text-slate-500 hover:text-slate-300 underline pt-1"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {/* Auth Modal */}
      {showAuthModal && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-slate-900 border border-slate-800 p-6 rounded-2xl max-w-md w-full space-y-4 shadow-2xl">
            <h3 className="text-xl font-bold text-slate-100">
              {authMode === 'login' ? `Sign In to ${branding.siteName || 'KODA Task'}` : 'Create New Account'}
            </h3>
            {authError && <p className="text-xs text-red-400">{authError}</p>}

            <form onSubmit={authMode === 'login' ? handleLogin : handleSignup} className="space-y-4">
              {authMode === 'signup' && (
                <>
                  <div>
                    <label className="text-xs text-slate-400">Full Name</label>
                    <input
                      type="text"
                      required
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      className="w-full mt-1 bg-slate-950 border border-slate-800 rounded-lg p-2.5 text-sm text-white"
                    />
                  </div>
                  <div>
                    <label className="text-xs text-slate-400">Mobile Number (Unchangeable after signup)</label>
                    <input
                      type="text"
                      required
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      className="w-full mt-1 bg-slate-950 border border-slate-800 rounded-lg p-2.5 text-sm text-white"
                    />
                  </div>
                  <div>
                    <label className="text-xs text-slate-400">Referral Code (Optional)</label>
                    <input
                      type="text"
                      placeholder={`e.g. ${adminSpecRefPlaceholder}`}
                      value={signupReferralCode}
                      onChange={(e) => setSignupReferralCode(e.target.value)}
                      className="w-full mt-1 bg-slate-950 border border-slate-800 rounded-lg p-2.5 text-sm text-cyan-400 font-mono"
                    />
                  </div>
                </>
              )}
              <div>
                <label className="text-xs text-slate-400">Email Address</label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full mt-1 bg-slate-950 border border-slate-800 rounded-lg p-2.5 text-sm text-white"
                />
              </div>
              <div>
                <label className="text-xs text-slate-400">Password</label>
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full mt-1 bg-slate-950 border border-slate-800 rounded-lg p-2.5 text-sm text-white"
                />
              </div>

              <button
                type="submit"
                className="w-full py-3 bg-blue-600 hover:bg-blue-700 rounded-xl font-bold text-white shadow-lg"
              >
                {authMode === 'login' ? 'Sign In' : 'Register Account'}
              </button>
            </form>

            <div className="text-center text-xs text-slate-400">
              {authMode === 'login' ? (
                <p>
                  Don&apos;t have an account?{' '}
                  <button onClick={() => setAuthMode('signup')} className="text-blue-400 underline">
                    Sign Up
                  </button>
                </p>
              ) : (
                <p>
                  Already have an account?{' '}
                  <button onClick={() => setAuthMode('login')} className="text-blue-400 underline">
                    Sign In
                  </button>
                </p>
              )}
            </div>

            <button
              onClick={() => setShowAuthModal(false)}
              className="w-full text-center text-xs text-slate-500 hover:text-slate-300"
            >
              Close
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

// Editable Admin Package Card (Daily Task Limit, Price, Potential, Validity)
function PackageAdminCard({ pkg, onSave, onDelete }) {
  const [price, setPrice] = useState(pkg.price);
  const [dailyTasks, setDailyTasks] = useState(pkg.dailyTasks);
  const [dailyPotential, setDailyPotential] = useState(pkg.dailyPotential);
  const [validity, setValidity] = useState(pkg.validity);

  useEffect(() => {
    setPrice(pkg.price);
    setDailyTasks(pkg.dailyTasks);
    setDailyPotential(pkg.dailyPotential);
    setValidity(pkg.validity);
  }, [pkg]);

  return (
    <div className="bg-slate-950 p-4 rounded-xl border border-slate-800 space-y-3">
      <div className="flex items-center justify-between">
        <h4 className="font-bold text-amber-400 text-sm">{pkg.name}</h4>
        <button
          type="button"
          onClick={() => onDelete(pkg.id)}
          className="px-2.5 py-1 bg-red-950 hover:bg-red-600 text-red-300 hover:text-white border border-red-800 text-[11px] font-semibold rounded-lg"
        >
          Delete
        </button>
      </div>
      <div className="grid grid-cols-2 gap-2.5">
        <div>
          <label className="text-[10px] text-slate-400 uppercase">Daily Task Limit</label>
          <input
            type="number"
            min="1"
            value={dailyTasks}
            onChange={(e) => setDailyTasks(e.target.value)}
            className="w-full mt-1 bg-slate-900 border border-amber-700/60 rounded-lg p-2 text-xs text-amber-300 font-bold"
          />
        </div>
        <div>
          <label className="text-[10px] text-slate-400 uppercase">Price (৳)</label>
          <input
            type="number"
            value={price}
            onChange={(e) => setPrice(e.target.value)}
            className="w-full mt-1 bg-slate-900 border border-slate-700 rounded-lg p-2 text-xs text-white"
          />
        </div>
        <div>
          <label className="text-[10px] text-slate-400 uppercase">Daily Potential (৳)</label>
          <input
            type="number"
            value={dailyPotential}
            onChange={(e) => setDailyPotential(e.target.value)}
            className="w-full mt-1 bg-slate-900 border border-slate-700 rounded-lg p-2 text-xs text-emerald-400"
          />
        </div>
        <div>
          <label className="text-[10px] text-slate-400 uppercase">Validity</label>
          <input
            type="text"
            value={validity}
            onChange={(e) => setValidity(e.target.value)}
            className="w-full mt-1 bg-slate-900 border border-slate-700 rounded-lg p-2 text-xs text-white"
          />
        </div>
      </div>
      <button
        type="button"
        onClick={() =>
          onSave({
            ...pkg,
            price: Number(price) || 0,
            dailyTasks: Math.max(1, Number(dailyTasks) || 1),
            dailyPotential: Number(dailyPotential) || 0,
            validity: validity || '30 Days'
          })
        }
        className="w-full py-2 bg-indigo-600 hover:bg-indigo-700 text-xs font-bold rounded-lg text-white"
      >
        Save {pkg.name} Limits
      </button>
    </div>
  );
}

// Editable Admin User Row
function UserAdminRow({ usr, folder, onMoveFolder, onUpdate, onToggleBan }) {
  const [depWallet, setDepWallet] = useState(usr.depositWallet || 0);
  const [earnWallet, setEarnWallet] = useState(usr.earningsWallet || 0);

  useEffect(() => {
    setDepWallet(usr.depositWallet || 0);
    setEarnWallet(usr.earningsWallet || 0);
  }, [usr.depositWallet, usr.earningsWallet]);

  return (
    <div className="bg-slate-950 p-4 rounded-xl border border-slate-800 space-y-3">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2">
        <div>
          <p className="text-sm font-medium text-slate-200">
            {usr.name || 'No Name'} ({usr.email})
          </p>
          <p className="text-xs text-slate-400">
            Phone: {usr.phone || 'N/A'} | Ref Code:{' '}
            <span className="text-cyan-400 font-mono">{usr.referralCode || 'N/A'}</span> | Referred By:{' '}
            <span className="text-indigo-400">{usr.referredBy || 'None'}</span>
          </p>
          <p className="text-xs text-slate-400">
            Package: <span className="text-amber-400">{usr.package || 'None'}</span> | Status:{' '}
            <span className={usr.status === 'Banned' ? 'text-red-400' : 'text-emerald-400'}>
              {usr.status || 'Active'}
            </span>
          </p>
        </div>
        <div className="flex items-center gap-2">
          {onMoveFolder && (
            <button
              type="button"
              onClick={onMoveFolder}
              className="px-3 py-1.5 text-xs font-semibold rounded-lg text-slate-200 bg-slate-800 hover:bg-slate-700 border border-slate-700"
            >
              {folder === 'old' ? '🆕 Move to New' : '📁 Move to Old'}
            </button>
          )}
          {usr.email?.toLowerCase() !== ADMIN_EMAIL.toLowerCase() && (
            <button
              onClick={onToggleBan}
              className={`px-3 py-1.5 text-xs font-semibold rounded-lg text-white ${
                usr.status === 'Banned' ? 'bg-emerald-600 hover:bg-emerald-700' : 'bg-red-600 hover:bg-red-700'
              }`}
            >
              {usr.status === 'Banned' ? 'Unban User' : 'Ban User'}
            </button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end pt-3 border-t border-slate-800">
        <div>
          <label className="text-[10px] text-slate-400 uppercase tracking-wider">Deposit Wallet (৳)</label>
          <input
            type="number"
            value={depWallet}
            onChange={(e) => setDepWallet(e.target.value)}
            className="w-full mt-1 bg-slate-900 border border-slate-700 rounded-lg p-2 text-xs text-white"
          />
        </div>
        <div>
          <label className="text-[10px] text-slate-400 uppercase tracking-wider">Earnings Wallet (৳)</label>
          <input
            type="number"
            value={earnWallet}
            onChange={(e) => setEarnWallet(e.target.value)}
            className="w-full mt-1 bg-slate-900 border border-slate-700 rounded-lg p-2 text-xs text-white"
          />
        </div>
        <button
          onClick={() => onUpdate(Number(depWallet), Number(earnWallet))}
          className="w-full py-2 bg-indigo-600 hover:bg-indigo-700 text-xs font-bold rounded-lg text-white shadow"
        >
          Update Balances
        </button>
      </div>
    </div>
  );
}