import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { organizationService } from '@/lib/organizationService';

export const fetchOrganizations = createAsyncThunk(
  'organization/fetchAll',
  async (_, { rejectWithValue }) => {
    try {
      const result = await organizationService.listUserOrganizations();
      if (result.success) {
        return result.organizations;
      }
      return rejectWithValue(result.message || 'Failed to fetch organizations');
    } catch (error) {
      return rejectWithValue(error.message || 'Failed to fetch organizations');
    }
  },
  {
    condition: (force, { getState }) => {
      const { organization } = getState();
      if (force === true) return true;
      if (organization.isLoading) return false;
      
      // Use a longer cache for organizations as they don't change often (5 minutes)
      const isStale = !organization.lastFetched || Date.now() - organization.lastFetched > 300000;
      
      // If we have data and it's not stale, don't fetch
      if (organization.organizations.length > 0 && !isStale) return false;
    }
  }
);

export const fetchActiveOrganization = createAsyncThunk(
  'organization/fetchActive',
  async (force = false, { rejectWithValue }) => {
    try {
      const result = await organizationService.getOrganization(force);
      if (result.success) {
        return {
          organization: result.organization,
          role: result.role || result.member?.role || 'member'
        };
      }
      return rejectWithValue(result.message || 'Failed to fetch active organization');
    } catch (error) {
      return rejectWithValue(error.message || 'Failed to fetch active organization');
    }
  },
  {
    condition: (force, { getState }) => {
      const { organization } = getState();
      if (force === true) return true;
      if (organization.isLoading) return false;
    }
  }
);

const getInitialOrganizations = () => {
  if (typeof window !== 'undefined') {
    const saved = localStorage.getItem('organizations');
    return saved ? JSON.parse(saved) : [];
  }
  return [];
};

const initialState = {
  organizations: getInitialOrganizations(),
  activeOrganization: null,
  activeRole: null,
  isLoading: false,
  error: null,
  lastFetched: typeof window !== 'undefined' ? Number(localStorage.getItem('organizations_last_fetched')) || null : null,
};

const organizationSlice = createSlice({
  name: 'organization',
  initialState,
  reducers: {
    clearOrganizations: (state) => {
      state.organizations = [];
      state.activeOrganization = null;
      state.activeRole = null;
      state.lastFetched = null;
    },
    setActiveOrganization: (state, action) => {
      state.activeOrganization = action.payload.organization;
      state.activeRole = action.payload.role;
    }
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchOrganizations.pending, (state) => {
        state.isLoading = true;
      })
      .addCase(fetchOrganizations.fulfilled, (state, action) => {
        state.organizations = action.payload;
        state.isLoading = false;
        state.lastFetched = Date.now();
        state.error = null;
        
        if (typeof window !== 'undefined') {
          localStorage.setItem('organizations', JSON.stringify(action.payload));
          localStorage.setItem('organizations_last_fetched', state.lastFetched.toString());
        }
      })
      .addCase(fetchOrganizations.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload;
      })
      .addCase(fetchActiveOrganization.pending, (state) => {
        state.isLoading = true;
      })
      .addCase(fetchActiveOrganization.fulfilled, (state, action) => {
        state.activeOrganization = action.payload.organization;
        state.activeRole = action.payload.role;
        state.isLoading = false;
        state.error = null;
      })
      .addCase(fetchActiveOrganization.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload;
      });
  },
});

export const { clearOrganizations, setActiveOrganization } = organizationSlice.actions;
export default organizationSlice.reducer;
