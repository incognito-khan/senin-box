import { createSlice } from '@reduxjs/toolkit';

const initialState = {
  activeContext: 'home',
  isContextPanelOpen: true,
  activeSubItem: 'dashboard',
};

const uiSlice = createSlice({
  name: 'ui',
  initialState,
  reducers: {
    setContext: (state, action) => {
      state.activeContext = action.payload;
    },
    setContextPanelOpen: (state, action) => {
      state.isContextPanelOpen = action.payload;
    },
    toggleContextPanel: (state) => {
      state.isContextPanelOpen = !state.isContextPanelOpen;
    },
    setActiveSubItem: (state, action) => {
      state.activeSubItem = action.payload;
    },
  },
});

export const { setContext, setContextPanelOpen, toggleContextPanel, setActiveSubItem } = uiSlice.actions;
export default uiSlice.reducer;
