import { configureStore } from '@reduxjs/toolkit';
import authReducer from './slices/authSlice';
import filesReducer from './slices/filesSlice';
import toastReducer from './slices/toastSlice';
import uploadProgressReducer from './slices/uploadProgressSlice';
import chatReducer from './slices/chatSlice';
import uiReducer from './slices/uiSlice';
import organizationReducer from './slices/organizationSlice';
import {
  persistStore,
  persistReducer,
} from 'redux-persist';
import storage from 'redux-persist/lib/storage';

const authPersistConfig = {
  key: 'auth', // ✅ MUST match slice name
  storage,
  whitelist: ['user', 'storage', 'storageLimit', 'isAuthenticated'], // only what you want
};

const persistedAuthReducer = persistReducer(
  authPersistConfig,
  authReducer
);


export const store = configureStore({
  reducer: {
    auth: persistedAuthReducer,
    files: filesReducer,
    toast: toastReducer,
    uploadProgress: uploadProgressReducer,
    chat: chatReducer,
    ui: uiReducer,
    organization: organizationReducer,
  },
  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware({
      serializableCheck: {
        // Ignore these action types
        ignoredActions: ['auth/login/fulfilled', 'auth/signup/fulfilled', 'persist/REGISTER', 'persist/PERSIST'],
        // Ignore these field paths in all actions
        ignoredActionPaths: ['meta.arg', 'payload.timestamp', 'register', 'rehydrate'],
        // Ignore these paths in the state
        ignoredPaths: ['items.dates'],
      },
    }),
});

export const persistor = persistStore(store);
