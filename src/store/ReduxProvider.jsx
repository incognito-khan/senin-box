'use client';

import { Provider } from 'react-redux';
import { PersistGate } from 'redux-persist/integration/react';
import { store, persistor } from '@/store';
import { useEffect } from 'react';
import { useAppDispatch, useAppSelector } from '@/store/hooks';
import { initializeAuth, fetchUserProfile } from '@/store/slices/authSlice';
import { fetchAllData, clearFilesData, fetchFolders } from '@/store/slices/filesSlice';
import { fetchOrganizations } from '@/store/slices/organizationSlice';

import { usePathname } from 'next/navigation';

function ReduxInitializer({ children }) {
  const dispatch = useAppDispatch();
  const pathname = usePathname();
  const isAuthenticated = useAppSelector((state) => state.auth.isAuthenticated);

  // Initialize auth on mount and fetch organizations if needed
  useEffect(() => {
    dispatch(initializeAuth());
  }, [dispatch]);

  // Fetch organizations only when authenticated and on relevant pages
  // or if they are not already loaded (for sidebar)
  useEffect(() => {
    if (isAuthenticated) {
      const isOrganizationPage = pathname.startsWith('/dashboard/organization');
      const isDashboard = pathname === '/dashboard';

      // If we're on a page that explicitly needs org data, or if we just want it for the sidebar
      // Note: fetchOrganizations already has a deduplication/caching layer in its service
      if (isOrganizationPage || isDashboard) {
        dispatch(fetchOrganizations());
      }
    }
  }, [isAuthenticated, dispatch, pathname]);

  // Always fetch latest profile/storage stats on authentication change
  // This will use the persistent cache in authService for near-instant results
  useEffect(() => {
    if (isAuthenticated) {
      dispatch(fetchUserProfile());
    }
  }, [isAuthenticated, dispatch]);

  // Fetch data when authenticated
  useEffect(() => {
    if (isAuthenticated) {
      // Don't fetch files/folders data on Super Admin page
      if (!pathname.startsWith('/SUPER_ADMIN')) {
        const isDashboard = pathname === '/dashboard';
        const isCategoryPage = pathname.startsWith('/dashboard/category/');
        const isFoldersPage = pathname === '/dashboard/folders';
        const isOrganizationPage = pathname.startsWith('/dashboard/organization');
        const isNonFileDataPage =
          pathname.startsWith('/dashboard/complaints') ||
          pathname.startsWith('/dashboard/settings') ||
          pathname.startsWith('/dashboard/profile') ||
          pathname.startsWith('/dashboard/pricing') ||
          pathname.startsWith('/dashboard/chat') ||
          pathname.startsWith('/dashboard/trash') ||
          pathname.startsWith('/dashboard/recent') ||
          pathname.startsWith('/dashboard/starred') ||
          pathname.startsWith('/dashboard/folder/') ||
          pathname.startsWith('/dashboard/backups') ||
          pathname.startsWith('/dashboard/contacts');

        if (isDashboard) {
          dispatch(fetchAllData({ foldersLimit: 6, filesLimit: 12 }));
        } else if (isCategoryPage || isFoldersPage || isOrganizationPage || isNonFileDataPage) {
          // These pages handle their own data fetching or don't need global file data.
        } else {
          // For other pages (like /dashboard/my-box), fetch everything.
          dispatch(fetchAllData());
        }
      }
    } else {
      dispatch(clearFilesData());
    }
  }, [isAuthenticated, dispatch, pathname]);

  return children;
}

export default function ReduxProvider({ children }) {
  return (
    <Provider store={store}>
      <PersistGate loading={null} persistor={persistor}>
        <ReduxInitializer>
          {children}
        </ReduxInitializer>
      </PersistGate>
    </Provider>
  );
}
