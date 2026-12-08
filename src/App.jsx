import React, { useEffect, useState, useRef, useCallback } from 'react';
import { createClient } from '@supabase/supabase-js';
import {
  LayoutDashboard,
  MapPin,
  Megaphone,
  Sparkles,
  ShoppingBag,
  Bell,
  User,
  AlertTriangle,
  CheckCircle2,
  Send,
  ChevronRight,
  Bot,
  Leaf,
  LogOut,
  Lock,
  Mail,
  Settings,
  Info,
  X,
  CheckSquare,
  ShieldCheck,
  Camera,
  Plus,
  Edit3,
  Trash2,
  Eye,
  EyeOff
} from 'lucide-react';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || '';
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY || '';
const supabase =
  supabaseUrl && supabaseAnonKey
    ? createClient(supabaseUrl, supabaseAnonKey)
    : null;

const SESSION_USER_KEY = 'pilahyuk_supabase_user';
const LAST_ACTIVITY_KEY = 'pilahyuk_last_activity';
const IDLE_TIMEOUT_MS = 15 * 60 * 1000; // 15 menit tidak ada aktivitas -> auto logout

export default function App() {
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [authMode, setAuthMode] = useState('login'); // 'login' | 'register' | 'reset'
  const [authError, setAuthError] = useState('');
  const [authNotice, setAuthNotice] = useState('');
  const [authLoading, setAuthLoading] = useState(false);
  const [registerName, setRegisterName] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [authUser, setAuthUser] = useState(null);

  // State Show/Hide Password
  const [showPassword, setShowPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const idleTimerRef = useRef(null);

  const [loginForm, setLoginForm] = useState({
    email: '',
    password: '',
    role: 'guru'
  });

  const [activeTab, setActiveTab] = useState('beranda');
  const [userRole, setUserRole] = useState('guru');
  const [showProfileModal, setShowProfileModal] = useState(false);

  // State Data Titik TPS
  const [tpsList, setTpsList] = useState([]);

  // State Rasio Jenis Sampah murni dari Supabase
  const [wasteRatio, setWasteRatio] = useState({ organik: 0, anorganik: 0 });

  const totalPercentageSum = tpsList.reduce(
    (acc, tps) => acc + Number(tps.percentage || 0),
    0
  );
  const averageCapacity =
    tpsList.length > 0 ? Math.round(totalPercentageSum / tpsList.length) : 0;

  const capacityStatus =
    averageCapacity >= 75
      ? 'SIAGA'
      : averageCapacity >= 50
      ? 'WASPADA'
      : 'NORMAL';

  const [showTpsModal, setShowTpsModal] = useState(false);
  const [editingTps, setEditingTps] = useState(null);
  const [tpsForm, setTpsForm] = useState({
    name: '',
    floor: 'Lantai 1',
    building: 'Gedung Utama',
    description: '',
    types: 'Organik & Anorganik',
    percentage: 15,
    status: 'Tersedia'
  });

  // State Lapor
  const [reportForm, setReportForm] = useState({
    tps_id: null,
    location_name: '',
    waste_type: 'Organik',
    condition: 'Hampir Penuh'
  });
  const [reportSuccess, setShowReportSuccess] = useState(false);

  const [recentReports, setRecentReports] = useState([]);
  const [selectedTask, setSelectedTask] = useState(null);
  const [proofImage, setProofImage] = useState(null);
  const [completedCount, setCompletedCount] = useState(0);

  // State AI Helper
  const [chatInput, setChatInput] = useState('');
  const [chatMessages, setChatMessages] = useState([]);
  const [chatRooms, setChatRooms] = useState([]);
  const [activeChatRoomId, setActiveChatRoomId] = useState(null);
  const [isChatLoading, setIsChatLoading] = useState(false);
  const [isAiLoading, setIsAiLoading] = useState(false);

  const ensureSupabase = () => {
    if (!supabase) {
      throw new Error(
        'Konfigurasi VITE_SUPABASE_URL atau VITE_SUPABASE_ANON_KEY belum diatur di Environment Variables.'
      );
    }
    return supabase;
  };

  // Fungsi Logout (mendukung alasan sesi habis otomatis)
  const handleLogout = useCallback((reasonMessage = '') => {
    if (idleTimerRef.current) clearTimeout(idleTimerRef.current);
    sessionStorage.removeItem(SESSION_USER_KEY);
    sessionStorage.removeItem(LAST_ACTIVITY_KEY);
    setAuthUser(null);
    setIsLoggedIn(false);
    setChatRooms([]);
    setActiveChatRoomId(null);
    setChatMessages([]);
    setChatInput('');
    setShowProfileModal(false);
    setShowPassword(false);
    setLoginForm({ email: '', password: '', role: 'guru' });
    if (reasonMessage) {
      setAuthNotice(reasonMessage);
    }
  }, []);

  // Pantau aktivitas pengguna untuk Session Idle Timeout
  useEffect(() => {
    if (!isLoggedIn) return;

    const resetIdleTimer = () => {
      sessionStorage.setItem(LAST_ACTIVITY_KEY, String(Date.now()));
      if (idleTimerRef.current) clearTimeout(idleTimerRef.current);

      idleTimerRef.current = setTimeout(() => {
        handleLogout('Sesi berakhir otomatis karena tidak ada aktivitas selama 15 menit. Silakan masuk kembali.');
      }, IDLE_TIMEOUT_MS);
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        const lastActive = Number(sessionStorage.getItem(LAST_ACTIVITY_KEY) || 0);
        if (lastActive && Date.now() - lastActive >= IDLE_TIMEOUT_MS) {
          handleLogout('Sesi Anda telah kedaluwarsa. Silakan masuk kembali.');
          return;
        }
        resetIdleTimer();
      }
    };

    const activityEvents = ['mousemove', 'mousedown', 'keydown', 'scroll', 'touchstart'];
    activityEvents.forEach((event) => window.addEventListener(event, resetIdleTimer, { passive: true }));
    document.addEventListener('visibilitychange', handleVisibilityChange);

    resetIdleTimer();

    return () => {
      if (idleTimerRef.current) clearTimeout(idleTimerRef.current);
      activityEvents.forEach((event) => window.removeEventListener(event, resetIdleTimer));
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [isLoggedIn, handleLogout]);

  // Hitung rasio Organik & Anorganik murni dari compartments & sensor_readings
  const loadWasteRatioFromSupabase = async () => {
    const client = ensureSupabase();

    const { data: comps, error: compErr } = await client
      .from('compartments')
      .select('id, category');

    const { data: readings, error: readErr } = await client
      .from('sensor_readings')
      .select('compartment_id, fill_percentage, recorded_at')
      .order('recorded_at', { ascending: false });

    if (compErr || readErr || !comps?.length || !readings?.length) {
      setWasteRatio({ organik: 0, anorganik: 0 });
      return;
    }

    const latestReadingByComp = new Map();
    for (const row of readings) {
      if (
        !latestReadingByComp.has(row.compartment_id) &&
        row.fill_percentage !== null &&
        row.fill_percentage !== undefined
      ) {
        latestReadingByComp.set(row.compartment_id, Number(row.fill_percentage));
      }
    }

    const organikValues = [];
    const anorganikValues = [];

    for (const comp of comps) {
      if (!latestReadingByComp.has(comp.id)) continue;
      const val = latestReadingByComp.get(comp.id);
      if (comp.category === 'organik') organikValues.push(val);
      if (comp.category === 'anorganik') anorganikValues.push(val);
    }

    const totalOrganik = organikValues.reduce((sum, n) => sum + n, 0);
    const totalAnorganik = anorganikValues.reduce((sum, n) => sum + n, 0);
    const totalGabungan = totalOrganik + totalAnorganik;

    if (totalGabungan <= 0) {
      setWasteRatio({ organik: 0, anorganik: 0 });
      return;
    }

    const organikPct = Math.round((totalOrganik / totalGabungan) * 100);
    const anorganikPct = Math.round((totalAnorganik / totalGabungan) * 100);

    setWasteRatio({ organik: organikPct, anorganik: anorganikPct });
  };

  // Pulihkan sesi user dari sessionStorage dan cek apakah sudah melewati batas idle
  useEffect(() => {
    const savedRaw = sessionStorage.getItem(SESSION_USER_KEY);
    if (!savedRaw || !supabase) return;

    const lastActive = Number(sessionStorage.getItem(LAST_ACTIVITY_KEY) || 0);
    if (lastActive && Date.now() - lastActive >= IDLE_TIMEOUT_MS) {
      sessionStorage.removeItem(SESSION_USER_KEY);
      sessionStorage.removeItem(LAST_ACTIVITY_KEY);
      setAuthNotice('Sesi Anda telah kedaluwarsa. Silakan masuk kembali.');
      return;
    }

    try {
      const savedUser = JSON.parse(savedRaw);
      if (!savedUser?.id) return;

      supabase
        .from('users')
        .select('id, name, email, role, created_at')
        .eq('id', savedUser.id)
        .single()
        .then(({ data, error }) => {
          if (error || !data) {
            sessionStorage.removeItem(SESSION_USER_KEY);
            sessionStorage.removeItem(LAST_ACTIVITY_KEY);
            return;
          }
          sessionStorage.setItem(LAST_ACTIVITY_KEY, String(Date.now()));
          setAuthUser(data);
          setUserRole(data.role);
          setLoginForm((current) => ({ ...current, email: data.email }));
          setIsLoggedIn(true);
        });
    } catch {
      sessionStorage.removeItem(SESSION_USER_KEY);
      sessionStorage.removeItem(LAST_ACTIVITY_KEY);
    }
  }, []);

  // Muat data tps_locations, reports, dan rasio jenis sampah dari Supabase saat login
  const loadTpsAndReports = async () => {
    const client = ensureSupabase();

    const { data: tpsData, error: tpsError } = await client
      .from('tps_locations')
      .select('id, name, floor, building, description, types, percentage, status, updated_at')
      .order('id', { ascending: true });

    if (tpsError) throw tpsError;
    const list = tpsData || [];
    setTpsList(list);

    if (list.length > 0) {
      setReportForm((prev) => ({
        ...prev,
        tps_id: prev.tps_id ?? list[0].id,
        location_name: prev.location_name || list[0].name
      }));
    }

    const { data: repData, error: repError } = await client
      .from('reports')
      .select('id, code, user_id, tps_id, location_name, waste_type, status, proof_image, created_at')
      .order('created_at', { ascending: false });

    if (repError) throw repError;
    setRecentReports(repData || []);

    await loadWasteRatioFromSupabase();
  };

  useEffect(() => {
    if (!isLoggedIn || !authUser?.id) return;
    loadTpsAndReports().catch((err) => {
      console.error('Gagal memuat data TPS / laporan:', err);
    });
  }, [isLoggedIn, authUser?.id]);

  // Muat daftar ruang chat dari tabel chat_rooms
  const loadChatRooms = async (userId = authUser?.id) => {
    const client = ensureSupabase();
    if (!userId) return [];

    const { data, error } = await client
      .from('chat_rooms')
      .select('id, user_id, title, created_at, updated_at')
      .eq('user_id', userId)
      .order('updated_at', { ascending: false });

    if (error) throw new Error(error.message || 'Gagal mengambil riwayat chat.');
    const rooms = data || [];
    setChatRooms(rooms);
    return rooms;
  };

  const createNewChat = async () => {
    try {
      const client = ensureSupabase();
      if (!authUser?.id) throw new Error('Sesi pengguna tidak ditemukan.');

      setIsChatLoading(true);
      const { data, error } = await client
        .from('chat_rooms')
        .insert({
          user_id: authUser.id,
          title: 'Percakapan baru'
        })
        .select('id, user_id, title, created_at, updated_at')
        .single();

      if (error) throw new Error(error.message || 'Gagal membuat percakapan baru.');

      setChatRooms((prev) => [data, ...prev]);
      setActiveChatRoomId(data.id);
      setChatMessages([]);
      setChatInput('');
    } catch (error) {
      alert(error.message);
    } finally {
      setIsChatLoading(false);
    }
  };

  const openChatRoom = async (roomId) => {
    try {
      const client = ensureSupabase();
      setIsChatLoading(true);
      setActiveChatRoomId(roomId);

      const { data, error } = await client
        .from('chat_messages')
        .select('id, room_id, role, content, created_at')
        .eq('room_id', roomId)
        .order('created_at', { ascending: true });

      if (error) throw new Error(error.message || 'Gagal membuka percakapan.');
      setChatMessages(data || []);
      setChatInput('');
    } catch (error) {
      setChatMessages([]);
      alert(error.message);
    } finally {
      setIsChatLoading(false);
    }
  };

  const deleteChatRoom = async (roomId) => {
    if (!window.confirm('Hapus percakapan ini beserta seluruh pesannya?')) return;
    try {
      const client = ensureSupabase();

      await client.from('chat_messages').delete().eq('room_id', roomId);
      const { error } = await client.from('chat_rooms').delete().eq('id', roomId);

      if (error) throw new Error(error.message || 'Gagal menghapus percakapan.');

      setChatRooms((prev) => prev.filter((room) => room.id !== roomId));
      if (activeChatRoomId === roomId) {
        setActiveChatRoomId(null);
        setChatMessages([]);
      }
    } catch (error) {
      alert(error.message);
    }
  };

  useEffect(() => {
    if (!isLoggedIn || !authUser?.id) return;
    let cancelled = false;

    (async () => {
      try {
        const rooms = await loadChatRooms(authUser.id);
        if (cancelled) return;
        if (rooms.length > 0) {
          setActiveChatRoomId(rooms[0].id);
          const client = ensureSupabase();
          const { data: msgs, error } = await client
            .from('chat_messages')
            .select('id, room_id, role, content, created_at')
            .eq('room_id', rooms[0].id)
            .order('created_at', { ascending: true });
          if (error) throw error;
          if (!cancelled) setChatMessages(msgs || []);
        } else {
          setActiveChatRoomId(null);
          setChatMessages([]);
        }
      } catch (error) {
        console.error('Gagal memuat riwayat Tanya Al Pilah:', error);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [isLoggedIn, authUser?.id]);

  // Autentikasi ke tabel public.users
  const handleLoginSubmit = async (e) => {
    e.preventDefault();
    setAuthError('');
    setAuthNotice('');
    setAuthLoading(true);

    try {
      const client = ensureSupabase();
      const cleanEmail = loginForm.email.trim().toLowerCase();

      if (authMode === 'register') {
        const cleanName = registerName.trim();
        if (!cleanName) throw new Error('Nama lengkap wajib diisi.');

        const { data, error } = await client
          .from('users')
          .insert({
            name: cleanName,
            email: cleanEmail,
            password_hash: loginForm.password,
            role: loginForm.role
          })
          .select('id, name, email, role, created_at')
          .single();

        if (error) {
          throw new Error(
            error.code === '23505'
              ? 'Email sudah terdaftar. Silakan masuk.'
              : error.message || 'Registrasi gagal.'
          );
        }

        sessionStorage.setItem(SESSION_USER_KEY, JSON.stringify(data));
        sessionStorage.setItem(LAST_ACTIVITY_KEY, String(Date.now()));
        setAuthUser(data);
        setUserRole(data.role);
        setIsLoggedIn(true);
        if (data.role === 'petugas' && activeTab === 'lapor') setActiveTab('beranda');
      } else {
        const { data, error } = await client
          .from('users')
          .select('id, name, email, password_hash, role, created_at')
          .eq('email', cleanEmail)
          .single();

        if (error || !data) {
          throw new Error('Email atau kata sandi tidak ditemukan.');
        }

        if (data.password_hash !== loginForm.password) {
          throw new Error('Kata sandi salah.');
        }

        const safeUser = {
          id: data.id,
          name: data.name,
          email: data.email,
          role: data.role,
          created_at: data.created_at
        };

        sessionStorage.setItem(SESSION_USER_KEY, JSON.stringify(safeUser));
        sessionStorage.setItem(LAST_ACTIVITY_KEY, String(Date.now()));
        setAuthUser(safeUser);
        setUserRole(safeUser.role);
        setIsLoggedIn(true);
        if (safeUser.role === 'petugas' && activeTab === 'lapor') setActiveTab('beranda');
      }
    } catch (error) {
      setAuthError(error.message || 'Tidak dapat menghubungi Supabase.');
    } finally {
      setAuthLoading(false);
    }
  };

  // Reset kata sandi berdasarkan email pada tabel public.users
  const handleResetPasswordSubmit = async (e) => {
    e.preventDefault();
    setAuthError('');
    setAuthNotice('');
    setAuthLoading(true);

    try {
      const client = ensureSupabase();
      const cleanEmail = loginForm.email.trim().toLowerCase();

      if (!cleanEmail) {
        throw new Error('Email sekolah wajib diisi.');
      }
      if (newPassword.length < 8) {
        throw new Error('Kata sandi baru minimal 8 karakter.');
      }
      if (newPassword !== confirmNewPassword) {
        throw new Error('Konfirmasi kata sandi baru tidak cocok.');
      }

      const { data: existingUser, error: findError } = await client
        .from('users')
        .select('id, email')
        .eq('email', cleanEmail)
        .maybeSingle();

      if (findError) {
        throw new Error(findError.message || 'Gagal memeriksa email.');
      }
      if (!existingUser) {
        throw new Error('Email belum terdaftar di sistem sekolah.');
      }

      const { error: updateError } = await client
        .from('users')
        .update({ password_hash: newPassword })
        .eq('id', existingUser.id);

      if (updateError) {
        throw new Error(updateError.message || 'Gagal memperbarui kata sandi.');
      }

      setNewPassword('');
      setConfirmNewPassword('');
      setShowNewPassword(false);
      setShowConfirmPassword(false);
      setLoginForm((prev) => ({ ...prev, password: '' }));
      setAuthMode('login');
      setAuthNotice('Kata sandi berhasil diperbarui. Silakan masuk dengan kata sandi baru.');
    } catch (error) {
      setAuthError(error.message || 'Tidak dapat mereset kata sandi.');
    } finally {
      setAuthLoading(false);
    }
  };

  // CRUD Titik TPS pada tabel tps_locations
  const handleOpenAddTps = () => {
    setEditingTps(null);
    setTpsForm({
      name: '',
      floor: 'Lantai 1',
      building: 'Gedung Utama',
      description: '',
      types: 'Organik & Anorganik',
      percentage: 15,
      status: 'Tersedia'
    });
    setShowTpsModal(true);
  };

  const handleOpenEditTps = (tps) => {
    setEditingTps(tps);
    setTpsForm({
      name: tps.name,
      floor: tps.floor,
      building: tps.building,
      description: tps.description || '',
      types: tps.types || 'Organik & Anorganik',
      percentage: Number(tps.percentage || 0),
      status: tps.status || 'Tersedia'
    });
    setShowTpsModal(true);
  };

  const handleSaveTps = async (e) => {
    e.preventDefault();
    try {
      const client = ensureSupabase();
      const pct = Math.max(0, Math.min(100, Number(tpsForm.percentage || 0)));
      const nextStatus = pct >= 80 ? 'Penuh' : 'Tersedia';

      if (editingTps) {
        const { data, error } = await client
          .from('tps_locations')
          .update({
            name: tpsForm.name,
            floor: tpsForm.floor,
            building: tpsForm.building,
            description: tpsForm.description,
            types: tpsForm.types,
            percentage: pct,
            status: nextStatus,
            updated_at: new Date().toISOString()
          })
          .eq('id', editingTps.id)
          .select('id, name, floor, building, description, types, percentage, status, updated_at')
          .single();

        if (error) throw error;
        setTpsList((prev) => prev.map((item) => (item.id === editingTps.id ? data : item)));
      } else {
        const { data, error } = await client
          .from('tps_locations')
          .insert({
            name: tpsForm.name,
            floor: tpsForm.floor,
            building: tpsForm.building,
            description: tpsForm.description,
            types: tpsForm.types,
            percentage: pct,
            status: nextStatus,
            updated_at: new Date().toISOString()
          })
          .select('id, name, floor, building, description, types, percentage, status, updated_at')
          .single();

        if (error) throw error;
        setTpsList((prev) => [...prev, data]);
      }

      setShowTpsModal(false);
    } catch (error) {
      alert(`Gagal menyimpan TPS: ${error.message}`);
    }
  };

  const handleDeleteTps = async (id) => {
    if (!window.confirm('Yakin ingin menghapus titik TPS ini?')) return;
    try {
      const client = ensureSupabase();
      const { error } = await client.from('tps_locations').delete().eq('id', id);
      if (error) throw error;
      setTpsList((prev) => prev.filter((item) => item.id !== id));
    } catch (error) {
      alert(`Gagal menghapus TPS: ${error.message}`);
    }
  };

  // Petugas menyelesaikan tugas
  const handleSubmitProof = async (e) => {
    e.preventDefault();
    if (!proofImage && !selectedTask?.proof_image) {
      alert('Harap unggah bukti foto live pembersihan!');
      return;
    }

    try {
      const client = ensureSupabase();
      const evidence =
        proofImage ||
        'https://images.unsplash.com/photo-1532996122724-e3c3fa9a0d35?auto=format&fit=crop&w=300&q=80';

      const { data: updatedReport, error: repError } = await client
        .from('reports')
        .update({
          status: 'Selesai (Normal)',
          proof_image: evidence
        })
        .eq('id', selectedTask.id)
        .select('id, code, user_id, tps_id, location_name, waste_type, status, proof_image, created_at')
        .single();

      if (repError) throw repError;

      const targetTps = tpsList.find(
        (tps) =>
          tps.id === selectedTask.tps_id ||
          tps.name === selectedTask.location_name
      );

      if (targetTps) {
        const { error: tpsError } = await client
          .from('tps_locations')
          .update({
            percentage: 0,
            status: 'Tersedia',
            updated_at: new Date().toISOString()
          })
          .eq('id', targetTps.id);

        if (tpsError) throw tpsError;

        setTpsList((prev) =>
          prev.map((tps) =>
            tps.id === targetTps.id
              ? { ...tps, percentage: 0, status: 'Tersedia' }
              : tps
          )
        );
      }

      await client.from('cleaning_records').insert({
        officer_id: authUser?.id || null,
        location_id: targetTps?.id || selectedTask.tps_id || null,
        notes: `Pembersihan laporan #${selectedTask.code}`,
        evidence_url: evidence,
        status: 'completed'
      });

      setRecentReports((prev) =>
        prev.map((rep) => (rep.id === selectedTask.id ? updatedReport : rep))
      );
      setCompletedCount((prev) => prev + 1);
      setSelectedTask(null);
      setProofImage(null);
    } catch (error) {
      alert(`Gagal menyimpan bukti pembersihan: ${error.message}`);
    }
  };

  // Simpan pesan ke tabel chat_messages
  const handleSendToBackend = async (textToSend) => {
    const query = (textToSend || chatInput).trim();
    if (!query || isAiLoading) return;

    if (!authUser?.id) {
      alert('Sesi login tidak ditemukan. Silakan login kembali.');
      return;
    }

    if (!textToSend) setChatInput('');
    setIsAiLoading(true);

    try {
      const client = ensureSupabase();
      let roomId = activeChatRoomId;

      if (!roomId) {
        const { data: roomData, error: roomError } = await client
          .from('chat_rooms')
          .insert({
            user_id: authUser.id,
            title: query.slice(0, 60) || 'Percakapan baru'
          })
          .select('id, user_id, title, created_at, updated_at')
          .single();

        if (roomError) throw new Error(roomError.message || 'Gagal membuat ruang percakapan.');
        roomId = roomData.id;
        setActiveChatRoomId(roomId);
        setChatRooms((prev) => [roomData, ...prev]);
      }

      const { data: userRow, error: userMsgError } = await client
        .from('chat_messages')
        .insert({
          room_id: roomId,
          role: 'user',
          content: query
        })
        .select('id, room_id, role, content, created_at')
        .single();

      if (userMsgError) throw new Error(userMsgError.message);
      setChatMessages((prev) => [...prev, userRow]);

      const assistantReply =
        'Pertanyaan Anda mengenai pemilahan sampah, kompos, atau daur ulang sudah tersimpan ke riwayat chat Supabase. Hubungkan endpoint AI/Groq Anda untuk menghasilkan balasan otomatis.';

      const { data: aiRow, error: aiMsgError } = await client
        .from('chat_messages')
        .insert({
          room_id: roomId,
          role: 'assistant',
          content: assistantReply
        })
        .select('id, room_id, role, content, created_at')
        .single();

      if (aiMsgError) throw new Error(aiMsgError.message);
      setChatMessages((prev) => [...prev, aiRow]);

      await client
        .from('chat_rooms')
        .update({ updated_at: new Date().toISOString() })
        .eq('id', roomId);

      await loadChatRooms(authUser.id);
    } catch (error) {
      console.error('Error chat:', error);
      setChatMessages((prev) => [
        ...prev,
        {
          id: `err-${Date.now()}`,
          role: 'assistant',
          content: `⚠️ Gagal menyimpan chat ke Supabase: ${error.message}`,
          created_at: new Date().toISOString()
        }
      ]);
    } finally {
      setIsAiLoading(false);
    }
  };

  // Guru mengirim laporan ke tabel reports
  const handleReportSubmit = async (e) => {
    e.preventDefault();
    if (userRole === 'petugas') return;

    try {
      const client = ensureSupabase();
      const selectedTps =
        tpsList.find((t) => t.name === reportForm.location_name) || tpsList[0];

      const code = 'LP-' + Math.floor(1000 + Math.random() * 9000);
      const wasteLabel = `${reportForm.waste_type} (${reportForm.condition})`;

      const { data: insertedReport, error: repError } = await client
        .from('reports')
        .insert({
          code,
          user_id: authUser?.id || null,
          tps_id: selectedTps?.id || null,
          location_name: selectedTps?.name || reportForm.location_name,
          waste_type: wasteLabel,
          status: 'Menunggu',
          proof_image: null
        })
        .select('id, code, user_id, tps_id, location_name, waste_type, status, proof_image, created_at')
        .single();

      if (repError) throw repError;

      if (selectedTps?.id) {
        const { error: tpsError } = await client
          .from('tps_locations')
          .update({
            percentage: 90,
            status: 'Penuh',
            updated_at: new Date().toISOString()
          })
          .eq('id', selectedTps.id);

        if (tpsError) throw tpsError;

        setTpsList((prev) =>
          prev.map((tps) =>
            tps.id === selectedTps.id
              ? { ...tps, percentage: 90, status: 'Penuh' }
              : tps
          )
        );
      }

      setRecentReports((prev) => [insertedReport, ...prev]);
      setShowReportSuccess(true);
      setTimeout(() => setShowReportSuccess(false), 4000);
    } catch (error) {
      alert(`Gagal mengirim laporan: ${error.message}`);
    }
  };

  if (!isLoggedIn) {
    return (
      <div className="flex justify-center items-center bg-slate-200 min-h-screen p-4">
        <div className="w-full max-w-md bg-white rounded-3xl shadow-2xl p-8 space-y-6 border border-slate-100 font-sans">
          <div className="text-center space-y-2">
            <div className="w-16 h-16 bg-emerald-50 text-emerald-600 rounded-2xl flex items-center justify-center mx-auto border border-emerald-100 shadow-inner">
              <Leaf className="w-8 h-8" />
            </div>
            <h1 className="text-2xl font-black text-emerald-800 tracking-tight">PILAHYUK!</h1>
            <p className="text-xs text-slate-400 font-medium">
              {authMode === 'reset'
                ? 'Atur ulang kata sandi akun sekolah Anda'
                : 'Silakan masuk untuk mengakses sistem sekolah'}
            </p>
          </div>

          <form
            onSubmit={authMode === 'reset' ? handleResetPasswordSubmit : handleLoginSubmit}
            className="space-y-4"
          >
            {authMode === 'register' && (
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">Nama lengkap</label>
                <input
                  type="text"
                  required
                  minLength={2}
                  maxLength={100}
                  placeholder="Nama lengkap"
                  value={registerName}
                  onChange={(e) => setRegisterName(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-4 py-3 text-xs text-slate-800 focus:outline-none focus:border-emerald-600"
                />
              </div>
            )}

            {authMode === 'register' && (
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">Pilih Peran (Role)</label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setLoginForm({ ...loginForm, role: 'guru' })}
                    className={`py-2.5 px-3 rounded-2xl text-xs font-extrabold border transition ${
                      loginForm.role === 'guru'
                        ? 'bg-emerald-700 text-white border-emerald-700 shadow-sm'
                        : 'bg-slate-50 text-slate-600 border-slate-200'
                    }`}
                  >
                    Guru / Pengajar
                  </button>
                  <button
                    type="button"
                    onClick={() => setLoginForm({ ...loginForm, role: 'petugas' })}
                    className={`py-2.5 px-3 rounded-2xl text-xs font-extrabold border transition ${
                      loginForm.role === 'petugas'
                        ? 'bg-emerald-700 text-white border-emerald-700 shadow-sm'
                        : 'bg-slate-50 text-slate-600 border-slate-200'
                    }`}
                  >
                    Petugas Kebersihan
                  </button>
                </div>
              </div>
            )}

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">Email Sekolah</label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
                <input
                  type="email"
                  required
                  placeholder="nama@sekolah.sch.id"
                  value={loginForm.email}
                  onChange={(e) => setLoginForm({ ...loginForm, email: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-200 rounded-2xl pl-10 pr-4 py-3 text-xs text-slate-800 focus:outline-none focus:border-emerald-600"
                />
              </div>
            </div>

            {authMode !== 'reset' ? (
              <div>
                <div className="flex justify-between items-center mb-1.5">
                  <label className="block text-xs font-bold text-slate-700">Kata Sandi</label>
                  {authMode === 'login' && (
                    <button
                      type="button"
                      onClick={() => {
                        setAuthMode('reset');
                        setAuthError('');
                        setAuthNotice('');
                        setNewPassword('');
                        setConfirmNewPassword('');
                        setShowPassword(false);
                      }}
                      className="text-[11px] font-bold text-emerald-700 hover:text-emerald-900"
                    >
                      Lupa kata sandi?
                    </button>
                  )}
                </div>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    placeholder={authMode === 'register' ? 'Minimal 8 karakter' : 'Masukkan kata sandi'}
                    minLength={authMode === 'register' ? 8 : undefined}
                    value={loginForm.password}
                    onChange={(e) => setLoginForm({ ...loginForm, password: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-200 rounded-2xl pl-10 pr-10 py-3 text-xs text-slate-800 focus:outline-none focus:border-emerald-600"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Sembunyikan kata sandi' : 'Lihat kata sandi'}
                    className="absolute right-3.5 top-3 text-slate-400 hover:text-slate-600 focus:outline-none"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>
            ) : (
              <>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">Kata Sandi Baru</label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
                    <input
                      type={showNewPassword ? 'text' : 'password'}
                      required
                      minLength={8}
                      placeholder="Minimal 8 karakter"
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      className="w-full bg-slate-50 border border-slate-200 rounded-2xl pl-10 pr-10 py-3 text-xs text-slate-800 focus:outline-none focus:border-emerald-600"
                    />
                    <button
                      type="button"
                      onClick={() => setShowNewPassword((prev) => !prev)}
                      aria-label={showNewPassword ? 'Sembunyikan kata sandi baru' : 'Lihat kata sandi baru'}
                      className="absolute right-3.5 top-3 text-slate-400 hover:text-slate-600 focus:outline-none"
                    >
                      {showNewPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">Konfirmasi Kata Sandi Baru</label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
                    <input
                      type={showConfirmPassword ? 'text' : 'password'}
                      required
                      minLength={8}
                      placeholder="Ulangi kata sandi baru"
                      value={confirmNewPassword}
                      onChange={(e) => setConfirmNewPassword(e.target.value)}
                      className="w-full bg-slate-50 border border-slate-200 rounded-2xl pl-10 pr-10 py-3 text-xs text-slate-800 focus:outline-none focus:border-emerald-600"
                    />
                    <button
                      type="button"
                      onClick={() => setShowConfirmPassword((prev) => !prev)}
                      aria-label={showConfirmPassword ? 'Sembunyikan konfirmasi kata sandi' : 'Lihat konfirmasi kata sandi'}
                      className="absolute right-3.5 top-3 text-slate-400 hover:text-slate-600 focus:outline-none"
                    >
                      {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>
              </>
            )}

            {authNotice && (
              <p className="text-xs text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-xl p-3 font-medium">
                {authNotice}
              </p>
            )}

            {authError && (
              <p role="alert" className="text-xs text-red-700 bg-red-50 border border-red-100 rounded-xl p-3">
                {authError}
              </p>
            )}

            <button
              type="submit"
              disabled={authLoading}
              className="w-full bg-emerald-700 hover:bg-emerald-800 disabled:opacity-60 text-white font-bold py-3.5 rounded-2xl shadow-md transition text-xs uppercase tracking-wider mt-2"
            >
              {authLoading
                ? 'Memproses...'
                : authMode === 'reset'
                ? 'Simpan Kata Sandi Baru'
                : authMode === 'register'
                ? 'Buat Akun'
                : 'Masuk Aplikasi'}
            </button>
          </form>

          {authMode === 'reset' ? (
            <button
              type="button"
              onClick={() => {
                setAuthMode('login');
                setAuthError('');
                setAuthNotice('');
                setShowNewPassword(false);
                setShowConfirmPassword(false);
              }}
              className="w-full text-xs font-bold text-emerald-700 hover:text-emerald-900"
            >
              Kembali ke halaman Masuk
            </button>
          ) : (
            <button
              type="button"
              onClick={() => {
                setAuthMode(authMode === 'login' ? 'register' : 'login');
                setAuthError('');
                setAuthNotice('');
                setShowPassword(false);
              }}
              className="w-full text-xs font-bold text-emerald-700 hover:text-emerald-900"
            >
              {authMode === 'login' ? 'Belum punya akun? Daftar sekarang' : 'Sudah punya akun? Masuk'}
            </button>
          )}

          <div className="bg-emerald-50/50 p-3.5 rounded-2xl border border-emerald-100 text-center">
            <p className="text-[11px] text-emerald-800 font-medium">
              🌱 Bersama mewujudkan lingkungan sekolah yang bersih, terpilah, dan berkelanjutan.
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex justify-center bg-slate-200 min-h-screen">
      <div className="w-full max-w-md bg-slate-50 min-h-screen flex flex-col justify-between shadow-2xl relative overflow-hidden font-sans">
        {/* TOP HEADER */}
        <header className="bg-white px-5 pt-4 pb-3 border-b border-slate-100 flex justify-between items-center sticky top-0 z-30 shadow-xs">
          <div className="flex items-center space-x-2.5">
            <div className="w-10 h-10 bg-emerald-50 rounded-2xl flex items-center justify-center border border-emerald-200 text-emerald-600 shadow-xs">
              <Leaf className="w-5 h-5" />
            </div>
            <div>
              <h1 className="font-extrabold text-emerald-700 text-base tracking-tight leading-none">PILAHYUK!</h1>
              <p className="text-[10px] text-slate-400 font-semibold mt-0.5">
                Role: {userRole === 'guru' ? 'Guru / Pengajar' : 'Petugas Lapangan'}
              </p>
            </div>
          </div>
          <div className="flex items-center space-x-2.5">
            <button
              onClick={() => alert('Tidak ada notifikasi baru saat ini.')}
              title="Notifikasi"
              className="w-9 h-9 bg-slate-100 text-slate-600 rounded-full flex items-center justify-center hover:bg-slate-200 transition shadow-xs relative"
            >
              <Bell className="w-4 h-4" />
              <span className="absolute top-2 right-2 w-2 h-2 bg-rose-600 rounded-full"></span>
            </button>

            <button
              onClick={() => setShowProfileModal(true)}
              title="Profil Pengguna"
              className="focus:outline-none transform hover:scale-105 transition"
            >
              <img
                src="https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=150&q=80"
                alt="Profile"
                className="w-9 h-9 rounded-full object-cover border-2 border-emerald-500 shadow-xs"
              />
            </button>
          </div>
        </header>

        {/* MODAL TPS (CRUD PETUGAS) */}
        {showTpsModal && (
          <div className="absolute inset-0 bg-slate-900/70 backdrop-blur-xs z-50 flex items-center justify-center p-4 animate-fade-in">
            <div className="w-full max-w-sm bg-white rounded-3xl shadow-2xl p-6 space-y-4 border border-slate-100 max-h-[90vh] overflow-y-auto">
              <div className="flex justify-between items-center border-b border-slate-100 pb-3">
                <h3 className="font-extrabold text-slate-800 text-sm flex items-center gap-2">
                  <MapPin className="w-4 h-4 text-emerald-600" />{' '}
                  {editingTps ? 'Edit Titik TPS' : 'Tambah Titik TPS Baru'}
                </h3>
                <button
                  onClick={() => setShowTpsModal(false)}
                  className="w-8 h-8 bg-slate-100 text-slate-500 rounded-full flex items-center justify-center hover:bg-slate-200 transition"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <form onSubmit={handleSaveTps} className="space-y-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Nama Lokasi TPS</label>
                  <input
                    type="text"
                    required
                    placeholder="Contoh: TPS 04 - Depan Aula"
                    value={tpsForm.name}
                    onChange={(e) => setTpsForm({ ...tpsForm, name: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs text-slate-800 focus:outline-none focus:border-emerald-600"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Lantai</label>
                    <select
                      value={tpsForm.floor}
                      onChange={(e) => setTpsForm({ ...tpsForm, floor: e.target.value })}
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs text-slate-800 focus:outline-none"
                    >
                      <option value="Lantai 1">Lantai 1</option>
                      <option value="Lantai 2">Lantai 2</option>
                      <option value="Area Luar">Area Luar</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Gedung / Zona</label>
                    <input
                      type="text"
                      required
                      placeholder="Gedung Utama"
                      value={tpsForm.building}
                      onChange={(e) => setTpsForm({ ...tpsForm, building: e.target.value })}
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs text-slate-800 focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Patokan / Deskripsi Lokasi</label>
                  <textarea
                    rows="2"
                    required
                    placeholder="Patokan spesifik..."
                    value={tpsForm.description}
                    onChange={(e) => setTpsForm({ ...tpsForm, description: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs text-slate-800 focus:outline-none resize-none"
                  ></textarea>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Kapasitas (%)</label>
                    <input
                      type="number"
                      min="0"
                      max="100"
                      value={tpsForm.percentage}
                      onChange={(e) => setTpsForm({ ...tpsForm, percentage: Number(e.target.value) })}
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs text-slate-800 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Status Awal</label>
                    <select
                      value={tpsForm.status}
                      onChange={(e) => setTpsForm({ ...tpsForm, status: e.target.value })}
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs text-slate-800 focus:outline-none"
                    >
                      <option value="Tersedia">Tersedia</option>
                      <option value="Penuh">Penuh</option>
                    </select>
                  </div>
                </div>

                <button
                  type="submit"
                  className="w-full bg-emerald-700 hover:bg-emerald-800 text-white font-bold py-3 rounded-xl transition text-xs uppercase tracking-wider shadow-md mt-2"
                >
                  {editingTps ? 'Simpan Perubahan' : 'Tambah Titik TPS'}
                </button>
              </form>
            </div>
          </div>
        )}

        {/* MODAL BUKTI LIVE FOTO */}
        {selectedTask && (
          <div className="absolute inset-0 bg-slate-900/70 backdrop-blur-xs z-50 flex items-center justify-center p-4 animate-fade-in">
            <div className="w-full max-w-sm bg-white rounded-3xl shadow-2xl p-6 space-y-4 border border-slate-100">
              <div className="flex justify-between items-center border-b border-slate-100 pb-3">
                <h3 className="font-extrabold text-slate-800 text-sm flex items-center gap-2">
                  <Camera className="w-4 h-4 text-emerald-600" /> Bukti Live Pembersihan
                </h3>
                <button
                  onClick={() => {
                    setSelectedTask(null);
                    setProofImage(null);
                  }}
                  className="w-8 h-8 bg-slate-100 text-slate-500 rounded-full flex items-center justify-center hover:bg-slate-200 transition"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <p className="text-xs text-slate-500">
                Lokasi:{' '}
                <span className="font-bold text-slate-800">{selectedTask.location_name}</span>.
                Unggah atau ambil foto kondisi tempat sampah yang sudah bersih untuk mengosongkan TPS ini menjadi 0%.
              </p>

              <form onSubmit={handleSubmitProof} className="space-y-4">
                <div className="border-2 border-dashed border-slate-200 rounded-2xl p-4 text-center bg-slate-50 space-y-2">
                  {proofImage ? (
                    <div className="relative">
                      <img src={proofImage} alt="Preview Bukti" className="w-full h-36 object-cover rounded-xl" />
                      <button
                        type="button"
                        onClick={() => setProofImage(null)}
                        className="absolute top-2 right-2 bg-rose-600 text-white p-1 rounded-full text-xs"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ) : (
                    <div className="py-4 space-y-2">
                      <Camera className="w-8 h-8 text-emerald-600 mx-auto animate-bounce" />
                      <p className="text-xs text-slate-600 font-bold">Ambil Foto / Unggah Bukti Live</p>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file) {
                            setProofImage(URL.createObjectURL(file));
                          }
                        }}
                        className="text-[10px] text-slate-500 file:mr-4 file:py-2 file:px-4 file:rounded-xl file:border-0 file:text-xs file:font-bold file:bg-emerald-50 file:text-emerald-700 hover:file:bg-emerald-100 cursor-pointer"
                      />
                    </div>
                  )}
                </div>

                <button
                  type="submit"
                  className="w-full bg-emerald-700 hover:bg-emerald-800 text-white font-bold py-3.5 rounded-2xl transition flex items-center justify-center space-x-2 text-xs uppercase tracking-wider shadow-md"
                >
                  <ShieldCheck className="w-4 h-4" />
                  <span>Konfirmasi & Kosongkan TPS</span>
                </button>
              </form>
            </div>
          </div>
        )}

        {/* MODAL PROFIL */}
        {showProfileModal && (
          <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-xs z-50 flex items-center justify-center p-4 animate-fade-in">
            <div className="w-full max-w-sm bg-white rounded-3xl shadow-2xl p-6 space-y-5 border border-slate-100">
              <div className="flex justify-between items-center border-b border-slate-100 pb-3">
                <h3 className="font-extrabold text-slate-800 text-sm flex items-center gap-2">
                  <User className="w-4 h-4 text-emerald-600" /> Profil Pengguna
                </h3>
                <button
                  onClick={() => setShowProfileModal(false)}
                  className="w-8 h-8 bg-slate-100 text-slate-500 rounded-full flex items-center justify-center hover:bg-slate-200 transition"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="text-center space-y-2 py-2">
                <img
                  src="https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=150&q=80"
                  alt="Profile"
                  className="w-20 h-20 rounded-full object-cover mx-auto border-4 border-emerald-500 shadow-md"
                />
                <div>
                  <h4 className="font-black text-slate-800 text-base">
                    {authUser?.name ||
                      (loginForm.email
                        ? loginForm.email.split('@')[0].toUpperCase()
                        : 'PENGGUNA')}
                  </h4>
                  <p className="text-xs text-slate-400 font-medium">
                    {authUser?.email || loginForm.email || 'nama@sekolah.sch.id'}
                  </p>
                </div>
                <div className="inline-block bg-emerald-100 text-emerald-800 text-xs font-extrabold px-3 py-1 rounded-full uppercase tracking-wider">
                  Role: {userRole === 'guru' ? 'Guru / Pengajar' : 'Petugas Lapangan'}
                </div>
              </div>

              <div className="space-y-2">
                <button
                  onClick={() => alert('Menu Pengaturan Akun:\nNotifikasi aktif\nShift Kerja Aktif')}
                  className="w-full bg-slate-50 hover:bg-slate-100 p-3.5 rounded-2xl border border-slate-200 text-xs font-bold text-slate-700 flex items-center justify-between transition shadow-xs"
                >
                  <span className="flex items-center gap-2.5">
                    <Settings className="w-4 h-4 text-slate-500" /> Pengaturan Akun
                  </span>
                  <ChevronRight className="w-4 h-4 text-slate-400" />
                </button>

                <button
                  onClick={() => alert('PILAHYUK! v1.0.0\nSistem Cerdas Pemilahan Sampah Sekolah.')}
                  className="w-full bg-slate-50 hover:bg-slate-100 p-3.5 rounded-2xl border border-slate-200 text-xs font-bold text-slate-700 flex items-center justify-between transition shadow-xs"
                >
                  <span className="flex items-center gap-2.5">
                    <Info className="w-4 h-4 text-slate-500" /> Informasi Aplikasi
                  </span>
                  <ChevronRight className="w-4 h-4 text-slate-400" />
                </button>
              </div>

              <button
                onClick={() => handleLogout()}
                className="w-full bg-rose-50 hover:bg-rose-100 text-rose-700 font-bold py-3.5 rounded-2xl transition flex items-center justify-center space-x-2 text-xs uppercase tracking-wider border border-rose-200 shadow-xs"
              >
                <LogOut className="w-4 h-4" />
                <span>Keluar (Log Out)</span>
              </button>
            </div>
          </div>
        )}

        {/* MAIN CONTENT */}
        <main className="flex-1 overflow-y-auto px-4 py-4 pb-28 space-y-4">
          {activeTab === 'beranda' && (
            <div className="space-y-4 animate-fade-in">
              {userRole === 'guru' ? (
                <>
                  <div className="bg-white p-5 rounded-3xl shadow-sm border border-slate-200 space-y-3">
                    <div className="flex justify-between items-center">
                      <div className="flex items-center space-x-2">
                        <span
                          className={`w-2.5 h-2.5 rounded-full ${
                            averageCapacity >= 75 ? 'bg-rose-600 animate-pulse' : 'bg-emerald-600'
                          }`}
                        ></span>
                        <h3 className="font-bold text-slate-800 text-sm">Status Kapasitas Hari Ini</h3>
                      </div>
                      <span
                        className={`font-black text-xs px-3 py-1 rounded-full uppercase tracking-wider ${
                          capacityStatus === 'SIAGA'
                            ? 'bg-rose-100 text-rose-700'
                            : 'bg-emerald-100 text-emerald-700'
                        }`}
                      >
                        {capacityStatus}
                      </span>
                    </div>

                    <div>
                      <div className="flex items-baseline space-x-2">
                        <span className="text-4xl font-black text-slate-900">{averageCapacity}%</span>
                      </div>
                      <p
                        className={`text-xs font-bold mt-1 ${
                          averageCapacity >= 75 ? 'text-rose-600' : 'text-emerald-600'
                        }`}
                      >
                        {averageCapacity >= 75
                          ? '⚠️ Kapasitas tinggi: Menunggu tindakan petugas'
                          : '✓ Kapasitas seluruh titik TPS aman & terkendali'}
                      </p>
                    </div>

                    <div className="w-full bg-slate-100 h-3 rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-500 ${
                          averageCapacity >= 75 ? 'bg-rose-700' : 'bg-emerald-600'
                        }`}
                        style={{ width: `${averageCapacity}%` }}
                      ></div>
                    </div>
                  </div>

                  <div className="bg-white p-5 rounded-3xl shadow-sm border border-slate-200 space-y-3">
                    <div className="flex justify-between items-center">
                      <h3 className="font-bold text-slate-800 text-sm">Rasio Jenis Sampah</h3>
                      <span className="text-xs font-medium text-slate-400">Supabase</span>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <div className="flex items-center space-x-1.5 text-xs font-bold text-slate-700">
                          <span className="w-2.5 h-2.5 rounded-full bg-emerald-600"></span>
                          <span>Organik</span>
                        </div>
                        <p className="text-2xl font-black text-emerald-700 mt-0.5">{wasteRatio.organik}%</p>
                        <p className="text-[10px] text-slate-400 font-medium">Sisa makanan & daun</p>
                      </div>
                      <div>
                        <div className="flex items-center space-x-1.5 text-xs font-bold text-slate-700">
                          <span className="w-2.5 h-2.5 rounded-full bg-cyan-700"></span>
                          <span>Anorganik</span>
                        </div>
                        <p className="text-2xl font-black text-cyan-800 mt-0.5">{wasteRatio.anorganik}%</p>
                        <p className="text-[10px] text-slate-400 font-medium">Botol & kertas</p>
                      </div>
                    </div>

                    <div className="w-full bg-slate-100 h-3 rounded-full overflow-hidden flex">
                      <div
                        className="bg-emerald-600 h-full transition-all duration-300"
                        style={{ width: `${Math.min(100, Math.max(0, wasteRatio.organik))}%` }}
                      ></div>
                      <div
                        className="bg-cyan-700 h-full transition-all duration-300"
                        style={{ width: `${Math.min(100, Math.max(0, wasteRatio.anorganik))}%` }}
                      ></div>
                    </div>
                  </div>

                  <div className="bg-white p-5 rounded-3xl shadow-sm border border-slate-200 space-y-3">
                    <div className="flex justify-between items-center">
                      <h3 className="font-bold text-slate-800 text-sm">Titik Pantauan Utama Sekolah</h3>
                      <span className="text-xs text-slate-400 font-medium">Realtime</span>
                    </div>

                    <div className="space-y-2.5">
                      {tpsList.map((tps) => (
                        <div
                          key={tps.id}
                          className="p-3 bg-slate-50 rounded-2xl border border-slate-100 flex items-center justify-between"
                        >
                          <div>
                            <div className="flex items-center space-x-2">
                              <h4 className="font-bold text-slate-800 text-xs">{tps.name}</h4>
                              <span
                                className={`text-[9px] font-bold px-2 py-0.5 rounded-full ${
                                  tps.status === 'Penuh'
                                    ? 'bg-rose-100 text-rose-700'
                                    : 'bg-emerald-100 text-emerald-700'
                                }`}
                              >
                                {tps.status}
                              </span>
                            </div>
                            <p className="text-[10px] text-slate-400 mt-0.5">
                              {tps.floor} • {tps.building}
                            </p>
                          </div>
                          <div className="text-right w-28">
                            <span className="text-xs font-bold text-slate-800">{tps.percentage}%</span>
                            <div className="w-full bg-slate-200 h-2 rounded-full mt-1 overflow-hidden">
                              <div
                                className={`${
                                  tps.percentage >= 75 ? 'bg-rose-700' : 'bg-emerald-600'
                                } h-full rounded-full transition-all duration-300`}
                                style={{ width: `${tps.percentage}%` }}
                              ></div>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3 pt-1">
                    <button
                      onClick={() => setActiveTab('lapor')}
                      className="bg-emerald-700 hover:bg-emerald-800 text-white py-3.5 px-4 rounded-2xl font-bold text-xs shadow-md flex items-center justify-center space-x-2 transition"
                    >
                      <Megaphone className="w-4 h-4" />
                      <span>Lapor Penuh</span>
                    </button>
                    <button
                      onClick={() => setActiveTab('ai')}
                      className="bg-white hover:bg-slate-50 text-slate-800 border border-slate-200 py-3.5 px-4 rounded-2xl font-bold text-xs shadow-xs flex items-center justify-center space-x-2 transition"
                    >
                      <Sparkles className="w-4 h-4 text-emerald-600" />
                      <span>Tanya Al Pilah</span>
                    </button>
                  </div>
                </>
              ) : (
                <div className="space-y-4">
                  <div className="bg-emerald-700 text-white p-5 rounded-3xl shadow-md space-y-2">
                    <div className="flex justify-between items-center">
                      <span className="text-[10px] uppercase font-bold tracking-wider text-emerald-200">
                        Mode Petugas Lapangan
                      </span>
                      <span className="bg-emerald-600 px-2.5 py-0.5 rounded-full text-[10px] font-bold">
                        Shift Pagi Aktif
                      </span>
                    </div>
                    <h2 className="text-lg font-black">
                      {authUser?.name ||
                        (loginForm.email ? loginForm.email.split('@')[0] : 'Pengguna PILAHYUK!')}
                    </h2>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div className="bg-white p-4 rounded-3xl border border-slate-200 shadow-xs">
                      <p className="text-[11px] text-slate-400 font-semibold">Antrean Laporan</p>
                      <p className="text-2xl font-black text-rose-600 mt-1">
                        {recentReports.filter((r) => r.status === 'Menunggu').length}{' '}
                        <span className="text-xs font-normal text-slate-600">Lokasi Kritis</span>
                      </p>
                    </div>
                    <div className="bg-white p-4 rounded-3xl border border-slate-200 shadow-xs">
                      <p className="text-[11px] text-slate-400 font-semibold">Tuntas Shift Ini</p>
                      <p className="text-2xl font-black text-emerald-600 mt-1">
                        {completedCount} <span className="text-xs font-normal text-slate-600">Titik Selesai</span>
                      </p>
                    </div>
                  </div>

                  <div className="bg-white p-5 rounded-3xl shadow-sm border border-slate-200 space-y-3">
                    <div className="flex justify-between items-center">
                      <h3 className="font-bold text-slate-800 text-sm flex items-center gap-1.5">
                        <CheckSquare className="w-4 h-4 text-emerald-700" /> Antrean Tugas & Laporan
                      </h3>
                      <span className="text-[10px] text-slate-400 font-medium">Real-time</span>
                    </div>

                    <div className="space-y-2.5">
                      {recentReports.map((rep) => (
                        <div
                          key={rep.id}
                          className="p-3.5 bg-slate-50 rounded-2xl border border-slate-100 space-y-2.5"
                        >
                          <div className="flex justify-between items-start">
                            <div>
                              <div className="flex items-center space-x-2">
                                <span className="bg-emerald-100 text-emerald-800 text-[10px] font-bold px-2 py-0.5 rounded-md">
                                  #{rep.code}
                                </span>
                                <span className="font-bold text-slate-800 text-xs">{rep.location_name}</span>
                              </div>
                              <p className="text-[10px] text-slate-500 mt-1">
                                Jenis: <span className="font-bold">{rep.waste_type}</span>
                              </p>
                            </div>
                            <span
                              className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                                rep.status?.includes('Selesai')
                                  ? 'bg-emerald-100 text-emerald-700'
                                  : 'bg-rose-100 text-rose-700 animate-pulse'
                              }`}
                            >
                              {rep.status}
                            </span>
                          </div>

                          {rep.proof_image && (
                            <div className="mt-2 pt-2 border-t border-slate-200 flex items-center space-x-2">
                              <img
                                src={rep.proof_image}
                                alt="Bukti Bersih"
                                className="w-12 h-12 object-cover rounded-xl border border-emerald-300"
                              />
                              <span className="text-[10px] text-emerald-700 font-bold">
                                ✓ Terverifikasi Bersih (TPS Dikosongkan 0%)
                              </span>
                            </div>
                          )}

                          {rep.status === 'Menunggu' && (
                            <button
                              onClick={() => setSelectedTask(rep)}
                              className="w-full bg-emerald-700 hover:bg-emerald-800 text-white text-[11px] font-bold py-2.5 rounded-xl transition flex items-center justify-center space-x-1.5 shadow-xs"
                            >
                              <Camera className="w-3.5 h-3.5" />
                              <span>Kirim Bukti Live & Kosongkan TPS</span>
                            </button>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {activeTab === 'lokasi' && (
            <div className="space-y-4 animate-fade-in">
              <div className="flex justify-between items-center">
                <div>
                  <h2 className="font-extrabold text-slate-800 text-base">Daftar Titik TPS Sekolah</h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {userRole === 'petugas'
                      ? 'Kelola titik lokasi penampungan sampah (CRUD).'
                      : 'Pantau lokasi pemilahan sampah terdekat.'}
                  </p>
                </div>

                {userRole === 'petugas' && (
                  <button
                    onClick={handleOpenAddTps}
                    className="bg-emerald-700 hover:bg-emerald-800 text-white px-3 py-2 rounded-xl text-xs font-bold shadow-sm flex items-center gap-1 transition"
                  >
                    <Plus className="w-4 h-4" /> Tambah TPS
                  </button>
                )}
              </div>

              <div className="space-y-3.5">
                {tpsList.map((tps) => (
                  <div
                    key={tps.id}
                    className="bg-white p-5 rounded-3xl shadow-sm border border-slate-200 space-y-3"
                  >
                    <div className="flex justify-between items-start">
                      <div className="flex space-x-2">
                        <span className="bg-emerald-100 text-emerald-800 text-[10px] font-bold px-2.5 py-1 rounded-lg">
                          {tps.floor}
                        </span>
                        <span className="bg-slate-100 text-slate-600 text-[10px] font-bold px-2.5 py-1 rounded-lg">
                          {tps.building}
                        </span>
                      </div>
                      <span
                        className={`text-[10px] font-black px-2.5 py-1 rounded-full ${
                          tps.percentage >= 75
                            ? 'bg-rose-100 text-rose-700'
                            : 'bg-emerald-100 text-emerald-700'
                        }`}
                      >
                        {tps.percentage}% • {tps.percentage >= 75 ? 'Penuh' : 'Tersedia'}
                      </span>
                    </div>

                    <div>
                      <h3 className="font-extrabold text-slate-800 text-sm">{tps.name}</h3>
                      <p className="text-xs text-slate-600 mt-1">{tps.description}</p>
                    </div>

                    <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden mt-1">
                      <div
                        className={`${
                          tps.percentage >= 75 ? 'bg-rose-700' : 'bg-emerald-600'
                        } h-full rounded-full transition-all duration-300`}
                        style={{ width: `${tps.percentage}%` }}
                      ></div>
                    </div>

                    {userRole === 'petugas' && (
                      <div className="flex justify-end space-x-2 pt-2 border-t border-slate-100">
                        <button
                          onClick={() => handleOpenEditTps(tps)}
                          className="bg-slate-100 hover:bg-slate-200 text-slate-700 px-3 py-1.5 rounded-xl text-[11px] font-bold flex items-center gap-1 transition"
                        >
                          <Edit3 className="w-3.5 h-3.5" /> Edit
                        </button>
                        <button
                          onClick={() => handleDeleteTps(tps.id)}
                          className="bg-rose-50 hover:bg-rose-100 text-rose-700 px-3 py-1.5 rounded-xl text-[11px] font-bold flex items-center gap-1 transition"
                        >
                          <Trash2 className="w-3.5 h-3.5" /> Hapus
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeTab === 'lapor' && (
            <div className="space-y-4 animate-fade-in">
              {userRole === 'petugas' ? (
                <div className="bg-white p-8 rounded-3xl shadow-sm border border-slate-200 text-center space-y-4 my-10">
                  <div className="w-16 h-16 bg-amber-50 text-amber-600 rounded-full flex items-center justify-center mx-auto border border-amber-100">
                    <AlertTriangle className="w-8 h-8" />
                  </div>
                  <h2 className="text-base font-black text-slate-800">Akses Dibatasi</h2>
                  <p className="text-xs text-slate-500 leading-relaxed px-2">
                    Menu Form Lapor Cepat hanya dapat diakses oleh{' '}
                    <span className="font-bold text-emerald-700">Guru / Pengajar</span>.
                  </p>
                  <button
                    onClick={() => setActiveTab('beranda')}
                    className="bg-emerald-700 hover:bg-emerald-800 text-white font-bold py-3 px-6 rounded-2xl text-xs transition shadow-md"
                  >
                    Kembali ke Beranda
                  </button>
                </div>
              ) : (
                <>
                  <div className="bg-emerald-700 text-white p-5 rounded-3xl shadow-md space-y-1.5">
                    <span className="bg-white/20 text-[10px] font-black px-2.5 py-0.5 rounded-md uppercase tracking-wider">
                      Role: Guru
                    </span>
                    <h2 className="text-base font-black">Form Lapor Cepat</h2>
                    <p className="text-xs text-emerald-100">
                      Laporkan kondisi tempat sampah sekitar secara instan.
                    </p>
                  </div>

                  {reportSuccess && (
                    <div className="bg-emerald-600 text-white p-3.5 rounded-2xl text-xs font-bold shadow-md flex items-center space-x-2 animate-bounce">
                      <CheckCircle2 className="w-5 h-5 flex-shrink-0" />
                      <span>Laporan berhasil dikirim! Status TPS terkait otomatis naik menjadi 90%.</span>
                    </div>
                  )}

                  <form
                    onSubmit={handleReportSubmit}
                    className="bg-white p-5 rounded-3xl shadow-sm border border-slate-200 space-y-4"
                  >
                    <div>
                      <label className="block text-xs font-extrabold text-slate-700 mb-1.5">
                        Titik Lokasi Tempat Sampah *
                      </label>
                      <select
                        value={reportForm.location_name}
                        onChange={(e) => {
                          const found = tpsList.find((t) => t.name === e.target.value);
                          setReportForm({
                            ...reportForm,
                            location_name: e.target.value,
                            tps_id: found?.id ?? null
                          });
                        }}
                        className="w-full bg-slate-50 border border-slate-200 rounded-2xl p-3.5 text-xs font-bold text-slate-800 focus:outline-none focus:border-emerald-600"
                      >
                        {tpsList.map((tps) => (
                          <option key={tps.id} value={tps.name}>
                            {tps.name}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-extrabold text-slate-700 mb-1.5">
                        Jenis Sampah *
                      </label>
                      <div className="grid grid-cols-2 gap-2.5">
                        {['Organik', 'Anorganik'].map((type) => (
                          <button
                            key={type}
                            type="button"
                            onClick={() => setReportForm({ ...reportForm, waste_type: type })}
                            className={`p-3 rounded-2xl border text-left transition ${
                              reportForm.waste_type === type
                                ? 'border-emerald-600 bg-emerald-50/50'
                                : 'border-slate-200 bg-slate-50'
                            }`}
                          >
                            <p className="font-extrabold text-xs text-slate-800">{type}</p>
                          </button>
                        ))}
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-extrabold text-slate-700 mb-1.5">Kondisi *</label>
                      <div className="grid grid-cols-2 gap-2.5">
                        {['Hampir Penuh', 'Penuh Meluber'].map((cond) => (
                          <button
                            key={cond}
                            type="button"
                            onClick={() => setReportForm({ ...reportForm, condition: cond })}
                            className={`p-3 rounded-2xl border text-left transition ${
                              reportForm.condition === cond
                                ? 'border-rose-600 bg-rose-50/40'
                                : 'border-slate-200 bg-slate-50'
                            }`}
                          >
                            <p className="font-extrabold text-xs text-slate-800">{cond}</p>
                          </button>
                        ))}
                      </div>
                    </div>

                    <button
                      type="submit"
                      className="w-full bg-emerald-700 hover:bg-emerald-800 text-white font-bold py-4 rounded-2xl shadow-md transition flex items-center justify-center space-x-2 text-xs uppercase tracking-wider"
                    >
                      <Send className="w-4 h-4" />
                      <span>Kirim Laporan</span>
                    </button>
                  </form>
                </>
              )}
            </div>
          )}

          {activeTab === 'ai' && (
            <div className="space-y-4 animate-fade-in flex flex-col">
              <div className="bg-white p-4 rounded-3xl shadow-sm border border-slate-200 flex items-center space-x-3">
                <div className="w-12 h-12 bg-emerald-700 text-white rounded-2xl flex items-center justify-center shadow-md">
                  <Bot className="w-6 h-6" />
                </div>
                <div>
                  <div className="flex items-center space-x-2">
                    <h2 className="font-extrabold text-slate-800 text-sm">Tanya Al Pilah</h2>
                    <span className="bg-emerald-100 text-emerald-700 text-[9px] font-bold px-2 py-0.5 rounded-full">
                      Aktif
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-400">Online • Supabase Chat</p>
                </div>
              </div>

              <div className="bg-white p-3 rounded-2xl border border-slate-200 shadow-sm space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <h3 className="text-xs font-extrabold text-slate-800">Recent Chat</h3>
                    <p className="text-[10px] text-slate-400">Riwayat pribadi akun ini</p>
                  </div>
                  <button
                    type="button"
                    onClick={createNewChat}
                    disabled={isChatLoading || isAiLoading}
                    className="text-[10px] font-bold text-white bg-emerald-700 hover:bg-emerald-800 disabled:opacity-50 px-3 py-2 rounded-xl"
                  >
                    + Chat Baru
                  </button>
                </div>

                {isChatLoading ? (
                  <p className="text-[11px] text-slate-400 py-2">Memuat percakapan...</p>
                ) : chatRooms.length === 0 ? (
                  <p className="text-[11px] text-slate-400 py-2">Belum ada riwayat. Mulai percakapan baru.</p>
                ) : (
                  <div className="space-y-1.5 max-h-36 overflow-y-auto">
                    {chatRooms.map((room) => (
                      <div
                        key={room.id}
                        className={`flex items-center gap-2 p-2 rounded-xl border ${
                          activeChatRoomId === room.id
                            ? 'bg-emerald-50 border-emerald-200'
                            : 'bg-slate-50 border-transparent'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => openChatRoom(room.id)}
                          className="flex-1 min-w-0 text-left"
                        >
                          <span className="block text-[11px] font-bold text-slate-700 truncate">
                            {room.title || 'Percakapan baru'}
                          </span>
                          <span className="block text-[9px] text-slate-400">
                            {room.updated_at
                              ? new Date(room.updated_at).toLocaleString('id-ID', {
                                  day: '2-digit',
                                  month: 'short',
                                  hour: '2-digit',
                                  minute: '2-digit'
                                })
                              : ''}
                          </span>
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteChatRoom(room.id)}
                          title="Hapus percakapan"
                          className="text-slate-400 hover:text-rose-600 p-1"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="space-y-2">
                <p className="text-[11px] font-bold text-slate-500 px-1">Saran Pertanyaan Cepat:</p>
                {[
                  'Sampah Dapur apa saja yang bisa dikompos?',
                  'Contoh Daur Ulang Sampah Kertas & Plastik',
                  'Cara Bikin Kompos tanpa Bau Busuk'
                ].map((saran, i) => (
                  <button
                    key={i}
                    onClick={() => handleSendToBackend(saran)}
                    className="w-full text-left bg-white hover:bg-emerald-50/50 p-3 rounded-2xl border border-slate-200 text-xs font-semibold text-slate-700 flex justify-between items-center transition shadow-xs"
                  >
                    <span>🌱 {saran}</span>
                    <ChevronRight className="w-4 h-4 text-slate-400" />
                  </button>
                ))}
              </div>

              {isChatLoading && (
                <div className="bg-white rounded-xl p-3 text-[11px] text-slate-400 border border-slate-100">
                  Memuat isi percakapan...
                </div>
              )}

              {chatMessages.length > 0 && (
                <div className="space-y-3 pt-2">
                  <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider text-center">
                    — PERCAKAPAN —
                  </p>
                  {chatMessages.map((msg, index) => {
                    const isUserMsg = msg.role === 'user';
                    const formattedTime = msg.created_at
                      ? new Date(msg.created_at).toLocaleTimeString([], {
                          hour: '2-digit',
                          minute: '2-digit'
                        })
                      : '';
                    return (
                      <div
                        key={msg.id || index}
                        className={`flex ${isUserMsg ? 'justify-end' : 'justify-start'}`}
                      >
                        <div
                          className={`max-w-[85%] p-3.5 rounded-2xl text-xs leading-relaxed shadow-xs ${
                            isUserMsg
                              ? 'bg-emerald-700 text-white rounded-br-xs'
                              : 'bg-white text-slate-800 border border-slate-200 rounded-bl-xs'
                          }`}
                        >
                          <p className="whitespace-pre-line">{msg.content}</p>
                          <span
                            className={`block text-[9px] mt-1 text-right ${
                              isUserMsg ? 'text-emerald-200' : 'text-slate-400'
                            }`}
                          >
                            {formattedTime}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                  {isAiLoading && (
                    <div className="flex justify-start">
                      <div className="bg-white p-3 rounded-2xl text-xs text-slate-400 border border-slate-200 animate-pulse">
                        Al Pilah sedang mengetik jawaban...
                      </div>
                    </div>
                  )}
                </div>
              )}

              {chatMessages.length === 0 && !isChatLoading && (
                <p className="text-center text-[10px] text-slate-400 py-2">
                  {activeChatRoomId
                    ? 'Mulai percakapan di ruang ini.'
                    : 'Pilih riwayat atau tekan Chat Baru untuk memulai.'}
                </p>
              )}

              <div className="flex items-center space-x-2 bg-white p-2 rounded-2xl border border-slate-200 shadow-sm mt-4">
                <input
                  type="text"
                  placeholder="Tanyakan seputar kompos & daur ulang..."
                  value={chatInput}
                  onChange={(e) => setChatInput(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleSendToBackend()}
                  className="flex-1 bg-transparent px-3 py-2 text-xs focus:outline-none text-slate-800"
                />
                <button
                  onClick={() => handleSendToBackend()}
                  className="bg-emerald-700 hover:bg-emerald-800 text-white p-2.5 rounded-xl transition shadow-xs"
                >
                  <Send className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}

          {activeTab === 'store' && (
            <div className="space-y-4 animate-fade-in text-center py-4">
              <div className="bg-white p-6 rounded-3xl shadow-sm border border-slate-200 space-y-4">
                <div className="w-16 h-16 bg-emerald-50 text-emerald-600 rounded-full flex items-center justify-center mx-auto border border-emerald-100 shadow-inner">
                  <ShoppingBag className="w-8 h-8" />
                </div>

                <div className="inline-block bg-emerald-100 text-emerald-800 text-[10px] font-extrabold px-3 py-1 rounded-full uppercase tracking-wider">
                  SEGERA HADIR DI VERSI BERIKUTNYA
                </div>

                <h2 className="text-lg font-black text-emerald-900 tracking-tight">
                  PILAH STORE & REWARDS
                </h2>

                <div className="bg-slate-50 p-3.5 rounded-2xl border border-slate-100 text-xs text-slate-600 italic">
                  🌱 "Kami sedang mempersiapkan pengalaman program yang jauh lebih optimal untuk Anda."
                </div>

                <p className="text-xs text-slate-500 leading-relaxed px-1">
                  Nantinya, setiap kilogram sampah organik dan anorganik terpilah yang Anda laporkan dan setorkan dapat ditukarkan dengan voucher belanja, saldo e-wallet, bibit tanaman hias, hingga produk ramah lingkungan.
                </p>
              </div>
            </div>
          )}
        </main>

        {/* BOTTOM NAVIGATION */}
        <nav className="absolute bottom-0 left-0 right-0 bg-white border-t border-slate-200 px-3 py-2 flex justify-around items-center z-40 shadow-lg">
          {[
            { id: 'beranda', label: 'Beranda', icon: LayoutDashboard },
            { id: 'lokasi', label: 'Lokasi', icon: MapPin },
            { id: 'lapor', label: 'Lapor', icon: Megaphone, isCenter: true },
            { id: 'ai', label: 'AI Helper', icon: Sparkles },
            { id: 'store', label: 'Store', icon: ShoppingBag }
          ].map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;

            if (tab.isCenter) {
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className="flex flex-col items-center -top-3 relative group"
                >
                  <div className="w-12 h-12 bg-emerald-700 hover:bg-emerald-800 text-white rounded-full flex items-center justify-center shadow-lg transition transform group-hover:scale-105">
                    <Icon className="w-5 h-5" />
                  </div>
                  <span className="text-[10px] font-bold text-slate-700 mt-1">{tab.label}</span>
                </button>
              );
            }

            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex flex-col items-center py-1 px-3 transition ${
                  isActive ? 'text-emerald-700 font-bold scale-105' : 'text-slate-400 hover:text-slate-600'
                }`}
              >
                <Icon className={`w-5 h-5 ${isActive ? 'text-emerald-700' : 'text-slate-400'}`} />
                <span className="text-[10px] mt-1">{tab.label}</span>
              </button>
            );
          })}
        </nav>
      </div>
    </div>
  );
}
