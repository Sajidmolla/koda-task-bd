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
