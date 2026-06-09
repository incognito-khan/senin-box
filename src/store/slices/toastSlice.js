import { createSlice } from '@reduxjs/toolkit';

// Initial state
const initialState = {
  toasts: [],
};

// Slice
const toastSlice = createSlice({
  name: 'toast',
  initialState,
  reducers: {
    showToast: (state, action) => {
      const { message, duration = 2000, type = 'success' } = action.payload;
      const id = Date.now();
      state.toasts.push({ id, message, duration, type });
    },
    removeToast: (state, action) => {
      state.toasts = state.toasts.filter(toast => toast.id !== action.payload);
    },
    clearAllToasts: (state) => {
      state.toasts = [];
    },
  },
});

export const { showToast, removeToast, clearAllToasts } = toastSlice.actions;
export default toastSlice.reducer;
