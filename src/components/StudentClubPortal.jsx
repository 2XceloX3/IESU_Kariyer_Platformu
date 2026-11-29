import React, { useState, useEffect, useMemo, useRef } from 'react';
import SafeAvatar from './shared/SafeAvatar';
import { 
  Users, Trophy, FileText, ChevronRight, CheckCircle2, 
  XCircle, Clock, Plus, Search, Building2, Calendar, 
  Wallet, ShieldCheck, MapPin, Activity, ArrowLeft, X, Bell,
  Zap, Heart, MessageCircle, Share2, Play, Pause, Download, Sparkles,
  Filter, ExternalLink, Mail, Phone, Check, Award, Lock, Music,
  Sliders, Camera, ChevronLeft, Bookmark, CornerDownRight, Send, UserCheck,
  UploadCloud, Video, Film, Trash2, Link as LinkIcon, Image as ImageIcon,
  Ticket, QrCode, ListTodo, Printer, Tag, Compass, Layers
} from 'lucide-react';
import Logo from './Logo';
import TopProfileMenu from './TopProfileMenu';
import SubPanelFloatingDock from './SubPanelFloatingDock';
import { toast } from './shared/Toast';
import useAppStore from '../store/useAppStore';
import { initialClubs, initialClubApplications } from '../data/mockClubsData';
import eventBus from '../brain/eventBus';
import { canManageClub, getClubMembershipState, processClubMembershipAction } from '../utils/clubSocialNetwork';

export default function StudentClubPortal({ 
  currentUser, 
  setView, 
  previousView, 
  setSelectedUserId, 
  userRole = 'student' 
}) {
  const clubs = useAppStore(s => s.clubs);
  const setClubs = useAppStore(s => s.setClubs);
  const clubApplications = useAppStore(s => s.clubApplications);
  const setClubApplications = useAppStore(s => s.setClubApplications);
  const activePortalBranch = useAppStore(s => s.activePortalBranch);
  const storeFollowedClubIds = useAppStore(s => s.followedClubIds);
  const followedClubIds = Array.isArray(storeFollowedClubIds) ? storeFollowedClubIds : [];
  const toggleFollowClub = useAppStore(s => s.toggleFollowClub);
  const selectedClubId = useAppStore(s => s.selectedClubId);
  const setSelectedClubId = useAppStore(s => s.setSelectedClubId);
  const backTarget = (
    previousView && ['student', 'alumni', 'academic', 'company', 'admin'].includes(previousView) ? previousView :
    activePortalBranch && ['student', 'alumni', 'academic', 'company', 'admin'].includes(activePortalBranch) ? activePortalBranch :
    (userRole === 'admin' ? 'admin' : (userRole === 'employer' || userRole === 'company') ? 'company' : userRole === 'alumni' ? 'alumni' : userRole === 'academic' ? 'academic' : 'student')
  );
  const [activeTab, setActiveTab] = useState('discover'); // 'discover' | 'my_clubs' | 'admin'
  const [clubDetailTab, setClubDetailTab] = useState('overview'); // 'overview' | 'events' | 'tasks' | 'board' | 'venue_requests' | 'members'
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedClub, setSelectedClub] = useState(null);

  // Smart filters & discovery states
  const [selectedCategory, setSelectedCategory] = useState('Tümü');
  const [relationshipFilter, setRelationshipFilter] = useState('all'); // 'all' | 'joined' | 'followed' | 'pending'
  const [sortBy, setSortBy] = useState('members'); // 'members' | 'events' | 'alphabetical'

  // Live RSVP & QR Ticketing State
  const [ticketModalEvent, setTicketModalEvent] = useState(null);
  const [registeredEventIds, setRegisteredEventIds] = useState(new Set());

  // Club Tasks State
  const [showTaskModal, setShowTaskModal] = useState(false);
  const [newTaskForm, setNewTaskForm] = useState({
    title: '',
    category: 'Lojistik & Donanım',
    deadline: '',
    points: 10,
    description: ''
  });
  const [clubTasks, setClubTasks] = useState({
    'CLUB-001': [
      {
        id: 'TASK-101',
        title: 'İESÜ Hackathon 2026 Ana Sahne Ses & Projeksiyon Provası',
        category: 'Lojistik & Donanım',
        assignee: 'Caner Şahin (Genel Sekreter)',
        status: 'in_progress',
        points: 10,
        deadline: '17 Ekim 2026'
      },
      {
        id: 'TASK-102',
        title: 'Instagram & LinkedIn Sponsorluk ve Duyuru Görselleri',
        category: 'Medya & Tasarım',
        assignee: 'Elif Yıldız',
        status: 'completed',
        points: 10,
        deadline: '15 Ekim 2026'
      },
      {
        id: 'TASK-103',
        title: 'Konuşmacı ve Jüri Üyeleri Karşılama / Ulaşım Koordinasyonu',
        category: 'Halkla İlişkiler',
        assignee: null,
        status: 'todo',
        points: 10,
        deadline: '18 Ekim 2026'
      },
      {
        id: 'TASK-104',
        title: 'Katılımcı Yaka Kartı ve Hoş Geldin Kiti Hazırlığı',
        category: 'Operasyon',
        assignee: null,
        status: 'todo',
        points: 10,
        deadline: '17 Ekim 2026'
      }
    ],
    'CLUB-002': [
      {
        id: 'TASK-201',
        title: 'Girişimcilik Zirvesi Mentor Davetiyeleri ve Katılım Takibi',
        category: 'Halkla İlişkiler',
        assignee: null,
        status: 'todo',
        points: 10,
        deadline: '20 Kasım 2026'
      }
    ],
    'CLUB-003': [
      {
        id: 'TASK-301',
        title: 'IEEE Robotik Kol Atölyesi Parça Envanter Sayımı',
        category: 'Lojistik & Donanım',
        assignee: null,
        status: 'todo',
        points: 10,
        deadline: '25 Kasım 2026'
      }
    ]
  });
  
  // Modals
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showVenueModal, setShowVenueModal] = useState(false);
  const [showApplyMemberModal, setShowApplyMemberModal] = useState(false);
  const [showUnauthorizedModal, setShowUnauthorizedModal] = useState(false);
  const [showCreatePostModal, setShowCreatePostModal] = useState(false);
  const [activeStoryModal, setActiveStoryModal] = useState(null);
  const [assignRoleModalMember, setAssignRoleModalMember] = useState(null);
  const [newAssignedRole, setNewAssignedRole] = useState('Mali Sorumlu');

  const isAnyModalOpen = Boolean(
    showCreateModal || 
    showVenueModal || 
    showApplyMemberModal || 
    showUnauthorizedModal || 
    showCreatePostModal || 
    activeStoryModal || 
    assignRoleModalMember ||
    ticketModalEvent ||
    showTaskModal
  );

  // Media / Instagram State
  const [playingAudioId, setPlayingAudioId] = useState(null);
  const [likedPosts, setLikedPosts] = useState(new Set());
  const [postComments, setPostComments] = useState({});
  const [newCommentText, setNewCommentText] = useState({});
  const [activeImageIndices, setActiveImageIndices] = useState({});
  const [heartAnimId, setHeartAnimId] = useState(null);

  // Forms
  const [createForm, setCreateForm] = useState({ 
    name: '', 
    category: 'Bilim ve Teknoloji', 
    description: '', 
    purpose: '', 
    advisor: '' 
  });

  const [venueForm, setVenueForm] = useState({
    title: '',
    venue: 'Ömer Halisdemir Konferans Salonu & Fuaye',
    customVenue: '',
    eventDate: '',
    startTime: '10:00',
    endTime: '17:00',
    setupTime: '09:00',
    expectedAttendees: 100,
    equipment: ['Ses Sistemi & Kürsü Mikrofonu', 'Çift Projeksiyon & HDMI'],
    customEquipment: '',
    purpose: '',
    description: ''
  });

  const [applyMemberForm, setApplyMemberForm] = useState({
    name: currentUser?.name || '',
    studentNo: currentUser?.studentNo || '',
    tcKimlik: currentUser?.tcKimlik || '',
    department: currentUser?.department || 'Bilgisayar Mühendisliği',
    grade: currentUser?.year || currentUser?.grade || '2. Sınıf',
    phone: currentUser?.phone || '0532 000 1122',
    email: currentUser?.email || 'ogrenci@ogr.esenyurt.edu.tr',
    reason: '',
    kvkkAccepted: false
  });

  const [postForm, setPostForm] = useState({
    caption: '',
    location: 'İESÜ Ömer Halisdemir Konferans Salonu',
    mediaType: 'image', // 'image' | 'video'
    images: ['https://images.unsplash.com/photo-1544928147-79a2dbc1f389?auto=format&fit=crop&w=1000&q=80'],
    video: null,
    filter: 'vibrant',
    musicTitle: 'Campus Synthwave & Tech Beats',
    musicArtist: 'İESÜ Sound Studio'
  });
  const mediaFileInputRef = useRef(null);
  const [mediaTab, setMediaTab] = useState('image'); // 'image' | 'video'
  const [urlInputVal, setUrlInputVal] = useState('');
  const [showUrlInput, setShowUrlInput] = useState(false);

  const isAdmin = currentUser?.role === 'admin';
  const isDean = currentUser?.title?.toLowerCase().includes('dekan');
  
  // Use global clubs & clubApplications, fall back to rich sample clubs
  const clubList = useMemo(() => (clubs && clubs.length > 0) ? clubs : initialClubs, [clubs]);
  const applications = useMemo(() => (clubApplications && clubApplications.length > 0) ? clubApplications : initialClubApplications, [clubApplications]);

  // Deep-link support when navigating from StudentFeed, PostCard, or ExploreFeed
  useEffect(() => {
    if (selectedClubId && clubList && clubList.length > 0) {
      const target = clubList.find(c => String(c.id) === String(selectedClubId));
      if (target) {
        setSelectedClub(target);
      }
      if (setSelectedClubId) setSelectedClubId(null);
    }
  }, [selectedClubId, clubList, setSelectedClubId]);

  const myManagedClubs = useMemo(() => (clubList || []).filter(c => canManageClub(c, currentUser)), [clubList, currentUser]);

  const myJoinedClubs = useMemo(() => (clubList || []).filter(c => {
    const st = getClubMembershipState(c, currentUser, followedClubIds);
    return st.isMember;
  }), [clubList, currentUser, followedClubIds]);

  const myFollowedClubs = useMemo(() => (clubList || []).filter(c => {
    const st = getClubMembershipState(c, currentUser, followedClubIds);
    return st.isFollowing;
  }), [clubList, currentUser, followedClubIds]);

  const myPendingClubs = useMemo(() => (clubList || []).filter(c => {
    const st = getClubMembershipState(c, currentUser, followedClubIds);
    return st.hasPendingApplication;
  }), [clubList, currentUser, followedClubIds]);

  const CLUB_CATEGORIES = [
    'Tümü',
    'Bilim & Teknoloji',
    'Girişimcilik & İnovasyon',
    'Kültür & Sanat',
    'Mühendislik & Robotik',
    'Sosyal Sorumluluk & Yaşam',
    'Spor & Sağlık'
  ];

  const matchesCategory = (club, cat) => {
    if (!cat || cat === 'Tümü') return true;
    const cCat = (club.category || '').toLowerCase();
    const cName = (club.name || '').toLowerCase();
    if (cat === 'Bilim & Teknoloji') return cCat.includes('bilim') || cCat.includes('teknoloji') || cCat.includes('yazılım') || cName.includes('yazılım');
    if (cat === 'Girişimcilik & İnovasyon') return cCat.includes('girişim') || cCat.includes('inovasyon') || cCat.includes('kariyer');
    if (cat === 'Kültür & Sanat') return cCat.includes('kültür') || cCat.includes('sanat') || cCat.includes('müzik');
    if (cat === 'Mühendislik & Robotik') return cCat.includes('mühendislik') || cCat.includes('robotik') || cCat.includes('ieee') || cName.includes('robotik');
    if (cat === 'Sosyal Sorumluluk & Yaşam') return cCat.includes('sosyal') || cCat.includes('sorumluluk') || cCat.includes('yaşam');
    if (cat === 'Spor & Sağlık') return cCat.includes('spor') || cCat.includes('sağlık');
    return cCat.includes(cat.toLowerCase());
  };

  const filteredClubs = useMemo(() => {
    return (clubList || []).filter(c => {
      const q = searchQuery.toLowerCase().trim();
      const matchesSearch = !q || 
        c.name.toLowerCase().includes(q) || 
        (c.description && c.description.toLowerCase().includes(q)) || 
        (c.category && c.category.toLowerCase().includes(q));
      if (!matchesSearch || !matchesCategory(c, selectedCategory)) return false;

      if (relationshipFilter !== 'all') {
        const st = getClubMembershipState(c, currentUser, followedClubIds);
        if (relationshipFilter === 'joined' && !st.isMember) return false;
        if (relationshipFilter === 'followed' && !st.isFollowing) return false;
        if (relationshipFilter === 'pending' && !st.hasPendingApplication) return false;
      }
      return true;
    }).sort((a, b) => {
      if (sortBy === 'members') {
        const aMem = a.memberCount || a.members?.length || 0;
        const bMem = b.memberCount || b.members?.length || 0;
        return bMem - aMem;
      }
      if (sortBy === 'events') {
        const aEvt = a.events?.length || 0;
        const bEvt = b.events?.length || 0;
        return bEvt - aEvt;
      }
      if (sortBy === 'alphabetical') {
        return (a.name || '').localeCompare(b.name || '', 'tr');
      }
      return 0;
    });
  }, [clubList, searchQuery, selectedCategory, relationshipFilter, sortBy, currentUser, followedClubIds]);

  // Authorization Check: President, Vice President, Secretary, Financial Officer
  const isAuthorizedOfficer = (club) => canManageClub(club, currentUser);

  const isMemberOfClub = (club) => getClubMembershipState(club, currentUser, followedClubIds).isMember;

  const hasPendingRequest = (club) => getClubMembershipState(club, currentUser, followedClubIds).hasPendingApplication;

  const isFollowingClub = (club) => getClubMembershipState(club, currentUser, followedClubIds).isFollowing;

  // Trigger Venue & Request Modal (with permission gate)
  const handleOpenVenueModal = () => {
    if (!selectedClub) return;
    if (isAuthorizedOfficer(selectedClub)) {
      setShowVenueModal(true);
    } else {
      setShowUnauthorizedModal(true);
    }
  };

  // Submit Detailed Membership Application Form
  const handleSubmitMemberApplication = (e) => {
    e.preventDefault();
    if (!applyMemberForm.studentNo || !applyMemberForm.tcKimlik) {
      toast.error('Lütfen Öğrenci No ve T.C. Kimlik numaranızı eksiksiz giriniz.');
      return;
    }
    if (applyMemberForm.tcKimlik.length !== 11) {
      toast.error('T.C. Kimlik Numarası 11 haneli olmalıdır.');
      return;
    }

    const newApp = {
      id: 'APP-MEM-' + Date.now().toString(),
      studentId: currentUser?.id || 'STU-' + Date.now(),
      studentNo: applyMemberForm.studentNo,
      tcKimlik: applyMemberForm.tcKimlik,
      name: applyMemberForm.name,
      department: applyMemberForm.department,
      grade: applyMemberForm.grade,
      email: applyMemberForm.email,
      phone: applyMemberForm.phone,
      reason: applyMemberForm.reason,
      appliedAt: new Date().toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' }),
      status: 'pending'
    };

    const updatedClub = {
      ...selectedClub,
      memberApplications: [newApp, ...(selectedClub.memberApplications || [])],
      memberRequests: [...(selectedClub.memberRequests || []), { userId: currentUser?.id, status: 'pending' }]
    };

    setSelectedClub(updatedClub);
    if (setClubs) {
      setClubs(prev => (prev || []).map(c => c.id === selectedClub.id ? updatedClub : c));
    }

    try {
      eventBus.emit('application:status', {
        type: 'club_membership_applied',
        clubId: selectedClub.id,
        clubName: selectedClub.name,
        studentName: applyMemberForm.name,
        studentNo: applyMemberForm.studentNo
      });
    } catch (_) {}

    setShowApplyMemberModal(false);
    toast.success(`"${selectedClub.name}" kulübüne üyelik başvurunuz T.C. ve Öğrenci No ile kulüp başkanlığına iletildi!`);
  };

  // President / Officer: Approve Member Application
  const handleApproveMemberApplication = (appId) => {
    if (!selectedClub) return;
    const canManageClub = isAdmin || isDean || (myManagedClubs || []).some(c => c.id === selectedClub.id);
    if (!canManageClub) {
      toast.error('Bu işlemi yalnızca yetkili kulüp yöneticisi gerçekleştirebilir.');
      return;
    }
    const targetApp = (selectedClub.memberApplications || []).find(a => a.id === appId);
    if (!targetApp) return;

    const newMember = {
      id: targetApp.studentId,
      studentNo: targetApp.studentNo,
      tcKimlik: targetApp.tcKimlik,
      name: targetApp.name,
      department: targetApp.department,
      grade: targetApp.grade,
      role: 'Aktif Üye',
      phone: targetApp.phone,
      email: targetApp.email,
      joinedDate: new Date().toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' }),
      status: 'Aktif'
    };

    const updatedMembers = [newMember, ...(selectedClub.members || [])];
    const updatedApps = (selectedClub.memberApplications || []).filter(a => a.id !== appId);

    const updatedClub = {
      ...selectedClub,
      members: updatedMembers,
      memberApplications: updatedApps,
      memberCount: (selectedClub.memberCount || updatedMembers.length) + 1
    };

    setSelectedClub(updatedClub);
    if (setClubs) {
      setClubs(prev => (prev || []).map(c => c.id === selectedClub.id ? updatedClub : c));
    }

    toast.success(`"${targetApp.name}" kulüp üyeliğine kabul edildi!`);
  };

  // President / Officer: Reject Member Application
  const handleRejectMemberApplication = (appId) => {
    if (!selectedClub) return;
    const canManageClub = isAdmin || isDean || (myManagedClubs || []).some(c => c.id === selectedClub.id);
    if (!canManageClub) {
      toast.error('Bu işlemi yalnızca yetkili kulüp yöneticisi gerçekleştirebilir.');
      return;
    }
    const updatedApps = (selectedClub.memberApplications || []).filter(a => a.id !== appId);
    const updatedClub = {
      ...selectedClub,
      memberApplications: updatedApps
    };
    setSelectedClub(updatedClub);
    if (setClubs) {
      setClubs(prev => (prev || []).map(c => c.id === selectedClub.id ? updatedClub : c));
    }
    toast.error('Üyelik başvurusu reddedildi.');
  };

  // President: Assign Officer Role to Member
  const handleAssignRole = () => {
    if (!selectedClub || !assignRoleModalMember) return;
    const updatedMembers = (selectedClub.members || []).map(m => 
      m.id === assignRoleModalMember.id ? { ...m, role: newAssignedRole } : m
    );
    const baseOfficers = (selectedClub.authorizedOfficers || []).filter(
      o => o.id !== assignRoleModalMember.id && o.email !== assignRoleModalMember.email
    );
    
    const updatedOfficers = newAssignedRole && newAssignedRole !== 'Aktif Üye' 
      ? [...baseOfficers, { id: assignRoleModalMember.id, name: assignRoleModalMember.name, role: newAssignedRole, email: assignRoleModalMember.email }]
      : baseOfficers;

    const updatedClub = {
      ...selectedClub,
      members: updatedMembers,
      authorizedOfficers: updatedOfficers
    };

    setSelectedClub(updatedClub);
    if (setClubs) {
      setClubs(prev => (prev || []).map(c => c.id === selectedClub.id ? updatedClub : c));
    }

    setAssignRoleModalMember(null);
    toast.success(`${assignRoleModalMember.name} öğrencisine "${newAssignedRole}" yetkisi atandı.`);
  };

  // Submit Venue & Request Form (NO MONEY INPUT)
  const handleVenueSubmit = (e) => {
    e.preventDefault();
    const finalVenue = venueForm.venue === 'Diğer (Özel Alan)' ? venueForm.customVenue : venueForm.venue;
    const finalEquipment = [...venueForm.equipment];
    if (venueForm.customEquipment) {
      finalEquipment.push(venueForm.customEquipment);
    }

    const newApp = {
      id: 'REQ-' + Date.now().toString(),
      type: 'event_budget',
      title: venueForm.title,
      eventName: venueForm.title,
      club: selectedClub?.name || 'Kulübüm',
      venue: finalVenue,
      requestedVenue: finalVenue,
      eventDate: venueForm.eventDate,
      startTime: venueForm.startTime,
      endTime: venueForm.endTime,
      setupTime: venueForm.setupTime,
      expectedAttendees: venueForm.expectedAttendees,
      equipment: finalEquipment,
      requesterName: currentUser?.name || 'Kulüp Yetkilisi',
      requesterRole: isAuthorizedOfficer(selectedClub) ? 'Kulüp Yönetim Kurulu' : 'Öğrenci',
      status: 'pending',
      date: new Date().toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' }),
      requestedDate: new Date().toLocaleDateString('tr-TR'),
      description: venueForm.description || venueForm.purpose || '',
      approvalNote: 'Mekan ve donanım inceleme sürecinde.'
    };

    const updatedApps = [newApp, ...(clubApplications || [])];
    if (setClubApplications) {
      setClubApplications(updatedApps);
    }

    if (selectedClub) {
      const updatedClub = {
        ...selectedClub,
        budgetRequests: [newApp, ...(selectedClub.budgetRequests || [])]
      };
      setSelectedClub(updatedClub);
      if (setClubs) {
        setClubs(prev => (prev || []).map(c => c.id === selectedClub.id ? updatedClub : c));
      }
    }

    try {
      eventBus.emit('club:request_submitted', { request: newApp, clubId: selectedClub?.id });
    } catch (_) {}

    setShowVenueModal(false);
    setVenueForm({
      title: '',
      venue: 'Ömer Halisdemir Konferans Salonu & Fuaye',
      customVenue: '',
      eventDate: '',
      startTime: '10:00',
      endTime: '17:00',
      setupTime: '09:00',
      expectedAttendees: 100,
      equipment: ['Ses Sistemi & Kürsü Mikrofonu'],
      customEquipment: '',
      purpose: '',
      description: ''
    });

    toast.success('Salon ve etkinlik tahsis talebiniz Öğrenci Dekanlığına iletildi! Teknik onay birim tarafından verilecektir.');
  };

  // Event Registration & QR Ticket Generation
  const handleRegisterEvent = (event) => {
    setRegisteredEventIds(prev => new Set([...prev, event.id]));
    
    if (selectedClub && selectedClub.events) {
      const updatedEvents = selectedClub.events.map(ev => 
        ev.id === event.id ? { ...ev, registeredCount: (ev.registeredCount || 0) + 1 } : ev
      );
      const updatedClub = { ...selectedClub, events: updatedEvents };
      setSelectedClub(updatedClub);
      if (setClubs) {
        setClubs(prev => (prev || []).map(c => c.id === selectedClub.id ? updatedClub : c));
      }
    }

    try {
      eventBus.emit('club:request_submitted', { request: newApp, clubId: selectedClub?.id });
    } catch (_) {}

    try {
      eventBus.emit('application:status', {
        type: 'club_event_rsvp',
        clubId: selectedClub?.id,
        clubName: selectedClub?.name,
        eventId: event.id,
        eventTitle: event.title,
        studentName: currentUser?.name || 'Öğrenci',
        studentNo: currentUser?.studentNo || '2023010482',
        kgbPoints: 5
      });
    } catch (_) {}

    toast.success(`"${event.title}" etkinliğine kaydınız başarıyla tamamlandı! +5 KGB Transkript Puanı profilinize işlendi.`);
    setTicketModalEvent(event);
  };

  // Club Internal Task Actions
  const handleClaimTask = (taskId) => {
    if (!selectedClub) return;
    const clubId = selectedClub.id;
    const currentList = clubTasks[clubId] || [];
    const updated = currentList.map(t => {
      if (t.id === taskId) {
        return {
          ...t,
          assignee: currentUser?.name || 'Öğrenci',
          status: 'in_progress'
        };
      }
      return t;
    });
    setClubTasks(prev => ({ ...prev, [clubId]: updated }));
    toast.success('Görevi üstlendiniz! Başarıyla tamamlandığında +10 KGB kulüp faaliyet puanı profilinize tanımlanacaktır.');
  };

  const handleToggleTaskStatus = (taskId) => {
    if (!selectedClub) return;
    const clubId = selectedClub.id;
    const currentList = clubTasks[clubId] || [];
    const updated = currentList.map(t => {
      if (t.id === taskId) {
        const nextStatus = t.status === 'todo' ? 'in_progress' : t.status === 'in_progress' ? 'completed' : 'todo';
        return { ...t, status: nextStatus };
      }
      return t;
    });
    setClubTasks(prev => ({ ...prev, [clubId]: updated }));
    toast.info('Görev durumu güncellendi.');
  };

  const handleCreateTask = (e) => {
    e.preventDefault();
    if (!selectedClub || !newTaskForm.title) return;
    const clubId = selectedClub.id;
    const newTask = {
      id: 'TASK-' + Date.now(),
      title: newTaskForm.title,
      category: newTaskForm.category,
      points: Number(newTaskForm.points) || 10,
      deadline: newTaskForm.deadline || 'Yakında',
      description: newTaskForm.description || '',
      assignee: null,
      status: 'todo'
    };
    setClubTasks(prev => ({
      ...prev,
      [clubId]: [newTask, ...(prev[clubId] || [])]
    }));
    setShowTaskModal(false);
    setNewTaskForm({ title: '', category: 'Lojistik & Donanım', deadline: '', points: 10, description: '' });
    toast.success('Yeni kulüp içi görev oluşturuldu ve görev masasına eklendi!');
  };

  // File upload handler for club media post (Photos & Videos)
  const handleMediaFileChange = (e) => {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;

    files.forEach(file => {
      const isVideo = file.type.startsWith('video/');
      const isImage = file.type.startsWith('image/');

      if (!isVideo && !isImage) {
        toast.error('Lütfen geçerli bir görsel veya video dosyası seçin.');
        return;
      }

      if (isVideo && file.size > 50 * 1024 * 1024) {
        toast.error('Video boyutu maksimum 50 MB olabilir.');
        return;
      }
      if (isImage && file.size > 10 * 1024 * 1024) {
        toast.error('Fotoğraf boyutu maksimum 10 MB olabilir.');
        return;
      }

      const reader = new FileReader();
      reader.onload = (event) => {
        const dataUrl = event.target.result;
        if (isVideo) {
          setPostForm(prev => ({
            ...prev,
            mediaType: 'video',
            video: dataUrl
          }));
          setMediaTab('video');
          toast.success(`🎬 "${file.name}" videosu başarıyla yüklendi!`);
        } else {
          setPostForm(prev => {
            const currentImages = (prev.images || []).filter(img => !img.includes('unsplash.com/photo-1544928147'));
            return {
              ...prev,
              mediaType: 'image',
              images: [...currentImages, dataUrl]
            };
          });
          setMediaTab('image');
          toast.success(`📸 "${file.name}" fotoğrafı eklendi!`);
        }
      };
      reader.readAsDataURL(file);
    });

    if (e.target) e.target.value = '';
  };

  const handleRemoveImage = (indexToRemove) => {
    setPostForm(prev => ({
      ...prev,
      images: (prev.images || []).filter((_, idx) => idx !== indexToRemove)
    }));
  };

  const handleRemoveVideo = () => {
    setPostForm(prev => ({
      ...prev,
      video: null,
      mediaType: 'image'
    }));
  };

  // Create New Instagram-Style Post
  const handleCreatePost = (e) => {
    e.preventDefault();
    if (!selectedClub) return;

    const hasImages = Array.isArray(postForm.images) && postForm.images.some(Boolean);
    const hasVideo = !!postForm.video;

    if (!hasImages && !hasVideo && !postForm.caption.trim()) {
      toast.error('Lütfen en az bir fotoğraf veya video ekleyin ya da bir açıklama yazın.');
      return;
    }

    const resolvedMediaType = postForm.video ? 'video' : 'image';
    const cleanImages = (postForm.images || []).filter(Boolean);

    const newPost = {
      id: 'POST-CLB-' + Date.now().toString(),
      author: {
        name: selectedClub.name,
        handle: `@${selectedClub.shortName?.toLowerCase() || 'iesukulup'}`,
        logo: selectedClub.logo || 'https://images.unsplash.com/photo-1526374965328-7f61d4dc18c5?auto=format&fit=crop&w=250&q=80',
        verified: true
      },
      location: postForm.location || 'İESÜ Kampüsü',
      mediaType: resolvedMediaType,
      images: cleanImages.length > 0 ? cleanImages : (postForm.video ? [] : ['https://images.unsplash.com/photo-1544928147-79a2dbc1f389?auto=format&fit=crop&w=1000&q=80']),
      video: postForm.video || null,
      filter: postForm.filter || 'normal',
      music: {
        title: postForm.musicTitle,
        artist: postForm.musicArtist,
        duration: '02:40'
      },
      caption: postForm.caption,
      likes: 1,
      isLiked: true,
      comments: [],
      shares: 0,
      saved: false,
      createdAt: 'Az önce'
    };

    const updatedPosts = [newPost, ...(selectedClub.posts || [])];
    const updatedClub = {
      ...selectedClub,
      posts: updatedPosts
    };

    setSelectedClub(updatedClub);
    if (setClubs) {
      setClubs(prev => (prev || []).map(c => c.id === selectedClub.id ? updatedClub : c));
    }

    setShowCreatePostModal(false);
    setPostForm({
      caption: '',
      location: 'İESÜ Ömer Halisdemir Konferans Salonu',
      mediaType: 'image',
      images: ['https://images.unsplash.com/photo-1544928147-79a2dbc1f389?auto=format&fit=crop&w=1000&q=80'],
      video: null,
      filter: 'vibrant',
      musicTitle: 'Campus Synthwave & Tech Beats',
      musicArtist: 'İESÜ Sound Studio'
    });
    setUrlInputVal('');
    setShowUrlInput(false);

    toast.success('Kulüp etkinliği Instagram formatında başarıyla paylaşıldı!');
  };

  // Toggle Post Like with animated heart
  const handleToggleLike = (postId) => {
    setLikedPosts(prev => {
      const next = new Set(prev);
      if (next.has(postId)) {
        next.delete(postId);
      } else {
        next.add(postId);
        setHeartAnimId(postId);
        setTimeout(() => setHeartAnimId(null), 900);
      }
      return next;
    });
  };

  // Add Comment to Post
  const handleAddComment = (postId) => {
    const text = newCommentText[postId]?.trim();
    if (!text) return;

    const newComment = {
      id: Date.now(),
      user: currentUser?.id || 'ogrenci',
      name: currentUser?.name || 'Öğrenci',
      avatar: currentUser?.avatar || null,
      text,
      time: 'Şimdi'
    };

    setPostComments(prev => ({
      ...prev,
      [postId]: [...(prev[postId] || []), newComment]
    }));

    setNewCommentText(prev => ({ ...prev, [postId]: '' }));
    toast.success('Yorumunuz paylaşıldı!');
  };

  // Toggle Audio Playing
  const handleToggleAudio = (postId) => {
    if (playingAudioId === postId) {
      setPlayingAudioId(null);
    } else {
      setPlayingAudioId(postId);
      toast.info('🎵 Müzik ambiyansı çalınıyor...');
    }
  };

  // Carousel Next/Prev image
  const handleSlideImage = (postId, totalImages, direction) => {
    setActiveImageIndices(prev => {
      const current = prev[postId] || 0;
      let next = current + direction;
      if (next < 0) next = totalImages - 1;
      if (next >= totalImages) next = 0;
      return { ...prev, [postId]: next };
    });
  };

  // Filter CSS style map
  const getFilterClass = (filterName) => {
    switch (filterName) {
      case 'vibrant': return 'contrast-110 saturate-125 brightness-105';
      case 'cyber': return 'hue-rotate-15 contrast-125 saturate-150';
      case 'vintage': return 'sepia-[0.25] contrast-105 brightness-95';
      case 'cinema': return 'contrast-120 saturate-110 brightness-90';
      default: return '';
    }
  };

  // Equipment toggle in venue modal
  const handleToggleEquipment = (item) => {
    setVenueForm(prev => {
      const exists = prev.equipment.includes(item);
      return {
        ...prev,
        equipment: exists 
          ? prev.equipment.filter(e => e !== item)
          : [...prev.equipment, item]
      };
    });
  };

  // ==============================================================
  // RENDER: SINGLE CLUB VIEW
  // ==============================================================
  if (selectedClub) {
    const userIsMember = isMemberOfClub(selectedClub);
    const userHasPending = hasPendingRequest(selectedClub);
    const authorized = isAuthorizedOfficer(selectedClub);
    const clubPosts = selectedClub.posts || [];
    const clubHighlights = selectedClub.highlights || [];
    const pendingMemberApps = selectedClub.memberApplications || [];

    return (
      <div className="min-h-screen bg-[#F8FAFC] font-sans pb-32 animate-fade-in">
        
        {/* ── ÜST SABİT GEZİNME ÇUBUĞU ───────────────────────────────── */}
        <header className="h-16 bg-white/95 backdrop-blur-md border-b border-slate-200 sticky top-0 z-40 px-4 sm:px-8 shadow-xs flex items-center justify-between">
          <div className="max-w-7xl mx-auto w-full flex items-center justify-between gap-4">
            <div className="flex items-center gap-3.5">
              <button 
                onClick={() => {
                  setSelectedClub(null);
                  if (setSelectedClubId) setSelectedClubId(null);
                }} 
                className="w-9 h-9 rounded-xl bg-slate-50 hover:bg-red-50 border border-slate-200 hover:border-red-200 flex items-center justify-center text-slate-700 hover:text-[#990000] transition cursor-pointer shadow-2xs group shrink-0"
                title="Kulüp Listesine Dön"
              >
                <ChevronLeft size={18} className="group-hover:-translate-x-0.5 transition-transform" />
              </button>
              <div 
                role="button" 
                tabIndex={0} 
                onClick={() => {
                  setSelectedClub(null);
                  if (setSelectedClubId) setSelectedClubId(null);
                }}
                onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setSelectedClub(null); if (setSelectedClubId) setSelectedClubId(null); } }} 
                className="flex items-center gap-3 cursor-pointer"
              >
                <Logo className="h-8 w-auto text-[#990000]" />
                <div className="border-l border-slate-200 pl-3">
                  <h1 className="text-sm font-black text-gray-900 leading-tight">İstanbul Esenyurt Üniversitesi</h1>
                  <p className="text-[10px] text-[#990000] font-bold uppercase tracking-wider flex items-center gap-1">
                    <Sparkles size={10} className="animate-pulse" /> Öğrenci Kulüpleri Portalı
                  </p>
                </div>
              </div>
            </div>
            <TopProfileMenu currentUser={currentUser} userRole={userRole} setView={setView} setSelectedUserId={setSelectedUserId} currentView="club_portal" />
          </div>
        </header>

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 space-y-6">
          {/* MODERN CLUB PROFILE HERO BANNER */}
          <div className="bg-gradient-to-r from-red-800 via-[#990000] to-rose-900 text-white rounded-3xl p-6 sm:p-8 shadow-sm relative overflow-hidden">
            {selectedClub.coverImage && (
              <SafeAvatar src={selectedClub.coverImage} name={selectedClub.name} size={256} className="absolute inset-0 w-full h-full object-cover opacity-15 mix-blend-overlay pointer-events-none" />
            )}
            <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
              <div className="flex items-center gap-5">
                <div className="w-24 h-24 sm:w-28 sm:h-28 rounded-2xl bg-white shadow-xl flex items-center justify-center border-4 border-white/90 overflow-hidden shrink-0">
                  {selectedClub.logo ? <SafeAvatar src={selectedClub.logo} name={selectedClub.name} size={112} className="w-full h-full object-cover" /> : <Building2 size={44} className="text-[#990000]" />}
                </div>
                <div>
                  <div className="flex items-center gap-2 mb-2 flex-wrap">
                    <span className="text-xs font-bold text-white bg-white/20 backdrop-blur-md px-3 py-0.5 rounded-full uppercase tracking-wider border border-white/30">
                      {selectedClub.category || 'Genel'}
                    </span>
                    <span className="text-xs font-bold text-white/90 bg-white/10 backdrop-blur-md px-2.5 py-0.5 rounded-full flex items-center gap-1">
                      <Users size={13} /> {selectedClub.memberCount || (selectedClub.members?.length || 45)} Üye
                    </span>
                    <span className="text-xs font-bold text-emerald-200 bg-white/15 backdrop-blur-md px-2.5 py-0.5 rounded-full flex items-center gap-1 border border-emerald-300/30">
                      <CheckCircle2 size={13} /> Resmî Kulüp
                    </span>
                    <span className="text-xs font-bold text-amber-200 bg-amber-500/20 backdrop-blur-md px-2.5 py-0.5 rounded-full flex items-center gap-1 border border-amber-300/30">
                      <Award size={13} /> 🎓 KGB +15 Puan
                    </span>
                    {authorized && (
                      <span className="text-xs font-bold text-amber-200 bg-amber-400/20 backdrop-blur-md px-2.5 py-0.5 rounded-full flex items-center gap-1 border border-amber-300/30">
                        <ShieldCheck size={13} /> Yetkili Yönetici
                      </span>
                    )}
                  </div>
                  <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight drop-shadow-xs">{selectedClub.name}</h1>
                  <p className="text-xs text-white/80 mt-1 max-w-2xl line-clamp-1">{selectedClub.purpose || selectedClub.description}</p>
                </div>
              </div>

              <div className="flex items-center gap-2.5 shrink-0 flex-wrap">
                {authorized && (
                  <button
                    onClick={() => { if (setView) setView('club_admin'); }}
                    className="px-5 py-2.5 bg-amber-400 hover:bg-amber-300 text-amber-950 font-black text-xs rounded-xl shadow-md transition flex items-center gap-1.5 cursor-pointer active:scale-95"
                    title="Kulüp İdare Masası"
                  >
                    <ShieldCheck size={16} /> 👑 Kulüp Yönetim Masası
                  </button>
                )}

                {/* Follow / Unfollow Action (Distinct from official membership) */}
                <button
                  type="button"
                  onClick={() => {
                    const wasFollowing = isFollowingClub(selectedClub);
                    if (toggleFollowClub) toggleFollowClub(selectedClub.id);
                    toast.success(
                      wasFollowing
                        ? `${selectedClub.name} takibi bırakıldı.`
                        : `${selectedClub.name} takip ediliyor! Duyurular akışınızda önceliklendirilecek.`
                    );
                  }}
                  className={`px-4 py-2.5 font-bold text-xs rounded-xl transition flex items-center gap-1.5 cursor-pointer border ${
                    isFollowingClub(selectedClub)
                      ? 'bg-white/20 text-white border-white/40 hover:bg-white/30'
                      : 'bg-slate-900/80 hover:bg-slate-900 text-white border-white/20 shadow-sm'
                  }`}
                >
                  <Bell size={15} />
                  {isFollowingClub(selectedClub) ? 'Takip Ediliyor ✓' : '+ Kulübü Takip Et'}
                </button>

                {/* Membership Action (Only for non-authorized students; officers/admins manage, they don't apply) */}
                {!authorized && (
                  userIsMember ? (
                    <span className="px-5 py-2.5 bg-white text-emerald-800 font-bold text-xs rounded-xl shadow-sm flex items-center justify-center gap-1.5 border border-emerald-200">
                      <CheckCircle2 size={16} className="text-emerald-600" /> Üyesisin
                    </span>
                  ) : userHasPending ? (
                    <button className="px-5 py-2.5 bg-amber-400/25 backdrop-blur-md text-amber-100 border border-amber-300/40 font-bold text-xs rounded-xl flex items-center justify-center gap-1.5 cursor-not-allowed">
                      <Clock size={16} /> Başvurun İnceleniyor
                    </button>
                  ) : (
                    <button 
                      onClick={() => setShowApplyMemberModal(true)}
                      className="px-6 py-2.5 bg-white hover:bg-red-50 text-[#990000] font-black text-xs rounded-xl transition shadow-md flex items-center gap-1.5 cursor-pointer active:scale-95"
                    >
                      <Plus size={16} /> Kulübe Başvur & Katıl
                    </button>
                  )
                )}

                {/* Venue Request Action Button */}
                <button
                  onClick={handleOpenVenueModal}
                  className="px-4 py-2.5 bg-white/15 hover:bg-white/25 text-white border border-white/30 font-bold text-xs rounded-xl transition flex items-center gap-1.5 cursor-pointer active:scale-95"
                >
                  <Calendar size={16} /> Etkinlik & Yer Tahsis Talebi
                </button>
              </div>
            </div>
          </div>

          {/* CLUB DETAIL SUB-TABS */}
          <div className="bg-white rounded-2xl border border-slate-200 p-2 mb-6 shadow-xs flex gap-2 overflow-x-auto hide-scrollbar">
            {[
              { id: 'overview', label: 'Genel Bakış & Medya Akışı', icon: Activity },
              { id: 'events', label: `Etkinlikler (${selectedClub.events?.length || 0})`, icon: Calendar },
              { id: 'tasks', label: `Görev & Ekip Masası (${(clubTasks[selectedClub.id] || []).length})`, icon: ListTodo },
              { id: 'board', label: `Yönetim Kurulu (${selectedClub.boardMembers?.length || 0})`, icon: Users },
              { id: 'venue_requests', label: `Etkinlik & Yer Talepleri (${selectedClub.budgetRequests?.length || 0})`, icon: Building2 },
              { id: 'members', label: `Üyeler & Başvurular (${selectedClub.memberCount || selectedClub.members?.length || 0})`, icon: FileText }
            ].map(tab => {
              const Icon = tab.icon;
              const isActive = clubDetailTab === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => setClubDetailTab(tab.id)}
                  className={`px-4 py-2.5 rounded-xl font-bold text-xs sm:text-sm transition flex items-center gap-2 whitespace-nowrap cursor-pointer ${
                    isActive 
                      ? 'bg-[#990000] text-white shadow-xs' 
                      : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                  }`}
                >
                  <Icon size={16} />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            
            {/* LEFT COLUMN: About, Advisor & Quick Stats */}
            <div className="lg:col-span-1 space-y-6">
              
              {/* About Box */}
              <div className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-xs">
                <h3 className="font-bold text-gray-900 mb-3 flex items-center gap-2 text-sm">
                  <Building2 size={18} className="text-[#990000]" /> Kulüp Hakkında
                </h3>
                <p className="text-xs text-slate-600 leading-relaxed mb-3">
                  {selectedClub.description || 'İstanbul Esenyurt Üniversitesi öğrencilerinin akademik, sosyal ve teknik becerilerini geliştirmeyi amaçlayan; atölyeler, teknik geziler ve kariyer etkinlikleri düzenleyen resmî üniversite kulübüdür.'}
                </p>
                {(selectedClub.purpose || selectedClub.misyon) && (
                  <div className="bg-slate-50 p-3 rounded-xl border border-slate-100 mt-2">
                    <p className="text-[10px] font-bold text-slate-700 uppercase tracking-wider mb-1">Misyon & Amaç</p>
                    <p className="text-xs text-slate-700 leading-relaxed">{selectedClub.purpose || selectedClub.misyon}</p>
                  </div>
                )}
              </div>

              {/* Advisor & Leadership */}
              <div className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-xs space-y-4">
                <h3 className="font-bold text-gray-900 mb-1 flex items-center gap-2 text-sm">
                  <ShieldCheck size={18} className="text-[#990000]" /> Kulüp Rehberliği & Kadro
                </h3>
                
                <div className="p-3 bg-red-50/60 rounded-xl border border-red-100">
                  <span className="text-[10px] font-bold text-[#990000] uppercase tracking-wider block">Akademik Danışman</span>
                  <p className="text-xs font-bold text-gray-900 mt-0.5">
                    {selectedClub.advisor || selectedClub.advisorName || 'Doç. Dr. Selin Kaya (Mühendislik Fakültesi)'}
                  </p>
                  <a href={`mailto:${selectedClub.advisorEmail || 'danisman@esenyurt.edu.tr'}`} className="text-[11px] text-slate-700 font-bold hover:text-[#990000] flex items-center gap-1 mt-1 transition">
                    <Mail size={12} /> {selectedClub.advisorEmail || 'danisman@esenyurt.edu.tr'}
                  </a>
                </div>

                <div className="p-3 bg-slate-50 rounded-xl border border-slate-100">
                  <span className="text-[10px] font-bold text-slate-700 uppercase tracking-wider block">Kulüp Başkanı</span>
                  <p className="text-xs font-bold text-gray-900 mt-0.5">
                    {selectedClub.president?.name || selectedClub.applicant || 'Mehmet Kerem Yılmaz'}
                  </p>
                  <p className="text-[11px] text-slate-700 font-semibold">
                    {selectedClub.president?.department || 'Bilgisayar Mühendisliği'} • {selectedClub.president?.year || '3. Sınıf'}
                  </p>
                  <p className="text-[11px] text-slate-600 font-medium flex items-center gap-1 mt-1">
                    <Phone size={12} /> {selectedClub.president?.phone || '0532 999 8811'}
                  </p>
                </div>

                {/* Authorized Officers Badge Box */}
                <div className="p-3 bg-amber-50/60 rounded-xl border border-amber-200/80">
                  <span className="text-[10px] font-bold text-amber-800 uppercase tracking-wider block mb-1">
                    Yetkili Kulüp Temsilcileri ({((selectedClub.authorizedOfficers && selectedClub.authorizedOfficers.length > 0) ? selectedClub.authorizedOfficers : [{ name: selectedClub.president?.name || 'Mehmet Kerem Yılmaz', role: 'Kulüp Başkanı' }, { name: 'Zeynep Kaya', role: 'Başkan Yardımcısı' }]).length})
                  </span>
                  <div className="space-y-1">
                    {((selectedClub.authorizedOfficers && selectedClub.authorizedOfficers.length > 0) ? selectedClub.authorizedOfficers : [{ name: selectedClub.president?.name || 'Mehmet Kerem Yılmaz', role: 'Kulüp Başkanı' }, { name: 'Zeynep Kaya', role: 'Başkan Yardımcısı' }]).map((off, idx) => (
                      <div key={idx} className="text-xs flex items-center justify-between text-slate-700">
                        <span className="font-semibold">{off.name}</span>
                        <span className="text-[10px] bg-white px-2 py-0.5 rounded border border-amber-200 text-amber-800 font-bold">{off.role}</span>
                      </div>
                    ))}
                  </div>
                </div>

              </div>

              {/* Announcements Box */}
              <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-xs">
                <h3 className="font-bold text-gray-900 mb-3 flex items-center gap-2 text-sm">
                  <Bell size={16} className="text-[#990000]" /> Resmî Duyurular
                </h3>
                <div className="space-y-2.5">
                  {((selectedClub.announcements && selectedClub.announcements.length > 0) ? selectedClub.announcements : [
                    { id: 1, title: '2026-2027 Güz Dönemi Genel Kurul Toplantısı', date: '25 Eylül 2026', content: 'Tüm kulüp üyelerimizin katılımıyla yıllık faaliyet planı ve komisyon dağılımları görüşülecektir.', isImportant: true }
                  ]).map((ann, idx) => (
                    <div key={idx} className="p-3 rounded-xl bg-slate-50 border border-slate-100 hover:border-slate-200 transition">
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-[10px] font-bold text-slate-600">{ann.date}</span>
                        {ann.isImportant && (
                          <span className="text-[9px] font-black uppercase bg-red-100 text-[#990000] px-1.5 py-0.5 rounded">Önemli</span>
                        )}
                      </div>
                      <h4 className="text-xs font-bold text-gray-900 mb-1">{ann.title}</h4>
                      <p className="text-xs text-slate-600 line-clamp-2">{ann.content}</p>
                    </div>
                  ))}
                </div>
              </div>

            </div>

            {/* RIGHT COLUMN: Tab Content */}
            <div className="lg:col-span-2 space-y-6">
              
              {/* TAB 1: OVERVIEW & INSTAGRAM MEDIA FEED */}
              {clubDetailTab === 'overview' && (
                <div className="space-y-6 animate-fade-in">
                  
                  {/* INSTAGRAM STORIES / HIGHLIGHTS BAR */}
                  <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm">
                    <div className="flex items-center gap-4 overflow-x-auto hide-scrollbar pb-1">
                      {clubHighlights.map(hl => (
                        <button
                          key={hl.id}
                          onClick={() => setActiveStoryModal(hl)}
                          className="flex flex-col items-center gap-1.5 shrink-0 group cursor-pointer focus:outline-none"
                        >
                          <div className="w-16 h-16 rounded-full p-0.5 bg-gradient-to-tr from-amber-500 via-rose-500 to-[#990000] group-hover:scale-105 transition-transform shadow-xs">
                            <div className="w-full h-full rounded-full border-2 border-white overflow-hidden bg-slate-100 flex items-center justify-center">
                              {hl.cover ? (
                                <SafeAvatar src={hl.cover} name={hl.title} size={40} className="w-full h-full object-cover" />
                              ) : (
                                <span className="text-xl">{hl.icon}</span>
                              )}
                            </div>
                          </div>
                          <span className="text-[11px] font-bold text-slate-700 max-w-[68px] truncate">{hl.title}</span>
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* INSTAGRAM FEED CONTROLS BAR */}
                  <div className="flex items-center justify-between bg-white px-5 py-3.5 rounded-2xl border border-slate-200 shadow-2xs">
                    <div>
                      <h3 className="font-black text-gray-900 text-sm flex items-center gap-2">
                        <Camera size={18} className="text-[#990000]" /> Kulüp Medya & Etkinlik Akışı
                      </h3>
                      <p className="text-[11px] text-slate-600 font-medium">Instagram tarzı çoklu fotoğraf, müzik ambiyansı ve hikayeler.</p>
                    </div>
                    {authorized && (
                      <button
                        onClick={() => setShowCreatePostModal(true)}
                        className="px-4 py-2 bg-[#990000] hover:bg-red-800 text-white font-bold text-xs rounded-xl shadow-xs transition flex items-center gap-1.5 cursor-pointer"
                      >
                        <Plus size={15} /> Yeni Gönderi
                      </button>
                    )}
                  </div>

                  {/* INSTAGRAM MODEL POST CARDS */}
                  <div className="space-y-6">
                    {clubPosts.map(post => {
                      const isPostLiked = likedPosts.has(post.id) || post.isLiked;
                      const activeImgIdx = activeImageIndices[post.id] || 0;
                      const currentImg = post.images?.[activeImgIdx] || post.images?.[0];
                      const totalImgs = post.images?.length || 1;
                      const isAudioPlaying = playingAudioId === post.id;
                      const comments = postComments[post.id] || post.comments || [];

                      return (
                        <div key={post.id} className="bg-white rounded-3xl border border-slate-200 overflow-hidden shadow-sm hover:shadow-md transition-shadow">
                          
                          {/* Post Header */}
                          <div className="p-4 flex items-center justify-between border-b border-slate-100">
                            <div className="flex items-center gap-3">
                              <div className="w-10 h-10 rounded-full p-0.5 bg-gradient-to-tr from-amber-500 to-[#990000]">
                                <SafeAvatar src={post.author.logo} name={post.author.name} size={40} className="w-full h-full object-cover rounded-full border border-white" />
                              </div>
                              <div>
                                <div className="flex items-center gap-1">
                                  <h4 className="font-bold text-xs text-gray-900 hover:text-[#990000] transition cursor-pointer">{post.author.name}</h4>
                                  {post.author.verified && <CheckCircle2 size={13} className="text-white fill-blue-500" />}
                                </div>
                                <p className="text-[10px] text-slate-600 font-medium flex items-center gap-1">
                                  <MapPin size={10} className="text-[#990000]" /> {post.location} • {post.createdAt}
                                </p>
                              </div>
                            </div>
                            <span className="text-xs text-slate-600 font-mono font-bold">•••</span>
                          </div>

                          {/* Post Media Carousel / Video Container */}
                          <div className="relative aspect-4/3 bg-slate-900 overflow-hidden group select-none flex items-center justify-center">
                            {(post.video || post.mediaType === 'video') ? (
                              <div className="relative w-full h-full bg-black flex items-center justify-center">
                                <video 
                                  src={post.video || post.images?.[0]} 
                                  controls 
                                  playsInline 
                                  className="w-full h-full object-contain"
                                />
                              </div>
                            ) : (
                              <>
                                <SafeAvatar src={currentImg} name="Club Post" size={400} className={`w-full h-full object-cover transition-[transform,box-shadow,opacity] duration-200 ease-emil-out ${getFilterClass(post.filter)}`} onDoubleClick={() => handleToggleLike(post.id)} />

                                {/* Floating Animated Heart on Double Tap */}
                                {heartAnimId === post.id && (
                                  <div className="absolute inset-0 flex items-center justify-center pointer-events-none animate-ping">
                                    <Heart size={84} className="text-rose-500 fill-rose-500 drop-shadow-2xl" />
                                  </div>
                                )}

                                {/* Multiple Images Slider Navigation */}
                                {totalImgs > 1 && (
                                  <>
                                    <button 
                                      onClick={() => handleSlideImage(post.id, totalImgs, -1)}
                                      className="absolute left-3 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-black/50 hover:bg-black/80 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
                                    >
                                      <ChevronLeft size={18} />
                                    </button>
                                    <button 
                                      onClick={() => handleSlideImage(post.id, totalImgs, 1)}
                                      className="absolute right-3 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-black/50 hover:bg-black/80 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
                                    >
                                      <ChevronRight size={18} />
                                    </button>
                                    <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex items-center gap-1.5 bg-black/40 backdrop-blur-md px-2 py-1 rounded-full">
                                      {post.images.map((_, idx) => (
                                        <div 
                                          key={idx} 
                                          className={`w-1.5 h-1.5 rounded-full transition-all ${idx === activeImgIdx ? 'w-3 bg-white' : 'bg-white/50'}`} 
                                        />
                                      ))}
                                    </div>
                                  </>
                                )}
                              </>
                            )}

                            {/* Music Ambience Bar */}
                            {post.music && (
                              <div className="absolute top-3 left-3 bg-black/60 backdrop-blur-md border border-white/20 text-white px-3 py-1.5 rounded-full flex items-center gap-2 text-xs shadow-lg">
                                <button 
                                  onClick={() => handleToggleAudio(post.id)}
                                  className="cursor-pointer text-amber-300 hover:text-white transition"
                                >
                                  {isAudioPlaying ? <Pause size={14} /> : <Play size={14} />}
                                </button>
                                <span className="font-semibold text-[11px] truncate max-w-[160px]">
                                  🎵 {post.music.title}
                                </span>
                                {isAudioPlaying && (
                                  <div className="flex items-end gap-0.5 h-3 ml-1">
                                    <span className="w-0.5 h-full bg-amber-400 animate-pulse"></span>
                                    <span className="w-0.5 h-2 bg-amber-400 animate-ping"></span>
                                    <span className="w-0.5 h-full bg-amber-400 animate-pulse"></span>
                                  </div>
                                )}
                              </div>
                            )}

                            {/* Visual Filter Badge */}
                            {post.filter && post.filter !== 'normal' && (
                              <span className="absolute top-3 right-3 bg-white/20 backdrop-blur-md border border-white/30 text-white text-[9px] uppercase font-black px-2 py-0.5 rounded-md">
                                {post.filter}
                              </span>
                            )}
                          </div>

                          {/* Interaction Actions Bar */}
                          <div className="p-4 space-y-3">
                            <div className="flex items-center justify-between">
                              <div className="flex items-center gap-4">
                                <button 
                                  onClick={() => handleToggleLike(post.id)}
                                  className={`flex items-center gap-1 text-sm font-bold transition cursor-pointer ${isPostLiked ? 'text-rose-600 scale-105' : 'text-slate-600 hover:text-rose-600'}`}
                                >
                                  <Heart size={20} className={isPostLiked ? 'fill-rose-600' : ''} />
                                  <span>{(post.likes || 0) + (isPostLiked && !post.isLiked ? 1 : 0)}</span>
                                </button>
                                <button className="flex items-center gap-1 text-sm font-bold text-slate-600 hover:text-blue-600 transition cursor-pointer">
                                  <MessageCircle size={20} />
                                  <span>{comments.length}</span>
                                </button>
                                <button 
                                  onClick={() => {
                                    navigator.clipboard?.writeText(window.location.href);
                                    toast.success('Gönderi bağlantısı panoya kopyalandı!');
                                  }}
                                  className="text-slate-600 hover:text-emerald-600 transition cursor-pointer"
                                  title="Paylaş"
                                >
                                  <Share2 size={19} />
                                </button>
                              </div>
                              <button 
                                onClick={() => toast.success('Gönderi kaydedilenlere eklendi!')}
                                className="text-slate-600 hover:text-amber-600 transition cursor-pointer"
                              >
                                <Bookmark size={19} />
                              </button>
                            </div>

                            {/* Caption & Hashtags */}
                            <div className="text-xs leading-relaxed text-slate-800">
                              <span className="font-black text-gray-900 mr-1.5">{post.author.name}</span>
                              {post.caption}
                            </div>

                            {/* Comments Section */}
                            {comments.length > 0 && (
                              <div className="pt-2 border-t border-slate-100 space-y-1.5">
                                {comments.slice(-3).map((c, i) => (
                                  <div key={i} className="text-xs flex items-baseline gap-1.5 text-slate-700">
                                    <span className="font-bold text-gray-900">{c.name || c.user}:</span>
                                    <span className="text-slate-600">{c.text}</span>
                                    <span className="text-[10px] text-slate-600 font-bold ml-auto">{c.time}</span>
                                  </div>
                                ))}
                              </div>
                            )}

                            {/* Add Inline Comment */}
                            <div className="pt-2 flex items-center gap-2">
                              <input 
                                type="text" 
                                placeholder="Kulüp etkinliğine yorum yap..." 
                                value={newCommentText[post.id] || ''} 
                                onChange={(e) => setNewCommentText({ ...newCommentText, [post.id]: e.target.value })} 
                                onKeyDown={(e) => { if (e.key === 'Enter') handleAddComment(post.id); }} 
                                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs outline-none focus:border-[#990000] focus:bg-white text-slate-900 font-semibold placeholder:text-slate-400" 
                              /> 
                              <button 
                                onClick={() => handleAddComment(post.id)} 
                                className="p-2 bg-[#990000] hover:bg-red-800 text-white rounded-xl transition cursor-pointer shadow-xs shrink-0" 
                              > 
                                <Send size={13} /> 
                              </button> 
                            </div> 

                          </div> 
                        </div> 
                      ); 
                    })} 

                    {clubPosts.length === 0 && ( 
                      <div className="bg-white rounded-2xl border border-dashed border-slate-200 p-8 text-center"> 
                        <div className="w-12 h-12 rounded-2xl bg-red-50 text-[#990000] flex items-center justify-center mx-auto mb-2 shadow-2xs"> 
                          <Camera size={24} /> 
                        </div> 
                        <p className="text-xs text-slate-700 font-medium">Bu kulübe ait henüz fotoğraf ve medya gönderisi paylaşılmamış.</p> 
                      </div> 
                    )}
                  </div>

                </div>
              )}

              {/* TAB 2: EVENTS */}
              {clubDetailTab === 'events' && (
                <div className="space-y-4 animate-fade-in">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-2">
                    <div>
                      <h3 className="font-bold text-gray-900 text-base">Kulüp Etkinlik Takvimi</h3>
                      <p className="text-xs text-slate-500 font-medium">Katıldığınız her resmî etkinlik için KGB belgenize +5 Transkript Puanı eklenir.</p>
                    </div>
                    {authorized && (
                      <button 
                        onClick={handleOpenVenueModal}
                        className="px-4 py-2 bg-[#990000] hover:bg-red-800 text-white font-bold text-xs rounded-xl shadow-xs transition flex items-center gap-1.5 cursor-pointer shrink-0"
                      >
                        <Plus size={15} /> Yeni Etkinlik / Salon Talebi
                      </button>
                    )}
                  </div>

                  {(selectedClub.events || []).map(event => {
                    const isRegistered = registeredEventIds.has(event.id);
                    const posterUrl = event.image || event.imageUrl;
                    return (
                      <div key={event.id} className="bg-white p-5 sm:p-6 rounded-2xl border border-slate-200 shadow-sm hover:shadow-md transition flex flex-col md:flex-row gap-5">
                        {posterUrl && (
                          <div className="w-full md:w-44 aspect-[4/5] rounded-xl overflow-hidden bg-slate-100 border border-slate-200/80 shrink-0">
                            <img
                              src={posterUrl}
                              alt={event.title}
                              loading="lazy"
                              className="w-full h-full object-cover object-top"
                              onError={(e) => {
                                e.target.onerror = null;
                                e.target.src = 'https://www.esenyurt.edu.tr/uploads/2026/10/nz19buzmdccs4-mimari-kultur-ve-sanat-kulubunden-teknik-gezi-novawood-showroom-ziyareti.jpg';
                              }}
                            />
                          </div>
                        )}
                        <div className="flex-1 flex flex-col justify-between">
                          <div>
                            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-3">
                              <div className="flex items-center gap-2 flex-wrap">
                                <span className={`px-2.5 py-1 rounded-md text-[10px] font-bold uppercase ${event.status === 'Tamamlandı' ? 'bg-slate-100 text-slate-600' : 'bg-emerald-100 text-emerald-800'}`}>
                                  {event.status}
                                </span>
                                <span className="text-xs font-bold text-slate-700">{event.category}</span>
                                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-50 text-amber-800 border border-amber-200">
                                  <Award size={12} className="text-amber-600" /> +5 KGB Puanı
                                </span>
                              </div>
                              <div className="flex items-center gap-2 text-xs font-bold text-slate-600">
                                <Users size={14} className="text-slate-600" />
                                <span>{event.registeredCount || 0} / {event.quota || 100} Katılımcı</span>
                              </div>
                            </div>

                            <h4 className="text-lg font-black text-gray-900 mb-2">{event.title}</h4>
                            <p className="text-xs text-slate-600 leading-relaxed mb-4">{event.description}</p>
                          </div>

                          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-t border-slate-100 pt-4">
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-slate-700 font-medium">
                              <div className="flex items-center gap-1.5"><Calendar size={14} className="text-[#990000]" /> {event.date} • {event.time}</div>
                              <div className="flex items-center gap-1.5"><MapPin size={14} className="text-[#990000]" /> {event.location}</div>
                            </div>
                            <div className="flex items-center gap-2 shrink-0">
                              {isRegistered ? (
                                <button
                                  onClick={() => setTicketModalEvent(event)}
                                  className="px-4 py-2 bg-[#990000] hover:bg-[#7f0000] text-white font-bold text-xs rounded-xl shadow-xs transition flex items-center gap-1.5 cursor-pointer"
                                >
                                  <Sparkles size={14} /> 🎟️ QR Giriş Biletim
                                </button>
                              ) : (
                                <button
                                  onClick={() => handleRegisterEvent(event)}
                                  className="px-4 py-2 bg-[#990000] hover:bg-red-800 text-white font-bold text-xs rounded-xl shadow-xs transition flex items-center gap-1.5 cursor-pointer active:scale-95"
                                >
                                  <Calendar size={14} /> Bilet Al & Kaydol (+5 KGB)
                                </button>
                              )}
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })}

                  {(!selectedClub.events || selectedClub.events.length === 0) && (
                    <div className="bg-white rounded-2xl p-10 border border-dashed border-slate-200 text-center">
                      <div className="w-12 h-12 rounded-2xl bg-slate-100 text-slate-600 flex items-center justify-center mx-auto mb-2 shadow-2xs">
                        <Calendar size={24} />
                      </div>
                      <p className="text-xs text-slate-700 font-medium">Planlanmış bir etkinlik bulunmuyor.</p>
                    </div>
                  )}
                </div>
              )}

              {/* TAB: TASKS & TEAM WORKSPACE */}
              {clubDetailTab === 'tasks' && (
                <div className="space-y-6 animate-fade-in">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
                    <div>
                      <h3 className="font-bold text-gray-900 text-base flex items-center gap-2">
                        <ListTodo size={20} className="text-[#990000]" /> Kulüp İçi Görev & Ekip Masası
                      </h3>
                      <p className="text-xs text-slate-500 font-medium mt-0.5">
                        Etkinlik hazırlıklarına katılın, görev üstlenin ve KGB Transkriptinize +10 Kulüp Faaliyet Puanı kazandırın.
                      </p>
                    </div>
                    {authorized && (
                      <button 
                        onClick={() => setShowTaskModal(true)}
                        className="px-4 py-2 bg-[#990000] hover:bg-red-800 text-white font-bold text-xs rounded-xl shadow-xs transition flex items-center gap-1.5 cursor-pointer shrink-0"
                      >
                        <Plus size={15} /> Yeni Görev Oluştur
                      </button>
                    )}
                  </div>

                  {/* Open Showcase Info Banner for Non-Members */}
                  {!userIsMember && !authorized && (
                    <div className="p-4 bg-gradient-to-r from-amber-50 to-orange-50 border border-amber-200 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-amber-900 shadow-xs">
                      <div className="flex items-center gap-2.5">
                        <div className="w-8 h-8 rounded-xl bg-amber-100 flex items-center justify-center shrink-0 text-amber-800">
                          <Lock size={16} />
                        </div>
                        <div>
                          <strong className="font-bold block text-amber-950">Açık Görev & Etkinlik Hazırlık Vitrini</strong>
                          <span className="text-[11px] text-amber-800">Kulübün hazırlık görevlerini inceleyebilir, görev üstlenerek +10 KGB puanı kazanmak için kulüp kadrosuna katılabilirsiniz.</span>
                        </div>
                      </div>
                      <button
                        onClick={() => setShowApplyMemberModal(true)}
                        className="px-3.5 py-1.5 bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs rounded-xl transition shadow-xs flex items-center gap-1.5 shrink-0 self-start sm:self-auto cursor-pointer"
                      >
                        <Plus size={14} /> Kulübe Başvur & Katıl (+15 KGB)
                      </button>
                    </div>
                  )}

                  {/* Tasks Grid */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {((clubTasks[selectedClub.id] || [])).map(task => {
                      const isAssignedToMe = task.assignee === currentUser?.name;
                      return (
                        <div key={task.id} className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs hover:shadow-md transition flex flex-col justify-between">
                          <div>
                            <div className="flex items-center justify-between gap-2 mb-2">
                              <span className="text-[10px] font-bold text-[#990000] bg-red-50 border border-red-100 px-2.5 py-0.5 rounded-full uppercase tracking-wider">
                                {task.category}
                              </span>
                              <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                                task.status === 'completed' ? 'bg-emerald-100 text-emerald-800' :
                                task.status === 'in_progress' ? 'bg-blue-100 text-blue-800' :
                                'bg-slate-100 text-slate-700'
                              }`}>
                                {task.status === 'completed' ? 'Tamamlandı' : task.status === 'in_progress' ? 'Sürüyor' : 'Yapılacak'}
                              </span>
                            </div>
                            <h4 className="font-bold text-gray-900 text-sm mb-1.5">{task.title}</h4>
                            {task.description && (
                              <p className="text-xs text-slate-600 mb-3">{task.description}</p>
                            )}
                          </div>

                          <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2 mt-3">
                            <div className="text-xs text-slate-500 font-medium">
                              {task.deadline && <span>Son Tarih: <strong className="text-slate-700">{task.deadline}</strong></span>}
                              <div className="text-[11px] font-bold text-amber-700 flex items-center gap-1 mt-0.5">
                                <Award size={12} /> +{task.points || 10} KGB Puanı
                              </div>
                            </div>

                            <div className="flex items-center gap-2">
                              {task.assignee ? (
                                <div className="flex items-center gap-1.5 px-3 py-1 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-700">
                                  <UserCheck size={13} className="text-emerald-600" />
                                  <span>{isAssignedToMe ? 'Siz Üstlendiniz' : task.assignee}</span>
                                </div>
                              ) : (
                                <button
                                  onClick={() => handleClaimTask(task.id)}
                                  className="px-3.5 py-1.5 bg-[#990000] hover:bg-red-800 text-white font-bold text-xs rounded-xl transition shadow-2xs flex items-center gap-1 cursor-pointer"
                                >
                                  <Check size={13} /> Görevi Üstlen (+10 KGB)
                                </button>
                              )}
                              {authorized && (
                                <button
                                  onClick={() => handleToggleTaskStatus(task.id)}
                                  className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-lg transition"
                                  title="Durumu Değiştir"
                                >
                                  <Sliders size={14} />
                                </button>
                              )}
                            </div>
                          </div>
                        </div>
                      );
                    })}

                    {(!clubTasks[selectedClub.id] || clubTasks[selectedClub.id].length === 0) && (
                      <div className="col-span-full bg-white rounded-2xl p-10 border border-dashed border-slate-200 text-center">
                        <div className="w-12 h-12 rounded-2xl bg-slate-100 text-slate-600 flex items-center justify-center mx-auto mb-2 shadow-2xs">
                          <ListTodo size={24} />
                        </div>
                        <p className="text-xs text-slate-700 font-medium">Henüz aktif bir kulüp içi görev tanımlanmamış.</p>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* TAB 3: BOARD MEMBERS */}
              {clubDetailTab === 'board' && (
                <div className="space-y-4 animate-fade-in">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {(selectedClub.boardMembers || []).map(member => (
                      <div key={member.id} className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex items-center gap-4">
                        <SafeAvatar src={member.avatar} name={member.name} size={56} className="w-14 h-14 rounded-2xl object-cover border border-slate-100 shrink-0" />
                        <div>
                          <span className="text-[10px] font-bold text-[#990000] uppercase tracking-wider block">{member.role}</span>
                          <h4 className="font-bold text-gray-900 text-sm">{member.name}</h4>
                          <p className="text-xs text-slate-600 font-medium">{member.department}</p>
                          {authorized && member.studentNo && <span className="text-[10px] text-slate-700 font-mono font-bold">No: {member.studentNo}</span>}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* TAB 4: VENUE & ALLOCATION REQUESTS (AUTHORIZATION GATED) */}
              {clubDetailTab === 'venue_requests' && (
                !authorized ? (
                  <div className="bg-white rounded-3xl p-10 border border-slate-200 text-center max-w-md mx-auto my-8 space-y-4 shadow-sm animate-fade-in">
                    <div className="w-14 h-14 rounded-2xl bg-amber-50 text-amber-700 flex items-center justify-center mx-auto shadow-inner">
                      <Lock size={26} />
                    </div>
                    <h4 className="text-base font-black text-slate-900">Yönetim Kurulu & SKS Tahsis Alanı</h4>
                    <p className="text-xs text-slate-500 leading-relaxed">
                      Etkinlik salon ve mekan tahsis başvuruları yalnızca kulüp başkanı, yetkili yönetim kurulu ve Öğrenci Dekanlığı (SKS) tarafından görüntülenebilir ve yönetilebilir.
                    </p>
                    {!userIsMember && (
                      <button 
                        onClick={() => setShowApplyMemberModal(true)}
                        className="px-5 py-2.5 bg-[#990000] hover:bg-red-800 text-white font-bold text-xs rounded-xl transition shadow-xs cursor-pointer"
                      >
                        Kulübe Üyelik Başvurusu Yap
                      </button>
                    )}
                  </div>
                ) : (
                <div className="space-y-6 animate-fade-in">
                  
                  {/* Status Metric Cards (NO Currency - Only Status & Counts) */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
                      <p className="text-[11px] font-bold text-slate-600 uppercase tracking-wider mb-1">Toplam Tahsis Talebi</p>
                      <h4 className="text-xl font-black text-gray-900">{selectedClub.budgetRequests?.length || 0} Talep</h4>
                      <span className="text-[11px] text-slate-600 font-bold">2026-2027 Dönemi</span>
                    </div>
                    <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
                      <p className="text-[11px] font-bold text-slate-600 uppercase tracking-wider mb-1">Onaylanan Salon / Tahsis</p>
                      <h4 className="text-xl font-black text-emerald-700">
                        {(selectedClub.budgetRequests || []).filter(r => r.status === 'approved').length} Etkinlik
                      </h4>
                      <span className="text-[11px] text-emerald-700 font-bold">Onaylı Rezervasyon</span>
                    </div>
                    <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
                      <p className="text-[11px] font-bold text-slate-600 uppercase tracking-wider mb-1">İncelemedeki Başvurular</p>
                      <h4 className="text-xl font-black text-amber-700">
                        {(selectedClub.budgetRequests || []).filter(r => r.status === 'pending').length} Talep
                      </h4>
                      <span className="text-[11px] text-amber-700 font-bold">Komisyon Değerlendirmesi</span>
                    </div>
                  </div>

                  {/* Venue Requests Pool */}
                  <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
                    <div className="flex items-center justify-between mb-5">
                      <div>
                        <h3 className="font-bold text-gray-900 text-base">Etkinlik & Yer Tahsis Başvuruları</h3>
                        <p className="text-xs text-slate-600 font-medium">Öğrenci Dekanlığı ve Kariyer Merkezine iletilen resmî mekan ve teknik altyapı talepleri.</p>
                      </div>
                      <button
                        onClick={handleOpenVenueModal}
                        className="px-4 py-2 bg-[#990000] hover:bg-red-800 text-white font-bold text-xs rounded-xl transition flex items-center gap-1.5 shadow-sm cursor-pointer"
                      >
                        <Plus size={16} /> Yeni Yer Tahsis Talebi
                      </button>
                    </div>

                    <div className="overflow-x-auto">
                      <table className="w-full text-left border-collapse text-xs">
                        <thead>
                          <tr className="border-b border-slate-200 text-slate-700 font-bold uppercase tracking-wider">
                            <th className="pb-3 px-3">Etkinlik / Organizasyon</th>
                            <th className="pb-3 px-3">Talep Edilen Salon / Yer</th>
                            <th className="pb-3 px-3">Tarih & Saat Aralığı</th>
                            <th className="pb-3 px-3">Yetkili Başvuran</th>
                            <th className="pb-3 px-3">Durum</th>
                            <th className="pb-3 px-3">Karar / Onay Notu</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 font-medium">
                          {(selectedClub.budgetRequests || []).map((req, idx) => (
                            <tr key={idx} className="hover:bg-slate-50/60">
                              <td className="py-3 px-3 font-bold text-gray-900">{req.title || req.eventName}</td>
                              <td className="py-3 px-3 font-semibold text-slate-700">{req.venue || req.requestedVenue || req.location || 'Merkez Kampüs'}</td>
                              <td className="py-3 px-3 text-slate-700 font-medium">{req.eventDate ? `${req.eventDate} (${req.startTime || '10:00'} - ${req.endTime || '17:00'})` : (req.requestedDate || req.date)}</td>
                              <td className="py-3 px-3 text-slate-700 font-medium">{req.requester || req.requesterName || 'Kulüp Başkanı'}</td>
                              <td className="py-3 px-3">
                                <span className={`px-2 py-0.5 rounded-md text-[10px] font-bold ${
                                  req.status === 'approved' ? 'bg-emerald-100 text-emerald-800' :
                                  req.status === 'rejected' ? 'bg-rose-100 text-rose-800' :
                                  'bg-amber-100 text-amber-800'
                                }`}>
                                  {req.status === 'approved' ? 'Tahsis Onaylandı' : req.status === 'rejected' ? 'Reddedildi' : 'İnceleniyor'}
                                </span>
                              </td>
                              <td className="py-3 px-3 text-slate-700 font-medium">{req.approvalNote || 'Salon ve mekan inceleme sürecinde.'}</td>
                            </tr>
                          ))}
                          {(!selectedClub.budgetRequests || selectedClub.budgetRequests.length === 0) && (
                            <tr>
                              <td colSpan={6} className="py-8 text-center text-slate-600 font-bold">Henüz iletilmiş bir mekan/tahsis talebi kaydı bulunmuyor.</td>
                            </tr>
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
                )
              )}

              {/* TAB 5: MEMBERS & DETAILED MEMBERSHIP APPLICATIONS */}
              {clubDetailTab === 'members' && (
                <div className="space-y-6 animate-fade-in">
                  
                  {/* PENDING MEMBER APPLICATIONS (Visible to President & Authorized Officers) */}
                  {authorized && pendingMemberApps.length > 0 && (
                    <div className="bg-amber-50/80 rounded-2xl border border-amber-200 p-5 shadow-sm space-y-4">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <Clock size={18} className="text-amber-600" />
                          <h4 className="font-black text-amber-950 text-sm">
                            Onay Bekleyen Üyelik Başvuruları ({pendingMemberApps.length})
                          </h4>
                        </div>
                        <span className="text-[11px] font-bold text-amber-800 bg-amber-100 px-2.5 py-0.5 rounded-full">
                          Yönetim Kurulu İncelemesi
                        </span>
                      </div>

                      <div className="space-y-3">
                        {pendingMemberApps.map(app => (
                          <div key={app.id} className="bg-white p-4 rounded-xl border border-amber-200 flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-2xs">
                            <div>
                              <div className="flex items-center gap-2 mb-1">
                                <h5 className="font-bold text-gray-900 text-sm">{app.name}</h5>
                                <span className="text-[10px] font-mono text-slate-700 font-bold bg-slate-100 px-1.5 py-0.5 rounded">
                                  No: {app.studentNo}
                                </span>
                                <span className="text-[10px] font-mono text-slate-700 font-bold bg-slate-100 px-1.5 py-0.5 rounded">
                                  TC: {app.tcKimlik ? `${app.tcKimlik.slice(0, 4)}*****${app.tcKimlik.slice(-2)}` : '11 Haneli'}
                                </span>
                              </div>
                              <p className="text-xs text-slate-600">{app.department} • {app.grade} • {app.email}</p>
                              {app.reason && (
                                <p className="text-xs text-slate-700 font-medium italic mt-1 bg-slate-50 p-2 rounded-lg border border-slate-100">
                                  "{app.reason}"
                                </p>
                              )}
                            </div>

                            <div className="flex items-center gap-2 shrink-0">
                              <button
                                onClick={() => handleApproveMemberApplication(app.id)}
                                className="px-3.5 py-1.5 bg-[#990000] hover:bg-[#7f0000] text-white font-bold text-xs rounded-xl transition flex items-center gap-1 shadow-2xs cursor-pointer"
                              >
                                <Check size={14} /> Onayla
                              </button>
                              <button
                                onClick={() => handleRejectMemberApplication(app.id)}
                                className="px-3 py-1.5 bg-rose-50 hover:bg-rose-100 text-rose-700 font-bold text-xs rounded-xl transition flex items-center gap-1 border border-rose-200 cursor-pointer"
                              >
                                <X size={14} /> Reddet
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Registered Members Table */}
                  <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-4">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div>
                        <h3 className="font-bold text-gray-900 text-base">Kayıtlı Kulüp Üyeleri ({selectedClub.members?.length || selectedClub.memberCount || 0})</h3>
                        <p className="text-xs text-slate-600 font-medium">
                          {authorized 
                            ? 'T.C. Kimlik, Öğrenci No ve bölüm bazında onaylanmış resmi kulüp üyeleri.' 
                            : 'Onaylanmış resmi kulüp üyeleri.'}
                        </p>
                      </div>
                      {!userIsMember && !userHasPending && (
                        <button
                          onClick={() => setShowApplyMemberModal(true)}
                          className="px-4 py-2 bg-[#990000] hover:bg-[#7f0000] text-white font-bold text-xs rounded-xl shadow-xs transition flex items-center gap-1.5 cursor-pointer"
                        >
                          <Plus size={15} /> Kulübe Başvur
                        </button>
                      )}
                    </div>

                    <div className="overflow-x-auto">
                      <table className="w-full text-left border-collapse text-xs">
                        <thead>
                          <tr className="border-b border-slate-200 text-slate-700 font-bold uppercase tracking-wider">
                            <th className="pb-3 px-3">Öğrenci Bilgisi</th>
                            <th className="pb-3 px-3">Öğrenci No & TC</th>
                            <th className="pb-3 px-3">Bölüm & Sınıf</th>
                            <th className="pb-3 px-3">Kulüp Rolü</th>
                            <th className="pb-3 px-3">Kayıt Tarihi</th>
                            {authorized && <th className="pb-3 px-3 text-right">Yetki</th>}
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 font-medium">
                          {(selectedClub.members || []).map((mem, idx) => (
                            <tr key={idx} className="hover:bg-slate-50/60">
                              <td className="py-3 px-3 font-bold text-gray-900">{mem.name}</td>
                              <td className="py-3 px-3 text-slate-600 font-mono text-[11px]">
                                {authorized ? (mem.studentNo || '—') : '••••••••'}
                                {authorized && mem.tcKimlik && (
                                  <span className="block text-[10px] text-slate-600 font-medium">
                                    TC: {mem.tcKimlik.slice(0, 4)}*****{mem.tcKimlik.slice(-2)}
                                  </span>
                                )}
                                {!authorized && (
                                  <span className="block text-[10px] text-slate-500 italic">Gizli</span>
                                )}
                              </td>
                              <td className="py-3 px-3 text-slate-700">
                                {mem.department} {mem.grade && <span className="block text-[10px] text-slate-600 font-medium">{mem.grade}</span>}
                              </td>
                              <td className="py-3 px-3">
                                <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                                  mem.role?.includes('Başkan') ? 'bg-red-100 text-[#990000]' :
                                  mem.role?.includes('Mali') ? 'bg-amber-100 text-amber-800' :
                                  mem.role?.includes('Sekreter') ? 'bg-purple-100 text-purple-800' :
                                  'bg-slate-100 text-slate-700'
                                }`}>
                                  {mem.role || 'Aktif Üye'}
                                </span>
                              </td>
                              <td className="py-3 px-3 text-slate-600 font-medium">{mem.joinedDate || '2024'}</td>
                              {authorized && (
                                <td className="py-3 px-3 text-right">
                                  <button
                                    onClick={() => setAssignRoleModalMember(mem)}
                                    className="px-2.5 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-[10px] rounded-lg transition cursor-pointer"
                                  >
                                    Yetki Ata
                                  </button>
                                </td>
                              )}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  {/* Club Constitution Box */}
                  <div className="bg-red-50/50 rounded-2xl border border-red-200 p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div>
                      <h4 className="font-bold text-gray-900 text-sm flex items-center gap-2">
                        <FileText size={18} className="text-[#990000]" />
                        İESÜ Resmî Öğrenci Kulübü Tüzüğü
                      </h4>
                      <p className="text-xs text-slate-600 mt-1">
                        Bu kulüp Öğrenci Dekanlığı Kulüp Kuruluş ve İşleyiş Yönergesi doğrultusunda {selectedClub.constitutionApprovedDate || '2021'} tarihinde akredite edilmiştir.
                      </p>
                    </div>
                    <button
                      onClick={() => toast.success('Kulüp tüzüğü PDF olarak indirildi.')}
                      className="px-4 py-2 bg-white border border-red-200 hover:bg-red-50 text-[#990000] font-bold text-xs rounded-xl shadow-2xs transition flex items-center gap-1.5 shrink-0 cursor-pointer"
                    >
                      <Download size={15} /> Tüzük İndir (PDF)
                    </button>
                  </div>

                </div>
              )}

            </div>
          </div>
        </div>

        {/* ============================================================== */}
        {/* MODAL 1: VENUE & EQUIPMENT REQUEST MODAL (NO MONEY INPUT)        */}
        {/* ============================================================== */}
        {showVenueModal && (
          <div className="fixed inset-0 z-[10000] bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 font-sans animate-fade-in">
            <div className="bg-white rounded-3xl max-w-xl w-full shadow-2xl flex flex-col max-h-[88vh] overflow-hidden animate-modal-enter border border-slate-100">
              
              {/* Fixed Header */}
              <div className="p-6 pb-4 border-b border-slate-100 flex items-start justify-between gap-4 shrink-0 bg-white">
                <div>
                  <span className="text-[10px] font-black uppercase tracking-wider text-[#990000] bg-red-50 px-2.5 py-1 rounded-md inline-block mb-1">
                    Etkinlik Mekan & Donanım Formu
                  </span>
                  <h3 className="text-xl font-black text-gray-900">Etkinlik & Yer Tahsis Talebi</h3>
                  <p className="text-xs text-slate-600 font-medium mt-1">
                    {selectedClub.name} adına üniversite kampüsündeki salon, ses/ışık sistemi ve lojistik donanım talebinizi oluşturun.
                  </p>
                </div>
                <button 
                  onClick={() => setShowVenueModal(false)}
                  className="w-9 h-9 rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-500 hover:text-slate-700 transition cursor-pointer shrink-0"
                  title="Kapat"
                >
                  <X size={18} />
                </button>
              </div>

              {/* Scrollable Form Body */}
              <form onSubmit={handleVenueSubmit} className="flex flex-col flex-1 overflow-hidden">
                <div className="p-6 overflow-y-auto space-y-4 custom-scrollbar flex-1">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Etkinlik / Organizasyon Adı *</label>
                    <input 
                      type="text" 
                      required 
                      value={venueForm.title} 
                      onChange={(e) => setVenueForm({ ...venueForm, title: e.target.value })} 
                      placeholder="Örn: Teknoloji ve İnovasyon Zirvesi & Panel" 
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-sm font-semibold text-slate-900 placeholder:text-slate-400 outline-none focus:border-[#990000] focus:bg-white" 
                    />
                  </div>

                  {/* Venue Selection & Fill-in-the-blank */}
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Talep Edilen Yer / Salon *</label>
                    <select
                      value={venueForm.venue}
                      onChange={(e) => setVenueForm({ ...venueForm, venue: e.target.value })}
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-sm font-semibold text-slate-900 outline-none focus:border-[#990000] focus:bg-white"
                    >
                      <option>Ömer Halisdemir Konferans Salonu & Fuaye</option>
                      <option>A Blok Konferans Salonu</option>
                      <option>Mühendislik Fakültesi Amfi 1</option>
                      <option>Bilgisayar Lab 402</option>
                      <option>Merkez Kütüphane Seminer Salonu</option>
                      <option>Açık Amfi Kampüs Meydanı</option>
                      <option>Diğer (Özel Alan)</option>
                    </select>
                  </div>

                  {venueForm.venue === 'Diğer (Özel Alan)' && (
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">Özel Alanı Belirtiniz *</label>
                      <input 
                        type="text" 
                        required 
                        value={venueForm.customVenue} 
                        onChange={(e) => setVenueForm({ ...venueForm, customVenue: e.target.value })} 
                        placeholder="Örn: Spor Salonu Tribün Arkası veya B Blok Giriş" 
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-sm font-semibold text-slate-900 placeholder:text-slate-400 outline-none focus:border-[#990000] focus:bg-white" 
                      />
                    </div>
                  )}

                  {/* Date and Time Intervals */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">Etkinlik Tarihi *</label>
                      <input 
                        type="date" 
                        required 
                        value={venueForm.eventDate} 
                        onChange={(e) => setVenueForm({ ...venueForm, eventDate: e.target.value })} 
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs font-semibold text-slate-900 outline-none focus:border-[#990000] focus:bg-white" 
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">Başlangıç Saati *</label>
                      <input 
                        type="time" 
                        required 
                        value={venueForm.startTime} 
                        onChange={(e) => setVenueForm({ ...venueForm, startTime: e.target.value })} 
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs font-semibold text-slate-900 outline-none focus:border-[#990000] focus:bg-white" 
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">Bitiş Saati *</label>
                      <input 
                        type="time" 
                        required 
                        value={venueForm.endTime} 
                        onChange={(e) => setVenueForm({ ...venueForm, endTime: e.target.value })} 
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs font-semibold text-slate-900 outline-none focus:border-[#990000] focus:bg-white" 
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Tahmini Katılımcı Sayısı *</label>
                    <input 
                      type="number" 
                      min="1" 
                      required 
                      value={venueForm.expectedAttendees} 
                      onChange={(e) => setVenueForm({ ...venueForm, expectedAttendees: parseInt(e.target.value) || 50 })} 
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-sm font-semibold text-slate-900 outline-none focus:border-[#990000] focus:bg-white" 
                    />
                  </div>

                  {/* Equipment Checkboxes */}
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-2">Talep Edilen Teknik Donanım ve Hizmetler</label>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                      {[
                        'Ses Sistemi & Kürsü Mikrofonu',
                        'Çift Projeksiyon & HDMI Çoklayıcı',
                        'Telsiz Yaka & El Mikrofonları',
                        'Kokteyl & Grup Çalışma Masaları',
                        'Yaka Kartı & Katılım Belgesi Desteği',
                        'Kampüs İçi Afiş / Roll-up Asma İzni'
                      ].map(eq => (
                        <label key={eq} className="flex items-center gap-2 p-2.5 rounded-xl border border-slate-200 bg-slate-50 cursor-pointer hover:bg-slate-100 transition">
                          <input 
                            type="checkbox" 
                            checked={venueForm.equipment.includes(eq)} 
                            onChange={() => handleToggleEquipment(eq)} 
                            className="rounded text-[#990000] focus:ring-0" 
                          />
                          <span className="text-slate-700 font-medium">{eq}</span>
                        </label>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Ekstra Malzeme & Özel İhtiyaçlar (Boşluk Doldurma)</label>
                    <input 
                      type="text" 
                      value={venueForm.customEquipment} 
                      onChange={(e) => setVenueForm({ ...venueForm, customEquipment: e.target.value })} 
                      placeholder="Örn: 2 adet uzatma kablosu, 40 adet plastik sandalye..." 
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs font-semibold text-slate-900 placeholder:text-slate-400 outline-none focus:border-[#990000] focus:bg-white" 
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Etkinlik Amacı ve Tahsis Açıklaması *</label>
                    <textarea 
                      rows={2} 
                      required 
                      value={venueForm.description} 
                      onChange={(e) => setVenueForm({ ...venueForm, description: e.target.value })} 
                      placeholder="Etkinliğin öğrencilere katkısı, program akışı ve konuk bilgileri..." 
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs font-semibold text-slate-900 placeholder:text-slate-400 outline-none focus:border-[#990000] focus:bg-white resize-none" 
                    />
                  </div>

                  {/* Allocation Notice */}
                  <div className="p-3 bg-red-50 rounded-xl border border-red-100 text-xs text-red-900 leading-relaxed">
                    ℹ️ <strong>Öğrenci Dekanlığı Notu:</strong> Öğrenci kulüp taleplerinde parasal maliyet gösterilmez. Gerekli teknik malzeme ve salon tahsisi Öğrenci Dekanlığı & Koordinatörlük tarafından doğrudan tahsis edilir ve bütçelendirilir.
                  </div>
                </div>

                {/* Fixed Footer with Actions */}
                <div className="p-4 px-6 border-t border-slate-100 bg-slate-50 flex items-center justify-end gap-3 shrink-0 rounded-b-3xl">
                  <button 
                    type="button" 
                    onClick={() => setShowVenueModal(false)} 
                    className="px-4 py-2.5 bg-white border border-slate-200 hover:bg-slate-100 text-slate-700 font-bold text-xs rounded-xl transition cursor-pointer shadow-2xs"
                  >
                    İptal
                  </button>
                  <button 
                    type="submit" 
                    className="px-5 py-2.5 bg-[#990000] hover:bg-red-800 text-white font-bold text-xs rounded-xl shadow-md transition flex items-center gap-1.5 cursor-pointer active:scale-95"
                  >
                    <CheckCircle2 size={16} /> Talebi İlet
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* ============================================================== */}
        {/* MODAL 2: DETAILED MEMBERSHIP APPLICATION FORM (TC & STUDENT NO) */}
        {/* ============================================================== */}
        {showApplyMemberModal && (
          <div className="fixed inset-0 z-[10000] bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 font-sans animate-fade-in">
            <div className="bg-white rounded-3xl max-w-lg w-full shadow-2xl flex flex-col max-h-[88vh] overflow-hidden animate-modal-enter border border-slate-100">
              
              {/* Fixed Header */}
              <div className="p-6 pb-4 border-b border-slate-100 flex items-start justify-between gap-4 shrink-0 bg-white">
                <div>
                  <span className="text-[10px] font-black uppercase tracking-wider text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-md inline-block mb-1">
                    Resmî Kulüp Üyelik Formu
                  </span>
                  <h3 className="text-xl font-black text-gray-900">{selectedClub.name} Başvurusu</h3>
                  <p className="text-xs text-slate-600 font-medium mt-1">
                    Kulüp yönetmeliği gereği T.C. Kimlik ve Öğrenci No bilgileriniz kulüp başkanlığı ve üniversite yönetimi tarafından doğrulanacaktır.
                  </p>
                </div>
                <button 
                  onClick={() => setShowApplyMemberModal(false)}
                  className="w-9 h-9 rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-500 hover:text-slate-700 transition cursor-pointer shrink-0"
                  title="Kapat"
                >
                  <X size={18} />
                </button>
              </div>

              {/* Scrollable Form Body */}
              <form onSubmit={handleSubmitMemberApplication} className="flex flex-col flex-1 overflow-hidden">
                <div className="p-6 overflow-y-auto space-y-4 custom-scrollbar flex-1">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Ad Soyad *</label>
                    <input 
                      type="text" 
                      required 
                      value={applyMemberForm.name} 
                      onChange={(e) => setApplyMemberForm({ ...applyMemberForm, name: e.target.value })} 
                      placeholder="Ad Soyad"
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs font-semibold text-slate-900 placeholder:text-slate-400 outline-none focus:border-[#990000] focus:bg-white" 
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">Öğrenci Numarası *</label>
                      <input 
                        type="text" 
                        required 
                        placeholder="Örn: 2023010482" 
                        value={applyMemberForm.studentNo} 
                        onChange={(e) => setApplyMemberForm({ ...applyMemberForm, studentNo: e.target.value })} 
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs font-semibold text-slate-900 placeholder:text-slate-400 outline-none focus:border-[#990000] focus:bg-white font-mono" 
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">T.C. Kimlik Numarası (11 Hane) *</label>
                      <input 
                        type="text" 
                        maxLength={11} 
                        required 
                        placeholder="11 haneli kimlik no" 
                        value={applyMemberForm.tcKimlik} 
                        onChange={(e) => setApplyMemberForm({ ...applyMemberForm, tcKimlik: e.target.value.replace(/[^0-9]/g, '') })} 
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs font-semibold text-slate-900 placeholder:text-slate-400 outline-none focus:border-[#990000] focus:bg-white font-mono" 
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">Fakülte & Bölüm *</label>
                      <input 
                        type="text" 
                        required 
                        placeholder="Örn: Bilgisayar Mühendisliği" 
                        value={applyMemberForm.department} 
                        onChange={(e) => setApplyMemberForm({ ...applyMemberForm, department: e.target.value })} 
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs font-semibold text-slate-900 placeholder:text-slate-400 outline-none focus:border-[#990000] focus:bg-white" 
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">Sınıf Seviyesi *</label>
                      <select
                        value={applyMemberForm.grade}
                        onChange={(e) => setApplyMemberForm({ ...applyMemberForm, grade: e.target.value })}
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs font-semibold text-slate-900 outline-none focus:border-[#990000] focus:bg-white"
                      >
                        <option>Hazırlık Sınıfı</option>
                        <option>1. Sınıf</option>
                        <option>2. Sınıf</option>
                        <option>3. Sınıf</option>
                        <option>4. Sınıf</option>
                        <option>Yüksek Lisans / Doktora</option>
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">Telefon Numarası *</label>
                      <input 
                        type="tel" 
                        required 
                        placeholder="05XX XXX XX XX"
                        value={applyMemberForm.phone} 
                        onChange={(e) => setApplyMemberForm({ ...applyMemberForm, phone: e.target.value })} 
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs font-semibold text-slate-900 placeholder:text-slate-400 outline-none focus:border-[#990000] focus:bg-white" 
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">Üniversite E-postası *</label>
                      <input 
                        type="email" 
                        required 
                        placeholder="ogrenci@ogr.esenyurt.edu.tr"
                        value={applyMemberForm.email} 
                        onChange={(e) => setApplyMemberForm({ ...applyMemberForm, email: e.target.value })} 
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs font-semibold text-slate-900 placeholder:text-slate-400 outline-none focus:border-[#990000] focus:bg-white" 
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Kulübe Katılma Amacı & İlgi Duyduğunuz Alanlar</label>
                    <textarea 
                      rows={2} 
                      value={applyMemberForm.reason} 
                      onChange={(e) => setApplyMemberForm({ ...applyMemberForm, reason: e.target.value })} 
                      placeholder="Kulüp bünyesinde hangi komisyonlarda veya projelerde yer almak istiyorsunuz?" 
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs font-semibold text-slate-900 placeholder:text-slate-400 outline-none focus:border-[#990000] focus:bg-white resize-none" 
                    />
                  </div>

                  <label className="flex items-start gap-2 pt-1 cursor-pointer">
                    <input 
                      type="checkbox" 
                      required 
                      checked={applyMemberForm.kvkkAccepted} 
                      onChange={(e) => setApplyMemberForm({ ...applyMemberForm, kvkkAccepted: e.target.checked })} 
                      className="mt-0.5 rounded text-emerald-600 focus:ring-0" 
                    />
                    <span className="text-[11px] text-slate-600 leading-tight">
                      İESÜ Öğrenci Kulüpleri Tüzüğü ve KVKK Aydınlatma Metnini okudum, üyelik şartlarını kabul ediyorum.
                    </span>
                  </label>
                </div>

                {/* Fixed Footer with Actions */}
                <div className="p-4 px-6 border-t border-slate-100 bg-slate-50 flex items-center justify-end gap-3 shrink-0 rounded-b-3xl">
                  <button 
                    type="button" 
                    onClick={() => setShowApplyMemberModal(false)} 
                    className="px-4 py-2.5 bg-white border border-slate-200 hover:bg-slate-100 text-slate-700 font-bold text-xs rounded-xl transition cursor-pointer shadow-2xs"
                  >
                    Vazgeç
                  </button>
                  <button 
                    type="submit" 
                    className="px-5 py-2.5 bg-[#990000] hover:bg-[#7f0000] text-white font-bold text-xs rounded-xl shadow-md transition flex items-center gap-1.5 cursor-pointer active:scale-95"
                  >
                    <CheckCircle2 size={16} /> Başvuruyu İlet
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* ============================================================== */}
        {/* MODAL 3: UNAUTHORIZED ROLE RESTRICTION NOTICE MODAL            */}
        {/* ============================================================== */}
        {showUnauthorizedModal && (
          <div className="fixed inset-0 z-[10000] bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 font-sans animate-fade-in">
            <div className="bg-white rounded-3xl max-w-md w-full p-6 sm:p-8 shadow-2xl relative animate-modal-enter text-center border border-slate-100">
              <div className="w-16 h-16 rounded-3xl bg-red-100 text-[#990000] flex items-center justify-center mx-auto mb-4 border border-red-200">
                <Lock size={30} />
              </div>
              <h3 className="text-xl font-black text-gray-900 mb-2">Yetkili Yönetici Kısıtlaması</h3>
              <p className="text-xs text-slate-600 leading-relaxed mb-6">
                Üniversite kulüpler yönergesi uyarınca, etkinlik oluşturma ve yer tahsis talepleri yalnızca <strong>Kulüp Başkanı</strong>, <strong>Başkan Yardımcısı</strong>, <strong>Genel Sekreter</strong> veya <strong>Mali Sorumlu</strong> tarafından yapılabilmektedir.
              </p>
              <div className="p-3 bg-slate-50 rounded-2xl border border-slate-200 text-left text-xs text-slate-700 mb-6">
                <span className="font-bold block mb-1">Mevcut Kulüp Yetkilisi:</span>
                <p>• {selectedClub.president?.name} (Kulüp Başkanı)</p>
                <p>• {selectedClub.president?.email}</p>
              </div>
              <button
                onClick={() => setShowUnauthorizedModal(false)}
                className="w-full py-3 bg-[#990000] hover:bg-red-800 text-white font-bold text-xs rounded-xl transition shadow-md cursor-pointer active:scale-95"
              >
                Anladım
              </button>
            </div>
          </div>
        )}

        {/* ============================================================== */}
        {/* MODAL 4: INSTAGRAM-STYLE NEW POST COMPOSER MODAL               */}
        {/* ============================================================== */}
        {showCreatePostModal && (
          <div className="fixed inset-0 z-[10000] bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 font-sans animate-fade-in">
            <div className="bg-white rounded-3xl max-w-lg w-full shadow-2xl flex flex-col max-h-[88vh] overflow-hidden animate-modal-enter border border-slate-100">
              
              {/* Fixed Header */}
              <div className="p-6 pb-4 border-b border-slate-100 flex items-start justify-between gap-4 shrink-0 bg-white">
                <div>
                  <span className="text-[10px] font-black uppercase tracking-wider text-[#990000] bg-red-50 px-2.5 py-1 rounded-md inline-block mb-1">
                    Instagram Modeli Gönderi Paylaşımı
                  </span>
                  <h3 className="text-xl font-black text-gray-900">Kulüp Etkinlik Medyası</h3>
                  <p className="text-xs text-slate-600 font-medium mt-1">
                    Fotoğraf galerisi, görsel filtre efekti ve arka plan müzik ambiyansı ekleyin.
                  </p>
                </div>
                <button 
                  onClick={() => setShowCreatePostModal(false)}
                  className="w-9 h-9 rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-500 hover:text-slate-700 transition cursor-pointer shrink-0"
                  title="Kapat"
                >
                  <X size={18} />
                </button>
              </div>

              {/* Scrollable Form Body */}
              <form onSubmit={handleCreatePost} className="flex flex-col flex-1 overflow-hidden">
                <div className="p-6 overflow-y-auto space-y-4 custom-scrollbar flex-1">
                  {/* MEDYA TÜRÜ SEÇİMİ (FOTOĞRAF / VİDEO) */}
                  <div className="flex items-center gap-2 p-1 bg-slate-100 rounded-2xl">
                    <button
                      type="button"
                      onClick={() => setMediaTab('image')}
                      className={`flex-1 py-2.5 rounded-xl font-bold text-xs flex items-center justify-center gap-2 transition cursor-pointer ${
                        mediaTab === 'image' 
                          ? 'bg-white text-slate-900 shadow-xs' 
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      <ImageIcon size={15} className={mediaTab === 'image' ? 'text-[#990000]' : ''} />
                      Fotoğraf / Galeri ({postForm.images?.filter(Boolean).length || 0})
                    </button>
                    <button
                      type="button"
                      onClick={() => setMediaTab('video')}
                      className={`flex-1 py-2.5 rounded-xl font-bold text-xs flex items-center justify-center gap-2 transition cursor-pointer ${
                        mediaTab === 'video' 
                          ? 'bg-white text-slate-900 shadow-xs' 
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      <Video size={15} className={mediaTab === 'video' ? 'text-[#990000]' : ''} />
                      Video / Reels {postForm.video && '✓'}
                    </button>
                  </div>

                  {/* DOSYA YÜKLEME ALANI (DRAG & DROP / DOSYA SEÇ) */}
                  <input 
                    type="file" 
                    ref={mediaFileInputRef} 
                    onChange={handleMediaFileChange} 
                    accept={mediaTab === 'video' ? "video/mp4,video/webm,video/*" : "image/jpeg,image/png,image/webp,image/*"} 
                    multiple={mediaTab === 'image'} 
                    className="hidden" 
                  />

                  {mediaTab === 'video' ? (
                    /* VİDEO YÜKLEME VE ÖNİZLEME */
                    <div className="space-y-3">
                      {postForm.video ? (
                        <div className="relative rounded-2xl overflow-hidden bg-black border border-slate-200">
                          <video 
                            src={postForm.video} 
                            controls 
                            className="w-full max-h-56 object-contain mx-auto" 
                          />
                          <button
                            type="button"
                            onClick={handleRemoveVideo}
                            className="absolute top-2 right-2 p-1.5 bg-black/70 hover:bg-red-600 text-white rounded-full transition cursor-pointer"
                            title="Videoyu Kaldır"
                          >
                            <Trash2 size={14} />
                          </button>
                          <div className="p-2.5 bg-slate-900/90 text-white flex items-center justify-between text-xs font-semibold px-3">
                            <span className="flex items-center gap-1.5 text-[#990000]">
                              <CheckCircle2 size={13} /> Video Başarıyla Yüklendi
                            </span>
                            <button
                              type="button"
                              onClick={() => mediaFileInputRef.current?.click()}
                              className="text-xs text-sky-400 hover:underline cursor-pointer"
                            >
                              Videoyu Değiştir
                            </button>
                          </div>
                        </div>
                      ) : (
                        <div 
                          onClick={() => mediaFileInputRef.current?.click()}
                          className="border-2 border-dashed border-red-200 hover:border-[#990000] bg-red-50/40 hover:bg-red-50/70 rounded-2xl p-6 text-center cursor-pointer transition group"
                        >
                          <div className="w-12 h-12 rounded-2xl bg-white shadow-xs text-[#990000] flex items-center justify-center mx-auto mb-3 group-hover:scale-105 transition-transform border border-red-100">
                            <Film size={24} />
                          </div>
                          <h4 className="text-sm font-bold text-slate-800">Cihazınızdan Video Seçin</h4>
                          <p className="text-xs text-slate-500 mt-1">MP4 veya WebM formatında kulüp etkinlik videosu yükleyin (Maks 50MB)</p>
                          <button 
                            type="button" 
                            className="mt-3 px-4 py-2 bg-[#990000] text-white text-xs font-bold rounded-xl shadow-xs group-hover:bg-red-800 transition"
                          >
                            Video Dosyası Seç (Gözat)
                          </button>
                        </div>
                      )}
                    </div>
                  ) : (
                    /* FOTOĞRAF YÜKLEME VE GALERİ ÖNİZLEMESİ */
                    <div className="space-y-3">
                      {/* Upload Box */}
                      <div 
                        onClick={() => mediaFileInputRef.current?.click()}
                        className="border-2 border-dashed border-slate-200 hover:border-[#990000] bg-slate-50 hover:bg-red-50/30 rounded-2xl p-5 text-center cursor-pointer transition group"
                      >
                        <div className="w-11 h-11 rounded-2xl bg-white shadow-xs text-[#990000] flex items-center justify-center mx-auto mb-2 group-hover:scale-105 transition-transform border border-slate-100">
                          <UploadCloud size={22} />
                        </div>
                        <h4 className="text-xs sm:text-sm font-bold text-slate-800">Fotoğraf(ları) Seçin veya Sürükleyin</h4>
                        <p className="text-[11px] text-slate-500 mt-0.5">JPEG, PNG, WebP (Birden fazla fotoğraf yükleyebilirsiniz)</p>
                        <button 
                          type="button" 
                          className="mt-2.5 px-3.5 py-1.5 bg-[#990000] text-white text-xs font-bold rounded-xl shadow-xs group-hover:bg-red-800 transition"
                        >
                          Fotoğraf Yükle
                        </button>
                      </div>

                      {/* Thumbnails List */}
                      {postForm.images && postForm.images.length > 0 && (
                        <div>
                          <div className="flex items-center justify-between text-xs font-bold text-slate-700 mb-2">
                            <span>Seçilen Görseller ({postForm.images.length})</span>
                            <button
                              type="button"
                              onClick={() => mediaFileInputRef.current?.click()}
                              className="text-[11px] text-[#990000] hover:underline flex items-center gap-1 cursor-pointer"
                            >
                              <Plus size={12} /> Görsel Ekle
                            </button>
                          </div>
                          <div className="grid grid-cols-4 gap-2">
                            {postForm.images.map((img, idx) => (
                              <div key={idx} className="relative aspect-square rounded-xl overflow-hidden border border-slate-200 bg-slate-100 group">
                                <img src={img} alt={`Preview ${idx}`} className={`w-full h-full object-cover ${getFilterClass(postForm.filter)}`} />
                                <button
                                  type="button"
                                  onClick={(e) => { e.stopPropagation(); handleRemoveImage(idx); }}
                                  className="absolute top-1 right-1 w-5 h-5 rounded-full bg-black/70 hover:bg-red-600 text-white flex items-center justify-center transition cursor-pointer"
                                  title="Sil"
                                >
                                  <X size={11} />
                                </button>
                                {idx === 0 && (
                                  <span className="absolute bottom-1 left-1 bg-black/70 text-[9px] text-white font-bold px-1.5 py-0.5 rounded-md">
                                    Kapak
                                  </span>
                                )}
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                  {/* İSTEĞE BAĞLI DIŞ BAĞLANTI (URL) EKLEME */}
                  <div className="pt-1">
                    <button
                      type="button"
                      onClick={() => setShowUrlInput(!showUrlInput)}
                      className="text-[11px] font-bold text-slate-500 hover:text-slate-800 flex items-center gap-1 cursor-pointer transition"
                    >
                      <LinkIcon size={12} />
                      {showUrlInput ? 'Bağlantı Girişini Gizle' : 'veya Web Bağlantısı (URL) ile Görsel Ekle'}
                    </button>
                    {showUrlInput && (
                      <div className="mt-2 flex gap-2">
                        <input
                          type="url"
                          value={urlInputVal}
                          onChange={(e) => setUrlInputVal(e.target.value)}
                          placeholder="https://images.unsplash.com/... veya https://..."
                          className="flex-1 bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-medium text-slate-900 outline-none focus:border-[#990000]"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            if (urlInputVal.trim()) {
                              setPostForm(prev => ({
                                ...prev,
                                images: [...(prev.images || []).filter(img => !img.includes('unsplash.com/photo-1544928147')), urlInputVal.trim()]
                              }));
                              setUrlInputVal('');
                              toast.success('Görsel bağlantısı eklendi!');
                            }
                          }}
                          className="px-3 py-2 bg-slate-800 text-white text-xs font-bold rounded-xl hover:bg-black transition cursor-pointer"
                        >
                          Ekle
                        </button>
                      </div>
                    )}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">Görsel Filtre Efekti</label>
                      <select
                        value={postForm.filter}
                        onChange={(e) => setPostForm({ ...postForm, filter: e.target.value })}
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs font-semibold text-slate-900 outline-none focus:border-[#990000] focus:bg-white"
                      >
                        <option value="normal">Normal (Orijinal)</option>
                        <option value="vibrant">Canlı & Parlak (Vibrant)</option>
                        <option value="cyber">Siber & Gece (Cyberpunk)</option>
                        <option value="vintage">Nostalji & Retro (Vintage)</option>
                        <option value="cinema">Sinematik Kontrast</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">Müzik / Ses Ambiyansı</label>
                      <select
                        value={postForm.musicTitle}
                        onChange={(e) => setPostForm({ ...postForm, musicTitle: e.target.value })}
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs font-semibold text-slate-900 outline-none focus:border-[#990000] focus:bg-white"
                      >
                        <option>Campus Synthwave & Tech Beats</option>
                        <option>Cyberpunk Coding Lounge</option>
                        <option>Akademik İnovasyon Klasik</option>
                        <option>Kampüs Lo-Fi Akustik</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Konum Etiketi</label>
                    <input 
                      type="text" 
                      value={postForm.location} 
                      onChange={(e) => setPostForm({ ...postForm, location: e.target.value })} 
                      placeholder="Örn: İESÜ Ömer Halisdemir Konferans Salonu" 
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs font-semibold text-slate-900 placeholder:text-slate-400 outline-none focus:border-[#990000] focus:bg-white" 
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Açıklama & Hashtag'ler *</label>
                    <textarea 
                      rows={3} 
                      required 
                      value={postForm.caption} 
                      onChange={(e) => setPostForm({ ...postForm, caption: e.target.value })} 
                      placeholder="Etkinlik hakkında heyecan verici bir yazı yazın... #İESÜ #YazılımKulübü #Hackathon2026" 
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs font-semibold text-slate-900 placeholder:text-slate-400 outline-none focus:border-[#990000] focus:bg-white resize-none" 
                    />
                  </div>
                </div>

                {/* Fixed Footer with Actions */}
                <div className="p-4 px-6 border-t border-slate-100 bg-slate-50 flex items-center justify-end gap-3 shrink-0 rounded-b-3xl">
                  <button 
                    type="button" 
                    onClick={() => setShowCreatePostModal(false)} 
                    className="px-4 py-2.5 bg-white border border-slate-200 hover:bg-slate-100 text-slate-700 font-bold text-xs rounded-xl transition cursor-pointer shadow-2xs"
                  >
                    İptal
                  </button>
                  <button 
                    type="submit" 
                    className="px-5 py-2.5 bg-[#990000] hover:bg-red-800 text-white font-bold text-xs rounded-xl shadow-md transition flex items-center gap-1.5 cursor-pointer active:scale-95"
                  >
                    <Sparkles size={16} /> Paylaş
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* ============================================================== */}
        {/* MODAL 5: INSTAGRAM STORY VIEWER MODAL                          */}
        {/* ============================================================== */}
        {activeStoryModal && (
          <div className="fixed inset-0 z-[10000] bg-slate-900/60 backdrop-blur-md flex items-center justify-center p-4 font-sans animate-fade-in">
            <div className="relative max-w-sm w-full bg-slate-900 rounded-3xl overflow-hidden shadow-2xl border border-white/20 aspect-9/16 flex flex-col justify-between">
              
              {/* Progress bar */}
              <div className="p-3 w-full z-20">
                <div className="w-full h-1 bg-white/30 rounded-full overflow-hidden">
                  <div className="w-full h-full bg-white animate-pulse"></div>
                </div>
                <div className="flex items-center justify-between mt-3 text-white">
                  <div className="flex items-center gap-2">
                    <span className="text-xl">{activeStoryModal.icon}</span>
                    <span className="font-bold text-xs">{activeStoryModal.title}</span>
                  </div>
                  <button onClick={() => setActiveStoryModal(null)} className="p-1 hover:bg-white/20 rounded-full transition cursor-pointer">
                    <X size={18} />
                  </button>
                </div>
              </div>

              {/* Story Image */}
              <div className="absolute inset-0">
                <SafeAvatar src={activeStoryModal.cover} name={activeStoryModal.title} size={600} className="w-full h-full object-cover" />
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-black/40"></div>
              </div>

              {/* Story Bottom Caption */}
              <div className="p-6 relative z-20 text-white">
                <h4 className="text-lg font-black mb-1">{selectedClub.name}</h4>
                <p className="text-xs text-white/80 leading-relaxed">
                  Öne çıkan etkinlik görüntüleri ve kulüp hafızası.
                </p>
              </div>

            </div>
          </div>
        )}

        {/* ============================================================== */}
        {/* MODAL 6: ASSIGN OFFICER ROLE MODAL (PRESIDENT ONLY)            */}
        {/* ============================================================== */}
        {assignRoleModalMember && (
          <div className="fixed inset-0 z-[10000] bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 font-sans animate-fade-in">
            <div className="bg-white rounded-3xl max-w-sm w-full p-6 shadow-2xl relative animate-modal-enter border border-slate-100">
              <h3 className="font-bold text-gray-900 text-base mb-1">Kulüp Yetkisi Ata</h3>
              <p className="text-xs text-slate-600 font-medium mb-4">{assignRoleModalMember.name} öğrencisine atanacak resmî kurul görevini seçiniz:</p>
              
              <select
                value={newAssignedRole}
                onChange={(e) => setNewAssignedRole(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs font-bold text-slate-900 outline-none focus:border-[#990000] focus:bg-white mb-5"
              >
                <option>Mali Sorumlu</option>
                <option>Başkan Yardımcısı</option>
                <option>Genel Sekreter</option>
                <option>Etkinlik Koordinatörü</option>
                <option>Sponsorluk ve Dış İlişkiler</option>
                <option>Sosyal Medya ve Basın Sorumlusu</option>
                <option>Aktif Üye</option>
              </select>

              <div className="flex gap-2 justify-end">
                <button 
                  onClick={() => setAssignRoleModalMember(null)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-xl transition cursor-pointer"
                >
                  İptal
                </button>
                <button 
                  onClick={handleAssignRole}
                  className="px-4 py-2 bg-[#990000] hover:bg-red-800 text-white font-bold text-xs rounded-xl shadow-md transition cursor-pointer active:scale-95"
                >
                  Yetkiyi Kaydet
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ============================================================== */}
        {/* MODAL 7: DIGITAL EVENT TICKET & QR PASS MODAL                  */}
        {/* ============================================================== */}
        {ticketModalEvent && (
          <div className="fixed inset-0 z-[10000] bg-slate-900/70 backdrop-blur-md flex items-center justify-center p-3 sm:p-4 font-sans animate-fade-in">
            <div className="bg-white rounded-3xl w-full max-w-lg shadow-2xl flex flex-col overflow-hidden animate-modal-enter border border-slate-200">
              
              {/* Header */}
              <div className="p-6 bg-gradient-to-r from-red-950 via-[#990000] to-rose-900 text-white flex items-start justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-[10px] font-black uppercase tracking-wider bg-white/20 px-2.5 py-0.5 rounded-full border border-white/20">
                      Resmî Etkinlik Giriş Kartı
                    </span>
                    <span className="text-[10px] font-bold text-amber-300 bg-white/15 px-2 py-0.5 rounded-full border border-white/25">
                      Onaylandı
                    </span>
                  </div>
                  <h3 className="text-xl font-black">{ticketModalEvent.title}</h3>
                  <p className="text-xs text-red-100 font-medium mt-0.5">{selectedClub?.name || 'İESÜ Öğrenci Kulüpleri'}</p>
                </div>
                <button
                  onClick={() => setTicketModalEvent(null)}
                  className="w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white transition cursor-pointer shrink-0"
                  title="Kapat"
                >
                  <X size={18} />
                </button>
              </div>

              {/* Pass Body */}
              <div className="p-6 space-y-5">
                
                {/* Details Grid */}
                <div className="grid grid-cols-2 gap-4 bg-slate-50 p-4 rounded-2xl border border-slate-200/80 text-xs">
                  <div>
                    <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">Katılımcı</span>
                    <strong className="text-slate-900 text-sm font-black">{currentUser?.name || 'Öğrenci'}</strong>
                  </div>
                  <div>
                    <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">Öğrenci No</span>
                    <strong className="text-slate-900 text-sm font-black">{currentUser?.studentNo || '2023010482'}</strong>
                  </div>
                  <div>
                    <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">Tarih & Saat</span>
                    <span className="text-slate-800 font-bold">{ticketModalEvent.date} • {ticketModalEvent.time}</span>
                  </div>
                  <div>
                    <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">Etkinlik Alanı</span>
                    <span className="text-slate-800 font-bold truncate block">{ticketModalEvent.location}</span>
                  </div>
                </div>

                {/* SVG QR CODE */}
                <div className="p-5 bg-white rounded-2xl border-2 border-dashed border-slate-200 text-center shadow-inner">
                  <div className="w-40 h-40 mx-auto">
                    <svg viewBox="0 0 160 160" className="w-full h-full" fill="none">
                      <rect width="160" height="160" fill="#FFFFFF" rx="8" />
                      <rect x="12" y="12" width="40" height="40" rx="4" fill="#0F172A" />
                      <rect x="20" y="20" width="24" height="24" rx="2" fill="#FFFFFF" />
                      <rect x="26" y="26" width="12" height="12" rx="1" fill="#990000" />
                      
                      <rect x="108" y="12" width="40" height="40" rx="4" fill="#0F172A" />
                      <rect x="116" y="20" width="24" height="24" rx="2" fill="#FFFFFF" />
                      <rect x="122" y="26" width="12" height="12" rx="1" fill="#990000" />
                      
                      <rect x="12" y="108" width="40" height="40" rx="4" fill="#0F172A" />
                      <rect x="20" y="116" width="24" height="24" rx="2" fill="#FFFFFF" />
                      <rect x="26" y="122" width="12" height="12" rx="1" fill="#990000" />

                      <rect x="58" y="18" width="6" height="6" fill="#0F172A" />
                      <rect x="70" y="18" width="6" height="6" fill="#0F172A" />
                      <rect x="82" y="18" width="6" height="6" fill="#0F172A" />
                      <rect x="94" y="18" width="6" height="6" fill="#0F172A" />

                      <rect x="58" y="30" width="6" height="6" fill="#0F172A" />
                      <rect x="76" y="30" width="12" height="6" fill="#0F172A" />
                      <rect x="94" y="30" width="6" height="6" fill="#0F172A" />

                      <rect x="18" y="58" width="6" height="6" fill="#0F172A" />
                      <rect x="30" y="58" width="6" height="6" fill="#0F172A" />
                      <rect x="42" y="58" width="6" height="6" fill="#0F172A" />
                      <rect x="58" y="58" width="12" height="12" fill="#990000" />
                      <rect x="76" y="58" width="6" height="6" fill="#0F172A" />
                      <rect x="88" y="58" width="18" height="6" fill="#0F172A" />
                      <rect x="114" y="58" width="6" height="6" fill="#0F172A" />
                      <rect x="126" y="58" width="12" height="6" fill="#0F172A" />

                      <rect x="18" y="70" width="12" height="6" fill="#0F172A" />
                      <rect x="36" y="70" width="6" height="6" fill="#0F172A" />
                      <rect x="76" y="70" width="12" height="6" fill="#0F172A" />
                      <rect x="94" y="70" width="6" height="6" fill="#0F172A" />
                      <rect x="108" y="70" width="18" height="6" fill="#0F172A" />
                      <rect x="132" y="70" width="6" height="6" fill="#0F172A" />

                      <rect x="18" y="82" width="6" height="6" fill="#0F172A" />
                      <rect x="30" y="82" width="18" height="6" fill="#0F172A" />
                      <rect x="58" y="82" width="6" height="6" fill="#0F172A" />
                      <rect x="70" y="82" width="18" height="12" fill="#0F172A" />
                      <rect x="94" y="82" width="12" height="6" fill="#990000" />
                      <rect x="114" y="82" width="6" height="6" fill="#0F172A" />
                      <rect x="126" y="82" width="18" height="6" fill="#0F172A" />

                      <rect x="58" y="100" width="12" height="6" fill="#0F172A" />
                      <rect x="76" y="100" width="6" height="6" fill="#0F172A" />
                      <rect x="88" y="100" width="12" height="6" fill="#0F172A" />
                      <rect x="108" y="100" width="6" height="6" fill="#0F172A" />
                      <rect x="120" y="100" width="18" height="6" fill="#0F172A" />

                      <rect x="58" y="114" width="18" height="6" fill="#0F172A" />
                      <rect x="82" y="114" width="12" height="6" fill="#0F172A" />
                      <rect x="100" y="114" width="18" height="6" fill="#0F172A" />
                      <rect x="126" y="114" width="12" height="6" fill="#0F172A" />

                      <rect x="58" y="126" width="6" height="12" fill="#0F172A" />
                      <rect x="70" y="126" width="18" height="6" fill="#0F172A" />
                      <rect x="94" y="126" width="12" height="12" fill="#0F172A" />
                      <rect x="114" y="126" width="6" height="6" fill="#0F172A" />
                      <rect x="126" y="126" width="18" height="12" fill="#990000" />
                    </svg>
                  </div>
                  <p className="text-[11px] font-mono text-slate-500 mt-2 font-bold tracking-wider">
                    IESU-TKT-{ticketModalEvent.id}-{currentUser?.studentNo || '2026'}
                  </p>
                  <p className="text-[10px] text-slate-400 mt-0.5">Kapıda görevli personel veya turnike tarafından okutunuz.</p>
                </div>

                {/* KGB Transcript Badge */}
                <div className="bg-amber-50 border border-amber-200/80 rounded-2xl p-3 flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2">
                    <Award size={18} className="text-amber-600 shrink-0" />
                    <div>
                      <strong className="text-amber-900 block font-bold">+5 KGB Transkript Katkısı</strong>
                      <span className="text-[11px] text-amber-700">Etkinlik katılımınızla mezuniyet belgenize işlenmiştir.</span>
                    </div>
                  </div>
                  <CheckCircle2 size={18} className="text-emerald-600 shrink-0" />
                </div>
              </div>

              {/* Actions Footer */}
              <div className="p-4 px-6 border-t border-slate-100 bg-slate-50 flex items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() => {
                    toast.success('Bilet PDF formatında hazırlanıyor...');
                  }}
                  className="px-4 py-2.5 bg-white border border-slate-200 hover:bg-slate-100 text-slate-700 font-bold text-xs rounded-xl transition cursor-pointer shadow-2xs flex items-center gap-1.5"
                >
                  <Download size={14} /> PDF Olarak İndir
                </button>
                <button
                  type="button"
                  onClick={() => setTicketModalEvent(null)}
                  className="px-5 py-2.5 bg-[#990000] hover:bg-red-800 text-white font-bold text-xs rounded-xl shadow-md transition cursor-pointer"
                >
                  Tamam
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ============================================================== */}
        {/* MODAL 8: NEW CLUB TASK MODAL (FOR AUTHORIZED OFFICERS)         */}
        {/* ============================================================== */}
        {showTaskModal && (
          <div className="fixed inset-0 z-[10000] bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 font-sans animate-fade-in">
            <div className="bg-white rounded-3xl w-full max-w-lg shadow-2xl flex flex-col overflow-hidden animate-modal-enter border border-slate-100">
              <div className="p-6 pb-4 border-b border-slate-100 flex items-start justify-between gap-4">
                <div>
                  <span className="text-[10px] font-black uppercase tracking-wider text-[#990000] bg-red-50 px-2.5 py-1 rounded-md inline-block mb-1">
                    Kulüp Yönetim Masası
                  </span>
                  <h3 className="text-lg font-black text-gray-900">Yeni Kulüp İçi Görev Ekle</h3>
                  <p className="text-xs text-slate-500 font-medium">Kulüp üyelerinin üstleneceği operasyon veya organizasyon görevi tanımlayın.</p>
                </div>
                <button
                  onClick={() => setShowTaskModal(false)}
                  className="w-9 h-9 rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-500 hover:text-slate-700 transition cursor-pointer shrink-0"
                >
                  <X size={18} />
                </button>
              </div>

              <form onSubmit={handleCreateTask} className="p-6 space-y-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Görev Başlığı *</label>
                  <input
                    type="text"
                    required
                    value={newTaskForm.title}
                    onChange={(e) => setNewTaskForm({ ...newTaskForm, title: e.target.value })}
                    placeholder="Örn: Konuşmacı Ulaşım ve Karşılama Ekibi"
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs font-semibold text-slate-900 outline-none focus:border-[#990000] focus:bg-white"
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Kategori</label>
                    <select
                      value={newTaskForm.category}
                      onChange={(e) => setNewTaskForm({ ...newTaskForm, category: e.target.value })}
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs font-semibold text-slate-900 outline-none focus:border-[#990000] focus:bg-white"
                    >
                      <option>Lojistik & Donanım</option>
                      <option>Medya & Tasarım</option>
                      <option>Halkla İlişkiler</option>
                      <option>Operasyon & Karşılama</option>
                      <option>Sponsorluk & Maliye</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Son Tarih</label>
                    <input
                      type="text"
                      value={newTaskForm.deadline}
                      onChange={(e) => setNewTaskForm({ ...newTaskForm, deadline: e.target.value })}
                      placeholder="Örn: 20 Ekim 2026"
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs font-semibold text-slate-900 outline-none focus:border-[#990000] focus:bg-white"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Açıklama / Yönergeler</label>
                  <textarea
                    rows={2}
                    value={newTaskForm.description}
                    onChange={(e) => setNewTaskForm({ ...newTaskForm, description: e.target.value })}
                    placeholder="Görevle ilgili detaylar ve beklentiler..."
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs font-semibold text-slate-900 outline-none focus:border-[#990000] focus:bg-white resize-none"
                  />
                </div>

                <div className="pt-2 border-t border-slate-100 flex items-center justify-end gap-3">
                  <button
                    type="button"
                    onClick={() => setShowTaskModal(false)}
                    className="px-4 py-2.5 bg-white border border-slate-200 hover:bg-slate-100 text-slate-700 font-bold text-xs rounded-xl transition cursor-pointer shadow-2xs"
                  >
                    İptal
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2.5 bg-[#990000] hover:bg-red-800 text-white font-bold text-xs rounded-xl shadow-md transition flex items-center gap-1.5 cursor-pointer active:scale-95"
                  >
                    <CheckCircle2 size={16} /> Görevi Yayınla
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* FLOATING BOTTOM DOCK */}
        {!isAnyModalOpen && (
          <SubPanelFloatingDock 
            currentUser={currentUser} 
            setView={setView} 
            setSelectedUserId={setSelectedUserId}
            userRole={userRole}
          />
        )}
      </div>
    );
  }

  // ==============================================================
  // RENDER: DISCOVERY & MAIN CLUBS DIRECTORY
  // ==============================================================
  return (
    <div className="min-h-screen bg-slate-50 font-sans pb-28">
      <nav className="bg-white/95 backdrop-blur-md border-b border-slate-200 sticky top-0 z-40 shadow-xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3.5 shrink-0">
            <button 
              onClick={() => setView(backTarget)} 
              className="w-9 h-9 rounded-xl bg-slate-50 hover:bg-red-50 border border-slate-200 hover:border-red-200 flex items-center justify-center text-slate-700 hover:text-[#990000] transition cursor-pointer shadow-2xs group shrink-0"
              title="Geri Dön"
            >
              <ChevronLeft size={18} className="group-hover:-translate-x-0.5 transition-transform" />
            </button>
            <div role="button" tabIndex={0} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.currentTarget.click(); } }} className="flex items-center gap-3 cursor-pointer shrink-0" onClick={() => setView(backTarget)}>
              <Logo className="h-8 w-auto text-[#990000]" />
              <div>
                <h1 className="font-black text-slate-900 text-sm sm:text-base leading-tight">Öğrenci Kulüpleri Portalı</h1>
                <p className="text-[10px] font-bold text-[#990000] uppercase tracking-wider">Öğrenci Dekanlığı & SKS Daire Başkanlığı</p>
              </div>
            </div>
          </div>
          <TopProfileMenu currentUser={currentUser} userRole={userRole} setView={setView} setSelectedUserId={setSelectedUserId} currentView="club_portal" />
        </div>
        <div className="max-w-7xl mx-auto px-6 flex gap-6">
          <button onClick={() => setActiveTab('discover')} className={`pb-4 px-2 font-bold text-sm border-b-2 transition-colors cursor-pointer ${activeTab === 'discover' ? 'border-[#990000] text-[#990000]' : 'border-transparent text-slate-700 font-bold hover:text-[#990000]'}`}>Keşfet</button>
          <button onClick={() => setActiveTab('my_clubs')} className={`pb-4 px-2 font-bold text-sm border-b-2 transition-colors cursor-pointer ${activeTab === 'my_clubs' ? 'border-[#990000] text-[#990000]' : 'border-transparent text-slate-700 font-bold hover:text-[#990000]'}`}>
            Kulüplerim
            {myJoinedClubs.length > 0 && <span className="ml-1.5 bg-red-100 text-[#990000] text-[10px] font-black px-1.5 py-0.5 rounded-full">{myJoinedClubs.length}</span>}
          </button>
          {(isAdmin || isDean) && (
            <button onClick={() => setActiveTab('admin')} className={`pb-4 px-2 font-bold text-sm border-b-2 transition-colors cursor-pointer ${activeTab === 'admin' ? 'border-amber-500 text-amber-600' : 'border-transparent text-slate-700 font-bold hover:text-[#990000]'}`}>
              Dekanlık Onayları
              {applications.filter(a => a.status === 'pending').length > 0 && (
                <span className="ml-1.5 bg-rose-500 text-white text-[10px] font-black px-1.5 py-0.5 rounded-full">{applications.filter(a => a.status === 'pending').length}</span>
              )}
            </button>
          )}
        </div>
      </nav>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {activeTab === 'discover' && (
          <div className="animate-fade-in space-y-6">
            
            {/* PRESTIGE COMMAND HERO BANNER */}
            <div className="bg-gradient-to-br from-slate-900 via-slate-800 to-[#990000] text-white rounded-3xl p-6 sm:p-8 relative overflow-hidden border border-slate-700/60 shadow-xl">
              <div className="absolute -right-20 -bottom-20 w-80 h-80 bg-red-600/20 rounded-full blur-3xl pointer-events-none" />
              <div className="relative z-10 space-y-5">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-[11px] font-bold bg-white/15 backdrop-blur-md px-3 py-1 rounded-full border border-white/20 uppercase tracking-wider flex items-center gap-1.5">
                    <Building2 size={13} className="text-red-200" /> SKS Daire Başkanlığı & Öğrenci Dekanlığı
                  </span>
                  <span className="text-[11px] font-bold bg-amber-400/20 text-amber-200 backdrop-blur-md px-3 py-1 rounded-full border border-amber-300/30 flex items-center gap-1.5">
                    <Award size={13} /> KGB Transkript Katkısı
                  </span>
                </div>

                <div>
                  <h2 className="text-2xl sm:text-3xl lg:text-4xl font-black tracking-tight leading-tight">
                    İESÜ Kulüp & Topluluklar Ekosistemi
                  </h2>
                  <p className="text-xs sm:text-sm text-slate-200/90 mt-2 max-w-3xl leading-relaxed">
                    İstanbul Esenyurt Üniversitesi resmî öğrenci kulüplerini keşfedin, üye olun, etkinliklere bilet alarak QR geçiş kartınızı oluşturun ve mezuniyet transkriptinize Kariyer Gelişim Belgesi (KGB) puanı kazandırın.
                  </p>
                </div>

                {/* 4 Stats & KGB Badges */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2">
                  <div className="bg-white/10 backdrop-blur-md rounded-2xl p-3 border border-white/15">
                    <span className="text-[10px] font-bold text-slate-300 uppercase tracking-wider block">Resmî Kulüp</span>
                    <strong className="text-lg font-black text-white">{clubList.length}+ Kulüp</strong>
                  </div>
                  <div className="bg-white/10 backdrop-blur-md rounded-2xl p-3 border border-white/15">
                    <span className="text-[10px] font-bold text-slate-300 uppercase tracking-wider block">Aktif Öğrenci Üye</span>
                    <strong className="text-lg font-black text-amber-300">3.850+</strong>
                  </div>
                  <div className="bg-white/10 backdrop-blur-md rounded-2xl p-3 border border-white/15">
                    <span className="text-[10px] font-bold text-slate-300 uppercase tracking-wider block">Yıllık Etkinlik</span>
                    <strong className="text-lg font-black text-amber-300">120+</strong>
                  </div>
                  <div className="bg-white/10 backdrop-blur-md rounded-2xl p-3 border border-white/15">
                    <span className="text-[10px] font-bold text-slate-300 uppercase tracking-wider block">KGB Puanı</span>
                    <strong className="text-xs sm:text-sm font-black text-rose-200 block">+15 Üyelik / +5 Bilet</strong>
                  </div>
                </div>
              </div>
            </div>

            {/* SEARCH & ACTION CONTROL BAR */}
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-white p-4 rounded-2xl shadow-sm border border-slate-200">
              <div className="relative flex-1 w-full">
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500" size={20} />
                <input 
                  type="text" 
                  placeholder="Kulüp adı veya anahtar kelime ara..." 
                  className="w-full pl-12 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 font-semibold placeholder:text-slate-400 focus:bg-white focus:ring-2 focus:ring-red-500/20 focus:border-[#990000] outline-none transition" 
                  value={searchQuery} 
                  onChange={(e) => setSearchQuery(e.target.value)} 
                />
              </div>

              <div className="flex items-center gap-3 w-full md:w-auto">
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value)}
                  className="bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-3 text-xs font-bold text-slate-700 outline-none focus:border-[#990000] focus:bg-white cursor-pointer shadow-2xs"
                >
                  <option value="members">Sıralama: En Çok Üyeli</option>
                  <option value="events">Sıralama: En Çok Etkinlik</option>
                  <option value="alphabetical">Sıralama: Alfabetik (A-Z)</option>
                </select>

                <button 
                  onClick={() => setShowCreateModal(true)} 
                  className="px-5 py-3 bg-[#990000] hover:bg-red-800 text-white font-bold text-xs sm:text-sm rounded-xl transition shadow flex items-center justify-center gap-2 cursor-pointer shrink-0 active:scale-95"
                >
                  <Plus size={18} /> Yeni Kulüp Kur (EK-1)
                </button>
              </div>
            </div>

            {/* SMART RELATIONSHIP & CATEGORY PILLS */}
            <div className="space-y-2.5">
              <div className="flex items-center gap-2 overflow-x-auto hide-scrollbar">
                {[
                  { id: 'all', label: `Tüm Kulüpler (${clubList.length})` },
                  { id: 'joined', label: `Üye Olduklarım (${myJoinedClubs.length})` },
                  { id: 'followed', label: `Takip Ettiklerim (${myFollowedClubs.length})` },
                  { id: 'pending', label: `Başvurularım (${myPendingClubs.length})` }
                ].map(rel => {
                  const isRelActive = relationshipFilter === rel.id;
                  return (
                    <button
                      key={rel.id}
                      onClick={() => setRelationshipFilter(rel.id)}
                      className={`px-3.5 py-2 rounded-xl text-xs font-black whitespace-nowrap transition cursor-pointer flex items-center gap-1.5 ${
                        isRelActive
                          ? 'bg-slate-900 text-white shadow-xs'
                          : 'bg-white border border-slate-200 text-slate-700 hover:border-slate-300 hover:bg-slate-50'
                      }`}
                    >
                      <span>{rel.label}</span>
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center gap-2 overflow-x-auto hide-scrollbar pb-1">
                {CLUB_CATEGORIES.map(cat => {
                  const isCatActive = selectedCategory === cat;
                  return (
                    <button
                      key={cat}
                      onClick={() => setSelectedCategory(cat)}
                      className={`px-4 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition cursor-pointer flex items-center gap-1.5 ${
                        isCatActive
                          ? 'bg-[#990000] text-white shadow-xs'
                          : 'bg-white border border-slate-200 text-slate-700 hover:border-slate-300 hover:bg-slate-50'
                      }`}
                    >
                      <span>{cat}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* CLUBS DIRECTORY GRID */}
            {filteredClubs.length === 0 ? (
              <div className="text-center py-20 bg-white rounded-2xl border border-dashed border-slate-200">
                <div className="w-16 h-16 rounded-2xl bg-red-50 text-[#990000] flex items-center justify-center mx-auto mb-3 shadow-2xs">
                  <Building2 size={32} />
                </div>
                <p className="text-slate-700 font-bold">Aramanıza veya seçilen filtreye uygun kulüp bulunamadı.</p>
                <button
                  onClick={() => { setSelectedCategory('Tümü'); setRelationshipFilter('all'); setSearchQuery(''); }}
                  className="mt-3 text-xs text-[#990000] font-bold hover:underline"
                >
                  Filtreleri Temizle
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {filteredClubs.map(club => {
                  const st = getClubMembershipState(club, currentUser, followedClubIds);
                  return (
                    <div 
                      role="button" 
                      tabIndex={0} 
                      onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setSelectedClub(club); } }}  
                      key={club.id} 
                      onClick={() => {
                        setSelectedClub(club);
                      }} 
                      className="bg-white rounded-2xl p-6 border border-slate-200/90 shadow-xs hover:shadow-lg hover:border-red-200 transition-all cursor-pointer group flex flex-col justify-between"
                    >
                      <div>
                        <div className="flex items-start gap-4 mb-4">
                          <div className="w-16 h-16 rounded-2xl border border-slate-200 shadow-sm flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform bg-white overflow-hidden">
                            {club.logo ? <SafeAvatar src={club.logo} name={club.name} size={64} className="w-full h-full object-cover" /> : <div className="w-full h-full bg-slate-100 text-slate-500 flex items-center justify-center"><Building2 size={24} /></div>}
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-1.5 mb-1 flex-wrap">
                              <span className="text-[10px] font-bold text-slate-600 bg-slate-100 px-2 py-0.5 rounded-md uppercase tracking-wider truncate">
                                {club.category || 'Genel'}
                              </span>
                              <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md flex items-center gap-0.5">
                                <CheckCircle2 size={10} /> Resmî
                              </span>
                            </div>
                            <h3 className="font-black text-gray-900 leading-snug group-hover:text-[#990000] transition-colors line-clamp-1">{club.name}</h3>
                          </div>
                        </div>

                        <p className="text-xs text-slate-600 line-clamp-2 mb-3 leading-relaxed font-medium">
                          {club.description || 'Öğrencilerin akademik ve sosyal gelişimlerini desteklemeyi amaçlamaktadır.'}
                        </p>

                        {/* Upcoming active event preview if available */}
                        {(club.events || []).length > 0 && (
                          <div className="mb-3 px-3 py-2 rounded-xl bg-slate-50 border border-slate-200/80 flex items-center justify-between gap-2 text-[11px]">
                            <div className="flex items-center gap-1.5 text-slate-700 font-bold truncate">
                              <Calendar size={12} className="text-[#990000] shrink-0" />
                              <span className="truncate">{club.events[0].title}</span>
                            </div>
                            <span className="text-[10px] font-bold text-slate-500 shrink-0">{club.events[0].date}</span>
                          </div>
                        )}
                      </div>

                      <div>
                        <div className="flex items-center gap-1.5 mb-3 flex-wrap">
                          <span className="text-[10px] font-bold text-amber-800 bg-amber-50 border border-amber-200/60 px-2.5 py-0.5 rounded-full flex items-center gap-1">
                            <Award size={11} className="text-amber-600" /> 🎓 KGB +15 Puan
                          </span>
                          {st.isMember && (
                            <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full flex items-center gap-1">
                              <CheckCircle2 size={10} /> Üyesisin
                            </span>
                          )}
                          {!st.isMember && st.hasPendingApplication && (
                            <span className="text-[10px] font-bold text-amber-700 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded-full flex items-center gap-1">
                              <Clock size={10} /> Başvurun İnceleniyor
                            </span>
                          )}
                          {st.isFollowing && (
                            <span className="text-[10px] font-bold text-blue-700 bg-blue-50 border border-blue-200 px-2 py-0.5 rounded-full flex items-center gap-1">
                              <Bell size={10} /> Takip Ediliyor
                            </span>
                          )}
                        </div>

                        <div className="flex items-center justify-between pt-3.5 border-t border-slate-100 gap-2">
                          <div className="flex items-center gap-2.5 text-xs font-bold text-slate-600">
                            <span className="flex items-center gap-1">
                              <Users size={13} className="text-[#990000]" /> {club.memberCount || club.members?.length || 45} Üye
                            </span>
                            <span className="flex items-center gap-1 text-slate-400">
                              • <Calendar size={12} className="text-slate-500" /> {club.events?.length || 0} Etkinlik
                            </span>
                          </div>

                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                if (toggleFollowClub) toggleFollowClub(club.id);
                                toast.success(
                                  st.isFollowing
                                    ? `${club.name} takibi bırakıldı.`
                                    : `${club.name} takip ediliyor!`
                                );
                              }}
                              className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold transition cursor-pointer border ${
                                st.isFollowing
                                  ? 'bg-slate-100 text-slate-700 border-slate-200 hover:bg-slate-200'
                                  : 'bg-red-50 text-[#990000] border-red-200 hover:bg-red-100'
                              }`}
                            >
                              {st.isFollowing ? 'Takipte ✓' : '+ Takip Et'}
                            </button>
                            <div className="flex items-center gap-0.5 text-xs font-bold text-[#990000] group-hover:translate-x-0.5 transition-transform">
                              <span>İncele</span>
                              <ChevronRight size={15} />
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* MY CLUBS TAB */}
        {activeTab === 'my_clubs' && (
          <div className="animate-fade-in space-y-8">
            {myManagedClubs.length > 0 && (
              <div>
                <div className="flex items-center justify-between mb-4">
                  <h2 className="text-xl font-black text-gray-900">Yönettiğim Kulüpler ({myManagedClubs.length})</h2>
                  <button
                    onClick={() => { if (setView) setView('club_admin'); }}
                    className="px-4 py-2 bg-[#990000] hover:bg-red-800 text-white text-xs font-bold rounded-xl transition cursor-pointer flex items-center gap-1.5"
                  >
                    <ShieldCheck size={14} /> Kulüp Yönetim Paneline Git
                  </button>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {myManagedClubs.map(club => (
                    <div key={club.id} className="bg-white rounded-2xl p-6 border border-red-100 shadow-sm relative overflow-hidden">
                      <div className="absolute top-0 right-0 bg-[#990000] text-white text-[10px] uppercase font-black px-4 py-1.5 rounded-bl-xl shadow-sm">Kulüp Yöneticisi</div>
                      <div className="flex items-center gap-4 mb-5">
                        <SafeAvatar src={club.logo} name={club.name} size={56} className="w-14 h-14 rounded-xl object-cover border border-red-100" />
                        <div>
                          <h3 className="font-black text-lg text-gray-900">{club.name}</h3>
                          <p className="text-xs text-slate-600 font-bold">
                            {(club.memberApplications || []).filter(r => r.status === 'pending').length} Bekleyen Başvuru • {club.memberCount || club.members?.length || 0} Üye
                          </p>
                        </div>
                      </div>
                      <div className="flex gap-3">
                        <button onClick={() => { setSelectedClub(club); if (setSelectedClubId) setSelectedClubId(club.id); }} className="flex-1 py-2.5 bg-red-50 hover:bg-red-100 text-[#990000] font-bold rounded-xl transition-colors text-xs cursor-pointer">Kulüp Sayfasını Aç</button>
                        <button onClick={() => { if (setView) setView('club_admin'); }} className="flex-1 py-2.5 bg-[#990000] hover:bg-red-800 text-white font-bold rounded-xl transition-colors text-xs cursor-pointer">Başkan Panelini Aç</button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div>
              <h2 className="text-xl font-black text-gray-900 mb-4">Üye Olduğum Kulüpler ({myJoinedClubs.length})</h2>
              {myJoinedClubs.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {myJoinedClubs.map(club => (
                    <div role="button" tabIndex={0} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setSelectedClub(club); if (setSelectedClubId) setSelectedClubId(club.id); } }} key={club.id} onClick={() => { setSelectedClub(club); if (setSelectedClubId) setSelectedClubId(club.id); }} className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm hover:shadow-md transition cursor-pointer group flex items-center justify-between">
                      <div className="flex items-center gap-4">
                        <SafeAvatar src={club.logo} name={club.name} size={48} className="w-12 h-12 rounded-xl object-cover border border-slate-200" />
                        <div>
                          <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full inline-block mb-1">Üyesisin</span>
                          <h3 className="font-black text-gray-900 group-hover:text-[#990000] transition-colors text-sm">{club.name}</h3>
                          <p className="text-xs text-slate-600 font-semibold">{club.category || 'Genel'}</p>
                        </div>
                      </div>
                      <ChevronRight size={18} className="text-slate-600 group-hover:text-[#990000]" />
                    </div>
                  ))}
                </div>
              ) : (
                <div className="bg-white p-8 rounded-2xl border border-dashed border-slate-200 text-center">
                  <div className="w-14 h-14 rounded-2xl bg-red-50 text-[#990000] flex items-center justify-center mx-auto mb-3 shadow-2xs">
                    <Users size={28} />
                  </div>
                  <p className="text-slate-700 mb-4 font-bold text-sm">Henüz hiçbir kulübe resmî üye değilsiniz.</p>
                  <button onClick={() => setActiveTab('discover')} className="px-6 py-2.5 bg-[#990000] text-white font-bold text-xs rounded-xl hover:bg-red-800 transition-colors cursor-pointer">Kulüpleri Keşfet</button>
                </div>
              )}
            </div>

            <div>
              <h2 className="text-xl font-black text-gray-900 mb-4">Takip Ettiğim Kulüpler ({myFollowedClubs.length})</h2>
              {myFollowedClubs.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {myFollowedClubs.map(club => (
                    <div key={club.id} onClick={() => { setSelectedClub(club); if (setSelectedClubId) setSelectedClubId(club.id); }} className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm hover:shadow-md transition cursor-pointer group flex items-center justify-between">
                      <div className="flex items-center gap-4 min-w-0">
                        <SafeAvatar src={club.logo} name={club.name} size={48} className="w-12 h-12 rounded-xl object-cover border border-slate-200 shrink-0" />
                        <div className="min-w-0">
                          <span className="text-[10px] font-bold text-blue-700 bg-blue-50 px-2 py-0.5 rounded-full inline-block mb-1">Takip Ediliyor</span>
                          <h3 className="font-black text-gray-900 group-hover:text-[#990000] transition-colors text-sm truncate">{club.name}</h3>
                          <p className="text-xs text-slate-600 font-semibold truncate">{club.category || 'Genel'}</p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          if (toggleFollowClub) toggleFollowClub(club.id);
                          toast.info(`${club.name} takibi bırakıldı.`);
                        }}
                        className="px-2.5 py-1.5 rounded-lg text-[11px] font-bold bg-slate-100 hover:bg-rose-50 text-slate-600 hover:text-rose-700 transition cursor-pointer shrink-0"
                      >
                        Takibi Bırak
                      </button>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="bg-white p-6 rounded-2xl border border-dashed border-slate-200 text-center">
                  <p className="text-slate-600 text-xs font-medium">Takip ettiğiniz kulüplerin duyuru ve etkinlikleri ana akışınızda öncelikli olarak gösterilir.</p>
                </div>
              )}
            </div>
          </div>
        )}

        {/* DEAN APPLICATION APPROVALS */}
        {activeTab === 'admin' && (isAdmin || isDean) && (
          <div className="animate-fade-in space-y-6">
             <div className="bg-white rounded-xl p-6 md:p-8 border border-slate-200 shadow-sm">
               <h2 className="text-xl font-black text-gray-900 mb-6 flex items-center gap-2"><ShieldCheck className="text-amber-500"/> Dekanlık Onay Bekleyenler</h2>
               {(() => {
                 const pendingApps = applications.filter(a => a.status === 'pending' || a.status === 'Beklemede' || !a.status);
                 if (pendingApps.length === 0) {
                   return (
                     <div className="text-center py-12 bg-slate-50 rounded-2xl border border-dashed border-slate-200">
                       <div className="w-14 h-14 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto mb-3 shadow-2xs">
                         <CheckCircle2 size={28} />
                       </div>
                       <p className="text-slate-700 font-medium">Bekleyen başvuru yok!</p>
                     </div>
                   );
                 }
                 return (
                 <div className="space-y-4">
                   {pendingApps.map(app => (
                     <div key={app.id} className="flex flex-col md:flex-row justify-between md:items-center gap-4 p-5 rounded-2xl border border-slate-200 hover:border-slate-300 hover:shadow-sm transition-all bg-white">
                       <div className="flex items-start gap-4">
                         <div className={`w-12 h-12 rounded-xl flex items-center justify-center shrink-0 border ${app.type === 'new_club' ? 'bg-violet-50 text-violet-600 border-violet-100' : 'bg-red-50 text-[#990000] border-red-100'}`}>
                           {app.type === 'new_club' ? <Building2 size={24} /> : <Calendar size={24} />}
                         </div>
                         <div>
                           <div className="flex items-center gap-2 mb-1">
                             <span className={`text-[10px] font-black uppercase px-2 py-0.5 rounded-full ${app.type === 'new_club' ? 'bg-violet-100 text-violet-700' : 'bg-red-100 text-[#990000]'}`}>
                               {app.type === 'new_club' ? 'Yeni Kulüp Kurma (EK-1)' : 'Mekan & Tahsis Talebi'}
                             </span>
                             <span className="text-[11px] font-bold text-slate-600 flex items-center gap-1"><Clock size={12} /> {app.date}</span>
                           </div>
                           <h3 className="font-bold text-gray-900 text-base">{app.name || app.eventName}</h3>
                           <p className="text-xs font-medium text-slate-700 mt-1">
                             {app.applicant ? `Kurucu: ${app.applicant}` : `Kulüp: ${app.club}`} 
                             {app.venue && ` • Salon: ${app.venue}`}
                           </p>
                         </div>
                       </div>
                       <div className="flex items-center gap-2">
                         {app.status === 'pending' || app.status === 'Beklemede' || !app.status ? (
                           <>
                             <button 
                               onClick={() => {
                                 const updated = applications.map(a => a.id === app.id ? { ...a, status: 'approved' } : a);
                                 if (setClubApplications) setClubApplications(updated);
                                 if (app.type === 'new_club') {
                                   const newClub = { 
                                     id: 'CLUB-' + Date.now(), 
                                     name: app.clubName || app.name,
                                     status: 'active',
                                     members: [],
                                     ...app
                                   };
                                   if (setClubs) setClubs(prev => [...(prev || []), newClub]);
                                 }
                                 toast.success('Başvuru onaylandı!');
                               }}
                               className="px-4 py-2 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 border border-emerald-100 font-bold rounded-lg transition-colors text-sm flex items-center gap-1 cursor-pointer"
                             >
                               <CheckCircle2 size={16} /> Onayla
                             </button>
                             <button 
                               onClick={() => {
                                 const updated = applications.map(a => a.id === app.id ? { ...a, status: 'rejected' } : a);
                                 if (setClubApplications) setClubApplications(updated);
                                 toast.error('Başvuru reddedildi.');
                               }}
                               className="px-4 py-2 bg-rose-50 text-rose-700 hover:bg-rose-100 border border-rose-100 font-bold rounded-lg transition-colors text-sm flex items-center gap-1 cursor-pointer"
                             >
                               <XCircle size={16} /> Reddet
                             </button>
                           </>
                         ) : (
                           <span className={`px-4 py-2 rounded-lg font-bold text-sm flex items-center gap-1 border ${app.status === 'approved' ? 'bg-emerald-50 text-emerald-700 border-emerald-100' : 'bg-rose-50 text-rose-700 border-rose-100'}`}>
                             {app.status === 'approved' ? <><CheckCircle2 size={16}/> Onaylandı</> : <><XCircle size={16}/> Reddedildi</>}
                           </span>
                         )}
                       </div>
                     </div>
                   ))}
                 </div>
                 );
               })()}
             </div>
          </div>
        )}
      </div>

      {/* CREATE NEW CLUB MODAL (EK-1) */}
      {showCreateModal && (
        <div className="fixed inset-0 z-[10000] flex items-center justify-center p-3 sm:p-4 bg-slate-900/60 backdrop-blur-sm font-sans animate-fade-in">
          <div className="bg-white rounded-3xl w-full max-w-2xl shadow-2xl flex flex-col max-h-[88vh] overflow-hidden animate-modal-enter border border-slate-100">
            
            {/* Fixed Header */}
            <div className="p-6 pb-4 border-b border-slate-100 flex items-start justify-between gap-4 shrink-0 bg-white">
              <div>
                <span className="text-[10px] font-black uppercase tracking-wider text-[#990000] bg-red-50 px-2.5 py-1 rounded-md inline-block mb-1">
                  EK-1 Resmî Başvuru Formu
                </span>
                <h2 className="text-xl font-black text-gray-900">Yeni Öğrenci Kulübü Kurma</h2>
                <p className="text-xs text-slate-600 font-medium mt-1">Öğrenci Kulüpleri Kuruluş ve İşleyiş Yönergesi başvuru protokolü.</p>
              </div>
              <button 
                onClick={() => setShowCreateModal(false)}
                className="w-9 h-9 rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-500 hover:text-slate-700 transition cursor-pointer shrink-0"
                title="Kapat"
              >
                <X size={18} />
              </button>
            </div>

            {/* Scrollable Form Body */}
            <form onSubmit={(e) => {
              e.preventDefault();
              const newApp = {
                id: 'APP-CLB-' + Date.now().toString(),
                type: 'new_club',
                name: createForm.name,
                applicant: currentUser?.name || 'Kurucu Öğrenci',
                userId: currentUser?.id,
                status: 'pending',
                date: new Date().toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' }),
                purpose: createForm.purpose,
                description: createForm.description,
                category: createForm.category,
                advisorName: createForm.advisor,
                estimatedMembers: 20
              };
              const updatedApps = [newApp, ...(clubApplications || [])];
              if (setClubApplications) setClubApplications(updatedApps);
              if (newApp.id) {
                import('../utils/firebase').then(({ db }) => {
                  import('firebase/firestore').then(({ doc, setDoc, serverTimestamp }) => {
                    setDoc(doc(db, 'club_applications', newApp.id), { ...newApp, createdAt: serverTimestamp() }, { merge: true }).catch(() => {});
                  }).catch(() => {});
                }).catch(() => {});
              }
              setShowCreateModal(false);
              setCreateForm({ name: '', category: 'Bilim ve Teknoloji', description: '', purpose: '', advisor: '' });
              toast.success('EK-1 Kulüp kurma başvurunuz Öğrenci Dekanlığına iletildi!');
            }} className="flex flex-col flex-1 overflow-hidden">
              <div className="p-6 overflow-y-auto space-y-4 custom-scrollbar flex-1">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Kurulacak Kulübün Adı *</label>
                  <input 
                    type="text" 
                    required 
                    value={createForm.name} 
                    onChange={(e) => setCreateForm({ ...createForm, name: e.target.value })}
                    placeholder="Örn: Yazılım ve Siber Güvenlik Kulübü" 
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs font-semibold text-slate-900 placeholder:text-slate-400 outline-none focus:border-[#990000] focus:bg-white"
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Kategori</label>
                    <select 
                      value={createForm.category} 
                      onChange={(e) => setCreateForm({ ...createForm, category: e.target.value })}
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs font-semibold text-slate-900 outline-none focus:border-[#990000] focus:bg-white"
                    >
                      <option>Bilim ve Teknoloji</option>
                      <option>Kültür ve Sanat</option>
                      <option>Spor</option>
                      <option>Mesleki Gelişim</option>
                      <option>Sosyal Sorumluluk</option>
                      <option>Girişimcilik ve İnovasyon</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Önerilen Akademik Danışman</label>
                    <input 
                      type="text" 
                      value={createForm.advisor} 
                      onChange={(e) => setCreateForm({ ...createForm, advisor: e.target.value })}
                      placeholder="Örn: Dr. Öğr. Üyesi Ahmet Yılmaz" 
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs font-semibold text-slate-900 placeholder:text-slate-400 outline-none focus:border-[#990000] focus:bg-white"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Kulübün Amacı ve Misyonu *</label>
                  <textarea 
                    required 
                    rows={3}
                    value={createForm.purpose} 
                    onChange={(e) => setCreateForm({ ...createForm, purpose: e.target.value })}
                    placeholder="Kulübün üniversitemize ve öğrencilere sağlayacağı vizyonu açıklayınız..." 
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs font-semibold text-slate-900 placeholder:text-slate-400 outline-none focus:border-[#990000] focus:bg-white resize-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Kısa Tanıtım Açıklaması *</label>
                  <textarea 
                    required 
                    rows={2}
                    value={createForm.description} 
                    onChange={(e) => setCreateForm({ ...createForm, description: e.target.value })}
                    placeholder="Kulüp rehberinde öğrencilerin göreceği özet tanıtım metni..." 
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs font-semibold text-slate-900 placeholder:text-slate-400 outline-none focus:border-[#990000] focus:bg-white resize-none"
                  />
                </div>
              </div>

              {/* Fixed Footer with Actions */}
              <div className="p-4 px-6 border-t border-slate-100 bg-slate-50 flex items-center justify-end gap-3 shrink-0 rounded-b-3xl">
                <button 
                  type="button" 
                  onClick={() => setShowCreateModal(false)} 
                  className="px-4 py-2.5 bg-white border border-slate-200 hover:bg-slate-100 text-slate-700 font-bold text-xs rounded-xl transition cursor-pointer shadow-2xs"
                >
                  İptal
                </button>
                <button 
                  type="submit" 
                  className="px-5 py-2.5 bg-[#990000] hover:bg-red-800 text-white font-bold text-xs rounded-xl shadow-md transition flex items-center gap-1.5 cursor-pointer active:scale-95"
                >
                  <CheckCircle2 size={16} /> Başvuruyu İlet (EK-1)
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* FLOATING BOTTOM DOCK */}
      {!isAnyModalOpen && (
        <SubPanelFloatingDock 
          currentUser={currentUser} 
          setView={setView} 
          setSelectedUserId={setSelectedUserId}
          userRole={userRole}
        />
      )}
    </div>
  );
}
