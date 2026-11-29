import React, { Suspense, lazy, useCallback, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { HiveProvider } from './HiveContext';
import useAlumniStore from './store/useAlumniStore';
import useAppStore from '../../store/useAppStore';

const PORTAL_ROUTES = new Set([
  'student', 'alumni', 'company', 'staff', 'personel', 'personel_portali', 'admin', 'admin_cms', 
  'yonetim_konsolu', 'admin_console', 'audit_logs', 'login', 'register', 
  'landing', 'forgot_password'
]);

const FORBIDDEN_ALUMNI_VIEWS = new Set([
  'company_ats', 'create_job', 'job_creator', 'post_job', 'protocols',
  'company_events', 'company_projects', 'company_talent', 'sgk_export', 'komisyon'
]);

// Lazy-loaded feed and subviews
const AlumniFeed = lazy(() => import('../../components/AlumniFeed'));
const AlumniInformationSystem = lazy(() => import('../../components/AlumniInformationSystem'));
const AlumniCardWallet = lazy(() => import('../../components/AlumniCardWallet'));
const AlumniAssocPortal = lazy(() => import('../../components/AlumniAssocPortal'));
const BirlikAgiPortal = lazy(() => import('../../components/BirlikAgiPortal'));
const AlumniDAO = lazy(() => import('../../components/AlumniDAO'));
const GlobalAlumniMap = lazy(() => import('../../components/GlobalAlumniMap'));
const AICVBuilder = lazy(() => import('../../components/AICVBuilder'));
const JobsAndInternships = lazy(() => import('../../components/JobsAndInternships'));
const ApplicationsPanel = lazy(() => import('../../components/ApplicationsPanel'));
const UserProfile = lazy(() => import('../../components/UserProfile'));
const PublicUserProfile = lazy(() => import('../../components/PublicUserProfile'));
const ProfileUpdate = lazy(() => import('../../components/ProfileUpdate'));
const ExploreFeed = lazy(() => import('../../components/ExploreFeed'));
const CareerNetwork = lazy(() => import('../../components/CareerNetwork'));
const GroupsPanel = lazy(() => import('../../components/GroupsPanel'));
const GroupProfile = lazy(() => import('../../components/GroupProfile'));
const NotificationsPanel = lazy(() => import('../../components/NotificationsPanel'));
const CalendarView = lazy(() => import('../../components/CalendarView'));
const MessagingInterface = lazy(() => import('../../components/MessagingInterface'));
const LiveRoomsPanel = lazy(() => import('../../components/LiveRoomsPanel'));
const MentorBooking = lazy(() => import('../../components/MentorBooking'));
const VirtualCareerFair = lazy(() => import('../../components/VirtualCareerFair'));
// AlumniEndowmentFund kaldırıldı (2026-10-25): 2860 Sayılı Yardım Toplama Kanunu gereği
// gerçek ödeme altyapısı ve Valilik izni hazırlanana kadar askıya alındı.
// Tekrar aktive etmek için: AlumniEndowmentFund lazy import'unu geri ekle + case 'endowment' rotasını restore et.
const IesuWallet = lazy(() => import('../../components/IesuWallet'));
const CampusMap = lazy(() => import('../../components/CampusMap'));
const ContactPage = lazy(() => import('../../components/ContactPage'));
const AboutUsPage = lazy(() => import('../../components/AboutUsPage'));
const ServicesPage = lazy(() => import('../../components/ServicesPage'));
const NewsEvents = lazy(() => import('../../components/NewsEvents'));
const EventsPage = lazy(() => import('../../components/EventsPage'));
const DynamicContentPage = lazy(() => import('../../components/DynamicContentPage'));

/**
 * Alumni Hive Root Component.
 * Owns internal navigation and theming for the alumni portal.
 * Accepts only currentUser as prop from App.jsx.
 */
export default function AlumniHive({ currentUser, setView }) {
  const storeCurrentUser = useAppStore((state) => state.currentUser);
  const effectiveCurrentUser = currentUser || storeCurrentUser;
  const navigate = useNavigate();
  const location = useLocation();
  const pathView = location?.pathname?.split('/').filter(Boolean).pop() || '';
  const activeView = useAlumniStore((state) => state.activeView);
  const previousView = useAlumniStore((state) => state.previousView);
  const setActiveView = useAlumniStore((state) => state.setActiveView);

  const selectedUserId = useAppStore((state) => state.selectedUserId);
  const setSelectedUserId = useAppStore((state) => state.setSelectedUserId);
  const setSelectedGroupId = useAppStore((state) => state.setSelectedGroupId);
  const posts = useAppStore((state) => state.posts);
  const groups = useAppStore((state) => state.groups) || [];
  const selectedGroupId = useAppStore((state) => state.selectedGroupId);

  const handleSetView = useCallback((v) => {
    if (typeof v === 'string') {
      const clean = v.replace(/^\//, '');
      if (PORTAL_ROUTES.has(clean) && clean !== 'alumni') {
        const store = useAppStore.getState();
        const isUserAdmin = effectiveCurrentUser?.role === 'admin' || store.userRole === 'admin';
        const isUserStaff = !isUserAdmin && (effectiveCurrentUser?.role === 'staff' || store.userRole === 'staff');
        if ((clean === 'company' || clean === 'student') && (isUserAdmin || isUserStaff)) {
          store.setActivePortalBranch?.(clean);
        } else if (['staff', 'personel', 'personel_portali'].includes(clean) && (isUserAdmin || isUserStaff)) {
          store.setActivePortalBranch?.('staff');
        } else if ((clean === 'admin' || clean === 'admin_cms' || clean === 'yonetim_konsolu') && (isUserAdmin || isUserStaff)) {
          store.setActivePortalBranch?.(isUserAdmin ? 'admin' : 'staff');
        } else if (clean === 'login' || clean === 'register' || clean === 'landing' || clean === 'forgot_password') {
          // allow public auth routes
        } else if (!isUserAdmin && !isUserStaff) {
          return;
        }
        setActiveView('feed');
        if (setView) setView(clean);
        else navigate(clean === 'landing' ? '/' : '/' + clean);
        return;
      }
      if (FORBIDDEN_ALUMNI_VIEWS.has(clean)) {
        window.toast?.info?.('Bu modül yalnızca Firma veya Kariyer Geliştirme Koordinatörlüğü portalından açılabilir.');
        setActiveView('feed');
        navigate('/alumni');
        return;
      }
      const target = (clean === 'alumni' || clean === '' || clean === 'feed') ? 'feed' : clean;
      if (target === 'user_profile') {
        const selfId = effectiveCurrentUser?.id || effectiveCurrentUser?.uid || 'self';
        setSelectedUserId(selfId);
        useAppStore.getState().setSelectedUserId?.(selfId);
      }
      setActiveView(target);
      if (target === 'feed') {
        navigate('/alumni');
      } else {
        navigate('/' + target);
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    setActiveView(v);
  }, [setView, navigate, setActiveView, effectiveCurrentUser, setSelectedUserId]);

  useEffect(() => {
    if (FORBIDDEN_ALUMNI_VIEWS.has(pathView)) {
      setActiveView('feed');
      navigate('/alumni', { replace: true });
    } else if (pathView && pathView !== 'alumni' && pathView !== 'feed') {
      setActiveView(pathView);
    } else if (pathView === 'alumni' || pathView === 'feed') {
      setActiveView('feed');
    }
  }, [pathView, setActiveView, navigate]);

  const currentView = (pathView && pathView !== 'alumni' && pathView !== 'feed' && !FORBIDDEN_ALUMNI_VIEWS.has(pathView)) ? pathView : (FORBIDDEN_ALUMNI_VIEWS.has(activeView) ? 'feed' : (activeView || 'feed'));

  const renderActiveView = () => {
    switch (currentView) {
      case 'mbs':
        return <AlumniInformationSystem setView={handleSetView} currentUser={effectiveCurrentUser} userRole="alumni" previousView="alumni" setSelectedUserId={setSelectedUserId} />;
      case 'alumni_card':
        return <AlumniCardWallet setView={handleSetView} currentUser={effectiveCurrentUser} userRole="alumni" previousView="alumni" setSelectedUserId={setSelectedUserId} />;
      case 'alumni_assoc_portal':
        return <AlumniAssocPortal setView={handleSetView} currentUser={effectiveCurrentUser} userRole="alumni" setSelectedUserId={setSelectedUserId} academicRole="alumni" />;
      case 'mezun_dernek':
      case 'birlik_agi':
        return <BirlikAgiPortal setView={handleSetView} currentUser={effectiveCurrentUser} userRole="alumni" setSelectedUserId={setSelectedUserId} setSelectedGroupId={setSelectedGroupId} academicRole="alumni" />;
      case 'alumni_dao':
        return <AlumniDAO setView={handleSetView} currentUser={effectiveCurrentUser} userRole="alumni" />;
      case 'global_map':
        return <GlobalAlumniMap setView={handleSetView} currentUser={effectiveCurrentUser} userRole="alumni" setSelectedUserId={setSelectedUserId} previousView={previousView} />;
      case 'jobs':
        return <JobsAndInternships setView={handleSetView} previousView={previousView || 'alumni'} currentUser={effectiveCurrentUser} userRole="alumni" setSelectedUserId={setSelectedUserId} />;
      case 'applications':
        return <ApplicationsPanel setView={handleSetView} currentUser={effectiveCurrentUser} userRole="alumni" setSelectedUserId={setSelectedUserId} previousView="alumni" />;
      case 'user_profile': {
        const ownId = effectiveCurrentUser?.role === 'admin'
          ? 'admin_1513'
          : (effectiveCurrentUser?.id || effectiveCurrentUser?.uid || 'self');
        return <UserProfile userId={ownId} viewerHive="alumni" setView={handleSetView} previousView={previousView || 'alumni'} currentUser={effectiveCurrentUser} setSelectedUserId={setSelectedUserId} />;
      }
      case 'public_profile':
        return <PublicUserProfile userId={selectedUserId} viewerHive="alumni" setView={handleSetView} previousView={previousView || 'alumni'} currentUser={effectiveCurrentUser} setSelectedUserId={setSelectedUserId} />;
      case 'profile_update':
        return <ProfileUpdate setView={handleSetView} currentUser={effectiveCurrentUser} userRole="alumni" previousView="alumni" setSelectedUserId={setSelectedUserId} />;
      case 'cvbuilder':
        return <AICVBuilder setView={handleSetView} currentUser={effectiveCurrentUser} userRole="alumni" previousView="alumni" setSelectedUserId={setSelectedUserId} />;
      case 'explore':
        return (
          <AlumniFeed
            initialTab="search"
            setView={handleSetView}
            setSelectedUserId={setSelectedUserId}
            currentUser={effectiveCurrentUser}
            userRole={effectiveCurrentUser?.role === 'admin' ? 'admin' : effectiveCurrentUser?.role === 'staff' ? 'staff' : 'alumni'}
            academicRole={effectiveCurrentUser?.role === 'admin' ? 'super_admin' : effectiveCurrentUser?.role === 'staff' ? 'staff' : 'alumni'}
            setSelectedGroupId={setSelectedGroupId}
          />
        );
      case 'network':
      case 'career_network':
        return <CareerNetwork setView={handleSetView} currentUser={effectiveCurrentUser} userRole="alumni" previousView={previousView || 'alumni'} setSelectedUserId={setSelectedUserId} academicStaff={useAppStore.getState().academicStaff || []} companies={useAppStore.getState().companies || []} />;
      case 'groups':
        return <GroupsPanel setView={handleSetView} currentUser={effectiveCurrentUser} userRole="alumni" setSelectedUserId={setSelectedUserId} />;
      case 'group_profile': {
        const groupData = groups.find(g => g.id === selectedGroupId) || {};
        return <GroupProfile 
          setView={handleSetView} 
          currentUser={effectiveCurrentUser} 
          userRole="alumni" 
          setSelectedUserId={setSelectedUserId}
          groupData={groupData}
          groupId={selectedGroupId}
        />;
      }
      case 'notifications':
        return <NotificationsPanel setView={handleSetView} currentUser={effectiveCurrentUser} userRole="alumni" previousView="alumni" setSelectedUserId={setSelectedUserId} />;
      case 'calendar':
        return <CalendarView setView={handleSetView} currentUser={effectiveCurrentUser} userRole="alumni" previousView="alumni" setSelectedUserId={setSelectedUserId} />;
      case 'messaging':
        return <MessagingInterface setView={handleSetView} currentUser={effectiveCurrentUser} userRole="alumni" previousView="alumni" setSelectedUserId={setSelectedUserId} selectedGroupId={useAppStore.getState().selectedGroupId} setSelectedGroupId={setSelectedGroupId} />;
      case 'live_rooms':
        return <LiveRoomsPanel setView={handleSetView} currentUser={effectiveCurrentUser} userRole="alumni" previousView="alumni" setSelectedUserId={setSelectedUserId} />;
      case 'mentor_booking':
        return <MentorBooking setView={handleSetView} currentUser={effectiveCurrentUser} userRole="alumni" previousView="alumni" setSelectedUserId={setSelectedUserId} />;
      // case 'endowment' | 'burs_fonu' | 'alumni_endowment': Bağış modülü askıya alındı.
      // Yeniden etkinleştirme: Valilik izni + iyzico/PayTR + Firestore backend hazırlandıktan sonra.
      case 'virtual_fair':
        return <VirtualCareerFair setView={handleSetView} currentUser={effectiveCurrentUser} userRole="alumni" previousView="alumni" setSelectedUserId={setSelectedUserId} />;
      case 'wallet':
        return <IesuWallet setView={handleSetView} currentUser={effectiveCurrentUser} userRole="alumni" previousView="alumni" setSelectedUserId={setSelectedUserId} />;
      case 'campus_map':
        return <CampusMap setView={handleSetView} currentUser={effectiveCurrentUser} userRole="alumni" previousView="alumni" setSelectedUserId={setSelectedUserId} />;
      case 'news':
      case 'haberler':
      case 'duyurular':
        return <NewsEvents setView={handleSetView} currentUser={effectiveCurrentUser} userRole="alumni" previousView="alumni" setSelectedUserId={setSelectedUserId} />;
      case 'events':
      case 'events_list':
      case 'etkinlikler':
        return <EventsPage setView={handleSetView} currentUser={effectiveCurrentUser} userRole="alumni" previousView="alumni" setSelectedUserId={setSelectedUserId} />;
      case 'contact':
      case 'contact_us':
        return <ContactPage setView={handleSetView} currentUser={effectiveCurrentUser} userRole="alumni" previousView="alumni" setSelectedUserId={setSelectedUserId} />;
      case 'about_us':
        return <AboutUsPage setView={handleSetView} currentUser={effectiveCurrentUser} userRole="alumni" previousView="alumni" setSelectedUserId={setSelectedUserId} />;
      case 'services':
        return <ServicesPage setView={handleSetView} currentUser={effectiveCurrentUser} userRole="alumni" previousView="alumni" setSelectedUserId={setSelectedUserId} />;
            case 'gizlilik':
      case 'kvkk':
      case 'kullanim':
      case 'cerez':
      case 'aydinlatma-metni':
      case 'aydinlatma':
      case 'cerez-politikasi':
      case 'cerez-politikası': {
        const legalId = (
          currentView === 'aydinlatma-metni' || currentView === 'aydinlatma' ? 'kvkk' :
          currentView === 'cerez-politikasi' || currentView === 'cerez-politikası' ? 'cerez' :
          currentView
        );
        return <DynamicContentPage contentId={legalId} setView={handleSetView} previousView="alumni" currentUser={effectiveCurrentUser} userRole="alumni" setSelectedUserId={setSelectedUserId} />;
      }
      default:
        if (typeof currentView === 'string' && currentView.startsWith('inner_page_')) {
          return <DynamicContentPage contentId={currentView.replace('inner_page_', '')} setView={handleSetView} previousView="alumni" currentUser={effectiveCurrentUser} userRole="alumni" setSelectedUserId={setSelectedUserId} />;
        }
        return (
          <AlumniFeed
            setView={handleSetView}
            setSelectedUserId={setSelectedUserId}
            currentUser={effectiveCurrentUser}
            userRole={effectiveCurrentUser?.role === 'admin' ? 'admin' : effectiveCurrentUser?.role === 'staff' ? 'staff' : 'alumni'}
            academicRole={effectiveCurrentUser?.role === 'admin' ? 'super_admin' : effectiveCurrentUser?.role === 'staff' ? 'staff' : 'alumni'}
            setSelectedGroupId={setSelectedGroupId}
          />
        );
    }
  };

  return (
    <HiveProvider>
      <Suspense fallback={<div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-[#0b1120]"><div className="w-10 h-10 border-4 border-[#059669] border-t-transparent rounded-full animate-spin" /></div>}>
        {renderActiveView()}
      </Suspense>
    </HiveProvider>
  );
}
