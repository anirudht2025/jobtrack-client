import { createSlice } from "@reduxjs/toolkit";

const initialState = {
  user: null,
  status: "checking",
  error: null,
};

const authSlice = createSlice({
  name: "auth",
  initialState,
  reducers: {
    sessionCheckStarted(state) {
      state.status = "checking";
      state.error = null;
    },

    sessionRestored(state, action) {
      state.user = action.payload;
      state.status = "authenticated";
      state.error = null;
    },

    sessionMissing(state) {
      state.user = null;
      state.status = "unauthenticated";
      state.error = null;
    },

    sessionCheckFailed(state, action) {
      state.user = null;
      state.status = "error";
      state.error = action.payload;
    },

    loginSucceeded(state, action) {
      state.user = action.payload;
      state.status = "authenticated";
      state.error = null;
    },
  },
});

export const {
  sessionCheckStarted,
  sessionRestored,
  sessionMissing,
  sessionCheckFailed,
  loginSucceeded,
} = authSlice.actions;

export default authSlice.reducer;
