import React, { useState, useEffect, useRef } from 'react';
import { initializeApp } from 'firebase/app';
import {
  getAuth,
  signInWithCustomToken,
  onAuthStateChanged,
  signOut
} from 'firebase/auth';
import AuthScreen from './AuthScreen.jsx';
import SplashScreen from './SplashScreen.jsx';
import BrandingEditor from './BrandingEditor.jsx';
import ResetPanel from './ResetPanel.jsx';
import TaskManager from './TaskManager.jsx';
import {
  loadCachedBranding,
  cacheBranding,
  mergeBranding,
  compressImageFile
} from './branding.js';
import {
  getFirestore,
  doc,
  setDoc,
  updateDoc,
  deleteDoc,
  collection,
  onSnapshot,
  getDoc,
  getDocs,
  writeBatch,
  query,
  where
} from 'firebase/firestore';

const env = import.meta.env;
const firebaseConfig =
  typeof __firebase_config !== 'undefined'
    ? JSON.parse(__firebase_config)
    : {
        apiKey: env.VITE_FIREBASE_API_KEY || 'AIzaSyCbzkhBZkwfyQunRgkiiIHLmoMzzno3lRU',
        authDomain:
          env.VITE_FIREBASE_AUTH_DOMAIN || 'koda-task-bd-43172.firebaseapp.com',
        projectId: env.VITE_FIREBASE_PROJECT_ID || 'koda-task-bd-43172',
        storageBucket:
          env.VITE_FIREBASE_STORAGE_BUCKET ||
          'koda-task-bd-43172.firebasestorage.app',
        messagingSenderId:
          env.VITE_FIREBASE_MESSAGING_SENDER_ID || '17624227098',
        appId:
          env.VITE_FIREBASE_APP_ID || '1:17624227098:web:3cab9bd3789f286bd520a3'
      };
const firebaseReady = Boolean(firebaseConfig.apiKey);
const app = initializeApp(
  firebaseReady
    ? firebaseConfig
    : { apiKey: 'missing', projectId: 'missing', appId: 'missing' }
);
const auth = getAuth(app);
const db = getFirestore(app);
const appId =
  typeof __app_id !== 'undefined'
    ? __app_id
    : env.VITE_APP_ID || 'koda-task-app';

// Admin Gmail(s). Vercel env VITE_ADMIN_EMAILS (comma separated) diye override kora jay.
// firestore.rules er isAdmin() te o ekhoni email ta boshate hobe.
const ADMIN_EMAILS = (env.VITE_ADMIN_EMAILS || 'admin@gmail.com')
  .split(',')
  .map((e) => e.trim().toLowerCase())
  .filter(Boolean);

const INITIAL_PACKAGES = [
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
      '৳100 Daily Cap Potential',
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
      '৳450 Daily Cap Potential',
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
      '৳950 Daily Cap Potential',
      'Extended 45 Days Validity',
      'VIP Fast Cashouts',
      'Exclusive High-Reward AI tasks'
    ]
  },
  {
    id: 'p4',
    name: 'Master Elite',
    price: 5000,
    validity: '60 Days',
    dailyTasks: 30,
    dailyPotential: 1700,
    desc: 'Ultimate membership with maximum daily task limits and highest rewards.',
    features: [
      '30 Daily High-Reward Tasks',
      '৳1700 Daily Cap Potential',
      '60 Days Long Validity',
      'Instant Automated Cashouts',
      'Personal Account Manager'
    ]
  },
  {
    id: 'p5',
    name: 'VIP Master Elite',
    price: 10500,
    validity: '90 Days',
    dailyTasks: 50,
    dailyPotential: 3500,
    desc: 'Top-tier executive membership with maximum daily tasks, highest earning cap, and VIP priority.',
    features: [
      '50 Daily High-Reward Tasks',
      '৳3500 Daily Cap Potential',
      '90 Days Extended Validity',
      'Instant Priority Cashouts',
      'Dedicated VIP Account Manager'
    ]
  }
];

const INITIAL_TASKS = [
  {
    id: '1',
    title: 'Audit Cloud Telemetry Feed',
    category: 'Node Audit',
    desc: 'Review daily network node availability and confirm status.',
    reward: 15,
    timerSec: 8,
    link: 'https://example.com/telemetry',
    linkLabel: 'Visit Link'
  },
  {
    id: '2',
    title: 'Verify Institutional Partner Portal',
    category: 'Portal Visit',
    desc: 'Visit official partner page and stay for the countdown timer.',
    reward: 10,
    timerSec: 6,
    link: 'https://taskfinity.app',
    linkLabel: 'Open Task Link'
  },
  {
    id: '3',
    title: 'Digital Commerce Survey Check',
    category: 'Commerce Check',
    desc: 'Inspect featured merchant listing and complete verification.',
    reward: 12,
    timerSec: 8,
    link: 'https://facebook.com',
    linkLabel: 'Open Task Link'
  },
  {
    id: '4',
    title: 'Fintech Security Banner Review',
    category: 'Compliance',
    desc: 'Verify compliance notice display and confirm completion.',
    reward: 13,
    timerSec: 10,
    link: 'https://example.com/compliance',
    linkLabel: 'Open Task Link'
  },
  {
    id: '5',
    title: 'VIP Liquidity Node Ping',
    category: 'VIP Verification',
    desc: 'Execute priority daily verification check for high-tier members.',
    reward: 25,
    timerSec: 10,
    link: 'https://example.com/vip-node',
    linkLabel: 'Open Task Link'
  }
];

export default function App() {
  const [fbUser, setFbUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [syncError, setSyncError] = useState('');
  const [dbReady, setDbReady] = useState(false);
  const pendingProfileRef = useRef(null);
  const [branding, setBranding] = useState(() => loadCachedBranding());
  const [brandingReady, setBrandingReady] = useState(false);
  const [minDone, setMinDone] = useState(false);
  const siteLogo = branding.logo || '';
  const isAdmin = Boolean(
    fbUser?.email && ADMIN_EMAILS.includes(fbUser.email.toLowerCase())
  );
  const [roleState, setRoleState] = useState('user');
  // Non-admin kokhono 'admin' role pabe na
  const role = isAdmin ? roleState : 'user';
  const setRole = (r) => setRoleState(isAdmin ? r : 'user');
  const [lang, setLang] = useState('en');
  const [activeTab, setActiveTab] = useState('dashboard');
  const [adminSubTab, setAdminSubTab] = useState('overview');
  const [financeSubTab, setFinanceSubTab] = useState('deposits');

  const [adminUsers, setAdminUsers] = useState([]);
  const [ownUser, setOwnUser] = useState(null);
  const [teamUsers, setTeamUsers] = useState([]);
  const currentUserId = fbUser?.uid || '';
  const users = isAdmin
    ? adminUsers
    : [ownUser, ...teamUsers].filter(Boolean);
  const setUsers = (fn) => {
    if (isAdmin) {
      setAdminUsers(fn);
    } else {
      const next = typeof fn === 'function' ? fn(users) : fn;
      setOwnUser(next.find((u) => u.id === currentUserId) || null);
    }
  };
  const [packages, setPackages] = useState(INITIAL_PACKAGES);
  const [tasks, setTasks] = useState(INITIAL_TASKS);
  const [allDeposits, setAllDeposits] = useState([]);
  const [allWithdrawals, setAllWithdrawals] = useState([]);

  const [gateways, setGateways] = useState({
    bkash: '01711223344',
    nagad: '01822334455',
    rocket: '01933445566',
    binance: '294810375',
    minWithdraw: 200,
    specialReferral: 'KODA777',
    siteLogo: '',
    bkashIcon: '',
    nagadIcon: '',
    rocketIcon: ''
  });

  const [toast, setToast] = useState(null);
  const [nowTs, setNowTs] = useState(Date.now());
  const confettiCanvasRef = useRef(null);
  const particlesRef = useRef([]);
  const animFrameRef = useRef(null);

  const [runningTaskId, setRunningTaskId] = useState(null);
  const [runningTimeLeft, setRunningTimeLeft] = useState(0);
  const [readyToClaimIds, setReadyToClaimIds] = useState({});
  const [activeTaskModalId, setActiveTaskModalId] = useState(null);
  const [claimedModalTask, setClaimedModalTask] = useState(null);

  const [depositMethod, setDepositMethod] = useState('bKash');
  const [depositAmount, setDepositAmount] = useState('');
  const [depositTrxId, setDepositTrxId] = useState('');
  const [senderPhone, setSenderPhone] = useState('');
  const [targetTier, setTargetTier] = useState('Direct Balance');
  const [depositScreenshot, setDepositScreenshot] = useState(null);
  const [depositScreenshotName, setDepositScreenshotName] = useState('');
  const [depositScreenshotError, setDepositScreenshotError] = useState(false);

  const [withdrawMethod, setWithdrawMethod] = useState('bKash');
  const [withdrawAmount, setWithdrawAmount] = useState('');
  const [withdrawAccount, setWithdrawAccount] = useState('');

  const [refFilter, setRefFilter] = useState('all');
  const [claimedRefMilestones, setClaimedRefMilestones] = useState({});
  const [userSearchQuery, setUserSearchQuery] = useState('');
  const [banReasonDrafts, setBanReasonDrafts] = useState({});
  const [previewScreenshot, setPreviewScreenshot] = useState(null);

  const [newPkgName, setNewPkgName] = useState('');
  const [newPkgPrice, setNewPkgPrice] = useState('');
  const [newPkgValidity, setNewPkgValidity] = useState('');
  const [newPkgTasks, setNewPkgTasks] = useState('');
  const [newPkgPotential, setNewPkgPotential] = useState('');

  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [newTaskCategory, setNewTaskCategory] = useState('');
  const [newTaskDesc, setNewTaskDesc] = useState('');
  const [newTaskReward, setNewTaskReward] = useState('');
  const [newTaskTimer, setNewTaskTimer] = useState('8');
  const [newTaskLink, setNewTaskLink] = useState('');

  const userData = users.find((u) => u.id === currentUserId) || {};
  const [profileName, setProfileName] = useState(userData?.name || '');

  useEffect(() => {
    if (userData?.name) {
      setProfileName(userData.name);
    }
  }, [userData?.name]);

  const t = {
    en: {
      brand: 'KODA Task',
      subBrand: 'Membership-Based Task Platform',
      dashboard: 'Dashboard',
      tasks: 'Tasks',
      membership: 'Memberships',
      deposit: 'Deposit',
      withdraw: 'Withdraw',
      referral: 'Referral',
      history: 'History',
      adminPanel: 'Admin Panel',
      depositWallet: 'Deposit Wallet',
      earningsWallet: 'Main / Earnings Wallet',
      activePackage: 'Active Membership',
      noPackage: 'No Active Plan'
    },
    bn: {
      brand: 'KODA Task',
      subBrand: 'মেম্বারশিপ-ভিত্তিক টাস্ক প্ল্যাটফর্ম',
      dashboard: 'ড্যাশবোর্ড',
      tasks: 'টাস্ক',
      membership: 'মেম্বারশিপ',
      deposit: 'ডিপোজিট',
      withdraw: 'উইথড্র',
      referral: 'রেফারেল',
      history: 'হিস্ট্রি',
      adminPanel: 'অ্যাডমিন প্যানেল',
      depositWallet: 'ডিপোজিট ওয়ালেট',
      earningsWallet: 'মেইন / আর্নিংস ওয়ালেট',
      activePackage: 'অ্যাক্টিভ মেম্বারশিপ',
      noPackage: 'কোনো প্ল্যান নেই'
    }
  };

  // Firebase Auth: real account login (email/password + Google). No anonymous/demo login.
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setFbUser(user);
      setAuthLoading(false);
    });
    if (typeof __initial_auth_token !== 'undefined' && __initial_auth_token) {
      signInWithCustomToken(auth, __initial_auth_token).catch(() => {});
    }
    return () => unsubscribe();
  }, []);

  // Profile document toiri (register / prothom login). Duplicate call hole same promise ferot dey.
  const creatingRef = useRef({});
  const ensureUserDoc = async (user, profile = {}) => {
    if (creatingRef.current[user.uid]) return creatingRef.current[user.uid];
    const job = (async () => {
      const ref = doc(db, 'artifacts', appId, 'public', 'data', 'users', user.uid);
      const snap = await getDoc(ref);
      if (snap.exists()) return;
      const name =
        profile.name || user.displayName || (user.email || 'User').split('@')[0];
      const base = name.split(' ')[0].replace(/[^A-Za-z0-9]/g, '') || 'User';
      const newUser = {
        id: user.uid,
        uid: user.uid,
        name,
        email: user.email || '',
        phone: profile.phone || '',
        referralCode: `${base}-${Math.floor(1000 + Math.random() * 9000)}`,
        referredBy: profile.referredBy || '',
        depositWallet: 0,
        earningsWallet: 0,
        referralEarnings: 0,
        package: '',
        status: 'Active',
        completedTasks: {},
        createdAtMs: Date.now()
      };
      await setDoc(ref, newUser);
      setOwnUser(newUser);
      pendingProfileRef.current = null;
    })();
    creatingRef.current[user.uid] = job;
    try {
      await job;
    } finally {
      delete creatingRef.current[user.uid];
    }
  };

  useEffect(() => {
    if (!fbUser) return;
    ensureUserDoc(fbUser, pendingProfileRef.current || {}).catch((err) => {
      console.error('Create profile error:', err);
      setSyncError(err?.code || err?.message || 'profile error');
    });
  }, [fbUser?.uid]);

  // Firestore real-time listeners (admin sob dekhe, user shudhu nijer data)
  useEffect(() => {
    if (!fbUser) return;
    setSyncError('');

    const baseCol = (name) =>
      collection(db, 'artifacts', appId, 'public', 'data', name);
    const settingsDocRef = doc(
      db,
      'artifacts',
      appId,
      'public',
      'data',
      'settings',
      'gateways'
    );
    const onErr = (label) => (err) => {
      console.error(`${label} sync error:`, err);
      setSyncError(`${label}: ${err?.code || err?.message}`);
    };
    const unsubs = [];

    if (isAdmin) {
      unsubs.push(
        onSnapshot(
          baseCol('users'),
          (snap) => {
            setAdminUsers(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
            setDbReady(true);
          },
          onErr('users')
        )
      );
      unsubs.push(
        onSnapshot(
          baseCol('deposits'),
          (snap) =>
            setAllDeposits(snap.docs.map((d) => ({ id: d.id, ...d.data() }))),
          onErr('deposits')
        )
      );
      unsubs.push(
        onSnapshot(
          baseCol('withdrawals'),
          (snap) =>
            setAllWithdrawals(snap.docs.map((d) => ({ id: d.id, ...d.data() }))),
          onErr('withdrawals')
        )
      );
    } else {
      unsubs.push(
        onSnapshot(
          doc(baseCol('users'), fbUser.uid),
          (snap) => {
            setOwnUser(snap.exists() ? { id: snap.id, ...snap.data() } : null);
            setDbReady(true);
          },
          onErr('profile')
        )
      );
      unsubs.push(
        onSnapshot(
          query(baseCol('deposits'), where('uid', '==', fbUser.uid)),
          (snap) =>
            setAllDeposits(snap.docs.map((d) => ({ id: d.id, ...d.data() }))),
          onErr('deposits')
        )
      );
      unsubs.push(
        onSnapshot(
          query(baseCol('withdrawals'), where('uid', '==', fbUser.uid)),
          (snap) =>
            setAllWithdrawals(snap.docs.map((d) => ({ id: d.id, ...d.data() }))),
          onErr('withdrawals')
        )
      );
    }

    // Default packages/tasks shudhu ekbar (admin) seed hoy. Pore delete korle abar ashe na.
    const initRef = (name) =>
      doc(db, 'artifacts', appId, 'public', 'data', 'settings', `init_${name}`);
    const handleEmpty = async (name, defaults, setter) => {
      try {
        const init = await getDoc(initRef(name));
        if (init.exists()) {
          setter([]);
        } else if (isAdmin) {
          await setDoc(initRef(name), { at: Date.now() });
          defaults.forEach((item) => {
            setDoc(doc(baseCol(name), item.id), item).catch(() => {});
          });
        }
      } catch (e) {
        /* ignore */
      }
    };

    unsubs.push(
      onSnapshot(
        baseCol('packages'),
        (snap) => {
          if (snap.empty) {
            handleEmpty('packages', INITIAL_PACKAGES, setPackages);
          } else {
            const list = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
            list.sort((a, b) => Number(a.price || 0) - Number(b.price || 0));
            setPackages(list);
          }
        },
        onErr('packages')
      )
    );

    unsubs.push(
      onSnapshot(
        baseCol('tasks'),
        (snap) => {
          if (snap.empty) {
            handleEmpty('tasks', INITIAL_TASKS, setTasks);
          } else {
            const list = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
            list.sort(
              (a, b) =>
                (a.createdAtMs || Number(a.id) || 0) - (b.createdAtMs || Number(b.id) || 0)
            );
            setTasks(list);
          }
        },
        onErr('tasks')
      )
    );

    unsubs.push(
      onSnapshot(
        settingsDocRef,
        (snap) => {
          if (snap.exists()) {
            setGateways((prev) => ({ ...prev, ...snap.data() }));
          } else if (isAdmin) {
            setDoc(settingsDocRef, gateways).catch(() => {});
          }
        },
        onErr('settings')
      )
    );

    return () => unsubs.forEach((u) => u());
  }, [fbUser?.uid, isAdmin]);

  // Referral team (non-admin): jara amar code diye join korechhe
  useEffect(() => {
    if (!fbUser || isAdmin || !ownUser?.referralCode) return;
    const unsub = onSnapshot(
      query(
        collection(db, 'artifacts', appId, 'public', 'data', 'users'),
        where('referredBy', '==', ownUser.referralCode)
      ),
      (snap) => setTeamUsers(snap.docs.map((d) => ({ id: d.id, ...d.data() }))),
      (err) => console.error('Team sync error:', err)
    );
    return () => unsub();
  }, [fbUser?.uid, isAdmin, ownUser?.referralCode]);

  // Branding (logo, loading screen, login portal): login chhara-i public read hoy
  useEffect(() => {
    const ref = doc(db, 'artifacts', appId, 'public', 'data', 'settings', 'branding');
    const safety = setTimeout(() => setBrandingReady(true), 3000);
    const unsub = onSnapshot(
      ref,
      (snap) => {
        if (snap.exists()) {
          const merged = mergeBranding(snap.data());
          setBranding(merged);
          cacheBranding(merged);
        }
        setBrandingReady(true);
      },
      (err) => {
        console.error('Branding sync error:', err);
        setBrandingReady(true);
      }
    );
    return () => {
      clearTimeout(safety);
      unsub();
    };
  }, []);

  // Favicon ar tab title (Firebase theke ashe)
  useEffect(() => {
    const href = branding.favicon || branding.logo || '/logo.svg';
    let link = document.querySelector("link[rel~='icon']");
    if (!link) {
      link = document.createElement('link');
      link.rel = 'icon';
      document.head.appendChild(link);
    }
    link.removeAttribute('type');
    link.href = href;
    if (branding.brandName) document.title = branding.brandName;
  }, [branding.favicon, branding.logo, branding.brandName]);

  // Loading screen er minimum somoy
  useEffect(() => {
    const ms = branding.loading.enabled ? (branding.loading.minSeconds || 0) * 1000 : 0;
    const timer = setTimeout(() => setMinDone(true), ms);
    return () => clearTimeout(timer);
  }, []);

  const saveBranding = async (data) => {
    try {
      const clean = JSON.parse(JSON.stringify(data));
      if (JSON.stringify(clean).length > 900000) {
        notify('Branding data onek boro (logo chhoto korun).', 'error');
        return;
      }
      await setDoc(
        doc(db, 'artifacts', appId, 'public', 'data', 'settings', 'branding'),
        clean
      );
      notify('Branding save hoyeche! Shob user er site e live.', 'success');
    } catch (err) {
      console.error(err);
      notify('Save hoyni: ' + (err?.code || err?.message), 'error');
    }
  };

  // Purano gateways logo thakle ekbar branding e niye ashi (admin)
  useEffect(() => {
    if (!isAdmin || !brandingReady || branding.logo || !gateways.siteLogo) return;
    if (gateways.siteLogo.length > 600000) return;
    setDoc(
      doc(db, 'artifacts', appId, 'public', 'data', 'settings', 'branding'),
      { ...branding, logo: gateways.siteLogo }
    ).catch(() => {});
  }, [isAdmin, brandingReady, gateways.siteLogo]);

  // Admin login korle by default Admin Panel e jabe
  useEffect(() => {
    if (isAdmin) setRoleState('admin');
  }, [isAdmin]);

  const saveGateways = async () => {
    try {
      const clean = JSON.parse(JSON.stringify(gateways));
      delete clean.siteLogo;
      if (JSON.stringify(clean).length > 900000) {
        notify('Data onek boro. Logo gulo chhoto size er din.', 'error');
        return;
      }
      await setDoc(
        doc(db, 'artifacts', appId, 'public', 'data', 'settings', 'gateways'),
        clean
      );
      notify('সব সেটিংস ও লোগো Firebase এ সেভ হয়েছে!', 'success');
    } catch (err) {
      console.error(err);
      notify('Save hoyni: ' + (err?.code || err?.message), 'error');
    }
  };

  // Admin bade shob user / deposit / withdrawal muche fresh kora
  const resetAllData = async () => {
    const col = (n) => collection(db, 'artifacts', appId, 'public', 'data', n);
    const [uSnap, dSnap, wSnap] = await Promise.all([
      getDocs(col('users')),
      getDocs(col('deposits')),
      getDocs(col('withdrawals'))
    ]);
    const refs = [];
    uSnap.forEach((d) => {
      const email = String(d.data().email || '').toLowerCase();
      if (d.id !== fbUser.uid && !ADMIN_EMAILS.includes(email)) refs.push(d.ref);
    });
    dSnap.forEach((d) => refs.push(d.ref));
    wSnap.forEach((d) => refs.push(d.ref));
    for (let i = 0; i < refs.length; i += 400) {
      const batch = writeBatch(db);
      refs.slice(i, i + 400).forEach((r) => batch.delete(r));
      await batch.commit();
    }
    // Admin er nijer account o fresh (balance 0, package nai)
    await setDoc(
      doc(db, 'artifacts', appId, 'public', 'data', 'users', fbUser.uid),
      {
        depositWallet: 0,
        earningsWallet: 0,
        referralEarnings: 0,
        package: '',
        completedTasks: {}
      },
      { merge: true }
    );
    setAllDeposits([]);
    setAllWithdrawals([]);
    return refs.length;
  };

  const handleLogout = async () => {
    try {
      await signOut(auth);
    } catch (err) {
      console.error(err);
    }
    setOwnUser(null);
    setTeamUsers([]);
    setAdminUsers([]);
    setAllDeposits([]);
    setAllWithdrawals([]);
    setDbReady(false);
    setRoleState('user');
    setActiveTab('dashboard');
  };

  const syncDoc = (colName, id, data) => {
    if (!fbUser) return;
    setDoc(
      doc(db, 'artifacts', appId, 'public', 'data', colName, String(id)),
      data,
      { merge: true }
    ).catch((err) => {
      console.error(`Sync ${colName} error:`, err);
      notify(`Firebase e save hoyni (${colName}): ${err?.code || err?.message}`, 'error');
    });
  };

  const removeDoc = (colName, id) => {
    if (!fbUser) return;
    deleteDoc(
      doc(db, 'artifacts', appId, 'public', 'data', colName, String(id))
    ).catch((err) => console.error(`Delete ${colName} error:`, err));
  };

  const updateCurrentUser = (patch) => {
    setUsers((prev) =>
      prev.map((u) => (u.id === currentUserId ? { ...u, ...patch } : u))
    );
    syncDoc('users', currentUserId, patch);
  };

  const notify = (msg, type = 'info') => {
    setToast({ msg, type });
    setTimeout(() => {
      setToast((prev) => (prev && prev.msg === msg ? null : prev));
    }, 3200);
  };

  const copyToClipboard = (text) => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(text).catch(() => {});
    }
    notify('Copied to clipboard: ' + text, 'success');
  };

  const isTaskLocked = (taskId) => {
    const ts = userData?.completedTasks?.[taskId];
    if (!ts) return false;
    return nowTs - ts < 24 * 60 * 60 * 1000;
  };

  const getTaskCooldownText = (taskId) => {
    const ts = userData?.completedTasks?.[taskId];
    if (!ts) return '';
    const remainingMs = 24 * 60 * 60 * 1000 - (nowTs - ts);
    if (remainingMs <= 0) return '';
    const totalSec = Math.floor(remainingMs / 1000);
    const hrs = Math.floor(totalSec / 3600);
    const mins = Math.floor((totalSec % 3600) / 60);
    const secs = totalSec % 60;
    const pad = (n) => String(n).padStart(2, '0');
    return `${pad(hrs)}:${pad(mins)}:${pad(secs)}`;
  };

  // Live 1-second tick for 24h cooldown timers
  useEffect(() => {
    const interval = setInterval(() => setNowTs(Date.now()), 1000);
    return () => clearInterval(interval);
  }, []);

  // All-sides Confetti Burst
  const triggerConfetti = () => {
    const canvas = confettiCanvasRef.current;
    if (!canvas) return;
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
    const colors = [
      '#fbbf24',
      '#34d399',
      '#38bdf8',
      '#f472b6',
      '#a78bfa',
      '#fb7185',
      '#e2e8f0'
    ];
    const shapes = ['rect', 'circle', 'strip'];
    const w = canvas.width;
    const h = canvas.height;
    const newParticles = [];

    for (let i = 0; i < 160; i++) {
      const originType = i % 5;
      let x = w / 2;
      let y = h / 2;
      let vx = (Math.random() - 0.5) * 18;
      let vy = (Math.random() - 0.5) * 18 - 4;

      if (originType === 1) {
        x = Math.random() * w;
        y = -10;
        vx = (Math.random() - 0.5) * 6;
        vy = Math.random() * 8 + 4;
      } else if (originType === 2) {
        x = -10;
        y = Math.random() * h;
        vx = Math.random() * 14 + 4;
        vy = (Math.random() - 0.5) * 10 - 3;
      } else if (originType === 3) {
        x = w + 10;
        y = Math.random() * h;
        vx = -(Math.random() * 14 + 4);
        vy = (Math.random() - 0.5) * 10 - 3;
      } else if (originType === 4) {
        x = Math.random() * w;
        y = h + 10;
        vx = (Math.random() - 0.5) * 10;
        vy = -(Math.random() * 15 + 7);
      }

      newParticles.push({
        x,
        y,
        vx,
        vy,
        size: Math.random() * 7 + 4,
        color: colors[Math.floor(Math.random() * colors.length)],
        shape: shapes[Math.floor(Math.random() * shapes.length)],
        rotation: Math.random() * 360,
        vRot: (Math.random() - 0.5) * 14,
        life: 1,
        decay: Math.random() * 0.008 + 0.005
      });
    }

    particlesRef.current = [...particlesRef.current, ...newParticles];

    if (!animFrameRef.current) {
      const animate = () => {
        const ctx = canvas.getContext('2d');
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        particlesRef.current = particlesRef.current.filter((p) => p.life > 0);

        for (const p of particlesRef.current) {
          p.x += p.vx;
          p.y += p.vy;
          p.vy += 0.28;
          p.vx *= 0.99;
          p.rotation += p.vRot;
          p.life -= p.decay;

          ctx.save();
          ctx.translate(p.x, p.y);
          ctx.rotate((p.rotation * Math.PI) / 180);
          ctx.globalAlpha = Math.max(0, p.life);
          ctx.fillStyle = p.color;

          if (p.shape === 'circle') {
            ctx.beginPath();
            ctx.arc(0, 0, p.size / 2, 0, Math.PI * 2);
            ctx.fill();
          } else if (p.shape === 'strip') {
            ctx.fillRect(-p.size, -p.size / 4, p.size * 2, p.size / 2);
          } else {
            ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 0.7);
          }
          ctx.restore();
        }

        if (particlesRef.current.length > 0) {
          animFrameRef.current = requestAnimationFrame(animate);
        } else {
          ctx.clearRect(0, 0, canvas.width, canvas.height);
          animFrameRef.current = null;
        }
      };
      animFrameRef.current = requestAnimationFrame(animate);
    }
  };

  // Countdown effect
  useEffect(() => {
    if (!runningTaskId) return;
    if (runningTimeLeft <= 0) {
      setReadyToClaimIds((prev) => ({ ...prev, [runningTaskId]: true }));
      setRunningTaskId(null);
      return;
    }
    const timer = setTimeout(() => {
      setRunningTimeLeft((prev) => prev - 1);
    }, 1000);
    return () => clearTimeout(timer);
  }, [runningTaskId, runningTimeLeft]);

  // Membership daily task & earning cap calculations
  const activePkg = packages.find((p) => p.name === userData?.package) || null;
  const maxDailyTasks = activePkg ? Number(activePkg.dailyTasks || 5) : tasks.length;
  const completedTodayCount = tasks.filter((task) => isTaskLocked(task.id)).length;
  const progressPercent =
    maxDailyTasks > 0
      ? Math.min(100, Math.round((completedTodayCount / maxDailyTasks) * 100))
      : 0;
  const taskLimitReached = Boolean(
    activePkg && completedTodayCount >= maxDailyTasks
  );

  const handleStartTask = (task) => {
    if (!userData?.package) {
      notify('Please activate a membership package first!', 'error');
      setActiveTab('membership');
      return;
    }
    if (isTaskLocked(task.id)) {
      const rem = getTaskCooldownText(task.id);
      notify(
        `This task is locked! You can do it again in ${rem || '24h'}.`,
        'error'
      );
      return;
    }
    if (readyToClaimIds[task.id]) {
      setActiveTaskModalId(task.id);
      return;
    }
    if (taskLimitReached) {
      notify(
        `Daily task limit reached (${maxDailyTasks}/${maxDailyTasks} tasks for ${userData.package}).`,
        'error'
      );
      return;
    }
    if (runningTaskId && runningTaskId !== task.id) {
      notify('Please wait for your current task countdown to finish.', 'info');
      setActiveTaskModalId(runningTaskId);
      return;
    }
    setClaimedModalTask(null);
    setRunningTaskId(task.id);
    setRunningTimeLeft(task.timerSec || 8);
    setActiveTaskModalId(task.id);
  };

  const handleClaimTask = (task) => {
    if (isTaskLocked(task.id)) {
      triggerConfetti();
      notify('Reward already claimed! Enjoy the confetti 🎉', 'success');
      return;
    }

    const pkg = packages.find((p) => p.name === userData?.package);
    const taskCap = pkg ? Number(pkg.dailyTasks || 5) : tasks.length;
    const earningCap = pkg ? Number(pkg.dailyPotential || 100) : Infinity;

    const currentCompleted = tasks.filter((tItem) => isTaskLocked(tItem.id)).length;
    if (currentCompleted >= taskCap) {
      notify(
        `Daily task limit reached for ${userData?.package} (${taskCap} tasks).`,
        'error'
      );
      return;
    }

    const currentEarnedToday = tasks.reduce(
      (sum, tItem) => (isTaskLocked(tItem.id) ? sum + Number(tItem.reward || 0) : sum),
      0
    );
    const remainingCap = Math.max(0, earningCap - currentEarnedToday);
    const creditedAmount = Number(
      Math.min(Number(task.reward || 0), remainingCap).toFixed(2)
    );

    const newEarnings = Number(
      ((userData.earningsWallet || 0) + creditedAmount).toFixed(2)
    );
    const newCompleted = {
      ...(userData.completedTasks || {}),
      [task.id]: Date.now()
    };
    updateCurrentUser({
      earningsWallet: newEarnings,
      completedTasks: newCompleted
    });
    setReadyToClaimIds((prev) => {
      const next = { ...prev };
      delete next[task.id];
      return next;
    });
    setClaimedModalTask({ task, creditedAmount });
    triggerConfetti();

    if (creditedAmount <= 0) {
      notify(
        `Daily earning limit (৳${earningCap}) reached for ${userData?.package}. Task marked Done, no extra taka added.`,
        'info'
      );
    } else if (creditedAmount < Number(task.reward || 0)) {
      notify(
        `+৳${creditedAmount.toFixed(2)} added (capped at ৳${earningCap} daily limit for ${userData?.package})!`,
        'success'
      );
    } else {
      notify(
        `+৳${creditedAmount.toFixed(2)} credited to your Earnings Wallet!`,
        'success'
      );
    }
  };

  const handleDepositSubmit = (e) => {
    e.preventDefault();
    if (!depositAmount || !depositTrxId || !senderPhone) return;
    if (!depositScreenshot) {
      setDepositScreenshotError(true);
      notify('Please upload a Payment Screenshot Proof before submitting!', 'error');
      return;
    }
    setDepositScreenshotError(false);
    const nowFormatted = new Date().toLocaleString('en-US', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: true
    });
    const newDep = {
      id: 'd' + Date.now(),
      uid: userData.id,
      email: userData.email,
      method: depositMethod,
      amount: Number(depositAmount),
      trxId: depositTrxId.toUpperCase(),
      senderPhone,
      targetTier,
      screenshotName: depositScreenshotName || '',
      screenshotData: depositScreenshot || '',
      status: 'Pending Verification',
      adminNote: '—',
      createdAt: nowFormatted,
      createdAtMs: Date.now()
    };
    setAllDeposits((prev) => [newDep, ...prev]);
    syncDoc('deposits', newDep.id, newDep);
    setDepositAmount('');
    setDepositTrxId('');
    setSenderPhone('');
    setDepositScreenshot(null);
    setDepositScreenshotName('');
    setDepositScreenshotError(false);
    notify('Deposit reference submitted! Approve it in Admin Panel → Finance.', 'success');
  };

  const handleDepositFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setDepositScreenshotName(file.name);
    setDepositScreenshotError(false);
    compressImageFile(file, 1000, { mime: 'image/jpeg', quality: 0.7 })
      .then((data) => setDepositScreenshot(data))
      .catch(() => {
        setDepositScreenshot(null);
        setDepositScreenshotName('');
        notify('Screenshot load hoyni, abar try korun.', 'error');
      });
  };

  const handleWithdrawSubmit = (e) => {
    e.preventDefault();
    if (!userData?.package) {
      notify('You must activate a membership package to withdraw funds!', 'error');
      setActiveTab('membership');
      return;
    }
    const amount = Number(withdrawAmount);
    const minW = Number(gateways.minWithdraw) || 100;
    if (!amount || !withdrawAccount) return;
    if (amount < minW) {
      notify(`Minimum withdrawal is ৳${minW}.`, 'error');
      return;
    }
    if (amount > (userData?.earningsWallet || 0)) {
      notify('Insufficient earnings balance!', 'error');
      return;
    }
    const nowFormatted = new Date().toLocaleString('en-US', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: true
    });
    const newWit = {
      id: 'w' + Date.now(),
      uid: userData.id,
      email: userData.email,
      method: withdrawMethod,
      amount,
      account: withdrawAccount,
      status: 'Pending',
      payoutTrxId: '—',
      adminNote: 'Pending review',
      createdAt: nowFormatted,
      createdAtMs: Date.now()
    };
    setAllWithdrawals((prev) => [newWit, ...prev]);
    syncDoc('withdrawals', newWit.id, newWit);
    updateCurrentUser({
      earningsWallet: Number(((userData.earningsWallet || 0) - amount).toFixed(2))
    });
    setWithdrawAmount('');
    setWithdrawAccount('');
    notify('Withdrawal request submitted! Approve it in Admin Panel → Finance.', 'success');
  };

  const handleBuyPackage = (pkg) => {
    const adminSpecRef = gateways.specialReferral || 'KODA777';
    const hasDiscount =
      userData?.referredBy &&
      userData.referredBy.toLowerCase() === adminSpecRef.toLowerCase();
    const finalPrice = hasDiscount ? Math.round(pkg.price * 0.9) : pkg.price;

    if ((userData?.depositWallet || 0) < finalPrice) {
      notify(
        `Insufficient deposit balance (৳${userData.depositWallet}). Need ৳${finalPrice}!`,
        'error'
      );
      setActiveTab('deposit');
      return;
    }
    updateCurrentUser({
      depositWallet: userData.depositWallet - finalPrice,
      package: pkg.name
    });
    notify(`Successfully activated ${pkg.name} for ৳${finalPrice}!`, 'success');
  };

  const myDeposits = allDeposits.filter((d) => d.uid === userData?.id);
  const myWithdrawals = allWithdrawals.filter((w) => w.uid === userData?.id);
  const pendingDepositsCount = allDeposits.filter(
    (d) => d.status === 'Pending Verification' || d.status === 'Pending'
  ).length;
  const pendingWithdrawalsCount = allWithdrawals.filter(
    (w) => w.status === 'Pending'
  ).length;
  const totalPendingFinance = pendingDepositsCount + pendingWithdrawalsCount;

  const sortedDeposits = [...allDeposits].sort(
    (a, b) =>
      (b.createdAtMs || Date.parse(b.createdAt) || 0) -
      (a.createdAtMs || Date.parse(a.createdAt) || 0)
  );
  const sortedWithdrawals = [...allWithdrawals].sort(
    (a, b) =>
      (b.createdAtMs || Date.parse(b.createdAt) || 0) -
      (a.createdAtMs || Date.parse(a.createdAt) || 0)
  );

  const filteredUsers = users.filter(
    (u) =>
      u.name?.toLowerCase().includes(userSearchQuery.toLowerCase()) ||
      u.email?.toLowerCase().includes(userSearchQuery.toLowerCase()) ||
      u.phone?.includes(userSearchQuery) ||
      u.referralCode?.toLowerCase().includes(userSearchQuery.toLowerCase())
  );

  const myReferralCodeDisplay = userData?.referralCode || 'User-1234';
  const myInvitedUsers = users.filter(
    (u) => u.referredBy?.toLowerCase() === myReferralCodeDisplay.toLowerCase()
  );
  const myReferralCount = myInvitedUsers.length;
  const myActiveReferralCount = myInvitedUsers.filter((u) => Boolean(u.package)).length;
  const myInactiveReferralCount = Math.max(0, myReferralCount - myActiveReferralCount);
  const directInviteLink = `https://koda-task-bd.vercel.app/register?ref=${myReferralCodeDisplay}`;

  const activeTaskModal = tasks.find((tItem) => tItem.id === activeTaskModalId) || null;
  const activeTaskIsRunning = activeTaskModal && runningTaskId === activeTaskModal.id;
  const activeTaskIsDone = activeTaskModal && isTaskLocked(activeTaskModal.id);

  const tabs = [
    { id: 'dashboard', label: t[lang].dashboard },
    { id: 'tasks', label: t[lang].tasks },
    { id: 'membership', label: t[lang].membership },
    { id: 'deposit', label: t[lang].deposit },
    { id: 'withdraw', label: t[lang].withdraw },
    { id: 'referral', label: t[lang].referral },
    { id: 'history', label: t[lang].history }
  ];

  const renderDailyVerificationTasks = () => (
    <div className="space-y-4">
      <div className="bg-[#0d1526] border border-slate-800/80 rounded-2xl p-5 md:p-6 shadow-xl">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 mb-4">
          <div>
            <h2 className="text-lg md:text-xl font-bold text-white tracking-tight">
              Daily Verification Tasks
            </h2>
            <p className="text-xs text-slate-400 mt-1">
              Start any task to run the countdown timer, visit the task link if needed, and claim instant Main Wallet rewards.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <div className="px-4 py-1.5 rounded-full bg-amber-950/60 border border-amber-500/40 text-amber-300 text-xs font-bold whitespace-nowrap">
              Today: {completedTodayCount} / {maxDailyTasks} Completed
            </div>
          </div>
        </div>
        <div className="w-full h-1.5 bg-slate-900/90 rounded-full overflow-hidden">
          <div
            className="h-full bg-gradient-to-r from-amber-400 via-amber-500 to-emerald-400 rounded-full transition-all duration-500"
            style={{ width: `${progressPercent}%` }}
          />
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {tasks.map((task) => {
          const isDone = isTaskLocked(task.id);
          const cooldownText = getTaskCooldownText(task.id);
          const isRunning = runningTaskId === task.id;
          const isReady = Boolean(readyToClaimIds[task.id]);

          return (
            <div
              key={task.id}
              className="bg-[#0d1526] border border-slate-800/80 rounded-2xl p-5 flex items-center justify-between gap-4 hover:border-slate-700 transition shadow-lg"
            >
              <div className="space-y-2 min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="text-sm md:text-base font-bold text-white truncate">
                    {task.title}
                  </h3>
                  <span className="px-2.5 py-0.5 rounded-full bg-slate-800/90 border border-slate-700 text-[10px] font-semibold text-slate-300 whitespace-nowrap">
                    {task.category || 'Verification'}
                  </span>
                </div>
                <p className="text-xs text-slate-400 line-clamp-2">
                  {task.desc || 'Complete the verification timer and claim your reward.'}
                </p>
                <div className="flex flex-wrap items-center gap-3 pt-1 text-xs">
                  <span className="font-bold text-emerald-400 font-mono">
                    +৳{Number(task.reward).toFixed(2)}
                  </span>
                  <span className="text-slate-600">•</span>
                  <span className="text-amber-400 font-semibold">
                    ⏱ {task.timerSec}s
                  </span>
                  <span className="text-slate-600">•</span>
                  <a
                    href={task.link}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-2.5 py-1 rounded-lg bg-sky-950/60 border border-sky-500/40 text-sky-300 hover:bg-sky-900/60 text-[11px] font-semibold transition"
                  >
                    ↗ {task.linkLabel || 'Open Task Link'}
                  </a>
                </div>
              </div>
              <div className="shrink-0 flex flex-col items-end gap-1">
                {isDone ? (
                  <>
                    <button
                      disabled
                      className="px-4 py-2.5 rounded-xl bg-amber-900/40 border border-amber-500/40 text-amber-300/80 text-xs font-bold whitespace-nowrap cursor-not-allowed"
                    >
                      🔒 Done
                    </button>
                    {cooldownText && (
                      <span className="text-[10px] font-mono text-amber-400/90 tracking-wide">
                        ⏳ {cooldownText}
                      </span>
                    )}
                  </>
                ) : isReady ? (
                  <button
                    onClick={() => setActiveTaskModalId(task.id)}
                    className="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold whitespace-nowrap shadow-lg shadow-emerald-900/40 transition active:scale-95"
                  >
                    🎉 Claim
                  </button>
                ) : isRunning ? (
                  <button
                    onClick={() => setActiveTaskModalId(task.id)}
                    className="px-4 py-2.5 rounded-xl bg-amber-950/80 border border-amber-500/50 text-amber-300 text-xs font-bold font-mono whitespace-nowrap"
                  >
                    {runningTimeLeft}s...
                  </button>
                ) : (
                  <button
                    onClick={() => handleStartTask(task)}
                    className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 text-xs font-extrabold whitespace-nowrap shadow-lg shadow-amber-900/20 transition active:scale-95"
                  >
                    ▶ Start
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );

  // ---- Auth gates: login chhara app dekha jabe na ----
  if (authLoading || !brandingReady || !minDone) {
    return <SplashScreen branding={branding} />;
  }
  if (!fbUser) {
    return (
      <AuthScreen
        auth={auth}
        pendingProfileRef={pendingProfileRef}
        branding={branding}
        onRegister={ensureUserDoc}
      />
    );
  }
  if (!userData?.id) {
    if (!syncError) return <SplashScreen branding={branding} />;
    return (
      <div className="min-h-screen bg-[#070d18] text-slate-300 flex items-center justify-center px-4">
        <div className="max-w-md w-full text-center space-y-4">
          <p className="text-red-300 text-sm font-semibold">ডেটা লোড হচ্ছে না</p>
          <p className="text-xs text-red-200/80 bg-red-950/50 border border-red-500/30 rounded-lg p-3 break-words">
            {syncError}
          </p>
          <p className="text-[11px] text-slate-500">
            Firestore Rules publish করা আছে কিনা এবং Firestore Database তৈরি করা আছে কিনা দেখুন।
          </p>
          <button
            type="button"
            onClick={handleLogout}
            className="px-4 py-2 bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-semibold rounded-lg"
          >
            লগআউট
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#060b16] text-slate-100 font-sans flex flex-col justify-between relative overflow-x-hidden">
      {/* Fullscreen Confetti Canvas */}
      <canvas
        ref={confettiCanvasRef}
        className="fixed inset-0 pointer-events-none z-[100]"
      />

      {/* Toast Notification */}
      {toast && (
        <div
          className={`fixed bottom-5 right-5 z-[110] px-4 py-3 rounded-xl text-xs font-semibold shadow-2xl border transition ${
            toast.type === 'error'
              ? 'bg-red-950/95 border-red-500/50 text-red-200'
              : toast.type === 'success'
              ? 'bg-emerald-950/95 border-emerald-500/50 text-emerald-200'
              : 'bg-slate-900/95 border-slate-700 text-slate-200'
          }`}
        >
          {toast.msg}
        </div>
      )}

      <div>
        {!firebaseReady && (
          <div className="bg-red-950/90 border-b border-red-500/50 text-red-200 text-xs text-center px-4 py-2.5">
            ⚠ Firebase config set kora nai. Vercel → Settings → Environment Variables e
            VITE_FIREBASE_* value gula boshiye Redeploy korun.
          </div>
        )}
        {/* Top Header */}
        <header className="bg-[#0d1526]/95 backdrop-blur border-b border-slate-800/80 sticky top-0 z-40">
          <div className="max-w-7xl mx-auto px-3 md:px-6 py-3 flex flex-col md:flex-row justify-between items-center gap-3">
            <div className="flex items-center justify-between w-full md:w-auto gap-4">
              <div className="flex items-center gap-2.5">
                {(
                  <img
                    src={siteLogo || '/logo.svg'}
                    alt="Website Logo"
                    className="w-9 h-9 rounded-xl object-contain bg-slate-900/90 border border-slate-700/70 p-1 shrink-0"
                  />
                )}
                <div>
                  <h1 className="text-lg md:text-xl font-extrabold text-blue-400 tracking-wide leading-tight">
                    {branding.brandName || t[lang].brand}
                  </h1>
                  <p className="text-[10px] text-slate-400">{t[lang].subBrand}</p>
                </div>
              </div>
              <div className="flex items-center gap-2 md:hidden">
                <button
                  onClick={() => setLang(lang === 'en' ? 'bn' : 'en')}
                  className="px-2.5 py-1 bg-slate-800 text-xs rounded font-semibold border border-slate-700"
                >
                  {lang === 'en' ? 'বাংলা' : 'EN'}
                </button>
                <button
                  onClick={() => {
                    setRole('user');
                    setActiveTab('profile');
                  }}
                  className="p-1.5 bg-slate-800 rounded-full border border-slate-700 text-xs"
                >
                  👤
                </button>
                <button
                  onClick={handleLogout}
                  className="p-1.5 bg-red-950/60 rounded-full border border-red-500/30 text-xs"
                  title="Logout"
                >
                  🚪
                </button>
              </div>
            </div>

            <nav className="flex items-center gap-1 md:gap-2 overflow-x-auto w-full md:w-auto pb-1 md:pb-0 flex-nowrap md:flex-wrap justify-start md:justify-center">
              {tabs.map((tab) => {
                const isActive = role === 'user' && activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    onClick={() => {
                      setRole('user');
                      setActiveTab(tab.id);
                    }}
                    className={`px-2.5 md:px-3 py-1.5 md:py-2 rounded-lg text-xs font-semibold whitespace-nowrap transition ${
                      isActive
                        ? 'bg-slate-800 text-emerald-400 border border-emerald-500/30'
                        : 'text-slate-400 hover:text-white hover:bg-slate-800/50'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
              {isAdmin && (
              <button
                onClick={() => setRole(role === 'user' ? 'admin' : 'user')}
                className={`px-3 py-1.5 md:py-2 rounded-lg text-xs font-semibold whitespace-nowrap transition ${
                  role === 'admin'
                    ? 'bg-indigo-600 text-white border border-indigo-400/50'
                    : 'text-indigo-300 bg-indigo-950/60 hover:bg-indigo-900/60 border border-indigo-500/30'
                }`}
              >
                ⚙️ {t[lang].adminPanel}
              </button>
              )}
            </nav>

            <div className="hidden md:flex items-center gap-2.5">
              <button
                onClick={() => setLang(lang === 'en' ? 'bn' : 'en')}
                className="px-2.5 py-1.5 bg-slate-800 hover:bg-slate-700 text-xs rounded-lg font-semibold border border-slate-700"
              >
                {lang === 'en' ? 'বাংলা' : 'EN'}
              </button>
              <button
                onClick={() => {
                  setRole('user');
                  setActiveTab('profile');
                }}
                className="flex items-center gap-2 bg-slate-800 hover:bg-slate-700 px-3 py-1.5 rounded-full border border-slate-700 transition"
              >
                <span>👤</span>
                <span className="text-xs text-slate-200 font-medium truncate max-w-[100px]">
                  {role === 'admin' ? 'Admin' : userData?.name}
                </span>
              </button>
              <button
                onClick={handleLogout}
                className="px-3 py-1.5 bg-red-950/60 hover:bg-red-900/60 text-red-300 text-xs font-semibold rounded-lg border border-red-500/30 transition"
              >
                🚪 Logout
              </button>
            </div>
          </div>
        </header>

        {/* Main Content */}
        <main className="max-w-7xl mx-auto px-3 md:px-6 py-6 space-y-6">
          {role === 'admin' ? (
            <div className="space-y-6">
              <h2 className="text-xl md:text-2xl font-bold text-indigo-400">
                Admin Control Panel
              </h2>

              {/* Admin Sub-Tabs */}
              <div className="flex flex-wrap items-center gap-2 bg-[#0d1526] border border-slate-800 p-2 rounded-xl">
                {[
                  { id: 'overview', label: '📊 Overview' },
                  {
                    id: 'finance',
                    label: '💳 Finance',
                    badge: totalPendingFinance
                  },
                  { id: 'packages', label: '📦 Packages & Limits' },
                  { id: 'tasks', label: '✨ Tasks' },
                  { id: 'users', label: '👤 Users' },
                  { id: 'gateways', label: '⚙️ Gateways' },
                  { id: 'branding', label: '🎨 Branding' },
                  { id: 'reset', label: '🧹 Data Reset' }
                ].map((sub) => (
                  <button
                    key={sub.id}
                    onClick={() => setAdminSubTab(sub.id)}
                    className={`px-3 py-2 rounded-lg text-xs md:text-sm font-semibold transition ${
                      adminSubTab === sub.id
                        ? 'bg-indigo-600 text-white shadow'
                        : 'text-slate-400 hover:text-white hover:bg-slate-800'
                    }`}
                  >
                    {sub.label}
                    {sub.badge > 0 && (
                      <span className="ml-1.5 px-1.5 py-0.5 bg-amber-500 text-slate-950 text-[10px] rounded-full font-bold">
                        {sub.badge}
                      </span>
                    )}
                  </button>
                ))}
              </div>

              {adminSubTab === 'overview' && (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  <div className="bg-[#0d1526] border border-slate-800 p-5 rounded-2xl shadow-xl">
                    <p className="text-xs text-slate-400">Total Registered Users</p>
                    <h3 className="text-3xl font-extrabold text-blue-400 mt-2">
                      {users.length}
                    </h3>
                  </div>
                  <div className="bg-[#0d1526] border border-slate-800 p-5 rounded-2xl shadow-xl">
                    <p className="text-xs text-slate-400">Pending Deposit Requests</p>
                    <h3 className="text-3xl font-extrabold text-amber-400 mt-2">
                      {pendingDepositsCount}
                    </h3>
                  </div>
                  <div className="bg-[#0d1526] border border-slate-800 p-5 rounded-2xl shadow-xl">
                    <p className="text-xs text-slate-400">
                      Pending Withdrawal Requests
                    </p>
                    <h3 className="text-3xl font-extrabold text-emerald-400 mt-2">
                      {pendingWithdrawalsCount}
                    </h3>
                  </div>
                  <div className="bg-[#0d1526] border border-slate-800 p-5 rounded-2xl shadow-xl">
                    <p className="text-xs text-slate-400">Active Tasks</p>
                    <h3 className="text-3xl font-extrabold text-indigo-400 mt-2">
                      {tasks.length} Tasks
                    </h3>
                  </div>
                </div>
              )}

              {adminSubTab === 'finance' && (
                <div className="space-y-5">
                  <div className="flex flex-wrap items-center gap-2 bg-[#0d1526] border border-slate-800 p-2 rounded-xl w-fit">
                    <button
                      onClick={() => setFinanceSubTab('deposits')}
                      className={`px-4 py-2 rounded-lg text-xs font-bold transition ${
                        financeSubTab === 'deposits'
                          ? 'bg-emerald-600 text-white shadow'
                          : 'text-slate-400 hover:text-white hover:bg-slate-800'
                      }`}
                    >
                      💰 Deposit Verification & Audits
                      {pendingDepositsCount > 0 && (
                        <span className="ml-2 px-1.5 py-0.5 bg-amber-400 text-slate-950 text-[10px] rounded-full font-extrabold">
                          {pendingDepositsCount}
                        </span>
                      )}
                    </button>
                    <button
                      onClick={() => setFinanceSubTab('withdrawals')}
                      className={`px-4 py-2 rounded-lg text-xs font-bold transition ${
                        financeSubTab === 'withdrawals'
                          ? 'bg-sky-600 text-white shadow'
                          : 'text-slate-400 hover:text-white hover:bg-slate-800'
                      }`}
                    >
                      ↗ Withdrawal Audit & Payouts
                      {pendingWithdrawalsCount > 0 && (
                        <span className="ml-2 px-1.5 py-0.5 bg-amber-400 text-slate-950 text-[10px] rounded-full font-extrabold">
                          {pendingWithdrawalsCount}
                        </span>
                      )}
                    </button>
                  </div>

                  {financeSubTab === 'deposits' ? (
                    <div className="bg-[#0d1526] border border-slate-800 p-5 rounded-2xl shadow-xl space-y-4">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <h3 className="text-lg font-semibold text-white">
                          Deposit Verification & Audits
                        </h3>
                        <span className="text-[11px] font-semibold text-emerald-400 bg-emerald-950/60 border border-emerald-500/30 px-2.5 py-1 rounded-full">
                          Latest First • Total: {sortedDeposits.length}
                        </span>
                      </div>
                      <div className="space-y-3">
                        {sortedDeposits.length === 0 ? (
                          <p className="text-xs text-slate-400">No deposit requests.</p>
                        ) : (
                          sortedDeposits.map((dep, idx) => {
                            const isFinal =
                              dep.status === 'Approved' || dep.status === 'Rejected';
                            return (
                              <div
                                key={dep.id}
                                className="flex flex-col lg:flex-row justify-between items-start lg:items-center bg-slate-950 p-4 rounded-xl border border-slate-800 gap-3"
                              >
                                <div className="space-y-1">
                                  <p className="text-sm font-semibold text-slate-100 flex flex-wrap items-center gap-2">
                                    <span className="px-2 py-0.5 rounded-md bg-slate-800 border border-slate-700 text-amber-400 text-[11px] font-mono font-bold">
                                      #{sortedDeposits.length - idx}
                                    </span>
                                    {idx === 0 && (
                                      <span className="px-2 py-0.5 rounded-full bg-emerald-950/80 border border-emerald-500/40 text-emerald-300 text-[10px] font-bold uppercase">
                                        Latest
                                      </span>
                                    )}
                                    <span>
                                      {dep.email} — ৳{dep.amount} ({dep.method})
                                    </span>
                                    <span className="text-xs font-normal text-slate-400">
                                      [{dep.targetTier}]
                                    </span>
                                  </p>
                                  <p className="text-xs text-slate-400">
                                    TrxID:{' '}
                                    <span className="text-blue-400 font-mono">
                                      {dep.trxId}
                                    </span>{' '}
                                    | Phone:{' '}
                                    <span className="text-emerald-400 font-mono">
                                      {dep.senderPhone}
                                    </span>{' '}
                                    | Status:{' '}
                                    <span
                                      className={`font-bold ${
                                        dep.status === 'Approved'
                                          ? 'text-emerald-400'
                                          : dep.status === 'Rejected'
                                          ? 'text-red-400'
                                          : dep.status === 'Processing'
                                          ? 'text-sky-400'
                                          : 'text-amber-400'
                                      }`}
                                    >
                                      {dep.status}
                                    </span>
                                  </p>
                                  <p className="text-[11px] text-slate-500 font-mono">
                                    🕒 {dep.createdAt || '—'}
                                  </p>
                                  {dep.screenshotData ? (
                                    <div className="pt-1.5 flex items-center gap-3">
                                      <button
                                        type="button"
                                        onClick={() =>
                                          setPreviewScreenshot({
                                            url: dep.screenshotData,
                                            title: `${dep.email} — ৳${dep.amount} (${dep.trxId})`
                                          })
                                        }
                                        className="group relative w-20 h-14 rounded-lg overflow-hidden border border-sky-500/40 bg-slate-900 shrink-0 hover:border-sky-400 transition"
                                        title="Click to view full screenshot"
                                      >
                                        <img
                                          src={dep.screenshotData}
                                          alt="Deposit Proof"
                                          className="w-full h-full object-cover group-hover:scale-105 transition"
                                        />
                                        <span className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 flex items-center justify-center text-[10px] font-bold text-white transition">
                                          🔍 View
                                        </span>
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() =>
                                          setPreviewScreenshot({
                                            url: dep.screenshotData,
                                            title: `${dep.email} — ৳${dep.amount} (${dep.trxId})`
                                          })
                                        }
                                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-sky-950/70 hover:bg-sky-900/70 border border-sky-500/40 text-sky-300 text-[11px] font-semibold transition"
                                      >
                                        🖼️ View Full Proof ({dep.screenshotName || 'Screenshot'})
                                      </button>
                                    </div>
                                  ) : (
                                    <p className="text-[11px] text-slate-500 italic pt-1">
                                      No payment screenshot attached.
                                    </p>
                                  )}
                                </div>

                                {isFinal ? (
                                  <span
                                    className={`px-3.5 py-1.5 rounded-lg border text-xs font-bold whitespace-nowrap ${
                                      dep.status === 'Approved'
                                        ? 'bg-emerald-950/60 border-emerald-500/40 text-emerald-400'
                                        : 'bg-red-950/60 border-red-500/40 text-red-400'
                                    }`}
                                  >
                                    {dep.status === 'Approved'
                                      ? '✓ Approved'
                                      : '✕ Rejected'}
                                  </span>
                                ) : (
                                  <div className="flex flex-wrap gap-2">
                                    <button
                                      onClick={() => {
                                        setAllDeposits((prev) =>
                                          prev.map((d) =>
                                            d.id === dep.id
                                              ? {
                                                  ...d,
                                                  status: 'Approved',
                                                  adminNote: 'Verified & credited'
                                                }
                                              : d
                                          )
                                        );
                                        setUsers((prev) =>
                                          prev.map((u) =>
                                            u.id === dep.uid
                                              ? {
                                                  ...u,
                                                  depositWallet:
                                                    (u.depositWallet || 0) +
                                                    dep.amount
                                                }
                                              : u
                                          )
                                        );
                                        notify(
                                          'Deposit approved & locked!',
                                          'success'
                                        );
                                      }}
                                      className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-500 text-xs font-bold rounded-lg text-white"
                                    >
                                      Approve
                                    </button>
                                    <button
                                      onClick={() => {
                                        setAllDeposits((prev) =>
                                          prev.map((d) =>
                                            d.id === dep.id
                                              ? {
                                                  ...d,
                                                  status: 'Processing',
                                                  adminNote: 'Under verification'
                                                }
                                              : d
                                          )
                                        );
                                        notify(
                                          'Deposit marked as Processing.',
                                          'info'
                                        );
                                      }}
                                      className="px-3.5 py-2 bg-sky-600 hover:bg-sky-500 text-xs font-bold rounded-lg text-white"
                                    >
                                      Processing
                                    </button>
                                    <button
                                      onClick={() => {
                                        setAllDeposits((prev) =>
                                          prev.map((d) =>
                                            d.id === dep.id
                                              ? {
                                                  ...d,
                                                  status: 'Rejected',
                                                  adminNote: 'Rejected by admin'
                                                }
                                              : d
                                          )
                                        );
                                        notify(
                                          'Deposit rejected & locked!',
                                          'error'
                                        );
                                      }}
                                      className="px-3.5 py-2 bg-red-600 hover:bg-red-500 text-xs font-bold rounded-lg text-white"
                                    >
                                      Reject
                                    </button>
                                  </div>
                                )}
                              </div>
                            );
                          })
                        )}
                      </div>
                    </div>
                  ) : (
                    <div className="bg-[#0d1526] border border-slate-800 p-5 rounded-2xl shadow-xl space-y-4">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <h3 className="text-lg font-semibold text-white">
                          Withdrawal Audit & Payouts
                        </h3>
                        <span className="text-[11px] font-semibold text-sky-400 bg-sky-950/60 border border-sky-500/30 px-2.5 py-1 rounded-full">
                          Latest First • Total: {sortedWithdrawals.length}
                        </span>
                      </div>
                      <div className="space-y-3">
                        {sortedWithdrawals.length === 0 ? (
                          <p className="text-xs text-slate-400">
                            No withdrawal requests.
                          </p>
                        ) : (
                          sortedWithdrawals.map((wit, idx) => {
                            const isFinal =
                              wit.status === 'Approved' ||
                              wit.status === 'Rejected';
                            return (
                              <div
                                key={wit.id}
                                className="flex flex-col lg:flex-row justify-between items-start lg:items-center bg-slate-950 p-4 rounded-xl border border-slate-800 gap-3"
                              >
                                <div className="space-y-1">
                                  <p className="text-sm font-semibold text-slate-100 flex flex-wrap items-center gap-2">
                                    <span className="px-2 py-0.5 rounded-md bg-slate-800 border border-slate-700 text-amber-400 text-[11px] font-mono font-bold">
                                      #{sortedWithdrawals.length - idx}
                                    </span>
                                    {idx === 0 && (
                                      <span className="px-2 py-0.5 rounded-full bg-sky-950/80 border border-sky-500/40 text-sky-300 text-[10px] font-bold uppercase">
                                        Latest
                                      </span>
                                    )}
                                    <span>
                                      {wit.email} — ৳{wit.amount} ({wit.method})
                                    </span>
                                  </p>
                                  <p className="text-xs text-slate-400">
                                    Account:{' '}
                                    <span className="text-emerald-400 font-mono">
                                      {wit.account}
                                    </span>{' '}
                                    | Status:{' '}
                                    <span
                                      className={`font-bold ${
                                        wit.status === 'Approved'
                                          ? 'text-emerald-400'
                                          : wit.status === 'Rejected'
                                          ? 'text-red-400'
                                          : wit.status === 'Processing'
                                          ? 'text-sky-400'
                                          : 'text-amber-400'
                                      }`}
                                    >
                                      {wit.status}
                                    </span>
                                  </p>
                                  <p className="text-[11px] text-slate-500 font-mono">
                                    🕒 {wit.createdAt || '—'}
                                  </p>
                                </div>

                                {isFinal ? (
                                  <span
                                    className={`px-3.5 py-1.5 rounded-lg border text-xs font-bold whitespace-nowrap ${
                                      wit.status === 'Approved'
                                        ? 'bg-emerald-950/60 border-emerald-500/40 text-emerald-400'
                                        : 'bg-red-950/60 border-red-500/40 text-red-400'
                                    }`}
                                  >
                                    {wit.status === 'Approved'
                                      ? '✓ Approved'
                                      : '✕ Rejected'}
                                  </span>
                                ) : (
                                  <div className="flex flex-wrap gap-2">
                                    <button
                                      onClick={() => {
                                        setAllWithdrawals((prev) =>
                                          prev.map((w) =>
                                            w.id === wit.id
                                              ? {
                                                  ...w,
                                                  status: 'Approved',
                                                  payoutTrxId:
                                                    'PAY-' +
                                                    Math.random()
                                                      .toString(36)
                                                      .substring(2, 8)
                                                      .toUpperCase(),
                                                  adminNote: `Dispatched via ${wit.method}`
                                                }
                                              : w
                                          )
                                        );
                                        notify(
                                          'Withdrawal approved & locked!',
                                          'success'
                                        );
                                      }}
                                      className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-500 text-xs font-bold rounded-lg text-white"
                                    >
                                      Approve
                                    </button>
                                    <button
                                      onClick={() => {
                                        setAllWithdrawals((prev) =>
                                          prev.map((w) =>
                                            w.id === wit.id
                                              ? {
                                                  ...w,
                                                  status: 'Processing',
                                                  adminNote: 'Payout in progress'
                                                }
                                              : w
                                          )
                                        );
                                        notify(
                                          'Withdrawal marked as Processing.',
                                          'info'
                                        );
                                      }}
                                      className="px-3.5 py-2 bg-sky-600 hover:bg-sky-500 text-xs font-bold rounded-lg text-white"
                                    >
                                      Processing
                                    </button>
                                    <button
                                      onClick={() => {
                                        setAllWithdrawals((prev) =>
                                          prev.map((w) =>
                                            w.id === wit.id
                                              ? {
                                                  ...w,
                                                  status: 'Rejected',
                                                  adminNote:
                                                    'Rejected & refunded'
                                                }
                                              : w
                                          )
                                        );
                                        setUsers((prev) =>
                                          prev.map((u) =>
                                            u.id === wit.uid
                                              ? {
                                                  ...u,
                                                  earningsWallet:
                                                    (u.earningsWallet || 0) +
                                                    wit.amount
                                                }
                                              : u
                                          )
                                        );
                                        notify(
                                          'Withdrawal rejected, refunded & locked!',
                                          'error'
                                        );
                                      }}
                                      className="px-3.5 py-2 bg-red-600 hover:bg-red-500 text-xs font-bold rounded-lg text-white"
                                    >
                                      Reject
                                    </button>
                                  </div>
                                )}
                              </div>
                            );
                          })
                        )}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {adminSubTab === 'packages' && (
                <div className="bg-[#0d1526] border border-slate-800 p-5 md:p-6 rounded-2xl shadow-xl space-y-6">
                  <div>
                    <h3 className="text-lg font-semibold text-white">
                      Membership Daily Task & Earning Limits
                    </h3>
                    <p className="text-xs text-slate-400 mt-0.5">
                      Adjust how many tasks a member can do per day and the maximum taka (৳) they can earn daily.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
                    <input
                      type="text"
                      placeholder="Package Name"
                      value={newPkgName}
                      onChange={(e) => setNewPkgName(e.target.value)}
                      className="bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-xs text-white"
                    />
                    <input
                      type="number"
                      placeholder="Price (৳)"
                      value={newPkgPrice}
                      onChange={(e) => setNewPkgPrice(e.target.value)}
                      className="bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-xs text-white"
                    />
                    <input
                      type="text"
                      placeholder="Validity"
                      value={newPkgValidity}
                      onChange={(e) => setNewPkgValidity(e.target.value)}
                      className="bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-xs text-white"
                    />
                    <input
                      type="number"
                      placeholder="Daily Task Limit"
                      value={newPkgTasks}
                      onChange={(e) => setNewPkgTasks(e.target.value)}
                      className="bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-xs text-white"
                    />
                    <input
                      type="number"
                      placeholder="Max Daily Earning (৳)"
                      value={newPkgPotential}
                      onChange={(e) => setNewPkgPotential(e.target.value)}
                      className="bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-xs text-white"
                    />
                    <button
                      onClick={() => {
                        if (!newPkgName || !newPkgPrice) return;
                        setPackages((prev) => [
                          ...prev,
                          {
                            id: 'p' + Date.now(),
                            name: newPkgName,
                            price: Number(newPkgPrice),
                            validity: newPkgValidity || '30 Days',
                            dailyTasks: Number(newPkgTasks) || 5,
                            dailyPotential: Number(newPkgPotential) || 100,
                            desc: 'Custom membership plan.',
                            features: [
                              `${Number(newPkgTasks) || 5} Daily Tasks`,
                              `৳${Number(newPkgPotential) || 100} Daily Cap`,
                              `${newPkgValidity || '30 Days'} Validity`
                            ]
                          }
                        ]);
                        setNewPkgName('');
                        setNewPkgPrice('');
                        setNewPkgTasks('');
                        setNewPkgPotential('');
                        notify('Membership package added!', 'success');
                      }}
                      className="bg-amber-600 hover:bg-amber-500 text-white text-xs font-bold rounded-xl py-2.5"
                    >
                      + Add Plan
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4 border-t border-slate-800">
                    {packages.map((pkg) => (
                      <div
                        key={pkg.id}
                        className="bg-slate-950 p-4 rounded-xl border border-slate-800 space-y-3"
                      >
                        <div className="flex justify-between items-center gap-2">
                          <div>
                            <h4 className="font-bold text-amber-400 text-sm">
                              {pkg.name}
                            </h4>
                            <p className="text-[11px] text-slate-400">
                              Price: ৳{pkg.price} • {pkg.validity}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              setPackages((prev) =>
                                prev.filter((p) => p.id !== pkg.id)
                              );
                              removeDoc('packages', pkg.id);
                              notify(`${pkg.name} deleted.`, 'info');
                            }}
                            className="px-2.5 py-1 bg-red-600/80 hover:bg-red-600 text-white text-[10px] font-bold rounded-lg"
                          >
                            Delete
                          </button>
                        </div>
                        <div className="grid grid-cols-2 gap-3 pt-2 border-t border-slate-800/80">
                          <div>
                            <label className="text-[10px] text-slate-400 uppercase font-semibold">
                              Daily Task Limit
                            </label>
                            <input
                              type="number"
                              value={pkg.dailyTasks}
                              onChange={(e) => {
                                const val = Number(e.target.value);
                                setPackages((prev) =>
                                  prev.map((p) =>
                                    p.id === pkg.id
                                      ? { ...p, dailyTasks: val }
                                      : p
                                  )
                                );
                                syncDoc('packages', pkg.id, { dailyTasks: val });
                              }}
                              className="w-full mt-1 bg-slate-900 border border-slate-700 rounded-lg p-2 text-xs text-white font-mono"
                            />
                          </div>
                          <div>
                            <label className="text-[10px] text-slate-400 uppercase font-semibold">
                              Daily Cap (৳)
                            </label>
                            <input
                              type="number"
                              value={pkg.dailyPotential}
                              onChange={(e) => {
                                const val = Number(e.target.value);
                                setPackages((prev) =>
                                  prev.map((p) =>
                                    p.id === pkg.id
                                      ? { ...p, dailyPotential: val }
                                      : p
                                  )
                                );
                                syncDoc('packages', pkg.id, {
                                  dailyPotential: val
                                });
                              }}
                              className="w-full mt-1 bg-slate-900 border border-slate-700 rounded-lg p-2 text-xs text-emerald-400 font-mono"
                            />
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {adminSubTab === 'tasks' && (
                <TaskManager
                  tasks={tasks}
                  notify={notify}
                  onSave={(t) => {
                    setTasks((prev) =>
                      prev.some((x) => x.id === t.id)
                        ? prev.map((x) => (x.id === t.id ? t : x))
                        : [...prev, t]
                    );
                    syncDoc('tasks', t.id, t);
                  }}
                  onDelete={(id) => {
                    setTasks((prev) => prev.filter((x) => x.id !== id));
                    removeDoc('tasks', id);
                  }}
                />
              )}

              {adminSubTab === 'users' && (
                <div className="bg-[#0d1526] border border-slate-800 p-5 md:p-6 rounded-2xl shadow-xl space-y-5">
                  <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
                    <div>
                      <h3 className="text-lg font-semibold text-white">
                        User Management & Controls
                      </h3>
                      <p className="text-xs text-slate-400 mt-0.5">
                        Search users, edit wallet balances, ban with reason notes, or delete accounts.
                      </p>
                    </div>
                    <input
                      type="text"
                      placeholder="Search name, email, phone, code..."
                      value={userSearchQuery}
                      onChange={(e) => setUserSearchQuery(e.target.value)}
                      className="w-full sm:w-64 bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2 text-xs text-white focus:border-indigo-500/60 focus:outline-none"
                    />
                  </div>

                  <div className="space-y-4">
                    {filteredUsers.map((usr) => {
                      const isBanned = usr.status === 'Banned';
                      const draftReason =
                        banReasonDrafts[usr.id] !== undefined
                          ? banReasonDrafts[usr.id]
                          : usr.banReason || '';
                      return (
                        <div
                          key={usr.id}
                          className={`bg-slate-950 p-4 rounded-xl border space-y-4 ${
                            isBanned
                              ? 'border-red-500/40'
                              : 'border-slate-800'
                          }`}
                        >
                          <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-3">
                            <div className="space-y-1">
                              <div className="flex flex-wrap items-center gap-2">
                                <h4 className="font-bold text-white text-sm">
                                  {usr.name}
                                </h4>
                                <span
                                  className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                                    isBanned
                                      ? 'bg-red-950/70 border-red-500/40 text-red-300'
                                      : 'bg-emerald-950/70 border-emerald-500/40 text-emerald-300'
                                  }`}
                                >
                                  {usr.status || 'Active'}
                                </span>
                                <span className="px-2 py-0.5 rounded-full bg-amber-950/60 border border-amber-500/40 text-amber-300 text-[10px] font-semibold">
                                  {usr.package || 'No Package'}
                                </span>
                              </div>
                              <p className="text-xs text-slate-400 font-mono">
                                {usr.email} • {usr.phone} • Code:{' '}
                                <span className="text-cyan-400">
                                  {usr.referralCode}
                                </span>
                              </p>
                            </div>

                            <div className="flex flex-wrap items-center gap-2">
                              <button
                                type="button"
                                onClick={() => {
                                  const nextStatus = isBanned
                                    ? 'Active'
                                    : 'Banned';
                                  const finalReason =
                                    nextStatus === 'Banned'
                                      ? draftReason.trim() ||
                                        'Violation of platform terms & policy.'
                                      : '';
                                  setUsers((prev) =>
                                    prev.map((u) =>
                                      u.id === usr.id
                                        ? {
                                            ...u,
                                            status: nextStatus,
                                            banReason: finalReason
                                          }
                                        : u
                                    )
                                  );
                                  syncDoc('users', usr.id, {
                                    status: nextStatus,
                                    banReason: finalReason
                                  });
                                  notify(
                                    nextStatus === 'Banned'
                                      ? `${usr.name} banned.`
                                      : `${usr.name} unbanned!`,
                                    nextStatus === 'Banned'
                                      ? 'error'
                                      : 'success'
                                  );
                                }}
                                className={`px-3.5 py-2 text-xs font-bold rounded-lg text-white transition ${
                                  isBanned
                                    ? 'bg-emerald-600 hover:bg-emerald-500'
                                    : 'bg-amber-600 hover:bg-amber-500'
                                }`}
                              >
                                {isBanned ? '✓ Unban User' : '🚫 Ban User'}
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  if (usr.id === currentUserId) {
                                    notify(
                                      'Cannot delete the currently active preview user.',
                                      'error'
                                    );
                                    return;
                                  }
                                  setUsers((prev) =>
                                    prev.filter((u) => u.id !== usr.id)
                                  );
                                  removeDoc('users', usr.id);
                                  notify(
                                    `${usr.name} deleted permanently.`,
                                    'info'
                                  );
                                }}
                                className="px-3.5 py-2 bg-red-600/80 hover:bg-red-600 text-xs font-bold rounded-lg text-white transition"
                              >
                                🗑 Delete
                              </button>
                            </div>
                          </div>

                          {/* Preset Ban Reasons & Custom Note */}
                          <div className="space-y-2 pt-2 border-t border-slate-800/80">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span className="text-[10px] font-semibold text-slate-400 uppercase mr-1">
                                Preset Reasons:
                              </span>
                              {[
                                'Fake TrxID',
                                'Fake payment screenshot',
                                'Multiple accounts',
                                'Suspicious activity',
                                'Policy violation'
                              ].map((preset) => (
                                <button
                                  key={preset}
                                  type="button"
                                  onClick={() =>
                                    setBanReasonDrafts((prev) => ({
                                      ...prev,
                                      [usr.id]: preset
                                    }))
                                  }
                                  className="px-2.5 py-1 rounded-full bg-slate-900 hover:bg-red-950/60 border border-slate-700 hover:border-red-500/40 text-[10px] font-semibold text-slate-300 hover:text-red-300 transition"
                                >
                                  {preset}
                                </button>
                              ))}
                            </div>
                            <input
                              type="text"
                              placeholder="Ban reason note (shown on user's Ban Card)..."
                              value={draftReason}
                              onChange={(e) =>
                                setBanReasonDrafts((prev) => ({
                                  ...prev,
                                  [usr.id]: e.target.value
                                }))
                              }
                              className="w-full bg-slate-900 border border-slate-800 rounded-lg px-3 py-2 text-xs text-red-200 placeholder-slate-500"
                            />
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end pt-2 border-t border-slate-800">
                            <div>
                              <label className="text-[10px] text-slate-400 uppercase font-semibold">
                                Deposit Wallet (৳)
                              </label>
                              <input
                                type="number"
                                value={usr.depositWallet}
                                onChange={(e) =>
                                  setUsers((prev) =>
                                    prev.map((u) =>
                                      u.id === usr.id
                                        ? {
                                            ...u,
                                            depositWallet: Number(
                                              e.target.value
                                            )
                                          }
                                        : u
                                    )
                                  )
                                }
                                className="w-full mt-1 bg-slate-900 border border-slate-700 rounded-lg p-2.5 text-xs text-blue-400 font-mono"
                              />
                            </div>
                            <div>
                              <label className="text-[10px] text-slate-400 uppercase font-semibold">
                                Earnings Wallet (৳)
                              </label>
                              <input
                                type="number"
                                value={usr.earningsWallet}
                                onChange={(e) =>
                                  setUsers((prev) =>
                                    prev.map((u) =>
                                      u.id === usr.id
                                        ? {
                                            ...u,
                                            earningsWallet: Number(
                                              e.target.value
                                            )
                                          }
                                        : u
                                    )
                                  )
                                }
                                className="w-full mt-1 bg-slate-900 border border-slate-700 rounded-lg p-2.5 text-xs text-emerald-400 font-mono"
                              />
                            </div>
                            <button
                              type="button"
                              onClick={() => {
                                syncDoc('users', usr.id, {
                                  depositWallet: Number(usr.depositWallet || 0),
                                  earningsWallet: Number(
                                    usr.earningsWallet || 0
                                  )
                                });
                                notify(
                                  `Updated balances for ${usr.name}!`,
                                  'success'
                                );
                              }}
                              className="w-full py-2.5 px-4 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold rounded-lg shadow-lg transition active:scale-95"
                            >
                              Update Balances
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {adminSubTab === 'reset' && (
                <ResetPanel onReset={resetAllData} notify={notify} />
              )}

              {adminSubTab === 'branding' && (
                <div className="bg-[#0d1526] border border-slate-800 p-4 md:p-6 rounded-2xl shadow-xl">
                  <BrandingEditor
                    key={brandingReady ? JSON.stringify(branding).length : 0}
                    branding={branding}
                    onSave={saveBranding}
                    notify={notify}
                  />
                </div>
              )}

              {adminSubTab === 'gateways' && (
                <div className="bg-[#0d1526] border border-slate-800 p-5 md:p-6 rounded-2xl shadow-xl space-y-6">
                  <div>
                    <h3 className="text-lg font-semibold text-white">
                      Payment Gateways, Branding & Limits
                    </h3>
                    <p className="text-xs text-slate-400 mt-0.5">
                      Configure deposit numbers, website logo, provider icons, and withdrawal rules.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                    <div>
                      <label className="text-xs font-semibold text-slate-300 block mb-1.5">
                        bKash Personal Number
                      </label>
                      <input
                        type="text"
                        value={gateways.bkash}
                        onChange={(e) =>
                          setGateways({ ...gateways, bkash: e.target.value })
                        }
                        className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-xs text-amber-400 font-mono"
                      />
                    </div>
                    <div>
                      <label className="text-xs font-semibold text-slate-300 block mb-1.5">
                        Nagad Personal Number
                      </label>
                      <input
                        type="text"
                        value={gateways.nagad}
                        onChange={(e) =>
                          setGateways({ ...gateways, nagad: e.target.value })
                        }
                        className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-xs text-amber-400 font-mono"
                      />
                    </div>
                    <div>
                      <label className="text-xs font-semibold text-slate-300 block mb-1.5">
                        Rocket Personal Number
                      </label>
                      <input
                        type="text"
                        value={gateways.rocket}
                        onChange={(e) =>
                          setGateways({ ...gateways, rocket: e.target.value })
                        }
                        className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-xs text-amber-400 font-mono"
                      />
                    </div>
                    <div>
                      <label className="text-xs font-semibold text-slate-300 block mb-1.5">
                        Binance Pay ID (USDT)
                      </label>
                      <input
                        type="text"
                        value={gateways.binance}
                        onChange={(e) =>
                          setGateways({ ...gateways, binance: e.target.value })
                        }
                        className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-xs text-white font-mono"
                      />
                    </div>
                    <div>
                      <label className="text-xs font-semibold text-slate-300 block mb-1.5">
                        Minimum Withdraw (৳)
                      </label>
                      <input
                        type="number"
                        value={gateways.minWithdraw}
                        onChange={(e) =>
                          setGateways({
                            ...gateways,
                            minWithdraw: Number(e.target.value)
                          })
                        }
                        className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-xs text-emerald-400 font-mono"
                      />
                    </div>
                    <div>
                      <label className="text-xs font-semibold text-slate-300 block mb-1.5">
                        Special Referral Code (10% Off)
                      </label>
                      <input
                        type="text"
                        value={gateways.specialReferral}
                        onChange={(e) =>
                          setGateways({
                            ...gateways,
                            specialReferral: e.target.value
                          })
                        }
                        className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-xs text-cyan-400 font-mono"
                      />
                    </div>
                  </div>

                  {/* Website Logo ekhon Branding tab theke */}
                  <div className="pt-3 border-t border-slate-800 space-y-2">
                    <h4 className="text-sm font-semibold text-slate-200">Website Logo</h4>
                    <p className="text-xs text-slate-400">
                      Logo, loading screen ar login portal ekhon <b>🎨 Branding</b> tab theke
                      change korben (database e save thake, refresh dileo jabe na).
                    </p>
                    <button
                      type="button"
                      onClick={() => setAdminSubTab('branding')}
                      className="px-4 py-2 rounded-lg bg-indigo-600/20 hover:bg-indigo-600/30 border border-indigo-500/40 text-indigo-300 text-xs font-semibold"
                    >
                      🎨 Branding tab e jan
                    </button>
                  </div>

                  {/* Provider Logo Upload / URL Section */}
                  <div className="pt-3 border-t border-slate-800 space-y-3">
                    <h4 className="text-sm font-semibold text-slate-200">
                      Provider Logos (Upload PNG/JPG or Paste URL)
                    </h4>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                      {[
                        { key: 'bkashIcon', label: 'bKash Logo' },
                        { key: 'nagadIcon', label: 'Nagad Logo' },
                        { key: 'rocketIcon', label: 'Rocket Logo' }
                      ].map((item) => (
                        <div
                          key={item.key}
                          className="bg-slate-950 border border-slate-800 rounded-xl p-3.5 space-y-2.5"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-semibold text-slate-300">
                              {item.label}
                            </span>
                            {gateways[item.key] && (
                              <button
                                type="button"
                                onClick={() =>
                                  setGateways((prev) => ({
                                    ...prev,
                                    [item.key]: ''
                                  }))
                                }
                                className="text-[10px] text-red-400 hover:text-red-300 font-semibold"
                              >
                                Remove
                              </button>
                            )}
                          </div>
                          {gateways[item.key] && (
                            <div className="h-16 bg-slate-900 border border-slate-800 rounded-lg flex items-center justify-center p-2">
                              <img
                                src={gateways[item.key]}
                                alt={item.label}
                                className="max-h-full max-w-full object-contain"
                              />
                            </div>
                          )}
                          <input
                            type="text"
                            placeholder="Paste PNG URL..."
                            value={
                              gateways[item.key]?.startsWith('data:')
                                ? ''
                                : gateways[item.key] || ''
                            }
                            onChange={(e) =>
                              setGateways({
                                ...gateways,
                                [item.key]: e.target.value
                              })
                            }
                            className="w-full bg-slate-900 border border-slate-800 rounded-lg p-2 text-xs text-white font-mono"
                          />
                          <label className="flex items-center justify-center gap-1.5 w-full py-2 rounded-lg bg-indigo-600/20 hover:bg-indigo-600/30 border border-indigo-500/40 text-indigo-300 text-xs font-semibold cursor-pointer transition">
                            <span>📤</span>
                            <span>Upload Logo File</span>
                            <input
                              type="file"
                              accept="image/png,image/jpeg,image/jpg,image/webp,image/svg+xml"
                              onChange={(e) => {
                                const file = e.target.files?.[0];
                                if (!file) return;
                                compressImageFile(file, 160)
                                  .then((data) => {
                                    setGateways((prev) => ({
                                      ...prev,
                                      [item.key]: data
                                    }));
                                    notify(
                                      `${item.label} select hoyeche. "Save All Settings" chapun.`,
                                      'info'
                                    );
                                  })
                                  .catch(() => notify('Logo load hoyni.', 'error'));
                              }}
                              className="hidden"
                            />
                          </label>
                        </div>
                      ))}
                    </div>
                  </div>
                  <button
                    onClick={saveGateways}
                    className="px-6 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-sm font-bold rounded-xl text-white shadow-lg"
                  >
                    Save All Settings & Gateways
                  </button>
                </div>
              )}
            </div>
          ) : userData?.status === 'Banned' ? (
            <div className="max-w-lg mx-auto my-8 bg-[#0d1526] border border-red-500/50 rounded-3xl p-6 md:p-8 text-center shadow-2xl space-y-5">
              <div className="w-16 h-16 mx-auto rounded-2xl bg-red-950/80 border border-red-500/40 flex items-center justify-center text-3xl">
                🚫
              </div>
              <div className="space-y-1.5">
                <span className="inline-flex items-center px-3 py-1 rounded-full bg-red-950/80 border border-red-500/40 text-red-300 text-[10px] font-bold uppercase tracking-wider">
                  Account Suspended
                </span>
                <h2 className="text-2xl font-extrabold text-red-400">
                  Your Account Has Been Banned
                </h2>
                <p className="text-xs text-slate-400">
                  আপনার অ্যাকাউন্টটি সাময়িকভাবে অথবা স্থায়ীভাবে সাসপেন্ড করা হয়েছে।
                </p>
              </div>
              <div className="bg-red-950/30 border border-red-500/30 rounded-2xl p-4 text-left space-y-1">
                <p className="text-[10px] font-bold uppercase tracking-wider text-red-300">
                  Reason for Ban / ব্যান করার কারণ
                </p>
                <p className="text-sm text-slate-100 font-medium">
                  {userData?.banReason || 'Violation of platform terms & policy.'}
                </p>
              </div>
              <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
                <a
                  href="https://t.me/Yours_support_admin"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 bg-sky-600 hover:bg-sky-500 text-white text-xs md:text-sm font-bold rounded-xl shadow-lg transition"
                >
                  <span>✈️</span>
                  <span>Contact Telegram Support</span>
                </a>
                {isAdmin ? (
                  <button
                    type="button"
                    onClick={() => {
                      setRole('admin');
                      setAdminSubTab('users');
                    }}
                    className="w-full sm:w-auto px-5 py-3 bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 text-xs font-semibold rounded-xl transition"
                  >
                    Manage in Admin Panel
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="w-full sm:w-auto px-5 py-3 bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 text-xs font-semibold rounded-xl transition"
                  >
                    Logout
                  </button>
                )}
              </div>
            </div>
          ) : activeTab === 'dashboard' ? (
            <div className="space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="bg-[#0d1526] border border-slate-800 p-5 rounded-2xl shadow-xl flex items-center space-x-4">
                  <span className="text-3xl bg-blue-950 p-3 rounded-xl border border-blue-800">
                    💳
                  </span>
                  <div>
                    <p className="text-xs text-slate-400">{t[lang].depositWallet}</p>
                    <h3 className="text-2xl font-bold text-blue-400 mt-1 font-mono">
                      ৳{(userData?.depositWallet || 0).toFixed(2)}
                    </h3>
                  </div>
                </div>
                <div className="bg-[#0d1526] border border-slate-800 p-5 rounded-2xl shadow-xl flex items-center space-x-4">
                  <span className="text-3xl bg-emerald-950 p-3 rounded-xl border border-emerald-800">
                    💰
                  </span>
                  <div>
                    <p className="text-xs text-slate-400">{t[lang].earningsWallet}</p>
                    <h3 className="text-2xl font-bold text-emerald-400 mt-1 font-mono">
                      ৳{(userData?.earningsWallet || 0).toFixed(2)}
                    </h3>
                  </div>
                </div>
                <div className="bg-[#0d1526] border border-slate-800 p-5 rounded-2xl shadow-xl flex items-center space-x-4">
                  <span className="text-3xl bg-amber-950 p-3 rounded-xl border border-amber-800">
                    ⭐
                  </span>
                  <div>
                    <p className="text-xs text-slate-400">{t[lang].activePackage}</p>
                    <h3 className="text-base md:text-lg font-bold text-amber-400 mt-1 truncate">
                      {userData?.package || t[lang].noPackage}
                    </h3>
                  </div>
                </div>
              </div>
              {renderDailyVerificationTasks()}
            </div>
          ) : activeTab === 'tasks' ? (
            renderDailyVerificationTasks()
          ) : activeTab === 'membership' ? (
            <div className="space-y-6">
              <div className="text-center max-w-2xl mx-auto">
                <h2 className="text-2xl md:text-3xl font-bold text-amber-400 mb-2">
                  Select Membership Plan
                </h2>
                <p className="text-xs md:text-sm text-slate-400">
                  Choose a tier that fits your daily availability. Upgrades take effect immediately and quota resets every 24 hours.
                </p>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                {packages.map((pkg) => {
                  const isActive = userData?.package === pkg.name;
                  return (
                    <div
                      key={pkg.id}
                      className={`bg-[#0d1526] border rounded-2xl p-5 flex flex-col justify-between space-y-5 shadow-xl ${
                        isActive ? 'border-emerald-500/60' : 'border-slate-800'
                      }`}
                    >
                      <div>
                        <div className="flex justify-between items-center">
                          <h3 className="text-lg font-bold text-white">{pkg.name}</h3>
                          {isActive && (
                            <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-950 text-emerald-400 border border-emerald-500/40 font-bold">
                              Active
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-slate-400 mt-1">{pkg.desc}</p>
                        <p className="text-3xl font-extrabold text-amber-400 mt-4">
                          ৳{pkg.price}
                          <span className="text-xs text-slate-400 font-normal">
                            {' '}
                            / {pkg.validity}
                          </span>
                        </p>
                        <div className="grid grid-cols-2 gap-2 bg-slate-950 p-3 rounded-xl border border-slate-800 mt-4 text-center">
                          <div>
                            <p className="text-[10px] text-slate-400 uppercase">
                              Daily Tasks
                            </p>
                            <p className="text-sm font-bold text-white">
                              {pkg.dailyTasks} Tasks
                            </p>
                          </div>
                          <div>
                            <p className="text-[10px] text-slate-400 uppercase">
                              Daily Cap
                            </p>
                            <p className="text-sm font-bold text-emerald-400">
                              ৳{pkg.dailyPotential}
                            </p>
                          </div>
                        </div>
                        <div className="space-y-1.5 mt-4">
                          {pkg.features?.map((feat, idx) => (
                            <div
                              key={idx}
                              className="flex items-center gap-2 text-xs text-slate-300"
                            >
                              <span className="text-emerald-400 font-bold">✓</span>
                              <span>{feat}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                      <button
                        onClick={() => handleBuyPackage(pkg)}
                        className="w-full py-2.5 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 text-xs font-extrabold rounded-xl"
                      >
                        {isActive ? 'Active Plan' : `Activate for ৳${pkg.price}`}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          ) : activeTab === 'deposit' ? (
            <div className="space-y-6 max-w-5xl mx-auto">
              <div className="bg-[#0d1526] border border-slate-800/80 rounded-2xl p-5 md:p-7 shadow-2xl space-y-6">
                {/* Header */}
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
                  <div>
                    <h2 className="text-xl md:text-2xl font-extrabold text-white tracking-tight">
                      Deposit to Deposit Wallet
                    </h2>
                    <p className="text-xs text-slate-400 mt-1">
                      Approved deposits credit Deposit Wallet for membership purchases.
                    </p>
                  </div>
                  <div className="px-4 py-1.5 rounded-full bg-amber-950/60 border border-amber-500/40 text-amber-300 text-xs font-extrabold font-mono whitespace-nowrap">
                    Deposit Wallet: ৳{(userData?.depositWallet || 0).toFixed(2)}
                  </div>
                </div>

                {/* 3 Provider Cards */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {[
                    {
                      id: 'bKash',
                      label: 'bKash',
                      sub: 'Personal / Send Money',
                      badge: 'Instant',
                      number: gateways.bkash,
                      borderActive: 'border-pink-500 ring-1 ring-pink-500/40',
                      topBar: 'border-t-pink-500',
                      badgeCls: 'bg-pink-950/80 text-pink-300 border-pink-500/40',
                      checkCls: 'bg-pink-500 text-white',
                      boxCls: 'bg-pink-950/20 border-pink-500/40',
                      iconUrl: gateways.bkashIcon,
                      logo: (
                        <svg viewBox="0 0 40 40" className="w-11 h-11" fill="none">
                          <path d="M21.5 6L12 18.5L22.5 21L21.5 6Z" fill="#ec4899" />
                          <path d="M22.5 21L31 18L21.5 6L22.5 21Z" fill="#f472b6" />
                          <path d="M12 18.5L9 31L22.5 21L12 18.5Z" fill="#db2777" />
                          <path d="M22.5 21L19 34L31 18L22.5 21Z" fill="#be185d" />
                        </svg>
                      )
                    },
                    {
                      id: 'Nagad',
                      label: 'Nagad',
                      sub: 'Personal / Send Money',
                      badge: 'Fast',
                      number: gateways.nagad,
                      borderActive: 'border-amber-500 ring-1 ring-amber-500/40',
                      topBar: 'border-t-amber-500',
                      badgeCls: 'bg-amber-950/80 text-amber-300 border-amber-500/40',
                      checkCls: 'bg-amber-500 text-slate-950',
                      boxCls: 'bg-amber-950/20 border-amber-500/40',
                      iconUrl: gateways.nagadIcon,
                      logo: (
                        <svg viewBox="0 0 40 40" className="w-11 h-11" fill="none">
                          <circle cx="20" cy="20" r="14" stroke="#f97316" strokeWidth="3.5" />
                          <path d="M14 23C15.5 16.5 24.5 16.5 26 23" stroke="#fbbf24" strokeWidth="3" strokeLinecap="round" />
                          <circle cx="20" cy="14" r="2.5" fill="#fb923c" />
                        </svg>
                      )
                    },
                    {
                      id: 'Rocket',
                      label: 'Rocket',
                      sub: 'Personal / Send Money',
                      badge: 'Verified',
                      number: gateways.rocket,
                      borderActive: 'border-purple-500 ring-1 ring-purple-500/40',
                      topBar: 'border-t-purple-500',
                      badgeCls: 'bg-purple-950/80 text-purple-300 border-purple-500/40',
                      checkCls: 'bg-purple-500 text-white',
                      boxCls: 'bg-purple-950/20 border-purple-500/40',
                      iconUrl: gateways.rocketIcon,
                      logo: (
                        <svg viewBox="0 0 40 40" className="w-11 h-11" fill="none">
                          <path d="M26 10C20 11 14 17 13 23L17 27C23 26 29 20 30 14L26 10Z" fill="#a855f7" />
                          <path d="M13 23L9 27L13 27L13 23Z" fill="#c084fc" />
                          <path d="M17 27L13 31L13 27L17 27Z" fill="#c084fc" />
                          <circle cx="22.5" cy="17.5" r="2.5" fill="#f3e8ff" />
                        </svg>
                      )
                    }
                  ].map((provider) => {
                    const isSelected = depositMethod === provider.id;
                    return (
                      <button
                        key={provider.id}
                        type="button"
                        onClick={() => setDepositMethod(provider.id)}
                        className={`text-left bg-[#09111f] rounded-2xl p-4 border-t-4 border transition space-y-3 ${provider.topBar} ${
                          isSelected
                            ? provider.borderActive
                            : 'border-slate-800 hover:border-slate-700'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-3 min-w-0">
                            <div className="w-20 h-14 rounded-xl bg-slate-800/90 border border-slate-700/70 flex items-center justify-center shrink-0 overflow-hidden p-1.5">
                              {provider.iconUrl ? (
                                <img
                                  src={provider.iconUrl}
                                  alt={provider.label}
                                  className="w-full h-full object-contain"
                                />
                              ) : (
                                provider.logo
                              )}
                            </div>
                            <div className="min-w-0">
                              <p className="text-sm font-bold text-white truncate">
                                {provider.label}
                              </p>
                              <p className="text-[11px] text-slate-400 truncate">
                                {provider.sub}
                              </p>
                            </div>
                          </div>
                          <div className="flex items-center gap-1.5 shrink-0">
                            <span
                              className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${provider.badgeCls}`}
                            >
                              {provider.badge}
                            </span>
                            {isSelected && (
                              <span
                                className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-extrabold ${provider.checkCls}`}
                              >
                                ✓
                              </span>
                            )}
                          </div>
                        </div>
                        <div className="bg-slate-950/90 border border-slate-800 rounded-xl px-3.5 py-2 font-mono text-sm font-bold text-amber-400 tracking-wide">
                          {provider.number}
                        </div>
                        <p className="text-[11px] text-slate-400">
                          Min ৳200 • Max ৳50,000
                        </p>
                      </button>
                    );
                  })}
                </div>

                {/* Highlighted Selected Provider Info Box */}
                {(() => {
                  const activeNumber =
                    gateways[depositMethod.toLowerCase()] || gateways.bkash;
                  const activeIconUrl =
                    gateways[`${depositMethod.toLowerCase()}Icon`] || '';
                  const accentClass =
                    depositMethod === 'bKash'
                      ? 'bg-pink-950/20 border-pink-500/40'
                      : depositMethod === 'Nagad'
                      ? 'bg-amber-950/20 border-amber-500/40'
                      : 'bg-purple-950/20 border-purple-500/40';
                  return (
                    <div
                      className={`rounded-2xl border p-4 md:p-5 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 ${accentClass}`}
                    >
                      <div className="space-y-1.5">
                        <div className="flex items-center gap-2.5">
                          {activeIconUrl && (
                            <img
                              src={activeIconUrl}
                              alt={depositMethod}
                              className="w-7 h-7 rounded object-contain bg-slate-900/70 p-0.5 border border-slate-700/60"
                            />
                          )}
                          <span className="text-sm font-extrabold text-white">
                            {depositMethod}
                          </span>
                          <span className="text-xs text-slate-400">
                            (Personal / Send Money)
                          </span>
                        </div>
                        <p className="text-xs text-amber-300 font-medium">
                          {depositMethod} App থেকে Send Money করে সঠিক TrxID এবং পেমেন্ট স্ক্রিনশট জমা দিন।
                        </p>
                        <p className="text-base font-extrabold font-mono text-white tracking-wider">
                          {activeNumber}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => copyToClipboard(activeNumber)}
                        className="px-4 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-extrabold whitespace-nowrap shadow-lg transition active:scale-95"
                      >
                        📋 Copy Number
                      </button>
                    </div>
                  );
                })()}

                {/* 2-Column Deposit Form */}
                <form onSubmit={handleDepositSubmit} className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="text-xs font-semibold text-slate-300 block mb-1.5">
                        Deposit Amount (BDT)
                      </label>
                      <input
                        type="number"
                        required
                        placeholder="1000"
                        value={depositAmount}
                        onChange={(e) => setDepositAmount(e.target.value)}
                        className="w-full bg-[#070d18] border border-slate-800 focus:border-amber-500/60 focus:outline-none rounded-xl p-3 text-sm text-white"
                      />
                    </div>
                    <div>
                      <label className="text-xs font-semibold text-slate-300 block mb-1.5">
                        Sender Wallet Number
                      </label>
                      <input
                        type="text"
                        required
                        placeholder="01755998866"
                        value={senderPhone}
                        onChange={(e) => setSenderPhone(e.target.value)}
                        className="w-full bg-[#070d18] border border-slate-800 focus:border-amber-500/60 focus:outline-none rounded-xl p-3 text-sm text-white font-mono"
                      />
                    </div>
                    <div>
                      <label className="text-xs font-semibold text-slate-300 block mb-1.5">
                        Transaction ID (TrxID)
                      </label>
                      <input
                        type="text"
                        required
                        placeholder="E.G., BKS9482012"
                        value={depositTrxId}
                        onChange={(e) => setDepositTrxId(e.target.value)}
                        className="w-full bg-[#070d18] border border-slate-800 focus:border-amber-500/60 focus:outline-none rounded-xl p-3 text-sm text-white font-mono uppercase"
                      />
                    </div>
                    <div>
                      <label className="text-xs font-semibold text-slate-300 block mb-1.5">
                        Target Membership Tier (Optional)
                      </label>
                      <select
                        value={targetTier}
                        onChange={(e) => setTargetTier(e.target.value)}
                        className="w-full bg-[#070d18] border border-slate-800 focus:border-amber-500/60 focus:outline-none rounded-xl p-3 text-sm text-white"
                      >
                        <option value="Direct Balance">Direct Balance</option>
                        {packages.map((p) => (
                          <option key={p.id} value={`${p.name} — ৳${p.price}`}>
                            {p.name} — ৳{p.price}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  {/* Screenshot Upload */}
                  <div>
                    <label className="text-xs font-semibold text-slate-300 block mb-1.5">
                      Payment Screenshot Proof (PNG, JPG, JPEG){' '}
                      <span className="text-red-400">* Required</span>
                    </label>
                    <div className="flex flex-wrap items-center gap-3">
                      <label
                        className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border text-xs font-semibold cursor-pointer transition ${
                          depositScreenshotError
                            ? 'bg-red-950/50 hover:bg-red-900/50 border-red-500/70 text-red-200'
                            : 'bg-slate-800/90 hover:bg-slate-700 border-slate-700 text-slate-200'
                        }`}
                      >
                        <span>📤</span>
                        <span>Choose File</span>
                        <input
                          type="file"
                          accept="image/png,image/jpeg,image/jpg"
                          onChange={handleDepositFileChange}
                          className="hidden"
                        />
                      </label>
                      {depositScreenshotName ? (
                        <span className="text-xs text-emerald-400 font-medium">
                          ✓ {depositScreenshotName}
                        </span>
                      ) : (
                        <span className="text-[11px] text-amber-400/90">
                          Screenshot is required to submit
                        </span>
                      )}
                    </div>

                    {depositScreenshotError && (
                      <div className="mt-3 flex items-start gap-3 rounded-xl bg-red-950/60 border border-red-500/50 p-3.5 text-xs shadow-lg">
                        <span className="text-base leading-none shrink-0">⚠️</span>
                        <div className="space-y-0.5">
                          <p className="font-bold text-red-300">
                            Payment Screenshot Required!
                          </p>
                          <p className="text-red-200/80">
                            অনুগ্রহ করে পেমেন্টের স্ক্রিনশট আপলোড করুন। স্ক্রিনশট ছাড়া ডিপোজিট রিকোয়েস্ট সাবমিট করা যাবে না।
                          </p>
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="pt-1">
                    <button
                      type="submit"
                      className="px-6 py-3 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs md:text-sm font-extrabold shadow-lg shadow-amber-900/20 transition active:scale-95"
                    >
                      Submit Deposit Request
                    </button>
                  </div>
                </form>
              </div>

              <div className="bg-[#0d1526] border border-slate-800 p-5 rounded-2xl shadow-xl overflow-x-auto">
                <h3 className="text-base font-semibold text-white mb-3">
                  Deposit Audit Log
                </h3>
                <table className="w-full text-left text-xs text-slate-300">
                  <thead>
                    <tr className="border-b border-slate-800 text-slate-400 uppercase text-[10px]">
                      <th className="py-2 px-3">TrxID</th>
                      <th className="py-2 px-3">Method</th>
                      <th className="py-2 px-3">Amount</th>
                      <th className="py-2 px-3">Target</th>
                      <th className="py-2 px-3">Proof</th>
                      <th className="py-2 px-3">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/60">
                    {myDeposits.length === 0 ? (
                      <tr>
                        <td colSpan="6" className="py-6 text-center text-slate-500">
                          No deposits recorded yet.
                        </td>
                      </tr>
                    ) : (
                      myDeposits.map((d) => (
                        <tr key={d.id}>
                          <td className="py-2.5 px-3 font-mono font-bold text-white">
                            {d.trxId}
                          </td>
                          <td className="py-2.5 px-3">{d.method}</td>
                          <td className="py-2.5 px-3 text-emerald-400 font-bold">
                            ৳{d.amount}
                          </td>
                          <td className="py-2.5 px-3">{d.targetTier}</td>
                          <td className="py-2.5 px-3 text-sky-400">
                            {d.screenshotName ? `📎 ${d.screenshotName}` : '—'}
                          </td>
                          <td
                            className={`py-2.5 px-3 font-semibold ${
                              d.status === 'Approved'
                                ? 'text-emerald-400'
                                : d.status === 'Rejected'
                                ? 'text-red-400'
                                : 'text-amber-400'
                            }`}
                          >
                            {d.status}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          ) : activeTab === 'withdraw' ? (
            <div className="space-y-6 max-w-5xl mx-auto">
              <div className="bg-[#0d1526] border border-slate-800/80 rounded-2xl p-5 md:p-7 shadow-2xl space-y-6">
                {/* Header */}
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
                  <div>
                    <h2 className="text-xl md:text-2xl font-extrabold text-white tracking-tight">
                      Withdraw from Main Wallet
                    </h2>
                    <p className="text-xs text-slate-400 mt-1">
                      Limits: ৳{gateways.minWithdraw || 200} – ৳25,000 • Fee: 5% • KYC verification enforced when active.
                    </p>
                  </div>
                  <div className="px-4 py-1.5 rounded-full bg-emerald-950/70 border border-emerald-500/40 text-emerald-300 text-xs font-extrabold font-mono whitespace-nowrap">
                    Main Wallet: ৳{(userData?.earningsWallet || 0).toFixed(2)}
                  </div>
                </div>

                {/* 3 Provider Cards */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {[
                    {
                      id: 'bKash',
                      label: 'bKash',
                      sub: 'Personal / Send Money',
                      badge: 'Instant',
                      borderActive: 'border-pink-500 ring-1 ring-pink-500/40',
                      topBar: 'border-t-pink-500',
                      badgeCls: 'bg-pink-950/80 text-pink-300 border-pink-500/40',
                      checkCls: 'bg-pink-500 text-white',
                      iconUrl: gateways.bkashIcon,
                      logo: (
                        <svg viewBox="0 0 40 40" className="w-11 h-11" fill="none">
                          <path d="M21.5 6L12 18.5L22.5 21L21.5 6Z" fill="#ec4899" />
                          <path d="M22.5 21L31 18L21.5 6L22.5 21Z" fill="#f472b6" />
                          <path d="M12 18.5L9 31L22.5 21L12 18.5Z" fill="#db2777" />
                          <path d="M22.5 21L19 34L31 18L22.5 21Z" fill="#be185d" />
                        </svg>
                      )
                    },
                    {
                      id: 'Nagad',
                      label: 'Nagad',
                      sub: 'Personal / Send Money',
                      badge: 'Fast',
                      borderActive: 'border-amber-500 ring-1 ring-amber-500/40',
                      topBar: 'border-t-amber-500',
                      badgeCls: 'bg-amber-950/80 text-amber-300 border-amber-500/40',
                      checkCls: 'bg-amber-500 text-slate-950',
                      iconUrl: gateways.nagadIcon,
                      logo: (
                        <svg viewBox="0 0 40 40" className="w-11 h-11" fill="none">
                          <circle cx="20" cy="20" r="14" stroke="#f97316" strokeWidth="3.5" />
                          <path d="M14 23C15.5 16.5 24.5 16.5 26 23" stroke="#fbbf24" strokeWidth="3" strokeLinecap="round" />
                          <circle cx="20" cy="14" r="2.5" fill="#fb923c" />
                        </svg>
                      )
                    },
                    {
                      id: 'Rocket',
                      label: 'Rocket',
                      sub: 'Personal / Send Money',
                      badge: 'Verified',
                      borderActive: 'border-purple-500 ring-1 ring-purple-500/40',
                      topBar: 'border-t-purple-500',
                      badgeCls: 'bg-purple-950/80 text-purple-300 border-purple-500/40',
                      checkCls: 'bg-purple-500 text-white',
                      iconUrl: gateways.rocketIcon,
                      logo: (
                        <svg viewBox="0 0 40 40" className="w-11 h-11" fill="none">
                          <path d="M26 10C20 11 14 17 13 23L17 27C23 26 29 20 30 14L26 10Z" fill="#a855f7" />
                          <path d="M13 23L9 27L13 27L13 23Z" fill="#c084fc" />
                          <path d="M17 27L13 31L13 27L17 27Z" fill="#c084fc" />
                          <circle cx="22.5" cy="17.5" r="2.5" fill="#f3e8ff" />
                        </svg>
                      )
                    }
                  ].map((provider) => {
                    const isSelected = withdrawMethod === provider.id;
                    return (
                      <button
                        key={provider.id}
                        type="button"
                        onClick={() => setWithdrawMethod(provider.id)}
                        className={`text-left bg-[#09111f] rounded-2xl p-4 border-t-4 border transition space-y-3 ${provider.topBar} ${
                          isSelected
                            ? provider.borderActive
                            : 'border-slate-800 hover:border-slate-700'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-3 min-w-0">
                            <div className="w-20 h-14 rounded-xl bg-slate-800/90 border border-slate-700/70 flex items-center justify-center shrink-0 overflow-hidden p-1.5">
                              {provider.iconUrl ? (
                                <img
                                  src={provider.iconUrl}
                                  alt={provider.label}
                                  className="w-full h-full object-contain"
                                />
                              ) : (
                                provider.logo
                              )}
                            </div>
                            <div className="min-w-0">
                              <p className="text-sm font-bold text-white truncate">
                                {provider.label}
                              </p>
                              <p className="text-[11px] text-slate-400 truncate">
                                {provider.sub}
                              </p>
                            </div>
                          </div>
                          <div className="flex items-center gap-1.5 shrink-0">
                            <span
                              className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${provider.badgeCls}`}
                            >
                              {provider.badge}
                            </span>
                            {isSelected && (
                              <span
                                className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-extrabold ${provider.checkCls}`}
                              >
                                ✓
                              </span>
                            )}
                          </div>
                        </div>
                        <p className="text-[11px] text-slate-400">
                          Min ৳{gateways.minWithdraw || 200} • Max ৳25,000 • Fee 5%
                        </p>
                      </button>
                    );
                  })}
                </div>

                {/* 3-Column Form */}
                <form onSubmit={handleWithdrawSubmit} className="space-y-5">
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div>
                      <label className="text-xs font-semibold text-slate-300 block mb-1.5">
                        Payout Method
                      </label>
                      <select
                        value={withdrawMethod}
                        onChange={(e) => setWithdrawMethod(e.target.value)}
                        className="w-full bg-[#070d18] border border-slate-800 focus:border-emerald-500/60 focus:outline-none rounded-xl p-3 text-sm text-white"
                      >
                        <option value="bKash">bKash</option>
                        <option value="Nagad">Nagad</option>
                        <option value="Rocket">Rocket</option>
                      </select>
                    </div>
                    <div>
                      <label className="text-xs font-semibold text-slate-300 block mb-1.5">
                        Payment Account Number
                      </label>
                      <input
                        type="text"
                        required
                        placeholder="01755998866"
                        value={withdrawAccount}
                        onChange={(e) => setWithdrawAccount(e.target.value)}
                        className="w-full bg-[#070d18] border border-slate-800 focus:border-emerald-500/60 focus:outline-none rounded-xl p-3 text-sm text-white font-mono"
                      />
                    </div>
                    <div>
                      <label className="text-xs font-semibold text-slate-300 block mb-1.5">
                        Withdrawal Amount
                      </label>
                      <input
                        type="number"
                        required
                        placeholder={`Min ৳${gateways.minWithdraw || 200}`}
                        value={withdrawAmount}
                        onChange={(e) => setWithdrawAmount(e.target.value)}
                        className="w-full bg-[#070d18] border border-slate-800 focus:border-emerald-500/60 focus:outline-none rounded-xl p-3 text-sm text-white font-mono"
                      />
                    </div>
                  </div>

                  {/* Fee Breakdown Summary Box */}
                  {(() => {
                    const gross = Number(withdrawAmount) || 0;
                    const fee = Number((gross * 0.05).toFixed(2));
                    const net = Number(Math.max(0, gross - fee).toFixed(2));
                    return (
                      <div className="bg-[#070d18] border border-slate-800 rounded-2xl p-4 md:p-5 grid grid-cols-1 sm:grid-cols-3 gap-4">
                        <div>
                          <p className="text-xs text-slate-400">Request Amount</p>
                          <p className="text-base md:text-lg font-extrabold text-white font-mono mt-0.5">
                            ৳{gross.toFixed(2)}
                          </p>
                        </div>
                        <div>
                          <p className="text-xs text-slate-400">Charge / Fee (5%)</p>
                          <p className="text-base md:text-lg font-extrabold text-rose-400 font-mono mt-0.5">
                            -৳{fee.toFixed(2)}
                          </p>
                        </div>
                        <div>
                          <p className="text-xs text-slate-400">You Will Receive</p>
                          <p className="text-base md:text-lg font-extrabold text-emerald-400 font-mono mt-0.5">
                            ৳{net.toFixed(2)}
                          </p>
                        </div>
                      </div>
                    );
                  })()}

                  <div>
                    <button
                      type="submit"
                      className="px-6 py-3 rounded-xl bg-emerald-400 hover:bg-emerald-300 text-slate-950 text-xs md:text-sm font-extrabold shadow-lg shadow-emerald-900/20 transition active:scale-95"
                    >
                      Continue to Confirmation
                    </button>
                  </div>
                </form>
              </div>

              <div className="bg-[#0d1526] border border-slate-800 p-5 rounded-2xl shadow-xl overflow-x-auto">
                <h3 className="text-base font-semibold text-white mb-3">
                  Withdrawal Audit Log
                </h3>
                <table className="w-full text-left text-xs text-slate-300">
                  <thead>
                    <tr className="border-b border-slate-800 text-slate-400 uppercase text-[10px]">
                      <th className="py-2 px-3">Amount</th>
                      <th className="py-2 px-3">Method</th>
                      <th className="py-2 px-3">Status</th>
                      <th className="py-2 px-3">Payout TrxID</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/60">
                    {myWithdrawals.length === 0 ? (
                      <tr>
                        <td colSpan="4" className="py-6 text-center text-slate-500">
                          No withdrawals yet.
                        </td>
                      </tr>
                    ) : (
                      myWithdrawals.map((w) => (
                        <tr key={w.id}>
                          <td className="py-2.5 px-3 font-mono font-bold text-white">
                            ৳{Number(w.amount).toFixed(2)}
                          </td>
                          <td className="py-2.5 px-3">{w.method}</td>
                          <td
                            className={`py-2.5 px-3 font-semibold ${
                              w.status === 'Approved'
                                ? 'text-emerald-400'
                                : w.status === 'Rejected'
                                ? 'text-red-400'
                                : 'text-amber-400'
                            }`}
                          >
                            {w.status}
                          </td>
                          <td className="py-2.5 px-3 font-mono">{w.payoutTrxId}</td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          ) : activeTab === 'referral' ? (
            <div className="space-y-6 max-w-5xl mx-auto">
              {!userData?.package ? (
                <div className="bg-[#0d1526] border border-amber-500/30 p-8 rounded-2xl text-center space-y-4 shadow-2xl">
                  <div className="text-4xl">🔒</div>
                  <h3 className="text-lg font-bold text-white">
                    Referral Program Locked
                  </h3>
                  <p className="text-xs text-slate-400 max-w-md mx-auto">
                    Activate a membership package to unlock your referral link, Star Reward Badges, and cash bonuses.
                  </p>
                  <button
                    onClick={() => setActiveTab('membership')}
                    className="px-6 py-2.5 bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-extrabold rounded-xl"
                  >
                    Unlock by Purchasing Membership
                  </button>
                </div>
              ) : (
                <>
                  {/* Top Referral Network Card */}
                  <div className="bg-[#0d1526] border border-slate-800/80 rounded-2xl p-5 md:p-6 shadow-2xl space-y-5">
                    <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
                      <div>
                        <h2 className="text-xl md:text-2xl font-extrabold text-white tracking-tight">
                          Referral Program & Network
                        </h2>
                        <p className="text-xs text-slate-400 mt-1">
                          আপনার ইনভাইট লিংক শেয়ার করুন — ইনভাইট করা সদস্যরা মেম্বারশিপ অ্যাক্টিভ করলেই টার্গেট অনুযায়ী ক্যাশ বোনাস ও Star Reward Badge কালেক্ট করতে পারবেন।
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          notify(
                            `Referral status refreshed! Active: ${myActiveReferralCount} / Total: ${myReferralCount}`,
                            'info'
                          )
                        }
                        className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-amber-300 text-xs font-bold whitespace-nowrap transition active:scale-95"
                      >
                        ↻ Refresh Status
                      </button>
                    </div>

                    {/* 4 Stat Cards */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
                      <div className="bg-[#09111f] border border-slate-800 rounded-2xl p-4 flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                            Your Referral Code
                          </p>
                          <p className="text-base font-extrabold text-amber-400 font-mono mt-1 truncate">
                            {myReferralCodeDisplay}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => copyToClipboard(myReferralCodeDisplay)}
                          className="w-9 h-9 rounded-xl bg-amber-950/60 hover:bg-amber-900/70 border border-amber-500/40 text-amber-300 flex items-center justify-center shrink-0 transition"
                          title="Copy Code"
                        >
                          📋
                        </button>
                      </div>

                      <div className="bg-[#09111f] border border-slate-800 rounded-2xl p-4">
                        <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                          Total Invites
                        </p>
                        <p className="text-2xl font-extrabold text-white mt-1 font-mono">
                          {myReferralCount}
                        </p>
                        <p className="text-[11px] text-slate-400 mt-0.5">
                          {myInactiveReferralCount} without membership
                        </p>
                      </div>

                      <div className="bg-[#07191d] border border-emerald-500/40 rounded-2xl p-4">
                        <p className="text-[10px] font-bold uppercase tracking-wider text-emerald-400">
                          Active Membership Invites
                        </p>
                        <p className="text-2xl font-extrabold text-emerald-400 mt-1 font-mono">
                          {myActiveReferralCount}{' '}
                          <span className="text-xs font-semibold text-slate-400">
                            / 10
                          </span>
                        </p>
                        <p className="text-[11px] text-emerald-300/80 mt-0.5">
                          Counts for Cash Bonus
                        </p>
                      </div>

                      <div className="bg-[#18150f] border border-amber-500/40 rounded-2xl p-4">
                        <p className="text-[10px] font-bold uppercase tracking-wider text-amber-400">
                          Referral Earnings
                        </p>
                        <p className="text-2xl font-extrabold text-amber-300 mt-1 font-mono">
                          ৳{Number(userData?.referralEarnings || 0).toFixed(2)}
                        </p>
                        <p className="text-[11px] text-slate-400 mt-0.5">
                          Credited to Main Wallet
                        </p>
                      </div>
                    </div>

                    {/* Direct Invite Link Bar */}
                    <div className="space-y-1.5">
                      <label className="text-xs font-semibold text-slate-300 block">
                        Your Direct Invite Link
                      </label>
                      <div className="flex flex-col sm:flex-row gap-2.5">
                        <input
                          readOnly
                          value={directInviteLink}
                          className="flex-1 bg-[#070d18] border border-slate-800 rounded-xl px-4 py-3 text-xs md:text-sm text-white font-mono"
                        />
                        <button
                          type="button"
                          onClick={() => copyToClipboard(directInviteLink)}
                          className="px-5 py-3 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs md:text-sm font-extrabold whitespace-nowrap shadow-lg transition active:scale-95"
                        >
                          📋 Copy Invite Link
                        </button>
                      </div>
                    </div>

                    {/* Reward Badge Rank Banner */}
                    <div className="bg-gradient-to-r from-amber-950/30 via-[#0d1526] to-[#0d1526] border border-amber-500/35 rounded-2xl p-4 flex items-center gap-3.5">
                      <div className="w-11 h-11 rounded-xl bg-amber-950/70 border border-amber-500/40 flex items-center justify-center text-xl shrink-0">
                        🏅
                      </div>
                      <div>
                        <p className="text-[10px] font-bold uppercase tracking-wider text-amber-400">
                          Your Reward Badge Rank
                        </p>
                        <p className="text-xs md:text-sm text-slate-200 mt-0.5">
                          10 জন অ্যাক্টিভ মেম্বারশিপ ইনভাইট পূরণ করলে{' '}
                          <strong className="text-amber-300">1 Star</strong> ব্যাজ ও{' '}
                          <strong className="text-emerald-400">৳5,500</strong> বোনাস আনলক হবে।
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Referral Target Cash Bonuses & Star Badges Card */}
                  <div className="bg-[#0d1526] border border-slate-800/80 rounded-2xl p-5 md:p-6 shadow-2xl space-y-5">
                    <div className="space-y-2">
                      <h3 className="text-lg font-bold text-white flex items-center gap-2">
                        <span className="text-amber-400">🎁</span>
                        <span>Referral Target Cash Bonuses & Star Badges</span>
                      </h3>
                      <p className="text-xs text-slate-400">
                        শুধুমাত্র যারা আপনার রেফারেল কোড দিয়ে অ্যাকাউন্ট খুলে{' '}
                        <strong className="text-slate-200">মেম্বারশিপ অ্যাক্টিভ</strong>{' '}
                        করবে, তারাই টার্গেটে যুক্ত হবে। শুধু অ্যাকাউন্ট খুললে টাকা যোগ হবে না।
                      </p>
                      <div className="pt-1">
                        <span className="inline-flex items-center px-3 py-1 rounded-full bg-emerald-950/70 border border-emerald-500/40 text-emerald-300 text-[11px] font-bold">
                          Active Invites: {myActiveReferralCount} / Total: {myReferralCount}
                        </span>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      {[
                        {
                          id: 'star1',
                          stars: '★',
                          label: '1 STAR',
                          target: 10,
                          bonus: 5500,
                          badgeCls:
                            'bg-amber-950/70 border-amber-500/40 text-amber-300'
                        },
                        {
                          id: 'star2',
                          stars: '★★',
                          label: '2 STAR',
                          target: 20,
                          bonus: 12500,
                          badgeCls:
                            'bg-emerald-950/70 border-emerald-500/40 text-emerald-300'
                        },
                        {
                          id: 'star3',
                          stars: '★★★',
                          label: '3 STAR',
                          target: 50,
                          bonus: 27500,
                          badgeCls:
                            'bg-amber-950/70 border-amber-500/40 text-amber-300'
                        }
                      ].map((tier) => {
                        const pct = Math.min(
                          100,
                          Math.round((myActiveReferralCount / tier.target) * 100)
                        );
                        const remaining = Math.max(
                          0,
                          tier.target - myActiveReferralCount
                        );
                        const unlocked = myActiveReferralCount >= tier.target;
                        const claimed = Boolean(claimedRefMilestones[tier.id]);

                        return (
                          <div
                            key={tier.id}
                            className={`bg-[#09111f] border rounded-2xl p-5 flex flex-col justify-between space-y-4 ${
                              unlocked
                                ? 'border-emerald-500/50'
                                : 'border-slate-800'
                            }`}
                          >
                            <div className="space-y-3">
                              <div className="flex items-center justify-between gap-2">
                                <span
                                  className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full border text-[10px] font-extrabold tracking-wide ${tier.badgeCls}`}
                                >
                                  <span>{tier.stars}</span>
                                  <span>{tier.label}</span>
                                </span>
                                <span
                                  className={`px-2.5 py-0.5 rounded-full text-[10px] font-semibold border ${
                                    claimed
                                      ? 'bg-emerald-950/70 border-emerald-500/40 text-emerald-300'
                                      : unlocked
                                      ? 'bg-amber-950/70 border-amber-500/40 text-amber-300'
                                      : 'bg-slate-800/80 border-slate-700 text-slate-400'
                                  }`}
                                >
                                  {claimed
                                    ? 'Claimed'
                                    : unlocked
                                    ? 'Unlocked'
                                    : 'Locked'}
                                </span>
                              </div>

                              <div>
                                <h4 className="text-xl font-extrabold text-white">
                                  {tier.target} Invites
                                </h4>
                                <p className="text-sm font-extrabold text-emerald-400 mt-1">
                                  Reward: ৳{tier.bonus.toLocaleString()} Cash Bonus
                                </p>
                                <p className="text-[11px] text-amber-400/90 mt-0.5">
                                  (Must have active membership)
                                </p>
                              </div>

                              <div className="space-y-1.5 pt-1">
                                <div className="flex justify-between items-center text-[11px]">
                                  <span className="text-slate-400">
                                    Active Members
                                  </span>
                                  <span className="font-bold text-amber-400 font-mono">
                                    {myActiveReferralCount} / {tier.target} ({pct}%)
                                  </span>
                                </div>
                                <div className="w-full h-1.5 bg-slate-800 rounded-full overflow-hidden">
                                  <div
                                    className="h-full bg-gradient-to-r from-amber-400 to-emerald-400 rounded-full transition-all duration-500"
                                    style={{ width: `${pct}%` }}
                                  />
                                </div>
                                <p className="text-[11px] text-slate-400 pt-1">
                                  {unlocked
                                    ? `অভিনন্দন! আপনার ${tier.label} বোনাস কালেক্ট করার জন্য প্রস্তুত।`
                                    : `কালেক্ট করতে আরও ${remaining} জন অ্যাক্টিভ মেম্বারশিপ ইনভাইট প্রয়োজন।`}
                                </p>
                              </div>
                            </div>

                            {claimed ? (
                              <button
                                disabled
                                className="w-full py-2.5 rounded-xl bg-emerald-950/60 border border-emerald-500/40 text-emerald-300 text-xs font-bold cursor-not-allowed"
                              >
                                ✓ Claimed (৳{tier.bonus.toLocaleString()})
                              </button>
                            ) : unlocked ? (
                              <button
                                type="button"
                                onClick={() => {
                                  setClaimedRefMilestones((prev) => ({
                                    ...prev,
                                    [tier.id]: true
                                  }));
                                  updateCurrentUser({
                                    earningsWallet: Number(
                                      (
                                        (userData.earningsWallet || 0) +
                                        tier.bonus
                                      ).toFixed(2)
                                    ),
                                    referralEarnings: Number(
                                      (
                                        (userData.referralEarnings || 0) +
                                        tier.bonus
                                      ).toFixed(2)
                                    )
                                  });
                                  triggerConfetti();
                                  notify(
                                    `🎉 Claimed ৳${tier.bonus.toLocaleString()} ${tier.label} Cash Bonus!`,
                                    'success'
                                  );
                                }}
                                className="w-full py-2.5 rounded-xl bg-gradient-to-r from-amber-400 to-emerald-400 hover:from-amber-300 hover:to-emerald-300 text-slate-950 text-xs font-extrabold shadow-lg transition active:scale-95"
                              >
                                🎉 Claim ৳{tier.bonus.toLocaleString()} Bonus
                              </button>
                            ) : (
                              <button
                                disabled
                                className="w-full py-2.5 rounded-xl bg-slate-800/80 border border-slate-700/80 text-slate-400 text-xs font-semibold cursor-not-allowed"
                              >
                                🔒 Locked ({myActiveReferralCount}/{tier.target} Active)
                              </button>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* Your Invited Members Card */}
                  <div className="bg-[#0d1526] border border-slate-800/80 rounded-2xl p-5 md:p-6 shadow-2xl space-y-5">
                    <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 border-b border-slate-800/80 pb-4">
                      <div>
                        <h3 className="text-lg font-bold text-white flex items-center gap-2">
                          <span className="text-sky-400">👥</span>
                          <span>Your Invited Members ({myReferralCount})</span>
                        </h3>
                        <p className="text-xs text-slate-400 mt-1">
                          সদস্যরা মেম্বারশিপ কিনলে এখানে{' '}
                          <strong className="text-emerald-400">Active Membership ✓</strong>{' '}
                          দেখাবে এবং আপনার টার্গেটে যুক্ত হবে।
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        {[
                          { id: 'all', label: `All (${myReferralCount})` },
                          {
                            id: 'active',
                            label: `Active Membership (${myActiveReferralCount})`
                          },
                          {
                            id: 'inactive',
                            label: `No Membership (${myInactiveReferralCount})`
                          }
                        ].map((tab) => {
                          const isSelected = refFilter === tab.id;
                          return (
                            <button
                              key={tab.id}
                              type="button"
                              onClick={() => setRefFilter(tab.id)}
                              className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition whitespace-nowrap ${
                                isSelected
                                  ? 'bg-amber-400 text-slate-950 shadow'
                                  : 'bg-[#09111f] border border-slate-700/80 text-slate-300 hover:bg-slate-800'
                              }`}
                            >
                              {tab.label}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {(() => {
                      const filteredInvited = myInvitedUsers.filter((u) => {
                        if (refFilter === 'active') return Boolean(u.package);
                        if (refFilter === 'inactive') return !u.package;
                        return true;
                      });

                      if (filteredInvited.length === 0) {
                        return (
                          <div className="border border-dashed border-slate-700/80 rounded-2xl bg-[#09111f]/60 py-10 px-4 text-center">
                            <p className="text-xs md:text-sm text-slate-400">
                              {myReferralCount === 0
                                ? 'এখনো কেউ আপনার ইনভাইট লিংক দিয়ে জয়েন করেনি। উপরের Invite Link শেয়ার করুন!'
                                : 'এই ফিল্টারে কোনো সদস্য পাওয়া যায়নি।'}
                            </p>
                          </div>
                        );
                      }

                      return (
                        <div className="space-y-2.5">
                          {filteredInvited.map((member) => (
                            <div
                              key={member.id}
                              className="bg-[#09111f] border border-slate-800 rounded-xl p-4 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3"
                            >
                              <div>
                                <p className="text-sm font-bold text-white">
                                  {member.name}
                                </p>
                                <p className="text-xs text-slate-400 font-mono">
                                  {member.email} • {member.phone}
                                </p>
                              </div>
                              {member.package ? (
                                <span className="px-3 py-1 rounded-full bg-emerald-950/70 border border-emerald-500/40 text-emerald-300 text-xs font-bold whitespace-nowrap">
                                  Active Membership ✓ ({member.package})
                                </span>
                              ) : (
                                <span className="px-3 py-1 rounded-full bg-slate-800 border border-slate-700 text-slate-400 text-xs font-semibold whitespace-nowrap">
                                  No Membership
                                </span>
                              )}
                            </div>
                          ))}
                        </div>
                      );
                    })()}
                  </div>
                </>
              )}
            </div>
          ) : activeTab === 'history' ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="bg-[#0d1526] border border-slate-800 p-5 rounded-2xl space-y-3">
                <h3 className="text-lg font-semibold text-white">Deposit History</h3>
                {myDeposits.map((d) => (
                  <div
                    key={d.id}
                    className="bg-slate-950 p-3 rounded-xl border border-slate-800 flex justify-between text-xs"
                  >
                    <div>
                      <p className="font-bold text-blue-400">
                        ৳{d.amount} ({d.method})
                      </p>
                      <p className="text-slate-400 text-[10px]">TrxID: {d.trxId}</p>
                    </div>
                    <span className="font-semibold text-emerald-400">{d.status}</span>
                  </div>
                ))}
              </div>
              <div className="bg-[#0d1526] border border-slate-800 p-5 rounded-2xl space-y-3">
                <h3 className="text-lg font-semibold text-white">
                  Withdrawal History
                </h3>
                {myWithdrawals.map((w) => (
                  <div
                    key={w.id}
                    className="bg-slate-950 p-3 rounded-xl border border-slate-800 flex justify-between text-xs"
                  >
                    <div>
                      <p className="font-bold text-emerald-400">
                        ৳{w.amount} ({w.method})
                      </p>
                      <p className="text-slate-400 text-[10px]">Acc: {w.account}</p>
                    </div>
                    <span className="font-semibold text-amber-400">{w.status}</span>
                  </div>
                ))}
              </div>
            </div>
          ) : activeTab === 'profile' ? (
            <div className="max-w-xl mx-auto space-y-5">
              <h2 className="text-2xl font-extrabold text-blue-400 flex items-center gap-2.5 tracking-tight">
                <span className="text-purple-400">👤</span>
                <span>User Profile Settings</span>
              </h2>
              <div className="bg-[#0d1526] border border-slate-800/80 p-6 md:p-7 rounded-2xl shadow-2xl space-y-5">
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    updateCurrentUser({ name: profileName });
                    notify('Profile name updated!', 'success');
                  }}
                  className="space-y-4"
                >
                  <div>
                    <label className="text-xs font-medium text-slate-300 block mb-1.5">
                      Full Name (Editable)
                    </label>
                    <input
                      type="text"
                      required
                      value={profileName}
                      onChange={(e) => setProfileName(e.target.value)}
                      className="w-full bg-[#070d18] border border-slate-800 focus:border-blue-500/60 focus:outline-none rounded-xl px-4 py-3 text-sm text-white"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-medium text-slate-300 block mb-1.5">
                      Email Address (Locked)
                    </label>
                    <input
                      disabled
                      value={userData?.email || ''}
                      className="w-full bg-[#070d18] border border-slate-800 rounded-xl px-4 py-3 text-sm text-slate-400 cursor-not-allowed"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-medium text-slate-300 block mb-1.5">
                      Mobile Number (Locked)
                    </label>
                    <input
                      disabled
                      value={userData?.phone || ''}
                      className="w-full bg-[#070d18] border border-slate-800 rounded-xl px-4 py-3 text-sm text-slate-400 cursor-not-allowed font-mono"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-medium text-slate-300 block mb-1.5">
                      Unique Referral Code
                    </label>
                    <input
                      disabled
                      value={myReferralCodeDisplay}
                      className="w-full bg-[#070d18] border border-slate-800 rounded-xl px-4 py-3 text-sm text-cyan-400 font-mono font-semibold cursor-not-allowed"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-medium text-slate-300 block mb-1.5">
                      Active Membership Package
                    </label>
                    <input
                      disabled
                      value={userData?.package || 'No Active Package'}
                      className="w-full bg-[#070d18] border border-slate-800 rounded-xl px-4 py-3 text-sm text-amber-400 font-bold cursor-not-allowed"
                    />
                  </div>
                  <div className="pt-2">
                    <button
                      type="submit"
                      className="w-full py-3.5 bg-blue-600 hover:bg-blue-500 text-white text-sm font-bold rounded-xl shadow-lg shadow-blue-900/20 transition active:scale-[0.99]"
                    >
                      Save Profile Name
                    </button>
                  </div>
                </form>

                <div className="pt-4 border-t border-slate-800/80">
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="w-full py-3.5 bg-red-600 hover:bg-red-500 text-white text-sm font-bold rounded-xl shadow-lg shadow-red-900/20 transition flex items-center justify-center gap-2 active:scale-[0.99]"
                  >
                    <span>🚪</span>
                    <span>Logout Account</span>
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <div className="max-w-xl mx-auto bg-[#0d1526] border border-slate-800 p-8 rounded-2xl text-center space-y-4">
              <div className="text-4xl">💬</div>
              <h3 className="text-lg font-bold text-white">
                Need Help with Deposit or Task?
              </h3>
              <p className="text-xs text-slate-400">
                Our support team is available 24/7 to help you out with any payment or account issues.
              </p>
              <a
                href="https://t.me/Yours_support_admin"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-6 py-3 bg-sky-600 hover:bg-sky-500 text-white text-sm font-bold rounded-xl"
              >
                <span>✈️</span>
                <span>Join Telegram Support</span>
              </a>
            </div>
          )}
        </main>
      </div>

      {/* Footer */}
      <footer className="bg-[#0d1526] border-t border-slate-800 py-4 px-4 md:px-6 mt-10 text-xs text-slate-400">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row justify-between items-center gap-3">
          <div className="flex flex-wrap items-center gap-2 justify-center">
            {siteLogo && (
              <img
                src={siteLogo}
                alt="Website Logo"
                className="w-6 h-6 rounded object-contain bg-slate-900 border border-slate-700/70 p-0.5"
              />
            )}
            <span className="font-bold text-blue-400">{branding.brandName}</span>
            <span>•</span>
            <span>Membership-Based Task Platform</span>
            <span>•</span>
            <span className="text-emerald-400">🛡️ Personal Deposit Verification</span>
          </div>
          <div className="flex items-center gap-3">
            <a
              href="https://t.me/Yours_support_admin"
              target="_blank"
              rel="noopener noreferrer"
              className="px-3 py-1.5 bg-sky-600 hover:bg-sky-500 text-white rounded-lg font-semibold text-xs"
            >
              ✈️ Telegram Support
            </a>
            <span className="text-slate-500">© 2026 KODA Task</span>
          </div>
        </div>
      </footer>

      {/* Screenshot Preview Modal */}
      {previewScreenshot && (
        <div
          className="fixed inset-0 bg-black/85 backdrop-blur-sm flex items-center justify-center z-[95] p-4"
          onClick={() => setPreviewScreenshot(null)}
        >
          <div
            className="bg-[#0d1526] border border-slate-700 rounded-2xl max-w-lg w-full p-4 space-y-3 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-bold text-white truncate">
                {previewScreenshot.title}
              </p>
              <button
                type="button"
                onClick={() => setPreviewScreenshot(null)}
                className="w-7 h-7 rounded-full bg-slate-800 hover:bg-slate-700 text-slate-300 flex items-center justify-center text-xs shrink-0"
              >
                ✕
              </button>
            </div>
            <img
              src={previewScreenshot.url}
              alt="Payment Screenshot Proof"
              className="w-full max-h-[70vh] object-contain rounded-xl border border-slate-800 bg-slate-950"
            />
          </div>
        </div>
      )}

      {/* Active Task / Congratulations Modal */}
      {activeTaskModal && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          {claimedModalTask && claimedModalTask.task.id === activeTaskModal.id ? (
            <div className="bg-[#09111f] border border-amber-500/50 rounded-3xl max-w-md w-full overflow-hidden shadow-2xl relative">
              <button
                onClick={() => {
                  setClaimedModalTask(null);
                  setActiveTaskModalId(null);
                }}
                className="absolute top-4 right-4 w-8 h-8 rounded-full bg-slate-800/90 hover:bg-slate-700 text-slate-300 flex items-center justify-center text-xs z-10"
              >
                ✕
              </button>

              <div className="bg-gradient-to-b from-emerald-950/60 via-[#0d1f26] to-[#09111f] pt-8 pb-6 px-6 text-center space-y-3">
                <div className="relative inline-flex items-center justify-center w-20 h-20 rounded-2xl bg-[#070d18] border border-amber-400/50 shadow-lg mx-auto">
                  <span className="text-4xl">🏅</span>
                  <span className="absolute -top-2 -right-2 w-7 h-7 rounded-full bg-emerald-500 text-slate-950 flex items-center justify-center text-xs font-extrabold shadow">
                    ✨
                  </span>
                </div>
                <div>
                  <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-emerald-950/80 border border-emerald-500/40 text-emerald-300 text-[10px] font-bold uppercase tracking-wider">
                    ✓ Task Completed
                  </span>
                </div>
                <h3 className="text-2xl font-extrabold text-amber-300 tracking-tight">
                  Congratulations! 🎉
                </h3>
                <p className="text-xs text-slate-200">
                  অভিনন্দন! আপনার টাস্ক সফলভাবে সম্পন্ন হয়েছে।
                </p>
              </div>

              <div className="p-5 pt-2 space-y-4">
                <div className="bg-gradient-to-r from-emerald-950/50 to-[#181611] border border-emerald-500/30 rounded-2xl p-5 text-center space-y-1">
                  <p className="text-[10px] font-bold uppercase tracking-widest text-emerald-300">
                    Reward Credited to Main Wallet
                  </p>
                  <p className="text-4xl font-extrabold text-emerald-400 font-mono tracking-tight">
                    +৳{Number(claimedModalTask.creditedAmount).toFixed(2)}
                  </p>
                  <p className="text-xs text-slate-300 pt-1">
                    {claimedModalTask.task.title}
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="bg-[#0d1526] border border-slate-800 rounded-2xl p-3.5 text-center">
                    <p className="text-[10px] uppercase tracking-wider text-slate-400 font-semibold">
                      Today&apos;s Tasks
                    </p>
                    <p className="text-sm font-extrabold text-amber-400 mt-1">
                      {completedTodayCount} / {maxDailyTasks} Done
                    </p>
                  </div>
                  <div className="bg-[#0d1526] border border-slate-800 rounded-2xl p-3.5 text-center">
                    <p className="text-[10px] uppercase tracking-wider text-slate-400 font-semibold">
                      Main Wallet
                    </p>
                    <p className="text-sm font-extrabold text-emerald-400 font-mono mt-1">
                      ৳{(userData?.earningsWallet || 0).toFixed(2)}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-3 pt-1">
                  <button
                    onClick={() => triggerConfetti()}
                    className="px-4 py-3 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-amber-300 text-xs font-bold whitespace-nowrap transition active:scale-95"
                  >
                    ✨ Confetti 🎉
                  </button>
                  <button
                    onClick={() => {
                      setClaimedModalTask(null);
                      setActiveTaskModalId(null);
                    }}
                    className="flex-1 py-3 rounded-xl bg-gradient-to-r from-amber-400 to-emerald-400 hover:from-amber-300 hover:to-emerald-300 text-slate-950 text-xs font-extrabold shadow-lg transition active:scale-95"
                  >
                    Continue Tasks
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <div className="bg-[#09111f] border border-slate-800 rounded-3xl max-w-md w-full p-5 space-y-4 shadow-2xl">
              <div className="flex items-start justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="px-2.5 py-0.5 rounded-full bg-amber-950/70 border border-amber-500/40 text-amber-300 text-[10px] font-bold uppercase">
                    Active Task
                  </span>
                  <span className="px-2.5 py-0.5 rounded-full bg-slate-800 border border-slate-700 text-slate-300 text-[10px] font-semibold">
                    {activeTaskModal.category}
                  </span>
                  <span className="px-2.5 py-0.5 rounded-full bg-emerald-950/70 border border-emerald-500/40 text-emerald-300 text-[10px] font-bold font-mono">
                    Reward: +৳{Number(activeTaskModal.reward).toFixed(2)}
                  </span>
                </div>
                <button
                  onClick={() => setActiveTaskModalId(null)}
                  className="w-7 h-7 rounded-full bg-slate-800 hover:bg-slate-700 text-slate-300 flex items-center justify-center text-xs shrink-0"
                >
                  ✕
                </button>
              </div>

              <div>
                <h3 className="text-lg font-bold text-white">
                  {activeTaskModal.title}
                </h3>
                <p className="text-xs text-slate-400 mt-1">
                  {activeTaskModal.desc}
                </p>
              </div>

              <div className="bg-[#0c1a2e] border border-sky-500/30 rounded-2xl p-4 space-y-3">
                <div className="flex justify-between items-center text-[11px] font-bold">
                  <span className="text-sky-400 uppercase tracking-wider">
                    Task Link
                  </span>
                  <span className="text-slate-300">Available</span>
                </div>
                <p className="text-xs text-slate-300">
                  টাস্কের লিংক দেখতে নিচের বাটনে ক্লিক করুন (টাইমার ইতিমধ্যেই চালু আছে)।
                </p>
                <a
                  href={activeTaskModal.link}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="block w-full py-2.5 rounded-xl bg-gradient-to-r from-sky-500 to-blue-600 hover:from-sky-400 hover:to-blue-500 text-white text-xs font-bold text-center shadow-lg"
                >
                  ↗ {activeTaskModal.linkLabel || 'Open Task Link'}
                </a>
                <p className="text-[11px] text-slate-400 truncate">
                  🔗 {activeTaskModal.link.replace(/^https?:\/\//, '')}
                </p>
              </div>

              <div className="bg-[#1b160d] border border-amber-500/40 rounded-2xl p-4 space-y-2.5">
                <div className="flex justify-between items-center text-[11px] font-bold">
                  <span className="text-amber-400 uppercase tracking-wider">
                    Verification Timer
                  </span>
                  <span className="text-amber-400">⏱</span>
                </div>
                <div className="flex justify-between items-end">
                  <span className="text-2xl font-extrabold text-white font-mono">
                    {activeTaskIsRunning ? `${runningTimeLeft}s` : '0s'}
                  </span>
                  <span className="text-xs font-semibold text-slate-300">
                    {activeTaskIsRunning ? 'Running...' : 'Completed'}
                  </span>
                </div>
                <div className="w-full h-1.5 bg-slate-800 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-amber-400 to-emerald-400 transition-all duration-700"
                    style={{
                      width: `${
                        activeTaskIsRunning
                          ? Math.max(
                              5,
                              ((activeTaskModal.timerSec - runningTimeLeft) /
                                Math.max(1, activeTaskModal.timerSec)) *
                                100
                            )
                          : 100
                      }%`
                    }}
                  />
                </div>
                <p className="text-[11px] text-slate-300">
                  {activeTaskIsRunning
                    ? `আর মাত্র ${runningTimeLeft} সেকেন্ড বাকি...`
                    : 'টাইমার সম্পন্ন হয়েছে! এখন Claim করুন।'}
                </p>
              </div>

              <div className="bg-[#0d1526] border border-slate-800 rounded-2xl p-4 space-y-3">
                <div className="flex justify-between items-center text-[11px] font-bold">
                  <span className="text-emerald-400 uppercase tracking-wider">
                    Claim Reward
                  </span>
                  <span>🎁</span>
                </div>
                <p className="text-xs text-slate-400">
                  {activeTaskIsRunning
                    ? `টাইমার শেষ হলেই Claim বাটন আনলক হবে (${runningTimeLeft}s)।`
                    : 'নিচের বাটনে ক্লিক করে রিওয়ার্ড সংগ্রহ করুন।'}
                </p>
                {activeTaskIsRunning ? (
                  <button
                    disabled
                    className="w-full py-2.5 rounded-xl bg-slate-800 text-slate-400 text-xs font-bold cursor-not-allowed"
                  >
                    🔒 Wait {runningTimeLeft}s...
                  </button>
                ) : (
                  <button
                    onClick={() => handleClaimTask(activeTaskModal)}
                    className="w-full py-2.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-slate-950 text-xs font-extrabold shadow-lg transition active:scale-95"
                  >
                    {activeTaskIsDone
                      ? '🎉 Celebrate Again (Claimed)'
                      : '🎉 Claim Reward'}
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}