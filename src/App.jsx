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

  useEffect(() => {
    if (!fbUser) return;
    let cancelled = false;
    (async () => {
      const ref = doc(db, 'artifacts', appId, 'public', 'data', 'users', fbUser.uid);
      try {
        const snap = await getDoc(ref);
        if (snap.exists() || cancelled) return;
        const p = pendingProfileRef.current || {};
        const name =
          p.name || fbUser.displayName || (fbUser.email || 'User').split('@')[0];
        const base = name.split(' ')[0].replace(/[^A-Za-z0-9]/g, '') || 'User';
        await setDoc(ref, {
          id: fbUser.uid,
          uid: fbUser.uid,
          name,
          email: fbUser.email || '',
          phone: p.phone || '',
          referralCode: `${base}-${Math.floor(1000 + Math.random() * 9000)}`,
          referredBy: p.referredBy || '',
          depositWallet: 0,
          earningsWallet: 0,
          referralEarnings: 0,
          package: '',
          status: 'Active',
          completedTasks: {},
          createdAtMs: Date.now()
        });
        pendingProfileRef.current = null;
      } catch (err) {
        console.error('Create profile error:', err);
        setSyncError(err?.code || err?.message || 'profile error');
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [fbUser?.uid]);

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

    unsubs.push(
      onSnapshot(
        baseCol('packages'),
        (snap) => {
          if (snap.empty) {
            if (isAdmin) {
              INITIAL_PACKAGES.forEach((p) => {
                setDoc(doc(baseCol('packages'), p.id), p).catch(() => {});
              });
            }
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
            if (isAdmin) {
              INITIAL_TASKS.forEach((tItem) => {
                setDoc(doc(baseCol('tasks'), tItem.id), tItem).catch(() => {});
              });
            }
          } else {
            setTasks(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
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

  useEffect(() => {
    if (!isAdmin || !brandingReady || branding.logo || !gateways.siteLogo) return;
    if (gateways.siteLogo.length > 600000) return;
    setDoc(
      doc(db, 'artifacts', appId, 'public', 'data', 'settings', 'branding'),
      { ...branding, logo: gateways.siteLogo }
    ).catch(() => {});
  }, [isAdmin, brandingReady, gateways.siteLogo]);

  useEffect(() => {
    if (isAdmin) setRoleState('admin');
  }, [isAdmin]);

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
    ).catch((err) => console.error(`Sync ${colName} error:`, err));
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

  useEffect(() => {
    const interval = setInterval(() => setNowTs(Date.now()), 1000);
    return () => clearInterval(interval);
  }, []);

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
    const reader = new FileReader();
    reader.onload = () => setDepositScreenshot(reader.result);
    reader.readAsDataURL(file);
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
          <div className="px-4 py-1.5 rounded-full bg-amber-950/60 border border-amber-500/40 text-amber-300 text-xs font-bold whitespace-nowrap">
            Today: {completedTodayCount} / {maxDailyTasks} Completed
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

  if (authLoading || !brandingReady || !minDone) {
    return <SplashScreen branding={branding} />;
  }
  if (!fbUser) {
    return (
      <AuthScreen
        auth={auth}
        pendingProfileRef={pendingProfileRef}
        branding={branding}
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
      <canvas
        ref={confettiCanvasRef}
        className="fixed inset-0 pointer-events-none z-[100]"
      />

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
            ⚠ Firebase config set kora nai.
          </div>
        )}
        <header className="bg-[#0d1526]/95 backdrop-blur border-b border-slate-800/80 sticky top-0 z-40">
          <div className="max-w-7xl mx-auto px-3 md:px-6 py-3 flex flex-col md:flex-row justify-between items-center gap-3">
            <div className="flex items-center justify-between w-full md:w-auto gap-4">
              <div className="flex items-center gap-2.5">
                <img
                  src={siteLogo || '/logo.svg'}
                  alt="Website Logo"
                  className="w-9 h-9 rounded-xl object-contain bg-slate-900/90 border border-slate-700/70 p-1 shrink-0"
                />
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
                onClick={handleLogout}
                className="px-3 py-1.5 bg-red-950/60 hover:bg-red-900/60 text-red-300 text-xs font-semibold rounded-lg border border-red-500/30 transition"
              >
                🚪 Logout
              </button>
            </div>
          </div>
        </header>

        <main className="max-w-7xl mx-auto px-3 md:px-6 py-6 space-y-6">
          {role === 'admin' ? (
            <div className="space-y-6">
              <h2 className="text-xl md:text-2xl font-bold text-indigo-400">
                Admin Control Panel
              </h2>

              <div className="flex flex-wrap items-center gap-2 bg-[#0d1526] border border-slate-800 p-2 rounded-xl">
                {[
                  { id: 'overview', label: '📊 Overview' },
                  { id: 'finance', label: '💳 Finance', badge: totalPendingFinance },
                  { id: 'packages', label: '📦 Packages & Limits' },
                  { id: 'users', label: '👤 Users' },
                  { id: 'gateways', label: '⚙️ Gateways' },
                  { id: 'branding', label: '🎨 Branding' }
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
                  </div>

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
                              onChange={async (e) => {
                                const file = e.target.files?.[0];
                                if (!file) return;
                                try {
                                  const compressed = await compressImageFile(file, 256);
                                  if (compressed.length > 350000) {
                                    notify(`${item.label} অনেক বড়, একটু ছোট PNG দিন।`, 'error');
                                    return;
                                  }
                                  setGateways((prev) => ({
                                    ...prev,
                                    [item.key]: compressed
                                  }));
                                  notify(`${item.label} লোড হয়েছে! নিচে Save চাপুন।`, 'success');
                                } catch {
                                  notify(`${item.label} লোড করা যায়নি।`, 'error');
                                }
                              }}
                              className="hidden"
                            />
                          </label>
                        </div>
                      ))}
                    </div>
                  </div>

                  <button
                    onClick={async () => {
                      try {
                        const payload = {
                          bkash: gateways.bkash,
                          nagad: gateways.nagad,
                          rocket: gateways.rocket,
                          binance: gateways.binance,
                          minWithdraw: Number(gateways.minWithdraw) || 200,
                          specialReferral: gateways.specialReferral || 'KODA777',
                          bkashIcon: gateways.bkashIcon || '',
                          nagadIcon: gateways.nagadIcon || '',
                          rocketIcon: gateways.rocketIcon || ''
                        };
                        await setDoc(
                          doc(
                            db,
                            'artifacts',
                            appId,
                            'public',
                            'data',
                            'settings',
                            'gateways'
                          ),
                          payload,
                          { merge: true }
                        );
                        notify('সব গেটওয়ে ও লোগো Firebase-এ সেভ হয়েছে!', 'success');
                      } catch (err) {
                        console.error(err);
                        notify('সেভ হয়নি: ' + (err?.code || err?.message), 'error');
                      }
                    }}
                    className="px-6 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-sm font-bold rounded-xl text-white shadow-lg"
                  >
                    Save All Settings & Gateways
                  </button>
                </div>
              )}
            </div>
          ) : (
            <div className="space-y-6">
              {activeTab === 'deposit' && (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {[
                    { id: 'bKash', label: 'bKash', number: gateways.bkash, iconUrl: gateways.bkashIcon },
                    { id: 'Nagad', label: 'Nagad', number: gateways.nagad, iconUrl: gateways.nagadIcon },
                    { id: 'Rocket', label: 'Rocket', number: gateways.rocket, iconUrl: gateways.rocketIcon }
                  ].map((p) => (
                    <div
                      key={p.id}
                      onClick={() => setDepositMethod(p.id)}
                      className="bg-[#0d1526] border border-slate-800 rounded-2xl p-4 space-y-2 cursor-pointer"
                    >
                      <div className="flex items-center gap-3">
                        <div className="w-16 h-12 rounded-xl bg-slate-900 border border-slate-700 flex items-center justify-center p-1">
                          {p.iconUrl ? (
                            <img src={p.iconUrl} alt={p.label} className="w-full h-full object-contain" />
                          ) : (
                            <span className="text-xs font-bold text-slate-400">{p.label}</span>
                          )}
                        </div>
                        <div>
                          <p className="text-sm font-bold text-white">{p.label}</p>
                          <p className="text-xs font-mono text-amber-400">{p.number}</p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
              {activeTab !== 'deposit' && renderDailyVerificationTasks()}
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
