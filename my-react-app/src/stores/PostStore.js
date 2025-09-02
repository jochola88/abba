import {create} from "zustand";
import { persist } from 'zustand/middleware';

const initialState = {
  posts:[],
  isAuthenticated:false,
  user:null,
  token:null,
};
const usePostStore = create(persist((set) => ({
  posts: [],
  isAuthenticated: false,
  token: null,
  user: null,
  setUser: (userData)=> set((state)=>({user:userData})),
  setIsAuthenticated: (status) => {
    set((state)=>({isAuthenticated:status}))
  },
  setToken: (loginToken) => {
    set((state)=>({token:loginToken}))
  },
  reset:() => set(initialState),
  addPost: (post) =>
    set((state) => ({
      posts: [
        ...state.posts,
        post,
      ],
    })),

  deletePost: (id) =>
    set((state) => ({
      posts: state.posts.filter((post) => post.id !== id),
    })),
  // setPosts: (posts) => set((state)=> ({posts:[...state.posts,...posts]}))
  setPosts: (posts) => set((state)=> ({posts:posts}))
})));

export default usePostStore;