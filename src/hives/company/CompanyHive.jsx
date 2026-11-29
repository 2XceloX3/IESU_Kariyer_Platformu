import React, { Suspense, lazy, useCallback, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { HiveProvider } from './HiveContext';
import useCompanyStore from './store/useCompanyStore';
import useAppStore from '../../store/useAppStore';

const PORTAL_ROUTES = new Set([
  'student', 'alumni', 'company', 'staff', 'personel', 'personel_portali', 'admin', 'admin_cms', 
  'yonetim_konsolu', 'admin_console', 'audit_logs', 'login', 'register', 
  'landing', 'forgot_password'
]);

// Lazy-loaded feed and subviews
const CompanyFeed = lazy(() => import('../../components/CompanyFeed'));
const ExploreFeed = lazy(() => import('../../components/ExploreFeed'));
const CompanyATSBoard = lazy(() => import('../../components/CompanyATSBoard'));
const JobCreator = lazy(() => import('../../components/JobCreator'));
const JobsAndInternships = lazy(() => import('../../components/JobsAndInternships'));
const UserProfile = lazy(() => import('../../components/UserProfile'));
const PublicUserProfile = lazy(() => import('../../components/PublicUserProfile'));
const ProfileUpdate = lazy(() => import('../../components/ProfileUpdate'));
const ApplicationsPanel = lazy(() => import('../../components/ApplicationsPanel'));
const VirtualCareerFair = lazy(() => import('../../components/VirtualCareerFair'));
const NotificationsPanel = lazy(() => import('../../components/NotificationsPanel'));
const CalendarView = lazy(() => import('../../components/CalendarView'));
const MessagingInterface = lazy(() => import('../../components/MessagingInterface'));
const CareerNetwork = lazy(() => import('../../components/CareerNetwork'));
const GroupsPanel = lazy(() => import('../../components/GroupsPanel'));
const GroupProfile = lazy(() => import('../../components/GroupProfile'));
const ContactPage = lazy(() => import('../../components/ContactPage'));
const AboutUsPage = lazy(() => import('../../components/AboutUsPage'));
const ServicesPage = lazy(() => import('../../components/ServicesPage'));
const NewsEvents = lazy(() => import('../../components/NewsEvents'));
const EventsPage = lazy(() => import('../../components/EventsPage'));
const DynamicContentPage = lazy(() => import('../../components/DynamicContentPage'));

/**
 * Company Hive Root Component.
 * Owns internal navigation and theming for the company/employer portal.
 * Accepts currentUser and setView as props from App.jsx.
 */
export default function CompanyHive({ currentUser, setView }) {
  const storeCurrentUser = useAppStore((state) => state.currentUser);
  const effectiveCurrentUser = currentUser || storeCurrentUser;
  const navigate = useNavigate();
  const location = useLocation();
  const pathView = location?.pathname?.split('/').filter(Boolean).pop() || '';
  const activeView = useCompanyStore((state) => state.activeView);
  const previousView = useCompanyStore((state) => state.previousView);
  const setActiveView = useCompanyStore((state) => state.setActiveView);

  const selectedUserId = useAppStore((state) => state.selectedUserId);
  const setSelectedUserId = useAppStore((state) => state.setSelectedUserId);
  const setSelectedGroupId = useAppStore((state) => state.setSelectedGroupId);
  const posts = useAppStore((state) => state.posts);
  const groups = useAppStore((state) => state.groups) || [];
  const selectedGroupId = useAppStore((state) => state.selectedGroupId);

  const handleSetView = useCallback((v) => {
    if (typeof v === 'string') {
      const clean = v.replace(/^\//, '');
      if (PORTAL_ROUTES.has(clean) && clean !== 'company') {
        const store = useAppStore.getState();
        const isUserAdmin = effectiveCurrentUser?.role === 'admin' || store.userRole === 'admin';
        const isUserStaff = !isUserAdmin && (effectiveCurrentUser?.role === 'staff' || store.userRole === 'staff');
        if ((clean === 'alumni' || clean === 'student') && (isUserAdmin || isUserStaff)) {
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
      const target = (clean === 'company' || clean === '' || clean === 'feed') ? 'feed' : clean;
      if (target === 'user_profile') {
        const currentSelected = useAppStore.getState().selectedUserId;
        if (!currentSelected) {
          const selfId = effectiveCurrentUser?.id || effectiveCurrentUser?.uid || 'self';
          setSelectedUserId(selfId);
          useAppStore.getState().setSelectedUserId?.(selfId);
        }
      }
      setActiveView(target);
      if (target === 'feed') {
        navigate('/company');
      } else {
        navigate('/' + target);
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    setActiveView(v);
  }, [setView, navigate, setActiveView, effectiveCurrentUser, setSelectedUserId]);

  useEffect(() => {
    if (pathView && pathView !== 'company' && pathView !== 'feed') {
      setActiveView(pathView);
    } else if (pathView === 'company' || pathView === 'feed') {
      setActiveView('feed');
    }
  }, [pathView, setActiveView]);

  const currentView = (pathView && pathView !== 'company' && pathView !== 'feed') ? pathView : (activeView || 'feed');

  const renderActiveView = () => {
    switch (currentView) {
      case 'explore':
        return (
          <CompanyFeed
            initialTab="search"
            setView={handleSetView}
            setSelectedUserId={setSelectedUserId}
            currentUser={effectiveCurrentUser}
            userRole={effectiveCurrentUser?.role === 'admin' ? 'admin' : effectiveCurrentUser?.role === 'staff' ? 'staff' : 'company'}
            academicRole={effectiveCurrentUser?.role === 'admin' ? 'super_admin' : effectiveCurrentUser?.role === 'staff' ? 'staff' : 'company'}
          />
        );
      case 'protocols':
      case 'campus_events':
      case 'industry_projects':
      case 'talent_showcase':
      case 'surveys':
        return (
          <CompanyFeed
            initialTab={currentView}
            setView={handleSetView}
            setSelectedUserId={setSelectedUserId}
            currentUser={effectiveCurrentUser}
            userRole={effectiveCurrentUser?.role === 'admin' ? 'admin' : effectiveCurrentUser?.role === 'staff' ? 'staff' : 'company'}
            academicRole={effectiveCurrentUser?.role === 'admin' ? 'super_admin' : effectiveCurrentUser?.role === 'staff' ? 'staff' : 'company'}
            setSelectedGroupId={setSelectedGroupId}
          />
        );
      case 'ats':
      case 'company_ats':
      case 'cvbuilder':
        return <CompanyATSBoard setView={handleSetView} currentUser={effectiveCurrentUser} userRole="company" previousView="company" />;
      case 'post-job':
      case 'post_job':
      case 'create_job':
      case 'job_creator':
        return <JobCreator setView={handleSetView} currentUser={effectiveCurrentUser} userRole="company" previousView="company" />;
      case 'jobs':
        return <JobsAndInternships setView={handleSetView} previousView={previousView || 'company'} currentUser={effectiveCurrentUser} userRole="company" />;
      case 'profile':
      case 'user_profile': {
        const ownId = effectiveCurrentUser?.role === 'admin'
          ? 'admin_1513'
          : (effectiveCurrentUser?.id || effectiveCurrentUser?.uid || 'self');
        const targetId = selectedUserId || ownId;
        if (targetId && targetId !== ownId && targetId !== 'self') {
          return <PublicUserProfile userId={targetId} viewerHive="company" setView={handleSetView} previousView={previousView || 'company'} currentUser={effectiveCurrentUser} setSelectedUserId={setSelectedUserId} />;
        }
        return <UserProfile userId={ownId} viewerHive="company" setView={handleSetView} previousView={previousView || 'company'} currentUser={effectiveCurrentUser} setSelectedUserId={setSelectedUserId} />;
      }
      case 'public_profile':
        return <PublicUserProfile userId={selectedUserId} viewerHive="company" setView={handleSetView} previousView={previousView || 'company'} currentUser={effectiveCurrentUser} setSelectedUserId={setSelectedUserId} />;
      case 'profile_update':
        return <ProfileUpdate setView={handleSetView} currentUser={effectiveCurrentUser} userRole="company" />;
      case 'applications':
        return <ApplicationsPanel setView={handleSetView} currentUser={effectiveCurrentUser} />;
      case 'fair':
      case 'virtual_fair':
        return <VirtualCareerFair setView={handleSetView} currentUser={effectiveCurrentUser} userRole="company" />;
      case 'notifications':
        return <NotificationsPanel setView={handleSetView} currentUser={effectiveCurrentUser} userRole="company" previousView="company" setSelectedUserId={setSelectedUserId} />;
      case 'calendar':
        return <CalendarView setView={handleSetView} currentUser={effectiveCurrentUser} userRole="company" previousView="company" setSelectedUserId={setSelectedUserId} />;
      case 'messaging':
        return <MessagingInterface setView={handleSetView} currentUser={effectiveCurrentUser} userRole="company" previousView="company" setSelectedUserId={setSelectedUserId} />;
      case 'network':
      case 'career_network':
        return <CareerNetwork setView={handleSetView} currentUser={effectiveCurrentUser} userRole="company" previousView={previousView || 'company'} setSelectedUserId={setSelectedUserId} academicStaff={useAppStore.getState().academicStaff || []} companies={useAppStore.getState().companies || []} />;
      case 'groups':
        return <GroupsPanel setView={handleSetView} currentUser={effectiveCurrentUser} userRole="company" />;
      case 'group_profile': {
        const groupData = groups.find(g => g.id === selectedGroupId) || {};
        return <GroupProfile 
          setView={handleSetView} 
          currentUser={effectiveCurrentUser} 
          userRole="company" 
          setSelectedUserId={setSelectedUserId}
          groupData={groupData}
          groupId={selectedGroupId}
        />;
      }
      case 'news':
      case 'haberler':
      case 'duyurular':
        return <NewsEvents setView={handleSetView} currentUser={effectiveCurrentUser} userRole="company" />;
      case 'events':
      case 'events_list':
      case 'etkinlikler':
        return <EventsPage setView={handleSetView} currentUser={effectiveCurrentUser} userRole="company" />;
      case 'contact':
      case 'contact_us':
        return <ContactPage setView={handleSetView} currentUser={effectiveCurrentUser} userRole="company" />;
      case 'about_us':
        return <AboutUsPage setView={handleSetView} currentUser={effectiveCurrentUser} userRole="company" />;
      case 'services':
        return <ServicesPage setView={handleSetView} currentUser={effectiveCurrentUser} userRole="company" />;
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
        return <DynamicContentPage contentId={legalId} setView={handleSetView} previousView="company" />;
      }
      default:
        if (typeof currentView === 'string' && currentView.startsWith('inner_page_')) {
          return <DynamicContentPage contentId={currentView.replace('inner_page_', '')} setView={handleSetView} previousView="company" />;
        }
        return (
          <CompanyFeed
            setView={handleSetView}
            setSelectedUserId={setSelectedUserId}
            currentUser={effectiveCurrentUser}
            userRole={effectiveCurrentUser?.role === 'admin' ? 'admin' : effectiveCurrentUser?.role === 'staff' ? 'staff' : 'company'}
            academicRole={effectiveCurrentUser?.role === 'admin' ? 'super_admin' : effectiveCurrentUser?.role === 'staff' ? 'staff' : 'company'}
            setSelectedGroupId={setSelectedGroupId}
          />
        );
    }
  };

  return (
    <HiveProvider>
      <Suspense fallback={<div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-[#0b1120]"><div className="w-10 h-10 border-4 border-[#0A2342] dark:border-blue-400 border-t-transparent rounded-full animate-spin" /></div>}>
        {renderActiveView()}
      </Suspense>
    </HiveProvider>
  );
}
