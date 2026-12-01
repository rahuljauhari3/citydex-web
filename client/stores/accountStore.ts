import { create } from "zustand";
import { isStatus } from "@/lib/http";
import * as client from "@/services/users";
import type { User } from "@/types";

type State = {
  currentUser: User | null;
  /** True once the session check on page load has finished. */
  loaded: boolean;
  load: () => Promise<void>;
  signin: (credentials: client.Credentials) => Promise<User>;
  signup: (user: client.NewUser) => Promise<User>;
  signout: () => Promise<void>;
  updateProfile: (patch: Partial<User> & { password?: string }) => Promise<User>;
  setCurrentUser: (user: User | null) => void;
};

export const useAccountStore = create<State>((set) => ({
  currentUser: null,
  loaded: false,
  load: async () => {
    try {
      set({ currentUser: await client.profile(), loaded: true });
    } catch (error) {
      if (!isStatus(error, 401)) console.error(error);
      set({ currentUser: null, loaded: true });
    }
  },
  signin: async (credentials) => {
    const user = await client.signin(credentials);
    set({ currentUser: user });
    return user;
  },
  signup: async (newUser) => {
    const user = await client.signup(newUser);
    set({ currentUser: user });
    return user;
  },
  signout: async () => {
    await client.signout();
    set({ currentUser: null });
  },
  updateProfile: async (patch) => {
    const user = await client.updateProfile(patch);
    set({ currentUser: user });
    return user;
  },
  setCurrentUser: (currentUser) => set({ currentUser }),
}));
